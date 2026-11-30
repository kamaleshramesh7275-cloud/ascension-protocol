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

export default router;
