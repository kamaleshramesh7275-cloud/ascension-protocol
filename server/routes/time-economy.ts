import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { getStorage } from "../storage";
import type { UserTimeEconomyConfig } from "@shared/schema";

const router = Router();

export function computeHourlyRate(targetAnnualIncome: number, productiveHoursPerWeek = 40): number {
  const annualHours = Math.max(1, productiveHoursPerWeek) * 48; // 48 working weeks/yr
  return Math.max(1, Math.round(targetAnnualIncome / annualHours));
}

export function computeStreakMultiplier(streak: number): number {
  if (streak >= 30) return 2.0;
  if (streak >= 7) return 1.5;
  if (streak >= 3) return 1.25;
  return 1.0;
}

export function normalizeTimeConfig(raw?: UserTimeEconomyConfig | null): UserTimeEconomyConfig {
  const currency = raw?.currency === "USD" ? "USD" : "INR";
  const defaultIncome = currency === "USD" ? 100000 : 1200000;
  const targetAnnualIncome = Math.max(1000, Number(raw?.targetAnnualIncome) || defaultIncome);
  const productiveHoursPerWeek = Math.min(80, Math.max(10, Number(raw?.productiveHoursPerWeek) || 40));
  const dailyTargetHours = Math.min(12, Math.max(0.5, Number(raw?.dailyTargetHours) || 2));
  const hourlyRate = computeHourlyRate(targetAnnualIncome, productiveHoursPerWeek);
  const dailyCapitalTarget = Math.max(1, Math.round(hourlyRate * dailyTargetHours));

  return {
    currency,
    targetAnnualIncome,
    productiveHoursPerWeek,
    dailyTargetHours,
    hourlyRate,
    dailyCapitalTarget,
    profitableDayStreak: Math.max(0, Number(raw?.profitableDayStreak) || 0),
    bestProfitableStreak: Math.max(0, Number(raw?.bestProfitableStreak) || 0),
    lastClearedDate: raw?.lastClearedDate ?? null,
    birthDate: raw?.birthDate ?? null,
    leisureRatio: Math.min(1, Math.max(0.25, Number(raw?.leisureRatio) || 0.5)),
    distractionApps: Array.isArray(raw?.distractionApps) && raw!.distractionApps.length > 0
      ? raw!.distractionApps.slice(0, 3)
      : ["Instagram", "YouTube", "X"],
    configuredAt: raw?.configuredAt ?? null,
  };
}

function computeMementoMori(birthDate?: string | null) {
  const totalWeeks = 80 * 52; // 4,160 weeks
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return {
      configured: false,
      totalWeeks,
      livedWeeks: 0,
      remainingWeeks: totalWeeks,
      peakYouthRemainingWeeks: 15 * 52,
    };
  }
  const born = new Date(`${birthDate}T00:00:00Z`).getTime();
  const livedWeeks = Math.max(0, Math.min(totalWeeks, Math.floor((Date.now() - born) / (7 * 86400_000))));
  const remainingWeeks = Math.max(0, totalWeeks - livedWeeks);
  const peakYouthTotal = 35 * 52;
  const peakYouthRemainingWeeks = Math.max(0, peakYouthTotal - livedWeeks);
  return {
    configured: true,
    totalWeeks,
    livedWeeks,
    remainingWeeks,
    peakYouthRemainingWeeks,
  };
}

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

router.get("/summary", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const storage = getStorage();
    const freshUser = (await storage.getUser(user.id)) || user;
    const config = normalizeTimeConfig((freshUser as any).timeEconomyConfig);
    const date = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : todayYmd();

    const [todayExisting, history, workouts] = await Promise.all([
      storage.getDailyTimeInvoice(freshUser.id, date),
      storage.getDailyTimeInvoiceHistory(freshUser.id, 30),
      storage.getUserWorkoutSessions(freshUser.id, 10),
    ]);

    const multiplier = computeStreakMultiplier(config.profitableDayStreak);
    const workedOutToday = workouts.some((w: any) => new Date(w.startedAt).toISOString().slice(0, 10) === date);
    const breachesToday = todayExisting?.breachMinutes || 0;

    let effectiveTarget = config.dailyCapitalTarget;
    let systemReasoning = `Standard target active (${config.dailyTargetHours}h/day @ ${config.currency === "INR" ? "₹" : "$"}${config.hourlyRate}/hr).`;

    if (workedOutToday) {
      effectiveTarget = Math.round(config.dailyCapitalTarget * 0.75);
      systemReasoning = "Adjusted to Recovery Target (25% lighter) after today's physical training to protect your streak.";
    } else if (breachesToday >= 15) {
      effectiveTarget = Math.round(config.dailyCapitalTarget * 0.8);
      systemReasoning = "High friction detected today — target scaled to help you lock a realistic win before midnight.";
    } else if (config.profitableDayStreak >= 3) {
      systemReasoning = `${multiplier}x Compounding Multiplier active from your ${config.profitableDayStreak}-day Profitable Streak.`;
    }

    const invoice = todayExisting || {
      id: "preview",
      userId: freshUser.id,
      date,
      focusMinutes: 0,
      workoutMinutes: 0,
      breachMinutes: 0,
      distractionMinutes: 0,
      capitalEarned: 0,
      capitalLost: 0,
      netCapital: 0,
      dailyTarget: effectiveTarget,
      targetCleared: false,
      multiplierApplied: multiplier.toFixed(2),
      leisureMinutesEarned: 0,
      leisureMinutesSpent: 0,
      reclaimedViaSprint: false,
      distractionLogs: [],
      updatedAt: new Date(),
    };

    const leisureBalanceMinutes = Math.max(
      0,
      (invoice.leisureMinutesEarned || 0) - (invoice.leisureMinutesSpent || 0)
    );

    const remainingToTarget = Math.max(0, effectiveTarget - Math.max(0, invoice.netCapital || 0));
    const saveTheDayMinutes = remainingToTarget > 0
      ? Math.min(60, Math.max(15, Math.ceil((remainingToTarget / Math.max(1, config.hourlyRate)) * 60)))
      : 0;

    const totalAssetMins30d = history.reduce((s, h) => s + (h.focusMinutes || 0) + (h.workoutMinutes || 0), 0);
    const totalDebtMins30d = history.reduce((s, h) => s + (h.breachMinutes || 0) + (h.distractionMinutes || 0), 0);
    const totalCapitalMinted30d = history.reduce((s, h) => s + (h.capitalEarned || 0), 0);
    const assetRatioPct = totalAssetMins30d + totalDebtMins30d > 0
      ? Math.round((totalAssetMins30d / (totalAssetMins30d + totalDebtMins30d)) * 100)
      : 100;

    return res.json({
      config,
      multiplier,
      effectiveDailyTarget: effectiveTarget,
      systemReasoning,
      todayInvoice: invoice,
      leisureBalanceMinutes,
      saveTheDaySprint: {
        needed: remainingToTarget > 0,
        remainingCapital: remainingToTarget,
        suggestedMinutes: saveTheDayMinutes,
      },
      stats30d: {
        assetMinutes: totalAssetMins30d,
        debtMinutes: totalDebtMins30d,
        assetRatioPct,
        totalCapitalMinted: totalCapitalMinted30d,
        daysTracked: history.length,
      },
      mementoMori: computeMementoMori(config.birthDate),
      history: history.slice(0, 14),
    });
  } catch (err) {
    console.error("[TimeEconomy] summary error:", err);
    return res.status(500).json({ error: "Failed to load time economy summary" });
  }
});

router.patch("/config", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const storage = getStorage();
    const freshUser = (await storage.getUser(user.id)) || user;
    const current = normalizeTimeConfig((freshUser as any).timeEconomyConfig);

    const nextConfig = normalizeTimeConfig({
      ...current,
      currency: req.body?.currency ?? current.currency,
      targetAnnualIncome: req.body?.targetAnnualIncome ?? current.targetAnnualIncome,
      productiveHoursPerWeek: req.body?.productiveHoursPerWeek ?? current.productiveHoursPerWeek,
      dailyTargetHours: req.body?.dailyTargetHours ?? current.dailyTargetHours,
      birthDate: req.body?.birthDate !== undefined ? req.body.birthDate : current.birthDate,
      distractionApps: Array.isArray(req.body?.distractionApps)
        ? req.body.distractionApps.map((a: any) => String(a).trim()).filter(Boolean).slice(0, 3)
        : current.distractionApps,
      configuredAt: new Date().toISOString(),
    });

    await storage.updateUser(freshUser.id, {
      timeEconomyConfig: nextConfig,
    } as any);

    return res.json({ success: true, config: nextConfig });
  } catch (err) {
    console.error("[TimeEconomy] config update error:", err);
    return res.status(500).json({ error: "Failed to update time economy config" });
  }
});

router.post("/record", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const storage = getStorage();
    const freshUser = (await storage.getUser(user.id)) || user;
    const config = normalizeTimeConfig((freshUser as any).timeEconomyConfig);
    const date = typeof req.body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
      ? req.body.date
      : todayYmd();

    const focusMinutes = Math.max(0, Math.min(480, Math.round(Number(req.body?.focusMinutes) || 0)));
    const workoutMinutes = Math.max(0, Math.min(300, Math.round(Number(req.body?.workoutMinutes) || 0)));
    const breachMinutes = Math.max(0, Math.min(240, Math.round(Number(req.body?.breachMinutes) || 0)));
    const distractionMinutes = Math.max(0, Math.min(480, Math.round(Number(req.body?.distractionMinutes) || 0)));
    const distractionApp = typeof req.body?.distractionApp === "string" ? req.body.distractionApp.trim().slice(0, 32) : "";
    const reclaimedViaSprint = Boolean(req.body?.reclaimedViaSprint);

    const existing = await storage.getDailyTimeInvoice(freshUser.id, date);
    const multiplier = computeStreakMultiplier(config.profitableDayStreak);
    const perMinRate = config.hourlyRate / 60;

    const addedEarned = Math.round((focusMinutes + workoutMinutes) * perMinRate * multiplier);
    const addedLost = Math.round((breachMinutes + distractionMinutes) * perMinRate);

    let leisureAdded = Math.round(focusMinutes * config.leisureRatio);
    if (workoutMinutes >= 15) leisureAdded += 30;

    const newFocus = (existing?.focusMinutes || 0) + focusMinutes;
    const newWorkout = (existing?.workoutMinutes || 0) + workoutMinutes;
    const newBreach = (existing?.breachMinutes || 0) + breachMinutes;
    const newDistraction = (existing?.distractionMinutes || 0) + distractionMinutes;
    const newEarned = (existing?.capitalEarned || 0) + addedEarned;
    const newLost = (existing?.capitalLost || 0) + addedLost;
    const newNet = newEarned - newLost;

    const wasCleared = existing?.targetCleared || false;
    const dailyTarget = existing?.dailyTarget && existing.dailyTarget > 0
      ? existing.dailyTarget
      : config.dailyCapitalTarget;
    const nowCleared = wasCleared || newNet >= dailyTarget;

    // Bonus +30m Sovereign Leisure the moment Daily Target is cleared
    if (!wasCleared && nowCleared) {
      leisureAdded += 30;
      const nextStreak = config.lastClearedDate === date
        ? config.profitableDayStreak
        : config.profitableDayStreak + 1;
      await storage.updateUser(freshUser.id, {
        timeEconomyConfig: {
          ...config,
          profitableDayStreak: nextStreak,
          bestProfitableStreak: Math.max(config.bestProfitableStreak, nextStreak),
          lastClearedDate: date,
        },
      } as any);
    }

    const logs = Array.isArray(existing?.distractionLogs) ? [...existing.distractionLogs] : [];
    if (distractionMinutes > 0 && distractionApp) {
      logs.unshift({
        app: distractionApp,
        minutes: distractionMinutes,
        cost: Math.round(distractionMinutes * perMinRate),
        at: new Date().toISOString(),
      });
    }

    const updated = await storage.upsertDailyTimeInvoice({
      userId: freshUser.id,
      date,
      focusMinutes: newFocus,
      workoutMinutes: newWorkout,
      breachMinutes: newBreach,
      distractionMinutes: newDistraction,
      capitalEarned: newEarned,
      capitalLost: newLost,
      netCapital: newNet,
      dailyTarget,
      targetCleared: nowCleared,
      multiplierApplied: multiplier.toFixed(2),
      leisureMinutesEarned: (existing?.leisureMinutesEarned || 0) + leisureAdded,
      leisureMinutesSpent: existing?.leisureMinutesSpent || 0,
      reclaimedViaSprint: (existing?.reclaimedViaSprint || false) || reclaimedViaSprint,
      distractionLogs: logs.slice(0, 20),
    });

    return res.json({
      success: true,
      invoice: updated,
      newlyClearedTarget: !wasCleared && nowCleared,
      addedEarned,
      addedLost,
    });
  } catch (err) {
    console.error("[TimeEconomy] record error:", err);
    return res.status(500).json({ error: "Failed to record time capital" });
  }
});

router.post("/leisure/spend", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const storage = getStorage();
    const date = typeof req.body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
      ? req.body.date
      : todayYmd();
    const minutes = Math.max(1, Math.min(240, Math.round(Number(req.body?.minutes) || 0)));

    const existing = await storage.getDailyTimeInvoice(user.id, date);
    if (!existing) {
      return res.status(400).json({ error: "Earn Focus or Workout capital first to unlock Sovereign Leisure." });
    }

    const available = Math.max(0, (existing.leisureMinutesEarned || 0) - (existing.leisureMinutesSpent || 0));
    if (minutes > available) {
      return res.status(400).json({ error: `Only ${available}m of Sovereign Leisure available.` });
    }

    const updated = await storage.upsertDailyTimeInvoice({
      ...existing,
      leisureMinutesSpent: (existing.leisureMinutesSpent || 0) + minutes,
    });

    return res.json({
      success: true,
      invoice: updated,
      remainingLeisureMinutes: Math.max(0, updated.leisureMinutesEarned - updated.leisureMinutesSpent),
    });
  } catch (err) {
    console.error("[TimeEconomy] leisure spend error:", err);
    return res.status(500).json({ error: "Failed to spend leisure credits" });
  }
});

export default router;
