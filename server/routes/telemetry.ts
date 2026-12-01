import { Router, type Request, type Response } from "express";
import { getStorage } from "../storage";
import { dispatchAnomalyToTelegram, sendTelegramMessage, getTelegramConfig } from "../services/telegram-alert";
import type { InsertSystemAnomaly } from "@shared/schema";

const router = Router();
const storage = getStorage();

// Middleware to verify admin access
function requireAdmin(req: Request, res: Response, next: () => void) {
  const user = (req as any).user;
  if (!user || (!user.isAdmin && user.role !== "admin" && user.role !== "MASTER_ADMIN")) {
    return res.status(403).json({ error: "Access denied. Master Admin credentials required." });
  }
  next();
}

/**
 * Public/Authenticated endpoint for Mobile App & Web Client
 * Ingests crashes, loading stalls, navigation freezes, API failures, and user reports.
 */
router.post("/anomaly", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const {
      anomalyType,
      severity = "WARNING",
      screen,
      message,
      details,
      userId,
      userHandle,
    } = req.body;

    if (!anomalyType || !message) {
      return res.status(400).json({ error: "anomalyType and message are required" });
    }

    const payload: InsertSystemAnomaly = {
      userId: user?.id || userId || null,
      userHandle: user?.handle || user?.username || userHandle || null,
      anomalyType: String(anomalyType).toUpperCase(),
      severity: String(severity).toUpperCase(),
      screen: screen ? String(screen) : null,
      message: String(message),
      details: typeof details === "object" ? details : null,
    };

    const anomaly = await storage.createSystemAnomaly(payload);

    // Asynchronously dispatch to Telegram in background (never block client response)
    dispatchAnomalyToTelegram(anomaly).catch((err) => {
      console.error("[TELEGRAM DISPATCH ERROR]", err);
    });

    return res.status(201).json({ success: true, anomalyId: anomaly.id });
  } catch (err: any) {
    console.error("[ANOMALY INGEST ERROR]", err);
    return res.status(500).json({ error: "Failed to process system anomaly" });
  }
});

/**
 * Admin: Get recent system anomalies
 */
router.get("/anomalies", requireAdmin, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const anomalies = await storage.getSystemAnomalies(limit);
    return res.json({ anomalies });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to fetch anomalies" });
  }
});

/**
 * Admin: Get Telegram Bot Config status
 */
router.get("/telegram-config", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const config = await getTelegramConfig();
    return res.json({
      enabled: config.enabled,
      hasBotToken: Boolean(config.botToken),
      botTokenMasked: config.botToken ? `${config.botToken.substring(0, 6)}...${config.botToken.slice(-4)}` : null,
      chatId: config.chatId || null,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * Admin: Save Telegram Bot Config
 */
router.post("/telegram-config", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { enabled, botToken, chatId } = req.body;
    const current = await storage.getSystemConfig();

    const updated = await storage.updateSystemConfig({
      telegramAlerts: {
        enabled: Boolean(enabled),
        botToken: botToken !== undefined ? botToken : current.telegramAlerts?.botToken,
        chatId: chatId !== undefined ? chatId : current.telegramAlerts?.chatId,
        alertTypes: current.telegramAlerts?.alertTypes || {
          crashes: true,
          stalls: true,
          deadTaps: true,
          apiFailures: true,
          userReports: true,
        },
      },
    });

    return res.json({ success: true, telegramAlerts: updated.telegramAlerts });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * Admin: Test send Telegram ping
 */
router.post("/test-telegram", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { botToken, chatId } = req.body;
    const testMessage = `*[ASCENSION PROTOCOL TELEMETRY TEST]*\n\nOperational link established. Your Telegram bot is active and ready to stream real-time hunter diagnostics, stalls, and anomaly reports.`;

    const result = await sendTelegramMessage(testMessage, { botToken, chatId });
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    return res.json({ success: true, message: "Test alert dispatched to Telegram successfully." });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * Session Flush for Mobile & Web clients
 * High-performance, ultra-low-overhead atomic daily time tracking
 */
router.post("/session-flush", async (req: Request, res: Response) => {
  try {
    let user = (req as any).user;

    // If req.user is not yet populated, attempt token resolution if Authorization header exists
    if (!user && req.headers.authorization?.startsWith("Bearer ")) {
      const token = req.headers.authorization.slice(7).trim();
      if (token.startsWith("local_jwt.")) {
        const { verifyLocalSessionToken } = await import("../middleware/auth");
        const verified = verifyLocalSessionToken(token);
        if (verified) {
          user = await storage.getUserByFirebaseUid(verified.uid);
        }
      } else if (process.env.ALLOW_TEST_AUTH === "true" && token.startsWith("test_token_")) {
        const uid = token.replace("test_token_", "");
        user = await storage.getUserByFirebaseUid(uid);
      }
    }

    const { seconds, localDate, focusSeconds, workoutSeconds, anonDeviceId, screenSeconds } = req.body;

    let userId = user?.id || req.body.userId;
    let isPreAuth = false;

    if (!userId) {
      if (typeof anonDeviceId === "string" && /^[a-zA-Z0-9_-]{6,64}$/.test(anonDeviceId)) {
        userId = anonDeviceId.startsWith("anon_") ? anonDeviceId : `anon_${anonDeviceId}`;
        isPreAuth = true;
      } else {
        return res.status(401).json({ error: "Authentication or valid anonDeviceId required to record session time" });
      }
    }

    const parsedSeconds = parseInt(seconds, 10);
    if (isNaN(parsedSeconds) || parsedSeconds <= 0 || parsedSeconds > 1800) {
      return res.status(400).json({ error: "seconds must be an integer between 1 and 1800" });
    }

    const parsedFocus = focusSeconds !== undefined ? parseInt(focusSeconds, 10) : 0;
    const parsedWorkout = workoutSeconds !== undefined ? parseInt(workoutSeconds, 10) : 0;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const targetDate = (typeof localDate === "string" && datePattern.test(localDate))
      ? localDate
      : new Date().toISOString().split("T")[0];

    const sanitizedScreens: Record<string, number> = {};
    if (screenSeconds && typeof screenSeconds === "object" && !Array.isArray(screenSeconds)) {
      for (const [rawKey, rawVal] of Object.entries(screenSeconds).slice(0, 30)) {
        const key = String(rawKey).trim().slice(0, 48);
        const val = parseInt(String(rawVal), 10);
        if (key && !isNaN(val) && val > 0 && val <= 1800) {
          sanitizedScreens[key] = val;
        }
      }
    }

    await storage.recordUserDailyTime(userId, targetDate, {
      activeSeconds: parsedSeconds,
      focusSeconds: Math.max(0, isNaN(parsedFocus) ? 0 : parsedFocus),
      workoutSeconds: Math.max(0, isNaN(parsedWorkout) ? 0 : parsedWorkout),
      screenSeconds: sanitizedScreens,
    }, isPreAuth);

    // Touch lastActive defensively for registered users
    if (!isPreAuth) {
      storage.updateUser(userId, { lastActive: new Date() }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      userId,
      isPreAuth,
      date: targetDate,
      addedSeconds: parsedSeconds,
    });
  } catch (err: any) {
    console.error("[SESSION FLUSH ERROR]", err);
    return res.status(500).json({ error: "Failed to record session time" });
  }
});

/**
 * Claim anonymous pre-auth time when user logs in or registers
 * Seamlessly migrates pre-auth onboarding/login time into their real hunter profile
 */
router.post("/claim-pre-auth", async (req: Request, res: Response) => {
  try {
    let user = (req as any).user;
    if (!user && req.headers.authorization?.startsWith("Bearer ")) {
      const token = req.headers.authorization.slice(7).trim();
      if (token.startsWith("local_jwt.")) {
        const { verifyLocalSessionToken } = await import("../middleware/auth");
        const verified = verifyLocalSessionToken(token);
        if (verified) {
          user = await storage.getUserByFirebaseUid(verified.uid);
        }
      } else if (process.env.ALLOW_TEST_AUTH === "true" && token.startsWith("test_token_")) {
        const uid = token.replace("test_token_", "");
        user = await storage.getUserByFirebaseUid(uid);
      }
    }

    const targetUserId = user?.id || req.body.userId;
    const { anonDeviceId } = req.body;

    if (!targetUserId || !anonDeviceId) {
      return res.status(400).json({ error: "targetUserId and anonDeviceId are required" });
    }

    const normalizedAnonId = String(anonDeviceId).startsWith("anon_") ? String(anonDeviceId) : `anon_${anonDeviceId}`;
    const claimedSeconds = await storage.claimPreAuthTime(normalizedAnonId, targetUserId);

    return res.json({
      success: true,
      targetUserId,
      claimedSeconds,
      message: `Transferred ${claimedSeconds} pre-auth seconds to user profile`,
    });
  } catch (err: any) {
    console.error("[CLAIM PRE-AUTH ERROR]", err);
    return res.status(500).json({ error: "Failed to claim pre-auth time" });
  }
});

/**
 * Get daily time stats for current user
 */
router.get("/daily-time", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const userId = user?.id || (req.query.userId as string);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const daily = await storage.getUserDailyTime(userId, date);
    return res.json({ daily: daily || { activeSeconds: 0, focusSeconds: 0, workoutSeconds: 0 } });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
