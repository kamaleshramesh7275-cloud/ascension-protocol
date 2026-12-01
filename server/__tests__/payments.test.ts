import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import crypto from "crypto";
import paymentsRouter, { verifyRazorpaySignature } from "../routes/payments";
import { signLocalSessionToken } from "../middleware/auth";
import { getStorage } from "../storage";

describe("Razorpay Payments API", () => {
  const app = express();
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as any).rawBody = buf;
      },
    })
  );
  app.use(paymentsRouter);

  const testSecret = "test_razorpay_secret_123";
  const webhookSecret = "test_webhook_secret_456";
  let authHeader: string;
  let userId: string;

  beforeEach(async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_1234567890";
    process.env.RAZORPAY_KEY_SECRET = testSecret;
    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

    const storage = getStorage();
    const uid = `rzp_test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const user = await storage.createUser({
      firebaseUid: uid,
      name: "Test Hunter",
      email: `${uid}@ascensions.in`,
      onboardingCompleted: true,
    });
    userId = user.id;
    const token = signLocalSessionToken(uid);
    authHeader = `Bearer ${token}`;
  });

  it("verifies HMAC-SHA256 signatures accurately", () => {
    const orderId = "order_Test123";
    const paymentId = "pay_Test456";
    const validSig = crypto
      .createHmac("sha256", testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpaySignature(orderId, paymentId, validSig, testSecret)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, "tampered_sig", testSecret)).toBe(false);
  });

  it("rejects unauthenticated create-order with 401", async () => {
    const res = await request(app)
      .post("/api/create-order")
      .send({ planId: "lifetime_premium" });
    expect(res.status).toBe(401);
  });

  it("rejects custom create-order amount below 100 paise with 400", async () => {
    const res = await request(app)
      .post("/api/create-order")
      .set("Authorization", authHeader)
      .send({ planId: "custom", amount: 50, currency: "INR" });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("100 paise");
  });

  it("rejects verify-payment with missing fields (400)", async () => {
    const res = await request(app)
      .post("/api/verify-payment")
      .set("Authorization", authHeader)
      .send({ razorpay_order_id: "order_123" });
    expect(res.status).toBe(400);
  });

  it("rejects tampered signature and keeps user non-premium (400)", async () => {
    const res = await request(app)
      .post("/api/verify-payment")
      .set("Authorization", authHeader)
      .send({
        razorpay_order_id: "order_Fake123",
        razorpay_payment_id: "pay_Fake456",
        razorpay_signature: "invalid_signature_hex",
      });
    expect(res.status).toBe(400);

    const user = await getStorage().getUser(userId);
    expect(Boolean(user?.isPremium)).toBe(false);
  });

  it("accepts valid HMAC-SHA256 signature and unlocks isPremium", async () => {
    const orderId = "order_Valid123";
    const paymentId = "pay_Valid456";
    const sig = crypto
      .createHmac("sha256", testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const res = await request(app)
      .post("/api/verify-payment")
      .set("Authorization", authHeader)
      .send({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.isPremium).toBe(true);

    const updated = await getStorage().getUser(userId);
    expect(updated?.isPremium).toBe(true);
  });

  it("rejects invalid webhook signature with 400 and keeps user non-premium", async () => {
    const payload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_WebhookFail123",
            notes: { userId },
          },
        },
      },
    };

    const res = await request(app)
      .post("/api/razorpay/webhook")
      .set("x-razorpay-signature", "bad_webhook_sig")
      .send(payload);

    expect(res.status).toBe(400);
    const user = await getStorage().getUser(userId);
    expect(Boolean(user?.isPremium)).toBe(false);
  });

  it("accepts valid webhook signature for payment.captured and unlocks isPremium", async () => {
    const payload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_WebhookOk123",
            notes: { userId },
          },
        },
      },
    };
    const raw = JSON.stringify(payload);
    const sig = crypto
      .createHmac("sha256", webhookSecret)
      .update(raw)
      .digest("hex");

    const res = await request(app)
      .post("/api/razorpay/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", sig)
      .send(raw);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");

    const updated = await getStorage().getUser(userId);
    expect(updated?.isPremium).toBe(true);
  });
});
