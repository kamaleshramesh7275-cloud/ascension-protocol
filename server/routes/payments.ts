import { Router } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import Razorpay from "razorpay";
import { requireAuth } from "../middleware/auth";
import { getStorage } from "../storage";
import { db } from "../db";
import { templateOrders } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

let templateOrdersReady = false;
async function ensureTemplateOrdersTable() {
  if (templateOrdersReady || !db) return;
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS template_orders (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        buyer_email VARCHAR NOT NULL,
        product_id VARCHAR NOT NULL,
        amount_paise INTEGER NOT NULL,
        razorpay_order_id VARCHAR NOT NULL,
        razorpay_payment_id VARCHAR,
        status VARCHAR NOT NULL DEFAULT 'created',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    templateOrdersReady = true;
  } catch (err) {
    console.warn("[Templates] ensureTemplateOrdersTable warning:", err);
  }
}

// Ensure local .env values are available in dev if not pre-loaded by CLI
function ensureEnvLoaded() {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return;
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // Non-fatal; rely on process.env
  }
}

export const PLAN_PRICES_PAISE: Record<string, { amountPaise: number; currency: string; label: string }> = {
  lifetime_premium: {
    amountPaise: 10000, // INR 100
    currency: "INR",
    label: "Ascension Protocol Lifetime Monarch Access",
  },
};

interface PendingOrderRecord {
  userId: string;
  amountPaise: number;
  currency: string;
  planId: string;
  createdAt: number;
}

const pendingOrders = new Map<string, PendingOrderRecord>();

function pruneOldOrders() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const [orderId, record] of Array.from(pendingOrders.entries())) {
    if (record.createdAt < cutoff) pendingOrders.delete(orderId);
  }
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer | string,
  signature: string,
  webhookSecret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

const paymentsRouter = Router();

paymentsRouter.post("/api/create-order", requireAuth, async (req, res) => {
  try {
    ensureEnvLoaded();
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return res.status(500).json({ error: "Razorpay credentials not configured" });
    }

    const user = (req as any).user;
    if (!user?.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { planId = "lifetime_premium", amount, currency, receipt } = req.body || {};

    let amountPaise: number;
    let finalCurrency: string;

    if (typeof planId === "string" && PLAN_PRICES_PAISE[planId]) {
      amountPaise = PLAN_PRICES_PAISE[planId].amountPaise;
      finalCurrency = PLAN_PRICES_PAISE[planId].currency;
    } else {
      const parsedAmount = Number(amount);
      if (!Number.isInteger(parsedAmount) || parsedAmount < 100) {
        return res.status(400).json({ error: "Amount must be an integer >= 100 paise" });
      }
      amountPaise = parsedAmount;
      finalCurrency =
        typeof currency === "string" && currency.trim()
          ? currency.trim().toUpperCase()
          : "INR";
    }

    const safeReceipt =
      typeof receipt === "string" && receipt.trim()
        ? receipt.trim().slice(0, 40)
        : `asc_${String(user.id).slice(0, 8)}_${Date.now().toString(36)}`.slice(0, 40);

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: finalCurrency,
      receipt: safeReceipt,
      notes: {
        userId: String(user.id),
        planId: String(planId),
      },
    });

    pruneOldOrders();
    pendingOrders.set(order.id, {
      userId: String(user.id),
      amountPaise,
      currency: finalCurrency,
      planId: String(planId),
      createdAt: Date.now(),
    });

    return res.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
      test_mode: keyId.startsWith("rzp_test_"),
    });
  } catch (error: any) {
    const statusCode = error?.statusCode;
    if (statusCode === 401) {
      return res.status(401).json({ error: "Razorpay authentication failed" });
    }
    console.error("[Payments] create-order failed:", error);
    return res.status(500).json({ error: error?.error?.description || error?.message || "Failed to create Razorpay order" });
  }
});

paymentsRouter.post("/api/verify-payment", requireAuth, async (req, res) => {
  try {
    ensureEnvLoaded();
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ error: "Razorpay secret not configured" });
    }

    const user = (req as any).user;
    if (!user?.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (
      typeof razorpay_order_id !== "string" || !razorpay_order_id.trim() ||
      typeof razorpay_payment_id !== "string" || !razorpay_payment_id.trim() ||
      typeof razorpay_signature !== "string" || !razorpay_signature.trim()
    ) {
      return res.status(400).json({ error: "Missing required payment verification fields" });
    }

    const isValid = verifyRazorpaySignature(
      razorpay_order_id.trim(),
      razorpay_payment_id.trim(),
      razorpay_signature.trim(),
      keySecret
    );

    if (!isValid) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    const pending = pendingOrders.get(razorpay_order_id.trim());
    if (pending && pending.userId !== String(user.id)) {
      return res.status(403).json({ error: "Order does not belong to current user" });
    }

    const storage = getStorage();
    await storage.updateUser(user.id, {
      isPremium: true,
      premiumExpiry: null,
    });

    try {
      const reqRecord = await storage.createPremiumRequest({
        userId: user.id,
        status: "approved",
        adminNotes: `Razorpay Verified (${razorpay_payment_id.trim()})`,
      });
      await storage.updatePremiumRequestStatus(
        reqRecord.id,
        "approved",
        `Razorpay Verified (${razorpay_payment_id.trim()})`
      );
    } catch {
      // Non-fatal audit logging
    }

    pendingOrders.delete(razorpay_order_id.trim());

    return res.json({
      success: true,
      isPremium: true,
      orderId: razorpay_order_id.trim(),
      paymentId: razorpay_payment_id.trim(),
    });
  } catch (error: any) {
    console.error("[Payments] verify-payment failed:", error);
    return res.status(500).json({ error: "Failed to verify payment" });
  }
});

paymentsRouter.post("/api/razorpay/webhook", async (req, res) => {
  try {
    ensureEnvLoaded();
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(500).json({ error: "Razorpay webhook secret not configured" });
    }

    const signature = req.headers["x-razorpay-signature"];
    if (typeof signature !== "string" || !signature.trim()) {
      return res.status(400).json({ error: "Missing x-razorpay-signature header" });
    }

    const rawBody = Buffer.isBuffer((req as any).rawBody)
      ? ((req as any).rawBody as Buffer)
      : Buffer.from(JSON.stringify(req.body || {}), "utf8");

    if (!verifyRazorpayWebhookSignature(rawBody, signature.trim(), webhookSecret)) {
      return res.status(400).json({ error: "Invalid webhook signature" });
    }

    const event = req.body?.event;
    if (event === "payment.captured" || event === "order.paid") {
      const payment = req.body?.payload?.payment?.entity;
      const userId = payment?.notes?.userId;
      const paymentId = payment?.id;

      if (typeof userId === "string" && userId.trim()) {
        const storage = getStorage();
        const existing = await storage.getUser(userId.trim());
        if (existing && !existing.isPremium) {
          await storage.updateUser(existing.id, {
            isPremium: true,
            premiumExpiry: null,
          });
          try {
            const reqRecord = await storage.createPremiumRequest({
              userId: existing.id,
              status: "approved",
              adminNotes: `Razorpay Webhook Verified (${paymentId || "unknown"})`,
            });
            await storage.updatePremiumRequestStatus(
              reqRecord.id,
              "approved",
              `Razorpay Webhook Verified (${paymentId || "unknown"})`
            );
          } catch {
            // Non-fatal audit logging
          }
        }
      }
    }

    return res.status(200).json({ status: "ok" });
  } catch (error: any) {
    console.error("[Payments] webhook error:", error);
    return res.status(500).json({ error: "Webhook processing failed" });
  }
});

// ============================================================================
// Public Zero-Login Razorpay Checkout for Solo Leveling Notion OS Templates
// ============================================================================

export const NOTION_TEMPLATE_CATALOG: Record<
  string,
  {
    id: string;
    name: string;
    subtitle: string;
    tag: string;
    dbCount: string;
    audience: string;
    coverUrl: string;
    previews: string[];
    airBadge: string;
    uniqueHook: string;
    anchorPriceInr: number;
    priceInr: number;
    amountPaise: number;
    envUrlKey: string;
    fallbackUrl: string;
    highlights: string[];
    modules: { title: string; desc: string }[];
    beforeAfter: { before: string; after: string };
    emotionalPitch: { headline: string; body: string; cta: string };
  }
> = {
  sl_system_os: {
    id: "sl_system_os",
    name: "Solo Leveling System OS",
    subtitle: "All-in-One Life, Fitness, Habits & Finance OS",
    tag: "TOP 1% PROTOCOL // LIFE & FITNESS",
    dbCount: "13 Connected Databases",
    audience: "Built for builders, gym-goers, students & self-improvement hunters",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/system-1.png", "/previews/system-2.png"],
    airBadge: "MONARCH TOP 1% PROTOCOL",
    uniqueHook: "Designed for the top 1% of builders and athletes who track every rep, deep-work hour, habit XP, and rupee in one dark dashboard.",
    anchorPriceInr: 1000,
    priceInr: 100,
    amountPaise: 10000,
    envUrlKey: "NOTION_SYSTEM_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/4336d8036bd880778ee4d5ccdea95d78?source=copy_link",
    highlights: [
      "Overview, Calendar, Upcoming & Eisenhower Task Engine",
      "31-Day Habit Matrix (XP + Streaks) & Mindset Tracker",
      "Finance Summary & Daily Macro Rollups + Shopping List",
      "Workout Overload Log + Live Precise Goals Bar Chart",
    ],
    modules: [
      { title: "Overview & Eisenhower Engine", desc: "Active Daily Quests Table + Calendar + Sun–Sat Upcoming List + 1-tap + New Task & + Log Expense buttons." },
      { title: "31-Day Habit Matrix & XP", desc: "9 core habits with live Progress %, Streak counter, XP formula (Completed Days x 10), and 31-day visual bar." },
      { title: "Mindset & Time-Capital ROI", desc: "Daily Energy/Focus/Motivation (1–5) tracker + Focus vs. Distraction INR ROI ledger." },
      { title: "Finance Summary Rollups", desc: "Automatic Total Income, Total Expenses, and Net Balance (INR) calculated live from Finance Tracker." },
      { title: "Meal Planner, Macros & Shopping", desc: "Breakfast/Lunch/Dinner/Snack Board + Daily Macro Totals (Calories & Protein) + auto-clearing Shopping List." },
      { title: "Workout Overload & Goals Chart", desc: "Est 1RM & Total Volume formulas + Precise Goals Gallery + Native Interactive Notion Bar Chart." },
    ],
    beforeAfter: {
      before: "Scattered notes, 5 disconnected apps, forgotten habits, and zero visibility on wasted hours or money.",
      after: "One clean Dark Executive Notion page where every checked task, meal, workout, and rupee updates automatically.",
    },
    emotionalPitch: {
      headline: "Your dream life is at a ₹100 bridge — less than a movie ticket.",
      body: "People spend ₹300 on a movie or ₹250 on fast food without thinking twice—then hesitate when it comes to their own physique, focus, and daily discipline. Are you really going to give up on becoming your strongest self for less than a movie? Cross the bridge today.",
      cta: "Cross the Bridge — Unlock for ₹100 →",
    },
  },
  sl_neet_os: {
    id: "sl_neet_os",
    name: "Solo Leveling NEET Rank-S OS",
    subtitle: "Medical Entrance 720-Mark Command",
    tag: "AIR-1 PROTOCOL // 720-MARK SYSTEM",
    dbCount: "7 Exam Databases",
    audience: "Built for NEET 2026/2027 aspirants, droppers & Class 11–12 PCB students",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/neet-1.png", "/previews/neet-2.png"],
    airBadge: "AIR-1 / AIIMS DELHI PROTOCOL",
    uniqueHook: "Engineered for 700+ / AIIMS Delhi dreamers: 98 NCERT Chapter Bosses, 4C-W negative-mark eliminator, and 3-stage spaced revision.",
    anchorPriceInr: 1000,
    priceInr: 100,
    amountPaise: 10000,
    envUrlKey: "NOTION_NEET_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/4336d8036bd880d1ac9ae4062720fc8c?source=copy_link",
    highlights: [
      "NCERT Syllabus Bosses (Concept, PYQ & 3-Stage Revision)",
      "720-Mark Mock Test & Negative-Mark Accuracy Analyzer",
      "31-Day Habit Matrix (XP + Streaks) & Mindset Tracker",
      "Error & Formula Vault + Precise Exam Goals",
    ],
    modules: [
      { title: "4 Subject Pillars (PCB)", desc: "Biology (360), Chemistry (180), Physics (180), and 720-Mark Mocks organized on one single command page." },
      { title: "NCERT Syllabus Boss Tracker", desc: "Track every chapter across Concept Done, PYQs Done, Rev 1, and Rev 2 with automatic Mastery % formula." },
      { title: "720-Mark Mock Test Analyzer", desc: "Log Correct, Wrong & Unattempted—instantly computes Net Score (4C - W), Negative Marks Lost, and Accuracy %." },
      { title: "Error & Formula Vault", desc: "Log NCERT Fact, Calculation, Formula & Concept Gap mistakes with a Fixed checkbox so you never repeat errors." },
      { title: "Daily Study Quests & Calendar", desc: "Active study tasks, Calendar view, Sun–Sat Weekday planner, and + New Study Task quick button." },
      { title: "31-Day Habits, Mindset & Exam Strategy", desc: "Track sleep, 50m study raids, Energy/Focus/Motivation, and 660+/720 Precise Exam Goals." },
    ],
    beforeAfter: {
      before: "Losing track of NCERT revisions, repeating silly negative marks in mocks, and messy mistake notebooks.",
      after: "Every chapter's Mastery %, mock accuracy, and unfixed mistakes tracked live in one Rank-S dashboard.",
    },
    emotionalPitch: {
      headline: "Your white coat & 650+ score are at a ₹100 bridge — less than a movie.",
      body: "One single MCQ saved from your Error Vault can decide your medical college seat. You wouldn't blink spending ₹200 on a movie or snacks—so don't hold back on your MBBS dream for ₹100. Organize your 98 NCERT chapters today.",
      cta: "Claim My NEET OS for ₹100 →",
    },
  },
  sl_jee_os: {
    id: "sl_jee_os",
    name: "Solo Leveling JEE Rank-S OS",
    subtitle: "JEE Main & Advanced Command Center",
    tag: "AIR-1 PROTOCOL // MAIN & ADV",
    dbCount: "7 Exam Databases",
    audience: "Built for JEE Main & Advanced aspirants, droppers & Class 11–12 PCM students",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/jee-1.png", "/previews/jee-2.png"],
    airBadge: "AIR-1 / IIT BOMBAY PROTOCOL",
    uniqueHook: "Engineered for 99.9+ %ile & IIT Bombay dreamers: PCM Concept + Main/Adv PYQ tracking, 300-mark mock analyzer, and 3-round paper strategy.",
    anchorPriceInr: 1000,
    priceInr: 100,
    amountPaise: 10000,
    envUrlKey: "NOTION_JEE_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/4336d8036bd88010a8abc1110f4c76ac?source=copy_link",
    highlights: [
      "PCM Syllabus Bosses (Concept, PYQ & 3-Stage Revision)",
      "300-Mark Mock Test & Negative-Mark Accuracy Analyzer",
      "31-Day Habit Matrix (XP + Streaks) & Mindset Tracker",
      "Error & Formula Vault + Precise Exam Goals",
    ],
    modules: [
      { title: "4 Subject Pillars (PCM)", desc: "Physics (100), Chemistry (100), Mathematics (100), and 300-Mark Mocks unified on one clean page." },
      { title: "PCM Syllabus Boss Tracker", desc: "Track Concept, Main + Adv PYQs, Rev 1, and Rev 2 with live Mastery % per chapter." },
      { title: "300-Mark Mock Test Analyzer", desc: "Enter Correct, Wrong & Unattempted—auto-calculates Net Score, Negative Marks Lost, and Accuracy %." },
      { title: "Error & Formula Vault", desc: "Categorize Approach, Concept Gap, Formula & Calculation mistakes with a Fixed checkbox." },
      { title: "Daily Study Quests & Calendar", desc: "Eisenhower-prioritized problem drills, Calendar view, and Sun–Sat weekly study board." },
      { title: "31-Day Habits, Mindset & 3-Round Strategy", desc: "Track deep problem-solving raids, Energy/Focus/Motivation, and 3-round paper execution rules." },
    ],
    beforeAfter: {
      before: "Solving random problems with zero revision tracking and losing marks to repeated calculation/approach errors.",
      after: "Structured PCM mastery %, automated mock accuracy diagnostics, and a daily Rank-S study routine.",
    },
    emotionalPitch: {
      headline: "Your IIT / NIT rank is at a ₹100 bridge — less than a movie ticket.",
      body: "One clean PCM revision cycle and mock accuracy fix can shift your JEE percentile by thousands. People waste ₹300 on a weekend movie and forget it in two hours—invest ₹100 once into the system that keeps you sharp until exam day.",
      cta: "Claim My JEE OS for ₹100 →",
    },
  },
};

paymentsRouter.get("/api/templates/catalog", (_req, res) => {
  ensureEnvLoaded();
  const items = Object.values(NOTION_TEMPLATE_CATALOG).map((t) => ({
    id: t.id,
    name: t.name,
    subtitle: t.subtitle,
    tag: t.tag,
    dbCount: t.dbCount,
    audience: t.audience,
    coverUrl: t.coverUrl,
    previews: t.previews,
    airBadge: t.airBadge,
    uniqueHook: t.uniqueHook,
    anchorPriceInr: t.anchorPriceInr,
    priceInr: t.priceInr,
    amountPaise: t.amountPaise,
    highlights: t.highlights,
    modules: t.modules,
    beforeAfter: t.beforeAfter,
    emotionalPitch: t.emotionalPitch,
  }));
  res.json({
    keyId: process.env.RAZORPAY_KEY_ID || "",
    templates: items,
  });
});

paymentsRouter.post("/api/templates/create-order", async (req, res) => {
  try {
    ensureEnvLoaded();
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ error: "Razorpay keys not configured" });
    }

    const productId = typeof req.body?.productId === "string" ? req.body.productId.trim() : "";
    const buyerEmail = typeof req.body?.buyerEmail === "string" ? req.body.buyerEmail.trim().toLowerCase() : "";
    const product = NOTION_TEMPLATE_CATALOG[productId];
    if (!product) {
      return res.status(400).json({ error: "Invalid template productId" });
    }
    if (!buyerEmail || !buyerEmail.includes("@")) {
      return res.status(400).json({ error: "Valid email is required for delivery" });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const receipt = `tpl_${productId}_${Date.now()}`.slice(0, 40);
    const order = await razorpay.orders.create({
      amount: product.amountPaise,
      currency: "INR",
      receipt,
      notes: { productId, buyerEmail },
    });

    if (db) {
      try {
        await ensureTemplateOrdersTable();
        await db.insert(templateOrders).values({
          buyerEmail,
          productId,
          amountPaise: product.amountPaise,
          razorpayOrderId: order.id,
          status: "created",
        });
      } catch (dbErr) {
        console.warn("[Templates] non-blocking insert warning:", dbErr);
      }
    }

    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      product: {
        id: product.id,
        name: product.name,
        priceInr: product.priceInr,
      },
    });
  } catch (error: any) {
    console.error("[Templates] create-order failed:", error);
    return res.status(500).json({ error: error?.message || "Failed to create template order" });
  }
});

paymentsRouter.post("/api/templates/verify-payment", async (req, res) => {
  try {
    ensureEnvLoaded();
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ error: "Razorpay secret not configured" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, productId } = req.body || {};
    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return res.status(400).json({ error: "Missing Razorpay payment fields" });
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id.trim()}|${razorpay_payment_id.trim()}`)
      .digest("hex");

    const isValid =
      expected.length === razorpay_signature.trim().length &&
      crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(razorpay_signature.trim(), "utf8"));

    if (!isValid) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    let resolvedProductId = typeof productId === "string" ? productId.trim() : "";
    if (db) {
      try {
        await ensureTemplateOrdersTable();
        const [updated] = await db
          .update(templateOrders)
          .set({
            razorpayPaymentId: razorpay_payment_id.trim(),
            status: "paid",
          })
          .where(eq(templateOrders.razorpayOrderId, razorpay_order_id.trim()))
          .returning();
        if (updated?.productId) {
          resolvedProductId = updated.productId;
        }
      } catch (dbErr) {
        console.warn("[Templates] non-blocking update warning:", dbErr);
      }
    }

    const product = NOTION_TEMPLATE_CATALOG[resolvedProductId] || NOTION_TEMPLATE_CATALOG.sl_system_os;
    const notionUrl = (process.env[product.envUrlKey] || "").trim() || product.fallbackUrl;

    return res.json({
      success: true,
      productId: product.id,
      productName: product.name,
      notionUrl,
      orderId: razorpay_order_id.trim(),
      paymentId: razorpay_payment_id.trim(),
    });
  } catch (error: any) {
    console.error("[Templates] verify-payment failed:", error);
    return res.status(500).json({ error: "Failed to verify template payment" });
  }
});

export default paymentsRouter;
