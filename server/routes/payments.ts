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
import { KIT_CATALOG } from "../kitsData";
import { signKitAccessToken } from "../kits";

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

let templateAnalyticsReady = false;
async function ensureTemplateAnalyticsTable() {
  if (templateAnalyticsReady || !db) return;
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS template_analytics (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        event VARCHAR NOT NULL,
        product_id VARCHAR,
        country VARCHAR NOT NULL DEFAULT 'Unknown',
        country_code VARCHAR NOT NULL DEFAULT 'XX',
        referrer VARCHAR,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    templateAnalyticsReady = true;
  } catch (err) {
    console.warn("[Templates] ensureTemplateAnalyticsTable warning:", err);
  }
}

const geoCache = new Map<string, { country: string; countryCode: string }>();

async function resolveCountry(req: any): Promise<{ country: string; countryCode: string }> {
  const cfCode = typeof req.headers?.["cf-ipcountry"] === "string" ? req.headers["cf-ipcountry"].trim().toUpperCase() : "";
  const vercelCountry = typeof req.headers?.["x-vercel-ip-country"] === "string" ? req.headers["x-vercel-ip-country"].trim().toUpperCase() : "";
  const headerCode = cfCode || vercelCountry;
  if (headerCode && headerCode !== "XX") {
    return { country: headerCode, countryCode: headerCode };
  }

  const fwd = typeof req.headers?.["x-forwarded-for"] === "string" ? req.headers["x-forwarded-for"] : "";
  const rawIp = (fwd.split(",")[0] || req.socket?.remoteAddress || "").trim().replace(/^::ffff:/, "");
  if (!rawIp || rawIp === "127.0.0.1" || rawIp === "::1") {
    return { country: "Local", countryCode: "LO" };
  }
  const cached = geoCache.get(rawIp);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const resp = await fetch(`https://ipwho.is/${encodeURIComponent(rawIp)}?fields=success,country,country_code`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data: any = await resp.json();
    if (data?.success && data?.country) {
      const resolved = { country: String(data.country), countryCode: String(data.country_code || "XX") };
      if (geoCache.size > 5000) geoCache.clear();
      geoCache.set(rawIp, resolved);
      return resolved;
    }
  } catch {
    // Ignore geo timeout
  }
  return { country: "Unknown", countryCode: "XX" };
}

async function logTemplateEvent(req: any, event: string, productId: string | null = null, referrer: string | null = null) {
  if (!db) return;
  try {
    await ensureTemplateAnalyticsTable();
    const { country, countryCode } = await resolveCountry(req);
    await db.execute(sql`
      INSERT INTO template_analytics (event, product_id, country, country_code, referrer)
      VALUES (${event}, ${productId}, ${country}, ${countryCode}, ${referrer})
    `);
  } catch (err) {
    console.warn("[Templates] logTemplateEvent warning:", err);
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
    tag: "TOP 1% PROTOCOL · LIFE & FITNESS",
    dbCount: "13 Connected Databases",
    audience: "Built for builders, gym-goers, students & self-improvement hunters",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/system-1.png", "/previews/system-2.png"],
    airBadge: "MONARCH TOP 1% PROTOCOL",
    uniqueHook: "Designed for the top 1% of builders and athletes who track every rep, deep-work hour, habit XP, and rupee in one dark dashboard.",
    anchorPriceInr: 999,
    priceInr: 99,
    amountPaise: 9900,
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
      headline: "Your dream life is at a ₹99 bridge — less than a movie ticket.",
      body: "People spend ₹300 on a movie or ₹250 on fast food without thinking twice—then hesitate when it comes to their own physique, focus, and daily discipline. Are you really going to give up on becoming your strongest self for ₹99? Cross the bridge today.",
      cta: "Cross the Bridge — Unlock for ₹99 →",
    },
  },
  sl_neet_os: {
    id: "sl_neet_os",
    name: "Solo Leveling NEET Rank-S OS",
    subtitle: "Medical Entrance 720-Mark Command",
    tag: "AIR-1 PROTOCOL · 720-MARK SYSTEM",
    dbCount: "7 Exam Databases",
    audience: "Built for NEET 2026/2027 aspirants, droppers & Class 11–12 PCB students",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/neet-1.png", "/previews/neet-2.png"],
    airBadge: "AIR-1 / AIIMS DELHI PROTOCOL",
    uniqueHook: "Engineered for 700+ / AIIMS Delhi dreamers: 98 NCERT Chapter Bosses, 4C-W negative-mark eliminator, and 3-stage spaced revision.",
    anchorPriceInr: 1299,
    priceInr: 149,
    amountPaise: 14900,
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
      headline: "Your white coat & 650+ score are at a ₹149 bridge — less than ₹0.50/day.",
      body: "One single MCQ saved from your Error Vault can decide your medical college seat. You wouldn't blink spending ₹250 on a movie or snacks—so don't hold back on your MBBS dream for ₹149 once. Organize your 98 NCERT chapters today.",
      cta: "Claim My NEET OS for ₹149 →",
    },
  },
  sl_jee_os: {
    id: "sl_jee_os",
    name: "Solo Leveling JEE Rank-S OS",
    subtitle: "JEE Main & Advanced Command Center",
    tag: "AIR-1 PROTOCOL · MAIN & ADV",
    dbCount: "7 Exam Databases",
    audience: "Built for JEE Main & Advanced aspirants, droppers & Class 11–12 PCM students",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/jee-1.png", "/previews/jee-2.png"],
    airBadge: "AIR-1 / IIT BOMBAY PROTOCOL",
    uniqueHook: "Engineered for 99.9+ %ile & IIT Bombay dreamers: PCM Concept + Main/Adv PYQ tracking, 300-mark mock analyzer, and 3-round paper strategy.",
    anchorPriceInr: 1299,
    priceInr: 149,
    amountPaise: 14900,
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
      headline: "Your IIT / NIT rank is at a ₹149 bridge — less than ₹0.50/day.",
      body: "One clean PCM revision cycle and mock accuracy fix can shift your JEE percentile by thousands. People waste ₹300 on a weekend movie and forget it in two hours—invest ₹149 once into the system that keeps you sharp until exam day.",
      cta: "Claim My JEE OS for ₹149 →",
    },
  },
  sl_coder_os: {
    id: "sl_coder_os",
    name: "Solo Leveling Coder Rank-S OS",
    subtitle: "DSA, System Design & Placement Command",
    tag: "FAANG PROTOCOL · TECH & CODING",
    dbCount: "6 Coding Databases",
    audience: "Built for B.Tech / CS students, self-taught devs & placement hunters",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/system-1.png", "/previews/system-2.png"],
    airBadge: "RANK-S SWE PROTOCOL",
    uniqueHook: "Built for developers escaping tutorial hell: track 300+ DSA problems with 7-day re-solves, ship full-stack projects, and manage job referrals in one dark OS.",
    anchorPriceInr: 1499,
    priceInr: 149,
    amountPaise: 14900,
    envUrlKey: "NOTION_CODER_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/Solo-Leveling-Coder-Rank-S-OS-4376d8036bd88042aacdf50fa1b14852?source=copy_link",
    highlights: [
      "Daily Coding Quests & 31-Day Coding Habit Matrix (XP)",
      "DSA Boss Tracker with Topic, Difficulty & 7-Day Re-solve",
      "Project & Portfolio Forge (Idea to Deployed)",
      "Job Pipeline & Bug / System Design Vault",
    ],
    modules: [
      { title: "Daily Coding Quests", desc: "Focused daily DSA + Project + CS Core tasks so you never waste hours wondering what to code next." },
      { title: "31-Day Coding Habit Matrix", desc: "Tracks daily LeetCode, GitHub commits & deep work with automatic XP earned." },
      { title: "DSA Boss Tracker", desc: "Organizes Arrays, Trees, DP, Graphs & System Design problems with Solved & 7-Day Re-solve checkboxes." },
      { title: "Project & Portfolio Forge", desc: "Moves portfolio projects from Idea -> Building -> Deployed with tech stack tracking." },
      { title: "Job & Internship Pipeline", desc: "Track Applied, OA/Test, Interview & Offer stages plus referral status for every company." },
      { title: "Bug, Pattern & System Design Vault", desc: "Save monotonic stack, caching, and rate-limiter takeaways so interview patterns stick." },
    ],
    beforeAfter: {
      before: "Stuck in tutorial hell, forgetting LeetCode patterns after 2 weeks, and losing track of job applications.",
      after: "Daily coding quests, 7-day DSA re-solve tracking, deployed projects, and a structured placement pipeline.",
    },
    emotionalPitch: {
      headline: "Your dream SDE offer is at a ₹149 bridge — less than one takeout meal.",
      body: "One remembered DSA pattern or shipped portfolio project can unlock a ₹15L+ offer or internship. Don't stay disorganized for less than the price of fast food—upgrade your coding workflow today.",
      cta: "Claim My Coder OS for ₹149 →",
    },
  },
  sl_gate_os: {
    id: "sl_gate_os",
    name: "Solo Leveling GATE Rank-S OS",
    subtitle: "GATE 100-Mark & PYQ Command Center",
    tag: "IIT / PSU PROTOCOL · 100-MARK SYSTEM",
    dbCount: "5 GATE Databases",
    audience: "Built for GATE CS, DA, EC, EE & ME aspirants targeting IITs & PSUs",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/system-1.png", "/previews/system-2.png"],
    airBadge: "UNDER-100 AIR PROTOCOL",
    uniqueHook: "Engineered for GATE rankers: Subject Weightage Bosses, 20-year PYQ 3-stage revision, and an automatic +1/-0.33 & +2/-0.66 100-mark mock analyzer.",
    anchorPriceInr: 1499,
    priceInr: 149,
    amountPaise: 14900,
    envUrlKey: "NOTION_GATE_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/Solo-Leveling-GATE-Rank-S-OS-4376d8036bd880a2b10bd67633ef01e0?source=copy_link",
    highlights: [
      "GATE Subject Bosses with Weightage % & 20-Year PYQ Stages",
      "100-Mark Mock Analyzer (+1/-0.33, +2/-0.66 & NAT Auto-Score)",
      "31-Day GATE Habit Matrix (XP + Streaks)",
      "Error & Formula Vault + Virtual Calculator Rules",
    ],
    modules: [
      { title: "Daily GATE Quests", desc: "Balance Core Subjects, Engineering Maths, and General Aptitude every single day." },
      { title: "GATE Subject Boss Tracker", desc: "Track Concept, 20-Year PYQs, Rev 1 & Rev 2 alongside each subject's exact GATE weightage %." },
      { title: "100-Mark Mock Test Analyzer", desc: "Enter 1-mark, 2-mark & NAT counts—auto-calculates your exact score out of 100 with negative marking." },
      { title: "31-Day GATE Habit Matrix", desc: "Gamifies daily PYQs and short-notes revision with automatic XP." },
      { title: "Error & Formula Vault", desc: "Eliminate NAT rounding traps and repeated conceptual mistakes before exam day." },
      { title: "Exam-Day Strategy & Goals", desc: "Pre-built 75+/100 mock targets and 3-round virtual calculator execution rules." },
    ],
    beforeAfter: {
      before: "Forgetting old subjects while studying new ones, and losing 10+ marks to -0.33/-0.66 negative traps.",
      after: "Every subject's PYQ & revision status plus exact 100-mark mock diagnostics in one dark screen.",
    },
    emotionalPitch: {
      headline: "Your IIT M.Tech / PSU seat is at a ₹149 bridge — less than ₹0.50/day.",
      body: "In GATE, 3 to 5 marks separate a top-100 rank from missing the cutoff. Stop losing marks to unrevised formulas and negative-marking errors—lock in your system today.",
      cta: "Claim My GATE OS for ₹149 →",
    },
  },
  sl_creator_os: {
    id: "sl_creator_os",
    name: "Solo Leveling Creator Rank-S OS",
    subtitle: "Content Pipeline, Brand Deals & Cashflow",
    tag: "CREATOR PROTOCOL · REELS & YOUTUBE",
    dbCount: "6 Creator Databases",
    audience: "Built for Instagram Reels, YouTube, X creators & digital product builders",
    coverUrl: "/solo-leveling-cover.jpg",
    previews: ["/previews/system-1.png", "/previews/system-2.png"],
    airBadge: "MONARCH CREATOR PROTOCOL",
    uniqueHook: "Turn content into predictable income: manage Idea-to-Published pipelines, winning viral hooks, brand sponsorships, and creator cashflow in one dark hub.",
    anchorPriceInr: 1999,
    priceInr: 199,
    amountPaise: 19900,
    envUrlKey: "NOTION_CREATOR_OS_URL",
    fallbackUrl: "https://fuschia-molybdenum-314.notion.site/Solo-Leveling-Creator-Rank-S-OS-4376d8036bd8801db46fe1d58cd40c16?source=copy_link",
    highlights: [
      "Daily Content Quests & 31-Day Creator Habit Matrix (XP)",
      "Content Pipeline (Idea -> Script -> Edited -> Published)",
      "Brand Deals & Sponsorship CRM + Creator Cashflow",
      "Viral Hook & Angle Vault + Retention Checklist",
    ],
    modules: [
      { title: "Daily Content Quests", desc: "Stay consistent with clear daily scripting, filming, editing, and brand outreach tasks." },
      { title: "Content Pipeline", desc: "Track every Reel, Short, YouTube video & X thread from Idea to Published with views tracking." },
      { title: "Brand Deals & Sponsorship CRM", desc: "Track brand pitches, deliverables, deal rates (INR), and Paid status without dropping follow-ups." },
      { title: "Creator Income & Expense Cashflow", desc: "Track digital product sales, brand payouts, and gear/software expenses in one ledger." },
      { title: "Viral Hook & Angle Vault", desc: "Save your highest-retention hooks and angles so you never stare at a blank page." },
      { title: "31-Day Creator Habit Matrix", desc: "Gamifies daily publishing and audience engagement with live XP." },
    ],
    beforeAfter: {
      before: "Posting inconsistently, losing viral hooks in random notes, and forgetting brand follow-ups.",
      after: "A repeatable creator studio tracking every script, published video, viral hook, and rupee earned.",
    },
    emotionalPitch: {
      headline: "Your full-time creator engine is at a ₹199 bridge — paid back 100x by 1 deal.",
      body: "One consistent 30-day upload streak or one closed brand deal pays this back 100x over. Run your content like a studio instead of random notes.",
      cta: "Claim My Creator OS for ₹199 →",
    },
  },
};

const INTL_USD_PRICING: Record<string, { priceUsd: number; anchorUsd: number }> = {
  sl_system_os:  { priceUsd: 9,  anchorUsd: 49 },
  sl_neet_os:    { priceUsd: 12, anchorUsd: 59 },
  sl_jee_os:     { priceUsd: 12, anchorUsd: 59 },
  sl_gate_os:    { priceUsd: 12, anchorUsd: 59 },
  sl_coder_os:   { priceUsd: 12, anchorUsd: 59 },
  sl_creator_os: { priceUsd: 15, anchorUsd: 79 },
};
const INTL_BUNDLE_ADDON_USD = 5;
const INDIA_BUNDLE_ADDON_INR = 79;

async function resolveAudienceCurrency(req: any): Promise<{ isIntlUsd: boolean; countryCode: string }> {
  const intlEnabled = (process.env.ENABLE_INTL_USD || "").trim().toLowerCase() === "true";
  const previewCountry = typeof req.query?.country === "string"
    ? req.query.country.trim().toUpperCase()
    : (typeof req.body?.previewCountry === "string" ? req.body.previewCountry.trim().toUpperCase() : "");
  const { countryCode } = previewCountry
    ? { countryCode: previewCountry }
    : await resolveCountry(req);
  const isForeign = countryCode.length === 2 && countryCode !== "IN" && countryCode !== "LO" && countryCode !== "XX";
  return { isIntlUsd: intlEnabled && isForeign, countryCode };
}

paymentsRouter.get("/api/templates/catalog", async (req, res) => {
  ensureEnvLoaded();
  const { isIntlUsd, countryCode } = await resolveAudienceCurrency(req);
  const currency = isIntlUsd ? "USD" : "INR";
  const symbol = isIntlUsd ? "$" : "₹";
  const bundleAddonPrice = isIntlUsd ? INTL_BUNDLE_ADDON_USD : INDIA_BUNDLE_ADDON_INR;

  const items = Object.values(NOTION_TEMPLATE_CATALOG).map((t) => {
    const usd = INTL_USD_PRICING[t.id] || { priceUsd: 12, anchorUsd: 59 };
    const price = isIntlUsd ? usd.priceUsd : t.priceInr;
    const anchorPrice = isIntlUsd ? usd.anchorUsd : t.anchorPriceInr;
    return {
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
      currency,
      symbol,
      price,
      anchorPrice,
      bundleAddonPrice,
      anchorPriceInr: t.anchorPriceInr,
      priceInr: t.priceInr,
      amountPaise: price * 100,
      highlights: t.highlights,
      modules: t.modules,
      beforeAfter: t.beforeAfter,
      emotionalPitch: isIntlUsd
        ? {
            headline: `Your Rank-S upgrade is just $${price} — less than one coffee & lunch.`,
            body: t.emotionalPitch.body,
            cta: `Cross the Bridge — Unlock for $${price} →`,
          }
        : t.emotionalPitch,
    };
  });
  res.json({
    keyId: process.env.RAZORPAY_KEY_ID || "",
    currency,
    symbol,
    countryCode,
    bundleAddonPrice,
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
    const templateProduct = NOTION_TEMPLATE_CATALOG[productId];
    const kitProduct = KIT_CATALOG[productId];
    if (!templateProduct && !kitProduct) {
      return res.status(400).json({ error: "Invalid productId" });
    }
    if (!buyerEmail || !buyerEmail.includes("@")) {
      return res.status(400).json({ error: "Valid email is required for delivery" });
    }

    const includeSystemBundle = Boolean(templateProduct) && Boolean(req.body?.includeSystemBundle) && productId !== "sl_system_os";
    const { isIntlUsd, countryCode } = await resolveAudienceCurrency(req);
    const orderCurrency = isIntlUsd ? "USD" : "INR";

    let unitPrice: number;
    let productName: string;
    if (kitProduct) {
      unitPrice = isIntlUsd ? kitProduct.priceUsd : kitProduct.priceInr;
      productName = kitProduct.name;
    } else {
      const usd = INTL_USD_PRICING[templateProduct.id] || { priceUsd: 12, anchorUsd: 59 };
      unitPrice = isIntlUsd ? usd.priceUsd : templateProduct.priceInr;
      productName = includeSystemBundle ? `${templateProduct.name} + System OS Bundle` : templateProduct.name;
    }

    const bundleAddon = isIntlUsd ? INTL_BUNDLE_ADDON_USD : INDIA_BUNDLE_ADDON_INR;
    const displayTotal = includeSystemBundle ? unitPrice + bundleAddon : unitPrice;
    const finalAmountSmallest = displayTotal * 100;

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const receipt = `tpl_${productId}_${Date.now()}`.slice(0, 40);
    const order = await razorpay.orders.create({
      amount: finalAmountSmallest,
      currency: orderCurrency,
      receipt,
      notes: {
        productId,
        buyerEmail,
        countryCode,
        includeSystemBundle: includeSystemBundle ? "1" : "0",
      },
    });

    if (db) {
      void (async () => {
        try {
          await ensureTemplateOrdersTable();
          await db.insert(templateOrders).values({
            buyerEmail,
            productId: includeSystemBundle ? `${productId}+system` : productId,
            amountPaise: finalAmountSmallest,
            razorpayOrderId: order.id,
            status: "created",
          });
        } catch (dbErr) {
          console.warn("[Templates] non-blocking insert warning:", dbErr);
        }
      })();
    }
    void logTemplateEvent(req, "checkout_started", productId);

    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      includeSystemBundle,
      product: {
        id: productId,
        name: productName,
        priceInr: displayTotal,
      },
    });
  } catch (error: any) {
    console.error("[Templates] create-order failed:", error);
    return res.status(500).json({ error: error?.message || "Failed to create template order" });
  }
});

async function sendTemplateDeliveryEmail(params: {
  toEmail: string;
  productName: string;
  notionUrl: string;
  bundleNotionUrl?: string | null;
  pdfUrl?: string | null;
  isKit?: boolean;
  orderId: string;
  paymentId: string;
}) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey || !params.toEmail || !params.toEmail.includes("@")) return;

  const fromEmail = (process.env.RESEND_FROM_EMAIL || "Ascension Protocol <support@ascensions.in>").trim();
  const bundleBlock = params.bundleNotionUrl
    ? `<p style="margin:14px 0;"><a href="${params.bundleNotionUrl}" style="display:inline-block;background:#38BDF8;color:#050811;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:10px;">Open Solo Leveling System OS Bonus &rarr;</a></p>`
    : "";
  const pdfBlock = params.pdfUrl
    ? `<p style="margin:14px 0;"><a href="${params.pdfUrl}" style="display:inline-block;background:#38BDF8;color:#050811;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:10px;">Download Offline PDF Handbook (Phone &amp; Laptop) &darr;</a></p>`
    : "";

  const setupBox = params.isKit
    ? `<div style="margin-top:20px;padding:14px;background:#050811;border:1px solid #1E293B;border-radius:12px;font-size:13px;color:#CBD5E1;line-height:1.6;">
         <strong>How to Use Your Kit (Phone + Laptop):</strong><br/>
         1. Tap <strong>Download Offline PDF Handbook</strong> to save the complete guide to your phone/laptop forever.<br/>
         2. Bookmark the interactive web link above to use the flashcard drills, calculators, timers &amp; CSV export anytime.
       </div>`
    : `<div style="margin-top:20px;padding:14px;background:#050811;border:1px solid #1E293B;border-radius:12px;font-size:13px;color:#CBD5E1;line-height:1.6;">
         <strong>Quick 30-Second Setup:</strong><br/>
         1. Open the link above and click <strong>Duplicate</strong> (overlapping squares in top-right).<br/>
         2. Log into your free Notion account and select your workspace.<br/>
         3. Turn on Dark Mode (<code>Ctrl+Shift+L</code> / <code>Cmd+Shift+L</code>) and check the blue <strong>START HERE</strong> guide at the top.
       </div>`;

  const ctaLabel = params.isKit ? "Open Your Interactive Kit Now &rarr;" : "Open &amp; Duplicate to Notion &rarr;";
  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;background:#050811;color:#F8FAFC;padding:28px 20px;">
      <div style="max-width:560px;margin:0 auto;background:#0B1220;border:1px solid #1E293B;border-radius:16px;padding:24px;">
        <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#4ADE80;text-transform:uppercase;">Payment Verified &middot; Instant Access</div>
        <h1 style="margin:8px 0 6px;font-size:22px;color:#F8FAFC;">${params.productName}</h1>
        <p style="margin:0 0 18px;color:#CBD5E1;font-size:14px;line-height:1.55;">
          Thank you for unlocking your system! Use the private links below for permanent access.
        </p>
        <p style="margin:16px 0;">
          <a href="${params.notionUrl}" style="display:inline-block;background:#4ADE80;color:#050811;font-weight:800;text-decoration:none;padding:13px 24px;border-radius:10px;">${ctaLabel}</a>
        </p>
        ${pdfBlock}
        ${bundleBlock}
        ${setupBox}
        <p style="margin:18px 0 0;font-size:12px;color:#94A3B8;">
          Order ID: ${params.orderId} &middot; Payment ID: ${params.paymentId}<br/>
          Need help? Simply reply to this email or write to <a href="mailto:support@ascensions.in" style="color:#38BDF8;">support@ascensions.in</a>.
        </p>
      </div>
    </div>
  `;

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        reply_to: "support@ascensions.in",
        to: [params.toEmail],
        subject: params.isKit
          ? `Your ${params.productName} — Download PDF & Interactive Access`
          : `Your ${params.productName} — Instant Notion Access Link`,
        html,
      }),
    });
    if (!resp.ok) {
      const errBody = await resp.text();
      console.error("[Templates] Resend delivery failed:", resp.status, errBody);
    } else {
      console.log("[Templates] Delivery email sent via Resend to:", params.toEmail);
    }
  } catch (err) {
    console.error("[Templates] Resend delivery error:", err);
  }
}

paymentsRouter.post("/api/templates/verify-payment", async (req, res) => {
  try {
    ensureEnvLoaded();
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ error: "Razorpay secret not configured" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, productId, includeSystemBundle, buyerEmail: bodyEmail } = req.body || {};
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

    const resolvedProductId = typeof productId === "string" ? productId.trim() : "";
    const kit = KIT_CATALOG[resolvedProductId];
    const cleanOrderId = razorpay_order_id.trim();

    let resolvedId: string;
    let resolvedProductName: string;
    let notionUrl: string;
    let pdfUrl: string | null = null;
    let bundleNotionUrl: string | null = null;

    if (kit) {
      resolvedId = kit.id;
      resolvedProductName = kit.name;
      const sig = signKitAccessToken(kit.id, cleanOrderId);
      const baseOrigin = (process.env.PUBLIC_ORIGIN || "https://ascensions.in").replace(/\/+$/, "");
      notionUrl = `${baseOrigin}/kit/${kit.slug}?order=${encodeURIComponent(cleanOrderId)}&sig=${sig}`;
      pdfUrl = `${baseOrigin}/kit/${kit.slug}/pdf?order=${encodeURIComponent(cleanOrderId)}&sig=${sig}`;
    } else {
      const product = NOTION_TEMPLATE_CATALOG[resolvedProductId] || NOTION_TEMPLATE_CATALOG.sl_system_os;
      resolvedId = product.id;
      notionUrl = (process.env[product.envUrlKey] || "").trim() || product.fallbackUrl;
      const withSystem = Boolean(includeSystemBundle) && product.id !== "sl_system_os";
      bundleNotionUrl = withSystem
        ? ((process.env.NOTION_SYSTEM_OS_URL || "").trim() || NOTION_TEMPLATE_CATALOG.sl_system_os.fallbackUrl)
        : null;
      resolvedProductName = withSystem ? `${product.name} + System OS Bundle` : product.name;
    }

    void (async () => {
      let toEmail = typeof bodyEmail === "string" ? bodyEmail.trim().toLowerCase() : "";
      if (db) {
        try {
          await ensureTemplateOrdersTable();
          const updated = await db
            .update(templateOrders)
            .set({
              razorpayPaymentId: razorpay_payment_id.trim(),
              status: "paid",
            })
            .where(eq(templateOrders.razorpayOrderId, cleanOrderId))
            .returning();
          if (!toEmail && updated[0]?.buyerEmail) {
            toEmail = updated[0].buyerEmail;
          }
        } catch (dbErr) {
          console.warn("[Templates] non-blocking update warning:", dbErr);
        }
      }
      if (toEmail) {
        await sendTemplateDeliveryEmail({
          toEmail,
          productName: resolvedProductName,
          notionUrl,
          pdfUrl,
          bundleNotionUrl,
          isKit: Boolean(kit),
          orderId: cleanOrderId,
          paymentId: razorpay_payment_id.trim(),
        });
      }
    })();

    void logTemplateEvent(req, "paid", resolvedProductId || productId || null);

    return res.json({
      success: true,
      productId: resolvedId,
      productName: resolvedProductName,
      notionUrl,
      pdfUrl,
      bundleNotionUrl,
      orderId: cleanOrderId,
      paymentId: razorpay_payment_id.trim(),
    });
  } catch (error: any) {
    console.error("[Templates] verify-payment failed:", error);
    return res.status(500).json({ error: "Failed to verify template payment" });
  }
});

const ALLOWED_TRACK_EVENTS = new Set(["page_view", "see_inside", "email_entered"]);

paymentsRouter.post("/api/templates/track", (req, res) => {
  const event = typeof req.body?.event === "string" ? req.body.event.trim() : "";
  if (!ALLOWED_TRACK_EVENTS.has(event)) {
    return res.status(400).json({ error: "Invalid event" });
  }
  const productId = typeof req.body?.productId === "string" ? req.body.productId.trim() : null;
  const referrer = typeof req.body?.referrer === "string" ? req.body.referrer.slice(0, 200) : null;
  void logTemplateEvent(req, event, productId, referrer);
  return res.json({ ok: true });
});

paymentsRouter.get("/api/templates/stats", async (req, res) => {
  const expectedKey = process.env.STATS_KEY || process.env.ADMIN_API_KEY || "ascension_stats_2026";
  if (req.query?.key !== expectedKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (!db) {
    return res.status(500).json({ error: "Database not configured" });
  }
  try {
    await ensureTemplateAnalyticsTable();
    await ensureTemplateOrdersTable();
    let orderRows: any = [];
    try {
      orderRows = await db.execute(sql`
        SELECT buyer_email, product_id, status, amount_paise, 'INR'::text AS currency, created_at
        FROM template_orders
        ORDER BY created_at DESC
        LIMIT 200
      `);
    } catch (e) {
      console.warn("[Templates] orderRows query warning:", e);
    }
    const funnelRows = await db.execute(sql`
      SELECT event, COUNT(*)::int AS count
      FROM template_analytics
      GROUP BY event
    `);
    const countryRows = await db.execute(sql`
      SELECT
        country,
        country_code,
        COUNT(*) FILTER (WHERE event = 'page_view')::int AS views,
        COUNT(*) FILTER (WHERE event = 'see_inside')::int AS see_inside,
        COUNT(*) FILTER (WHERE event = 'email_entered')::int AS emails,
        COUNT(*) FILTER (WHERE event = 'checkout_started')::int AS checkouts,
        COUNT(*) FILTER (WHERE event = 'paid')::int AS paid
      FROM template_analytics
      GROUP BY country, country_code
      ORDER BY views DESC, emails DESC
      LIMIT 50
    `);
    const productRows = await db.execute(sql`
      SELECT
        COALESCE(product_id, 'landing') AS product_id,
        COUNT(*) FILTER (WHERE event = 'see_inside')::int AS see_inside,
        COUNT(*) FILTER (WHERE event = 'email_entered')::int AS emails,
        COUNT(*) FILTER (WHERE event = 'checkout_started')::int AS checkouts,
        COUNT(*) FILTER (WHERE event = 'paid')::int AS paid
      FROM template_analytics
      WHERE product_id IS NOT NULL
      GROUP BY product_id
      ORDER BY see_inside DESC
    `);
    const toRows = (r: any) => (Array.isArray(r) ? r : r?.rows || []);
    return res.json({
      funnel: toRows(funnelRows),
      byCountry: toRows(countryRows),
      byProduct: toRows(productRows),
      orders: toRows(orderRows),
    });
  } catch (error: any) {
    console.error("[Templates] stats failed:", error);
    return res.status(500).json({ error: "Failed to load template stats" });
  }
});

export default paymentsRouter;
