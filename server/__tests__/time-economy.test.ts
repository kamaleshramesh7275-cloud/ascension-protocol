import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import timeEconomyRouter from "../routes/time-economy";
import { signLocalSessionToken } from "../middleware/auth";
import { getStorage } from "../storage";

describe("Sovereign Time Economy API", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/time-economy", timeEconomyRouter);

  let authHeader: string;
  let userId: string;

  beforeEach(async () => {
    const storage = getStorage();
    const uid = `te_test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const user = await storage.createUser({
      firebaseUid: uid,
      name: "Time Hunter",
      email: `${uid}@ascensions.in`,
      onboardingCompleted: true,
    });
    userId = user.id;
    authHeader = `Bearer ${signLocalSessionToken(uid)}`;
  });

  it("configures INR target income and computes hourly rate + daily target", async () => {
    const res = await request(app)
      .patch("/api/time-economy/config")
      .set("Authorization", authHeader)
      .send({
        currency: "INR",
        targetAnnualIncome: 1200000,
        dailyTargetHours: 2,
        birthDate: "2002-01-01",
      });

    expect(res.status).toBe(200);
    expect(res.body.config.hourlyRate).toBe(625); // 1200000 / 1920
    expect(res.body.config.dailyCapitalTarget).toBe(1250);
  });

  it("records focus capital, clears daily target, and mints + spends leisure credits", async () => {
    await request(app)
      .patch("/api/time-economy/config")
      .set("Authorization", authHeader)
      .send({
        currency: "INR",
        targetAnnualIncome: 1200000,
        dailyTargetHours: 1, // dailyTarget = 625
      });

    // 60m focus = 625 capital + 30m leisure + 30m bonus leisure on clearing target
    const recRes = await request(app)
      .post("/api/time-economy/record")
      .set("Authorization", authHeader)
      .send({
        date: "2026-12-01",
        focusMinutes: 60,
      });

    expect(recRes.status).toBe(200);
    expect(recRes.body.newlyClearedTarget).toBe(true);
    expect(recRes.body.invoice.netCapital).toBe(625);
    expect(recRes.body.invoice.leisureMinutesEarned).toBe(60); // 30m + 30m bonus

    const spendRes = await request(app)
      .post("/api/time-economy/leisure/spend")
      .set("Authorization", authHeader)
      .send({ date: "2026-12-01", minutes: 20 });

    expect(spendRes.status).toBe(200);
    expect(spendRes.body.remainingLeisureMinutes).toBe(40);
  });
});
