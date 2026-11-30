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
});
