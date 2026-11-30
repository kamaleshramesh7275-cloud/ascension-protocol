import { Router } from "express";
import { getStorage } from "../storage";
import { sendPushToUser } from "../utils/push-notifications";

const router = Router();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";

/**
 * Public Endpoint: GET /api/app/version
 * Fetches the active firmware / APK manifest.
 * Cached in memory / fast-return so zero server strain occurs.
 */
router.get("/version", async (req, res) => {
  try {
    const storage = getStorage();
    const config = await storage.getSystemConfig();
    const manifest = config.latestRelease;

    if (!manifest) {
      return res.json({
        updateAvailable: false,
        message: "Application is running on the latest operational frequency.",
      });
    }

    const clientVersion = typeof req.query.version === "string" ? req.query.version : "1.0.0";
    const clientBuild = Number(req.query.buildNumber) || 1;

    // Evaluate if update is newer
    const isNewer =
      manifest.buildNumber > clientBuild ||
      manifest.version.localeCompare(clientVersion, undefined, { numeric: true }) > 0;

    res.json({
      updateAvailable: isNewer,
      isMandatory: manifest.isMandatory,
      latestVersion: manifest.version,
      latestBuildNumber: manifest.buildNumber,
      minSupportedVersion: manifest.minSupportedVersion,
      downloadUrl: manifest.downloadUrl,
      sha256: manifest.sha256,
      patchNotes: manifest.patchNotes || [],
      broadcastedAt: manifest.broadcastedAt,
    });
  } catch (err: any) {
    console.error("[APP VERSION] Failed to fetch version:", err);
    res.status(500).json({ error: "Failed to evaluate application version" });
  }
});

/**
 * Admin Endpoint: POST /api/admin/app/broadcast-patch
 * Triggered exclusively when the admin clicks "Broadcast System Patch" in Admin Panel.
 * Updates the release manifest and broadcasts the high-priority push directive to all operatives.
 */
router.post("/broadcast-patch", async (req, res) => {
  const adminPassword = req.headers["x-admin-password"];
  if (adminPassword !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: "Unauthorized access" });
  }

  const {
    version,
    buildNumber,
    minSupportedVersion = "1.0.0",
    downloadUrl,
    sha256,
    isMandatory = false,
    patchNotes = [],
  } = req.body;

  if (!version || !downloadUrl || !sha256) {
    return res.status(400).json({ error: "version, downloadUrl, and sha256 are required" });
  }

  try {
    const storage = getStorage();
    const nowIso = new Date().toISOString();

    const manifest = {
      version: String(version).trim(),
      buildNumber: Number(buildNumber) || 1,
      minSupportedVersion: String(minSupportedVersion).trim(),
      downloadUrl: String(downloadUrl).trim(),
      sha256: String(sha256).trim().toLowerCase(),
      isMandatory: Boolean(isMandatory),
      patchNotes: Array.isArray(patchNotes)
        ? patchNotes.map((n: any) => String(n).trim()).filter(Boolean)
        : String(patchNotes).split("\n").map((s) => s.trim()).filter(Boolean),
      broadcastedAt: nowIso,
    };

    // 1. Save release to global system configuration
    await storage.updateSystemConfig({
      latestRelease: manifest,
    });

    // 2. Log admin action
    await storage.createAdminAuditLog({
      action: "broadcast_system_patch",
      targetUserId: null,
      beforeState: null,
      afterState: {
        version: manifest.version,
        buildNumber: manifest.buildNumber,
        isMandatory: manifest.isMandatory,
      },
      note: `Broadcasted system patch v${manifest.version} (build ${manifest.buildNumber})`,
    });

    // 3. Broadcast to all users who have registered device tokens
    const users = await storage.getAllUsers();
    let sentCount = 0;
    let skippedCount = 0;

    for (const user of users) {
      const tokens: string[] = (user as any).fcmTokens || [];
      if (tokens.length === 0) {
        skippedCount++;
        continue;
      }

      await sendPushToUser(user.id, {
        title: `[SYSTEM TRANSMISSION // FIRMWARE V${manifest.version}]`,
        body: `System Architect has issued Patch V${manifest.version}. Tap to initialize calibration.`,
        url: "/settings/update",
      });
      sentCount++;
    }

    console.log(`[APP VERSION] System Patch V${manifest.version} broadcasted. Sent: ${sentCount}, Skipped: ${skippedCount}`);

    res.json({
      success: true,
      manifest,
      sentCount,
      skippedCount,
      message: `System Patch V${manifest.version} broadcasted to ${sentCount} operative devices.`,
    });
  } catch (err: any) {
    console.error("[APP VERSION] Broadcast patch failed:", err);
    res.status(500).json({ error: err.message || "Failed to broadcast system patch" });
  }
});

export default router;
