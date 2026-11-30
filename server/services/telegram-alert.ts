import { getStorage } from "../storage";
import type { SystemAnomaly } from "@shared/schema";

const storage = getStorage();

// Simple in-memory rate-limiter to prevent Telegram spam if an app client loops
const recentAlertTimestamps = new Map<string, number>();
const RATE_LIMIT_COOLDOWN_MS = 10000; // 10s per unique issue signature

export interface TelegramConfig {
  botToken?: string;
  chatId?: string;
  enabled: boolean;
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  const envToken = process.env.TELEGRAM_BOT_TOKEN;
  const envChatId = process.env.TELEGRAM_CHAT_ID;

  try {
    const config = await storage.getSystemConfig();
    const telegramAlerts = config.telegramAlerts;

    return {
      botToken: telegramAlerts?.botToken || envToken,
      chatId: telegramAlerts?.chatId || envChatId,
      enabled: telegramAlerts?.enabled ?? Boolean(envToken && envChatId),
    };
  } catch {
    return {
      botToken: envToken,
      chatId: envChatId,
      enabled: Boolean(envToken && envChatId),
    };
  }
}

export async function sendTelegramMessage(
  text: string,
  configOverride?: Partial<TelegramConfig>
): Promise<{ success: boolean; error?: string }> {
  const config = await getTelegramConfig();
  const botToken = configOverride?.botToken || config.botToken;
  const chatId = configOverride?.chatId || config.chatId;

  if (!botToken || !chatId) {
    return { success: false, error: "Telegram botToken or chatId is not configured" };
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
        disable_web_page_preview: true,
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      return { success: false, error: data.description || `HTTP ${response.status}` };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to reach Telegram API" };
  }
}

export async function dispatchAnomalyToTelegram(anomaly: SystemAnomaly): Promise<boolean> {
  const config = await getTelegramConfig();
  if (!config.enabled) return false;

  // Rate-limiting check based on anomalyType + screen
  const issueKey = `${anomaly.anomalyType}:${anomaly.screen || "global"}:${anomaly.message.substring(0, 40)}`;
  const now = Date.now();
  const lastSent = recentAlertTimestamps.get(issueKey) || 0;
  if (now - lastSent < RATE_LIMIT_COOLDOWN_MS) {
    return false; // Suppress duplicate spam
  }
  recentAlertTimestamps.set(issueKey, now);

  const severityHeader =
    anomaly.severity === "CRITICAL"
      ? "[CRITICAL SYSTEM FAILURE]"
      : anomaly.severity === "WARNING"
      ? "[SYSTEM ANOMALY DETECTED]"
      : "[SYSTEM DIAGNOSTIC]";

  const hunter = anomaly.userHandle ? `@${anomaly.userHandle}` : anomaly.userId ? `ID: ${anomaly.userId}` : "Anonymous Hunter";
  const screen = anomaly.screen || "Unknown Screen";
  const details = (anomaly.details as any) || {};
  const device = details.deviceModel ? `${details.deviceModel} (Android ${details.androidVersion || "?"})` : "Mobile Client";
  const latency = details.latencyMs ? `\n*Latency:* ${details.latencyMs}ms` : "";
  const endpoint = details.apiEndpoint ? `\n*API Endpoint:* \`${details.apiEndpoint}\`` : "";
  const statusCode = details.statusCode ? ` (${details.statusCode})` : "";

  const text = `*${severityHeader}*
*Type:* ${anomaly.anomalyType}
*Hunter:* ${hunter}
*Screen:* \`${screen}\`
*Device:* ${device}${endpoint}${statusCode}${latency}

*Incident Report:*
${anomaly.message.replace(/[_*[\]()~`>#+-=|{}.!]/g, "\\$&")}`;

  const res = await sendTelegramMessage(text);
  if (!res.success) {
    console.warn(`[TELEGRAM ALERT] Failed to dispatch: ${res.error}`);
  }
  return res.success;
}
