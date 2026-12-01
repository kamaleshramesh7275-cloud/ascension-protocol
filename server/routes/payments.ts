import { Router } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import Razorpay from "razorpay";
import { requireAuth } from "../middleware/auth";
import { getStorage } from "../storage";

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

export default paymentsRouter;
