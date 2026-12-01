import { Router } from "express";
import { getStorage } from "../storage";
import { sendPushToUser } from "../utils/push-notifications";

const router = Router();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";
const GITHUB_REPO = "kamaleshramesh7275-cloud/ascension-protocol";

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
    commitSha,
    commitMessage,
    commitDate,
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
      commitSha: commitSha ? String(commitSha).trim() : undefined,
      commitMessage: commitMessage ? String(commitMessage).trim() : undefined,
      commitDate: commitDate ? String(commitDate).trim() : undefined,
      broadcastedAt: nowIso,
    };

    const stats = await activateAndBroadcastManifest(manifest);

    res.json({
      success: true,
      manifest,
      ...stats,
      message: `System Patch V${manifest.version} activated for ALL ${stats.totalUsers} users! Global force-update is live; FCM push dispatched to ${stats.sentCount} devices with registered tokens (${stats.skippedCount} users without push tokens will be forced to update on next app open, resume, or background check).`,
    });
  } catch (err: any) {
    console.error("[APP VERSION] Broadcast patch failed:", err);
    res.status(500).json({ error: err.message || "Failed to broadcast system patch" });
  }
});

async function fetchLatestGithubBuildInfo() {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "AscensionProtocol-Admin",
  };
  const [commitRes, releaseRes, pubspecRes, workflowRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/commits/main`, { headers }),
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers }),
    fetch(`https://raw.githubusercontent.com/${GITHUB_REPO}/main/mobile/pubspec.yaml`, { headers }),
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/build-flutter-apk.yml/runs?branch=main&per_page=1`, { headers }),
  ]);

  let commitSha: string | null = null;
  let commitMessage: string | null = null;
  let commitAuthor: string | null = null;
  let commitDate: string | null = null;
  if (commitRes.ok) {
    const cData: any = await commitRes.json();
    commitSha = cData?.sha ? String(cData.sha).slice(0, 7) : null;
    commitMessage = cData?.commit?.message
      ? String(cData.commit.message).split("\n")[0].trim()
      : null;
    commitAuthor = cData?.commit?.author?.name || null;
    commitDate = cData?.commit?.author?.date || cData?.commit?.committer?.date || null;
  }

  let pubspecVersion: string | null = null;
  let pubspecBuildNumber: number | null = null;
  if (pubspecRes.ok) {
    const yaml = await pubspecRes.text();
    const m = yaml.match(/^version:\s*([0-9]+\.[0-9]+\.[0-9]+)\+([0-9]+)/m);
    if (m) {
      pubspecVersion = m[1];
      pubspecBuildNumber = Number(m[2]);
    }
  }

  let releaseTag: string | null = null;
  let releasePublishedAt: string | null = null;
  let apkUpdatedAt: string | null = null;
  let apkSizeMb: number | null = null;
  let apkDownloadUrl: string | null = null;
  if (releaseRes.ok) {
    const rData: any = await releaseRes.json();
    releaseTag = rData?.tag_name || null;
    releasePublishedAt = rData?.published_at || null;
    const assets: any[] = Array.isArray(rData?.assets) ? rData.assets : [];
    const apk = assets.find((a) => String(a?.name || "").endsWith(".apk"));
    if (apk) {
      apkUpdatedAt = apk.updated_at || null;
      apkSizeMb = typeof apk.size === "number" ? Number((apk.size / (1024 * 1024)).toFixed(1)) : null;
      apkDownloadUrl = apk.browser_download_url || null;
    }
  }

  let workflowStatus: string | null = null;
  let workflowConclusion: string | null = null;
  let workflowRunUrl: string | null = null;
  if (workflowRes.ok) {
    const wData: any = await workflowRes.json();
    const latestRun = Array.isArray(wData?.workflow_runs) ? wData.workflow_runs[0] : null;
    if (latestRun) {
      workflowStatus = latestRun.status || null;
      workflowConclusion = latestRun.conclusion || null;
      workflowRunUrl = latestRun.html_url || null;
    }
  }

  return {
    commitSha,
    commitMessage,
    commitAuthor,
    commitDate,
    pubspecVersion,
    pubspecBuildNumber,
    releaseTag,
    releasePublishedAt,
    apkUpdatedAt,
    apkSizeMb,
    apkDownloadUrl,
    workflowStatus,
    workflowConclusion,
    workflowRunUrl,
  };
}

async function activateAndBroadcastManifest(manifest: any) {
  const storage = getStorage();
  await storage.updateSystemConfig({ latestRelease: manifest });
  clearAppVersionCache();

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

  const users = await storage.getAllUsers();
  const targetUsers = users.filter((u) => ((u as any).fcmTokens || []).length > 0);
  const skippedCount = users.length - targetUsers.length;
  const sentCount = targetUsers.length;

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

  return {
    totalUsers: users.length,
    sentCount,
    skippedCount,
  };
}

/**
 * Admin Endpoint: GET /api/app/latest-build-info
 * Fetches latest commit title/time on main, mobile/pubspec.yaml version, APK release info, and CI build status.
 */
router.get("/latest-build-info", async (req, res) => {
  const adminPassword = req.headers["x-admin-password"];
  if (adminPassword !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: "Unauthorized access" });
  }

  try {
    const info = await fetchLatestGithubBuildInfo();
    res.json(info);
  } catch (err: any) {
    console.error("[APP VERSION] Failed to fetch latest build info:", err);
    res.status(500).json({ error: err?.message || "Failed to fetch latest build info" });
  }
});

/**
 * Admin Endpoint: POST /api/app/broadcast-latest
 * 1-Click broadcast of the latest GitHub build (reads pubspec.yaml + commit info + APK release URL automatically).
 */
router.post("/broadcast-latest", async (req, res) => {
  const adminPassword = req.headers["x-admin-password"];
  if (adminPassword !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: "Unauthorized access" });
  }

  try {
    const info = await fetchLatestGithubBuildInfo();
    if (!info.pubspecVersion || !info.pubspecBuildNumber) {
      return res.status(400).json({ error: "Could not read version from mobile/pubspec.yaml on GitHub" });
    }
    if (info.workflowStatus === "in_progress" || info.workflowStatus === "queued") {
      return res.status(409).json({
        error: "GitHub Actions is still building the latest APK. Please wait 1–2 minutes until it shows Ready.",
      });
    }

    const downloadUrl =
      info.apkDownloadUrl ||
      `https://github.com/${GITHUB_REPO}/releases/latest/download/AscensionProtocol-Flutter.apk`;

    const manifest = {
      version: info.pubspecVersion,
      buildNumber: info.pubspecBuildNumber,
      minSupportedVersion: "1.0.0",
      minSupportedBuildNumber: info.pubspecBuildNumber,
      downloadUrl,
      sha256: "",
      isMandatory: true,
      patchNotes: info.commitMessage ? [info.commitMessage] : [],
      commitSha: info.commitSha || undefined,
      commitMessage: info.commitMessage || undefined,
      commitDate: info.commitDate || undefined,
      broadcastedAt: new Date().toISOString(),
    };

    const stats = await activateAndBroadcastManifest(manifest);
    res.json({
      success: true,
      manifest,
      ...stats,
      message: `1-Click Broadcast Complete! v${manifest.version} (Build ${manifest.buildNumber}) is now mandatory for ALL ${stats.totalUsers} users. (FCM push sent to ${stats.sentCount} registered devices; ${stats.skippedCount} users will update on next app open).`,
    });
  } catch (err: any) {
    console.error("[APP VERSION] 1-Click broadcast failed:", err);
    res.status(500).json({ error: err?.message || "Failed to broadcast latest build" });
  }
});

export default router;
