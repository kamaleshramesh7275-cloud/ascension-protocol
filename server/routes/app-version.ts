import { Router } from "express";
import { getStorage } from "../storage";
import { sendPushToUser } from "../utils/push-notifications";

const router = Router();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";

let manifestCache: { manifest: any; expiresAt: number } | null = null;
const MANIFEST_CACHE_TTL_MS = 60_000;

export function clearAppVersionCache() {
  manifestCache = null;
}

/**
 * Public Endpoint: GET /api/app/version
 * Fetches the active firmware / APK manifest.
 * Cached in memory / fast-return so zero server strain occurs.
 */
router.get("/version", async (req, res) => {
  try {
    let manifest = manifestCache && manifestCache.expiresAt > Date.now()
      ? manifestCache.manifest
      : undefined;

    if (manifest === undefined) {
      const storage = getStorage();
      const config = await storage.getSystemConfig();
      manifest = config.latestRelease ?? null;
      manifestCache = { manifest, expiresAt: Date.now() + MANIFEST_CACHE_TTL_MS };
    }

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

    const belowMinBuild =
      typeof manifest.minSupportedBuildNumber === "number" &&
      manifest.minSupportedBuildNumber > 0 &&
      clientBuild < manifest.minSupportedBuildNumber;

    const isMandatory = Boolean(manifest.isMandatory || belowMinBuild);

    res.json({
      updateAvailable: isNewer,
      isMandatory,
      latestVersion: manifest.version,
      latestBuildNumber: manifest.buildNumber,
      minSupportedVersion: manifest.minSupportedVersion,
      minSupportedBuildNumber: manifest.minSupportedBuildNumber,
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
    minSupportedBuildNumber,
    downloadUrl,
    sha256,
    isMandatory = false,
    patchNotes = [],
  } = req.body;

  if (!version || !downloadUrl) {
    return res.status(400).json({ error: "version and downloadUrl are required" });
  }

  try {
    const storage = getStorage();
    const nowIso = new Date().toISOString();

    const manifest = {
      version: String(version).trim(),
      buildNumber: Number(buildNumber) || 1,
      minSupportedVersion: String(minSupportedVersion).trim(),
      minSupportedBuildNumber: minSupportedBuildNumber ? Number(minSupportedBuildNumber) : undefined,
      downloadUrl: String(downloadUrl).trim(),
      sha256: sha256 ? String(sha256).trim().toLowerCase() : "",
      isMandatory: Boolean(isMandatory),
      patchNotes: Array.isArray(patchNotes)
        ? patchNotes.map((n: any) => String(n).trim()).filter(Boolean)
        : String(patchNotes).split("\n").map((s) => s.trim()).filter(Boolean),
      broadcastedAt: nowIso,
    };

    // 1. Save release to global system configuration & clear cache
    await storage.updateSystemConfig({
      latestRelease: manifest,
    });
    clearAppVersionCache();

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

    // 3. Respond immediately so Admin UI never times out, then broadcast FCM pushes in background
    const users = await storage.getAllUsers();
    const targetUsers = users.filter((u) => ((u as any).fcmTokens || []).length > 0);
    const skippedCount = users.length - targetUsers.length;
    const sentCount = targetUsers.length;

    res.json({
      success: true,
      manifest,
      totalUsers: users.length,
      sentCount,
      skippedCount,
      message: `System Patch V${manifest.version} activated for ALL ${users.length} users! Global force-update is live; FCM push dispatched to ${sentCount} devices with registered tokens (${skippedCount} users without push tokens will be forced to update on next app open, resume, or background check).`,
    });

    if (targetUsers.length > 0) {
      Promise.allSettled(
        targetUsers.map((user) =>
          sendPushToUser(user.id, {
            title: `[SYSTEM TRANSMISSION // FIRMWARE V${manifest.version}]`,
            body: manifest.isMandatory
              ? `Mandatory System Patch V${manifest.version} required. Tap to update now.`
              : `System Architect has issued Patch V${manifest.version}. Tap to initialize calibration.`,
            url: "/settings/update",
            data: {
              type: "SYSTEM_PATCH",
              isMandatory: String(manifest.isMandatory),
              version: manifest.version,
              buildNumber: String(manifest.buildNumber),
              downloadUrl: manifest.downloadUrl,
              sha256: manifest.sha256,
            },
          })
        )
      )
        .then(() => {
          console.log(
            `[APP VERSION] System Patch V${manifest.version} push broadcast complete. Sent: ${sentCount}, Skipped: ${skippedCount}`
          );
        })
        .catch(() => {});
    }
  } catch (err: any) {
    console.error("[APP VERSION] Broadcast patch failed:", err);
    res.status(500).json({ error: err.message || "Failed to broadcast system patch" });
  }
});

export default router;
