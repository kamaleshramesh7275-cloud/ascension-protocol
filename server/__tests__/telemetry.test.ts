import { describe, it, expect } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers";

describe("Telemetry & Anomaly Ingestion API", () => {
  const app = createTestApp();

  it("successfully ingests a LOADING_STALL anomaly", async () => {
    const res = await request(app)
      .post("/api/telemetry/anomaly")
      .send({
        anomalyType: "LOADING_STALL",
        severity: "WARNING",
        screen: "FocusSanctum",
        message: "Screen remained in loading state for > 7000ms",
        details: {
          platform: "android",
          latencyMs: 7200,
          routeHistory: ["AppLaunch", "MainNavigation", "FocusSanctum"],
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.anomalyId).toBeDefined();
  });

  it("successfully ingests a FATAL CRASH anomaly", async () => {
    const res = await request(app)
      .post("/api/telemetry/anomaly")
      .send({
        anomalyType: "CRASH",
        severity: "CRITICAL",
        screen: "WorkoutLogger",
        message: "NullPointerException in workout set tracker",
        details: {
          stackTrace: "WorkoutSetTracker.dart:45:12",
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it("rejects anomaly with 400 when anomalyType or message is missing", async () => {
    const res = await request(app)
      .post("/api/telemetry/anomaly")
      .send({
        screen: "Settings",
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("rejects unauthorized access to GET /api/telemetry/anomalies with 403", async () => {
    const res = await request(app).get("/api/telemetry/anomalies");
    expect(res.status).toBe(403);
  });

  describe("Session Flush & Daily Time Tracking", () => {
    it("rejects session flush with 401 when unauthenticated and no userId", async () => {
      const res = await request(app)
        .post("/api/telemetry/session-flush")
        .send({ seconds: 120, localDate: "2026-11-30" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    it("rejects session flush with 400 when seconds is invalid (> 1800 or <= 0)", async () => {
      const resTooHigh = await request(app)
        .post("/api/telemetry/session-flush")
        .send({ userId: "test_user_1", seconds: 3600, localDate: "2026-11-30" });

      expect(resTooHigh.status).toBe(400);

      const resNegative = await request(app)
        .post("/api/telemetry/session-flush")
        .send({ userId: "test_user_1", seconds: -50, localDate: "2026-11-30" });

      expect(resNegative.status).toBe(400);
    });

    it("successfully records session time and accumulates daily totals", async () => {
      // First flush: 120s active
      const res1 = await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          userId: "test_user_1",
          seconds: 120,
          localDate: "2026-11-30",
          focusSeconds: 60,
        });

      expect(res1.status).toBe(200);
      expect(res1.body.success).toBe(true);
      expect(res1.body.addedSeconds).toBe(120);

      // Second flush: 180s active
      const res2 = await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          userId: "test_user_1",
          seconds: 180,
          localDate: "2026-11-30",
          workoutSeconds: 90,
        });

      expect(res2.status).toBe(200);

      // Check daily time endpoint
      const statsRes = await request(app)
        .get("/api/telemetry/daily-time?userId=test_user_1&date=2026-11-30");

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.daily.activeSeconds).toBe(300); // 120 + 180
      expect(statsRes.body.daily.focusSeconds).toBe(60);
      expect(statsRes.body.daily.workoutSeconds).toBe(90);
    });

    it("accepts pre-auth session flush with anonDeviceId and tags as isPreAuth", async () => {
      const res = await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          anonDeviceId: "device_abc_12345",
          seconds: 240, // 4 mins on registration page
          localDate: "2026-11-30",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.isPreAuth).toBe(true);
      expect(res.body.userId).toBe("anon_device_abc_12345");
    });

    it("claims pre-auth time and transfers it to the new user upon registration", async () => {
      // 1. Flush pre-auth time from registration page
      await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          anonDeviceId: "device_hunter_999",
          seconds: 300,
          localDate: "2026-11-30",
        });

      // 2. User finishes registration -> claims pre-auth time
      const claimRes = await request(app)
        .post("/api/telemetry/claim-pre-auth")
        .send({
          userId: "newly_registered_hunter",
          anonDeviceId: "device_hunter_999",
        });

      expect(claimRes.status).toBe(200);
      expect(claimRes.body.success).toBe(true);
      expect(claimRes.body.claimedSeconds).toBe(300);

      // 3. User's daily time now contains the transferred 300 seconds
      const statsRes = await request(app)
        .get("/api/telemetry/daily-time?userId=newly_registered_hunter&date=2026-11-30");

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.daily.activeSeconds).toBe(300);
    });

    it("accumulates per-screen seconds across session-flush calls", async () => {
      const uid = "screen_tracker_user_1";
      await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          userId: uid,
          seconds: 120,
          localDate: "2026-12-01",
          screenSeconds: { Home: 80, "Market / SupplyDepot": 40 },
        });

      await request(app)
        .post("/api/telemetry/session-flush")
        .send({
          userId: uid,
          seconds: 60,
          localDate: "2026-12-01",
          screenSeconds: { Home: 20, Focus: 40 },
        });

      const statsRes = await request(app)
        .get(`/api/telemetry/daily-time?userId=${uid}&date=2026-12-01`);

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.daily.activeSeconds).toBe(180);
      expect(statsRes.body.daily.screenSeconds).toEqual({
        Home: 100,
        "Market / SupplyDepot": 40,
        Focus: 40,
      });
    });
  });
});
