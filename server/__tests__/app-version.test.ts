import { describe, it, expect } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers";

describe("App Version & Firmware Deployment API", () => {
  const app = createTestApp();

  it("returns latest release version manifest", async () => {
    const res = await request(app).get("/api/app/version");
    expect(res.status).toBe(200);
    expect(res.body.updateAvailable).toBe(false);
  });

  it("rejects unauthorized broadcast-patch without admin credentials", async () => {
    const res = await request(app)
      .post("/api/app/broadcast-patch")
      .send({
        version: "1.1.0",
        buildNumber: 12,
        downloadUrl: "https://ascensions.in/downloads/app-release.apk",
        sha256: "1ed8c9ae220f31e3a24373a898c87a2c509b82257cad4c99a64dc6a9a13aaea4",
        isMandatory: false,
        patchNotes: ["System telemetry active", "Telegram alert bridge live"],
      });

    expect(res.status).toBe(403);
  });

  it("allows admin broadcast-patch and evaluates minSupportedBuildNumber as mandatory", async () => {
    const adminPassword = process.env.ADMIN_PASSWORD || "admin@123";
    const postRes = await request(app)
      .post("/api/app/broadcast-patch")
      .set("x-admin-password", adminPassword)
      .send({
        version: "1.2.0",
        buildNumber: 15,
        minSupportedBuildNumber: 10,
        downloadUrl: "https://ascensions.in/downloads/app-release.apk",
        sha256: "1ed8c9ae220f31e3a24373a898c87a2c509b82257cad4c99a64dc6a9a13aaea4",
        isMandatory: false,
        patchNotes: ["Sunday midnight auto-updater"],
      });

    expect(postRes.status).toBe(200);
    expect(postRes.body.success).toBe(true);

    // Client on build 5 (< minSupportedBuildNumber 10) must be marked mandatory
    const oldClient = await request(app).get("/api/app/version?version=1.0.0&buildNumber=5");
    expect(oldClient.status).toBe(200);
    expect(oldClient.body.updateAvailable).toBe(true);
    expect(oldClient.body.isMandatory).toBe(true);

    // Client on build 12 (>= 10, < 15) sees optional update
    const midClient = await request(app).get("/api/app/version?version=1.1.0&buildNumber=12");
    expect(midClient.status).toBe(200);
    expect(midClient.body.updateAvailable).toBe(true);
    expect(midClient.body.isMandatory).toBe(false);

    // Client already on build 15 sees no update
    const currentClient = await request(app).get("/api/app/version?version=1.2.0&buildNumber=15");
    expect(currentClient.status).toBe(200);
    expect(currentClient.body.updateAvailable).toBe(false);
  });
});
