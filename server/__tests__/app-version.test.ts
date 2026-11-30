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
});
