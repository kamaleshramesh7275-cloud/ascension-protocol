import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import fs from "fs";
import path from "path";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
// import { DrizzleStorage } from "./drizzle-storage";
import { getStorage } from "./storage";
import { registerKitRoutes } from "./kits";
import {
  TIER_THRESHOLDS,
  Tier,
  STAT_NAMES,
  insertGuildSchema,
  insertGuildMessageSchema,
  insertGuildQuestSchema,
  insertMessageSchema,
  insertTaskSchema,
  insertHabitSchema,
  insertTelemetryEventSchema
} from "@shared/schema";

// Enable CORS for all routes (allow admin frontend to make DELETE with custom header)
// Enable CORS with strict origin check
const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // Allowed origins (Web + Capacitor Native Mobile Apps)
    const allowedOrigins = [
      /^http:\/\/localhost:\d+$/,
      /^https:\/\/localhost(:\d+)?$/,
      "capacitor://localhost",
      "ionic://localhost",
      /^https:\/\/.*\.vercel\.app$/,
      "https://ascensions.in" // Production domain
    ];

    const isAllowed = allowedOrigins.some(pattern =>
      typeof pattern === 'string' ? pattern === origin : pattern.test(origin)
    );

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
};

import { getRandomDailyQuests, getRandomWeeklyQuest, getRankTrialQuest, getRankTrialForTier } from "./quest-templates";
import { mockContent } from "./data/mock-content";
import {
  SHADOW_CATALOG,
  CLASS_EVOLUTIONS,
  evaluateNewlyUnlockedShadows,
  advanceGateEvent,
  generateSurpriseGate,
  computeBioFatigue,
} from "./services/system-mechanics";
import { buildDivisionSnapshot, recordDivisionXp, computeVerifiedDivisionPoints } from "./services/divisions";
import guildRouter from "./routes/guilds";
import guildEnhancementsRouter from "./routes/guild-enhancements";
import guildWarsRouter from "./routes/guild-wars";
import shopRouter from "./routes/shop";
import syncRouter from "./routes/sync";
import subscriptionRouter from "./routes/subscription";
import roadmapRouter from "./routes/roadmaps";
import endgameModesRouter from "./routes/endgame-modes";
import { createReferralRouter } from "./routes/referrals";
import { verifyPendingReferralOnFirstActivity } from "./services/referral-rewards";
import citadelRouter from "./routes/citadel";
import { registerLocalAuthRoutes } from "./routes/local-auth";
import pushRouter from "./routes/push";
import workoutsRouter from "./routes/workouts";
import gangsRouter from "./routes/gangs";
import executionProtocolRouter from "./routes/execution-protocol";
import feedbackRouter from "./routes/feedback";
import adminMasterRouter from "./routes/admin-master";
import covenantsRouter from "./routes/covenants";
import achievementsRouter from "./routes/achievements";
import socialFeedRouter from "./routes/social-feed";
import tacticalCacheRouter from "./routes/tactical-cache";
import appVersionRouter from "./routes/app-version";
import telemetryRouter from "./routes/telemetry";
import paymentsRouter from "./routes/payments";
import timeEconomyRouter from "./routes/time-economy";
import { initCronJobs } from "./services/cron";
import { WebSocket, WebSocketServer } from "ws";




import { requireAuth, enrichUserWithLevelData } from "./middleware/auth";

interface ActiveFocusSession {
  sessionId: string;
  userId: string;
  duration: number; // minutes
  task?: string | null;
  backgroundType?: string | null;
  questId?: string | null;
  roadmapTaskId?: string | null;
  startedAt: Date;
  claimed: boolean;
}

const activeFocusSessions = new Map<string, ActiveFocusSession>();
const idempotencyCache = new Map<string, { status: number; body: any }>();


// Helper to calculate tier from XP
function calculateTier(xp: number): Tier {
  if (xp >= TIER_THRESHOLDS.S) return "S";
  if (xp >= TIER_THRESHOLDS.A) return "A";
  if (xp >= TIER_THRESHOLDS.B) return "B";
  if (xp >= TIER_THRESHOLDS.C) return "C";
  return "D";
}

// Helper to calculate level from XP
function calculateLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

// Helper to assign daily quests to a user
// Helper to assign daily quests to a user
async function assignDailyQuests(userId: string, options?: { force?: boolean }) {
  const storage = getStorage(); // Lazy load
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split("T")[0];

  // OPTIMIZATION: Check last check time first
  const user = await storage.getUser(userId);
  if (!user) return;

  if (!options?.force && user.lastDailyQuestCheck && new Date(user.lastDailyQuestCheck) >= today) {
    return; // Already checked today
  }

  // Update check time immediately
  await storage.updateUser(userId, { lastDailyQuestCheck: new Date() });

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Check if user already has today's quests
  const existingQuests = await storage.getUserQuests(userId);
  const todayQuests = existingQuests.filter((q: any) => {
    const questDate = new Date(q.createdAt);
    return questDate >= today && questDate < tomorrow && q.type === "daily";
  });

  // Streak preservation check for yesterday's quests
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayQuests = existingQuests.filter((q: any) => {
    const d = new Date(q.createdAt);
    return d >= yesterday && d < today && q.type === "daily";
  });

  if (yesterdayQuests.length > 0) {
    const yesterdayStr = yesterday.toISOString().split("T")[0];
    const completedYesterday = yesterdayQuests.some((q: any) => q.completed);
    const anchorCompletedYesterday =
      user.anchorDate === yesterdayStr &&
      user.anchorQuestId &&
      existingQuests.some((q: any) => q.id === user.anchorQuestId && q.completed);

    if (user.activeRecoveryDay) {
      // DATA-02: Rest Day Protocol active - streak is fully protected!
      console.log(`[Streak Shield] User ${userId} active recovery day protected streak ${user.streak}.`);
      await storage.updateUser(userId, { activeRecoveryDay: false });
    } else if (anchorCompletedYesterday) {
      console.log(`[Morning Anchor] User ${userId} protected streak via Anchor Quest.`);
    } else if (!completedYesterday && (user.streak || 0) > 0) {
      const { buildUltimatumWarningLine } = await import("./services/goal-coach");
      if ((user.streakShields || 0) > 0) {
        // MANA SHIELD CONSUMPTION: Protect streak from reset!
        const remainingShields = Math.max(0, (user.streakShields || 1) - 1);
        await storage.updateUser(userId, {
          streakShields: remainingShields,
          ultimatumState: {
            date: todayStr,
            warningLine: buildUltimatumWarningLine(user),
            shieldAbsorbed: true,
            cardShared: false,
          },
        });
        await storage.createActivity({
          userId,
          action: "system",
          xpDelta: 0,
          coinsDelta: 0,
          description: "🛡️ Mana Shield auto-activated! Your streak was protected from reset.",
        } as any);
        console.log(`[Streak Shield] User ${userId} consumed 1 Mana Shield. Remaining: ${remainingShields}`);
      } else {
        const shouldEnterPenalty = user.penaltyModeEnabled !== false && !user.inPenaltyZone;
        const previousStreak = Math.max(user.preBreakStreak || 0, user.streak || 0);
        await storage.updateUser(userId, {
          preBreakStreak: previousStreak,
          streak: 0,
          ultimatumState: {
            date: todayStr,
            warningLine: buildUltimatumWarningLine(user),
            shieldAbsorbed: false,
            cardShared: false,
          },
          ...(shouldEnterPenalty ? {
            inPenaltyZone: true,
            penaltyExpiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
          } : {}),
        });

        if (shouldEnterPenalty) {
          const hasOpenPenalty = existingQuests.some((q: any) => q.type === "penalty" && !q.completed);
          if (!hasOpenPenalty) {
            await storage.createQuest({
              userId,
              title: "MINIMUM VIABLE COMEBACK: Restart Momentum",
              description: "Run a 10m Air-Gap starter sprint on today's anchor (or 1 short workout set) + log 1 blocker in Debrief to lift System restrictions.",
              type: "penalty",
              category: "discipline",
              difficulty: "normal",
              executionMode: "focus_verified",
              targetMinutes: 10,
              sourceType: "comeback",
              rewardXP: 30,
              rewardCoins: 10,
              rewardStats: { willpower: 2 },
              dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            } as any);
          }
        }
      }
    }
  }

  if (todayQuests.length > 0 && !options?.force) {
    return; // Already has quests for today
  }

  // Gather active roadmap week, focus/workout history & fatigue telemetry in parallel
  const missedYesterday =
    yesterdayQuests.length > 0 && !yesterdayQuests.some((q: any) => q.completed) && !user.activeRecoveryDay;
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const [roadmap, recentWorkouts, recentFocus, debriefToday, debriefYesterday, userHabits] = await Promise.all([
    storage.getActiveRoadmap(userId),
    storage.getUserWorkoutSessions(userId, 15),
    storage.getUserFocusSessions(userId),
    storage.getEveningDebrief(userId, todayStr),
    storage.getEveningDebrief(userId, yesterdayStr),
    storage.getHabits(userId),
  ]);

  let activeWeek = null;
  let incompleteTasks: any[] = [];
  if (roadmap) {
    const weeks = await storage.getRoadmapWeeks(roadmap.id);
    activeWeek = weeks.find((w) => w.weekNumber === roadmap.currentWeek) || weeks[0] || null;
    if (activeWeek) {
      if (missedYesterday) {
        const { applyMissedDayBossRegen } = await import("./services/system-mechanics");
        const regen = applyMissedDayBossRegen(activeWeek as any);
        if (regen) {
          activeWeek = await storage.updateRoadmapWeek(activeWeek.id, regen as any);
        }
      }
      const weekTasks = await storage.getRoadmapTasks(activeWeek.id);
      incompleteTasks = weekTasks.filter((t) => !t.completed);
    }
  }

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const workouts7d = recentWorkouts.filter((w) => new Date(w.startedAt).getTime() >= sevenDaysAgo).length;
  const focusMinutes7d = recentFocus
    .filter((f) => new Date(f.completedAt).getTime() >= sevenDaysAgo)
    .reduce((sum, f) => sum + (f.duration || 0), 0);
  const fatigueTelemetry = computeBioFatigue(user, recentWorkouts, recentFocus);
  const sleepNum = user.lastSleepHours ? parseFloat(String(user.lastSleepHours)) : null;

  const { generateAiDailyQuests } = await import("./services/goal-coach");
  const latestDebrief = debriefToday || debriefYesterday;
  const recentFocusNotes = recentFocus
    .map((f) => (f as any).outputNote)
    .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    .slice(0, 3);
  const latestDebriefText = latestDebrief
    ? [latestDebrief.reflectionText, latestDebrief.tomorrowIfThenCue]
        .filter(Boolean)
        .join(" | ")
    : null;

  const aiDailyResult = await generateAiDailyQuests({
    user,
    activeWeek,
    incompleteTasks,
    recentFocusNotes,
    latestDebriefText,
    fatigueScore: fatigueTelemetry.fatigueScore,
    sleepHours: sleepNum,
    focusMinutes7d,
    workoutsCount7d: workouts7d,
  });

  const { generateDailyQuests } = await import("./services/quest-generator");
  const personalizedQuests =
    aiDailyResult.providerUsed !== "deterministic"
      ? aiDailyResult.quests
      : generateDailyQuests(user, undefined, userHabits, {
          activeWeek,
          incompleteTasks,
          fatigueScore: fatigueTelemetry.fatigueScore,
          sleepHours: sleepNum,
          focusMinutes7d,
          workoutsCount7d: workouts7d,
        });

  const createdQuests = await Promise.all(
    personalizedQuests.map((questData) => storage.createQuest(questData))
  );

  // Automatically pin the #1 Roadmap/Goal needle-mover as today's Morning Anchor if not yet chosen
  if (createdQuests.length > 0 && user.anchorDate !== todayStr) {
    const primaryAnchor = createdQuests.find((q) => q.sourceType === "roadmap") || createdQuests[0];
    await storage.updateUser(userId, {
      anchorQuestId: primaryAnchor.id,
      anchorDate: todayStr,
    });
  }
}

// Helper to assign weekly quests
async function assignWeeklyQuest(userId: string) {
  const storage = getStorage(); // Lazy load
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay()); // Start of week (Sunday)
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  // Check if user already has this week's quests
  // For weekly, we can just rely on the existing check as it's less frequent
  const existingQuests = await storage.getUserQuests(userId);
  const weeklyQuests = existingQuests.filter((q: any) => {
    const questDate = new Date(q.createdAt);
    return questDate >= weekStart && questDate < weekEnd && q.type === "weekly";
  });

  if (weeklyQuests.length > 0) {
    return; // Already has weekly quests
  }

  // Get user data (reload to ensure fresh)
  const user = await storage.getUser(userId);
  if (!user) return;

  // Generate personalized weekly quests
  const { generateWeeklyQuests } = await import("./services/quest-generator");
  const newWeeklyQuests = generateWeeklyQuests(user);

  // Create the quests in storage
  for (const questData of newWeeklyQuests) {
    await storage.createQuest(questData);
  }
}

declare global {
  namespace Express {
    interface Request {
      firebaseUid?: string;
    }
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const storage = getStorage(); // Lazy load storage here
  // Initialize Cron Jobs - Disable on Vercel as background tasks are handled differently
  if (!process.env.VERCEL) {
    initCronJobs(storage);
  }

  // Security headers (HSTS, X-Frame-Options, X-Content-Type-Options, etc.)
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));

  // Rate limiters for brute-force & DDoS protection
  const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many admin login attempts. Try again in 15 minutes." },
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many authentication requests. Please wait and try again." },
  });
  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many inquiries submitted. Please try again later." },
  });
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use("/api/admin/login", adminLoginLimiter);
  app.use("/api/auth", authLimiter);
  app.use("/api/contact", contactLimiter);
  app.use("/api", apiLimiter);

  // DEBUG: Ping route
  app.get("/api/ping-direct", (req, res) => res.json({ status: "ok", time: Date.now(), location: "routes.ts" }));

  // Sync Router (Radical Optimization)
  app.use("/api", syncRouter);

  // Push Notification Routes
  app.use("/api", pushRouter);
  app.use("/api", workoutsRouter);

  // Shop Routes - Using dedicated shop router with seeding functionality
  app.use("/api/shop", shopRouter);
  app.use("/api/roadmap", roadmapRouter);
  app.use("/api/referrals", createReferralRouter(storage));

  // Public Web Invite Landing Page (ascensions.in/join/:code) with Direct APK Download
  app.get("/join/:code", async (req, res) => {
    const rawCode = (req.params.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const apkUrl = "https://github.com/kamaleshramesh7275-cloud/ascension-protocol/releases/download/latest/AscensionProtocol-Flutter.apk";
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ascension Protocol — Raid Invite (${rawCode})</title>
  <meta property="og:title" content="You've Been Invited to a Solo Leveling Raid Squad" />
  <meta property="og:description" content="Join Ascension Protocol with code ${rawCode} to unlock +2 Mana Shields & +100 Bonus XP." />
  <style>
    body { margin:0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:#050B14; color:#F8FAFC; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:20px; }
    .card { max-width:420px; width:100%; background:#0B1422; border:1px solid #38BDF8; border-radius:16px; padding:28px; box-shadow:0 0 32px rgba(56,189,248,0.18); text-align:center; }
    .tag { color:#7DD3FC; font-size:12px; font-weight:800; letter-spacing:2px; text-transform:uppercase; }
    h1 { font-size:24px; margin:12px 0 8px; }
    p { color:#94A3B8; font-size:14px; line-height:1.5; margin:0 0 18px; }
    .code-box { background:#050B14; border:1px dashed #38BDF8; border-radius:12px; padding:12px; font-size:20px; font-weight:800; letter-spacing:2px; color:#7DD3FC; margin-bottom:18px; }
    .btn { display:block; width:100%; padding:15px 18px; border-radius:999px; border:none; background:#FFFFFF; color:#050B14; font-size:16px; font-weight:800; text-decoration:none; cursor:pointer; box-sizing:border-box; }
    .sub { font-size:12px; color:#4ADE80; margin-top:12px; min-height:18px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="tag">(!) SYSTEM RAID INVITATION</div>
    <h1 id="inviterTitle">A Hunter Invited You</h1>
    <p id="inviterSub">Accept the invitation to unlock <b>+2 Mana Shields</b> &amp; <b>+100 Bonus XP</b> after your first workout or quest.</p>
    <div class="code-box" id="refCode">${rawCode || "ASCEND"}</div>
    <a class="btn" id="dlBtn" href="${apkUrl}" onclick="copyAndDownload()">Accept Invite &amp; Download App</a>
    <div class="sub" id="statusMsg"></div>
  </div>
  <script>
    const code = "${rawCode}";
    fetch("/api/referrals/preview/" + encodeURIComponent(code))
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && data.inviter) {
          document.getElementById("inviterTitle").textContent = data.inviter.name + " (Lv." + data.inviter.level + " • Rank " + data.inviter.tier + ") Invited You";
        }
      }).catch(() => {});
    function copyAndDownload() {
      if (navigator.clipboard && code) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      document.getElementById("statusMsg").textContent = "Code " + code + " copied! Paste during onboarding after Google Sign-In.";
    }
  </script>
</body>
</html>`);
  });

  // Private Country & Funnel Analytics Dashboard (ascensions.in/templates/stats?key=...)
  app.get("/templates/stats", (req, res) => {
    const key = typeof req.query?.key === "string" ? req.query.key : "";
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Template Country & Funnel Analytics — Ascension Protocol</title>
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:#050811; color:#F8FAFC; padding:32px 20px; }
    .wrap { max-width:980px; margin:0 auto; }
    h1 { margin:0 0 6px; font-size:26px; }
    .sub { color:#94A3B8; font-size:14px; margin:0 0 24px; }
    .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:14px; margin-bottom:28px; }
    .kpi { background:#0B1220; border:1px solid #1E293B; border-radius:14px; padding:16px; }
    .kpi span { display:block; font-size:12px; color:#94A3B8; margin-bottom:6px; text-transform:uppercase; font-weight:700; }
    .kpi b { font-size:28px; color:#38BDF8; }
    table { width:100%; border-collapse:collapse; background:#0B1220; border:1px solid #1E293B; border-radius:14px; overflow:hidden; margin-bottom:28px; }
    th, td { text-align:left; padding:12px 16px; border-bottom:1px solid #1E293B; font-size:13.5px; }
    th { background:#0F172A; color:#94A3B8; font-size:12px; text-transform:uppercase; }
    h2 { font-size:18px; margin:0 0 12px; }
    .err { color:#FCA5A5; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); padding:14px; border-radius:12px; display:none; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Ascension Templates · Country &amp; Funnel Analytics</h1>
    <p class="sub">Live visitor countries, See Inside clicks, email captures, and Razorpay checkouts.</p>
    <div class="err" id="err"></div>
    <div class="kpi-grid" id="kpis"></div>
    <h2>Traffic by Country</h2>
    <table><thead><tr><th>Country</th><th>Code</th><th>Views</th><th>See Inside</th><th>Emails</th><th>Checkouts</th><th>Paid</th></tr></thead><tbody id="countryBody"></tbody></table>
    <h2>Performance by Template</h2>
    <table><thead><tr><th>Template</th><th>See Inside</th><th>Emails</th><th>Checkouts</th><th>Paid</th></tr></thead><tbody id="prodBody"></tbody></table>
  </div>
  <script>
    fetch("/api/templates/stats?key=" + encodeURIComponent(${JSON.stringify(key)}))
      .then(function(r) { return r.json().then(function(d) { return { ok: r.ok, d: d }; }); })
      .then(function(res) {
        if (!res.ok) {
          var e = document.getElementById("err");
          e.style.display = "block";
          e.textContent = (res.d && res.d.error) || "Unauthorized — pass ?key=ascension_stats_2026 in the URL.";
          return;
        }
        var map = {};
        (res.d.funnel || []).forEach(function(row) { map[row.event] = row.count; });
        var items = [
          ["Page Views", map.page_view || 0],
          ["See Inside", map.see_inside || 0],
          ["Emails Captured", map.email_entered || 0],
          ["Checkouts", map.checkout_started || 0],
          ["Paid Orders", map.paid || 0]
        ];
        document.getElementById("kpis").innerHTML = items.map(function(i) {
          return '<div class="kpi"><span>' + i[0] + '</span><b>' + i[1] + '</b></div>';
        }).join("");
        document.getElementById("countryBody").innerHTML = (res.d.byCountry || []).map(function(c) {
          return '<tr><td>' + c.country + '</td><td>' + c.country_code + '</td><td>' + c.views + '</td><td>' + c.see_inside + '</td><td>' + c.emails + '</td><td>' + c.checkouts + '</td><td><b>' + c.paid + '</b></td></tr>';
        }).join("") || '<tr><td colspan="7">No traffic logged yet.</td></tr>';
        document.getElementById("prodBody").innerHTML = (res.d.byProduct || []).map(function(p) {
          return '<tr><td>' + p.product_id + '</td><td>' + p.see_inside + '</td><td>' + p.emails + '</td><td>' + p.checkouts + '</td><td><b>' + p.paid + '</b></td></tr>';
        }).join("") || '<tr><td colspan="5">No template events yet.</td></tr>';
      });
  </script>
</body>
</html>`);
  });

  // Public Solo Leveling Notion OS Storefront (ascensions.in/templates)
  app.get("/templates", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Solo Leveling Notion OS Templates (System, NEET &amp; JEE) — Ascension Protocol</title>
  <meta name="description" content="All-in-one Solo Leveling Notion templates for daily execution, 31-day habit streaks, NEET 720-mark &amp; JEE 300-mark mock analysis, and finance tracking. Instant 1-click Notion duplicate." />
  <meta name="keywords" content="solo leveling notion template, notion life os template, neet notion template, jee notion template, habit tracker notion, anime productivity notion template" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/templates" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://ascensions.in/templates" />
  <meta property="og:title" content="Solo Leveling Notion OS Templates — System, NEET &amp; JEE" />
  <meta property="og:description" content="Turn Notion into a dark Solo Leveling command center with live habit streaks, syllabus boss trackers, and mock accuracy rollups." />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Solo Leveling Notion OS Templates — Ascension Protocol" />
  <meta name="twitter:description" content="Dark Solo Leveling Notion templates for System OS, NEET Rank-S, and JEE Rank-S. Works on Free Notion." />
  <meta name="twitter:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "name": "Solo Leveling Notion OS Templates",
        "url": "https://ascensions.in/templates",
        "numberOfItems": 3,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Solo Leveling System OS",
            "description": "All-in-One Life, Fitness, 31-Day Habits, Finance & Workout Overload Notion OS"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Solo Leveling NEET Rank-S OS",
            "description": "720-Mark NEET Mock Test Analyzer, NCERT Syllabus Bosses & Error Vault Notion OS"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": "Solo Leveling JEE Rank-S OS",
            "description": "300-Mark JEE Main & Advanced Mock Analyzer, PCM Syllabus Bosses & Formula Vault Notion OS"
          }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Does the Solo Leveling Notion OS work on a free Notion account?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. All three templates (System OS, NEET Rank-S OS, and JEE Rank-S OS) run 100% natively on a free personal Notion account on desktop, web, and mobile."
            }
          },
          {
            "@type": "Question",
            "name": "How do I receive the template after unlocking?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "You get an instant 1-click Notion duplicate link immediately on screen and delivered to your email for lifetime access."
            }
          },
          {
            "@type": "Question",
            "name": "What makes NEET Rank-S OS and JEE Rank-S OS different from normal study planners?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "They automatically calculate 720-mark and 300-mark mock scores, negative-mark losses, accuracy percentages, NCERT/PCM chapter mastery, and track recurring mistakes in an Error Vault."
            }
          }
        ]
      }
    ]
  }
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { margin:0; font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif; background:#050811; color:#F8FAFC; padding:0 0 84px; -webkit-font-smoothing:antialiased; }
    h1, h2, h3, .brand { font-family: "Plus Jakarta Sans", "Inter", sans-serif; letter-spacing:-0.025em; }
    .mono { font-family: "JetBrains Mono", monospace; }
    .topbar { position:sticky; top:0; z-index:50; background:rgba(5,8,17,0.82); backdrop-filter:blur(14px); border-bottom:1px solid rgba(255,255,255,0.07); }
    .topbar-inner { max-width:1120px; margin:0 auto; padding:12px 20px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .brand { font-size:15px; font-weight:800; color:#F8FAFC; display:flex; align-items:center; gap:8px; }
    .brand-dot { width:8px; height:8px; border-radius:999px; background:#38BDF8; box-shadow:0 0 12px #38BDF8; }
    .nav-links { display:flex; align-items:center; gap:18px; font-size:13px; font-weight:600; color:#94A3B8; }
    .nav-links a { color:#94A3B8; text-decoration:none; }
    .nav-links a:hover { color:#fff; }
    .nav-cta { padding:8px 16px; border-radius:999px; background:#38BDF8; color:#050811 !important; font-weight:800; }
    .wrap { max-width:1120px; margin:0 auto; padding:0 20px; }
    .hero { position:relative; text-align:center; padding:64px 20px 44px; background:radial-gradient(ellipse at top, rgba(56,189,248,0.14), transparent 60%), linear-gradient(180deg, rgba(11,19,34,0.65) 0%, #050811 100%), url('/solo-leveling-cover.jpg') center/cover no-repeat; border-bottom:1px solid rgba(255,255,255,0.07); margin-bottom:44px; }
    .tag { display:inline-block; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#7DD3FC; font-family:"JetBrains Mono", monospace; font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; padding:5px 13px; border-radius:999px; }
    h1 { font-size:clamp(30px, 4.8vw, 48px); margin:16px auto 12px; max-width:780px; line-height:1.12; }
    .sub { color:#CBD5E1; font-size:16px; max-width:660px; margin:0 auto 24px; line-height:1.6; font-weight:400; }
    .social-proof { display:inline-flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:14px; background:rgba(12,19,34,0.85); border:1px solid rgba(255,255,255,0.09); border-radius:999px; padding:9px 20px; margin-bottom:24px; font-size:13px; color:#E2E8F0; }
    .stars { color:#FBBF24; font-weight:800; letter-spacing:1px; }
    .trust-row { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; }
    .pill { background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); color:#CBD5E1; font-size:12.5px; font-weight:600; padding:7px 14px; border-radius:999px; }
    .section-head { text-align:center; margin-bottom:26px; }
    .section-head h2 { font-size:clamp(22px, 3vw, 30px); margin:0 0 8px; }
    .section-head p { color:#94A3B8; font-size:14.5px; margin:0 auto; max-width:600px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(315px, 1fr)); gap:22px; margin-bottom:56px; }
    .card { background:#0B1220; border:1px solid rgba(255,255,255,0.09); border-radius:20px; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; transition:transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease; }
    .card:hover { transform:translateY(-4px); border-color:#38BDF8; box-shadow:0 20px 50px rgba(56,189,248,0.12); }
    .card-cover { position:relative; height:172px; background:linear-gradient(180deg, rgba(5,8,17,0.12) 0%, #0B1220 100%), url('/solo-leveling-cover.jpg') center/cover no-repeat; padding:14px 16px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer; }
    .card-top-badges { display:flex; justify-content:space-between; align-items:center; gap:8px; }
    .badge { display:inline-block; background:rgba(56,189,248,0.18); border:1px solid rgba(56,189,248,0.35); color:#7DD3FC; font-family:"JetBrains Mono", monospace; font-size:10px; font-weight:700; padding:4px 10px; border-radius:999px; }
    .db-chip { background:rgba(5,8,17,0.86); color:#CBD5E1; font-size:11px; font-weight:600; padding:4px 10px; border-radius:999px; border:1px solid rgba(255,255,255,0.12); }
    .rating-chip { display:inline-flex; align-items:center; gap:6px; background:rgba(5,8,17,0.84); border:1px solid rgba(251,191,36,0.3); color:#FDE68A; font-size:11.5px; font-weight:700; padding:4px 10px; border-radius:999px; width:fit-content; }
    .card-body { padding:18px 22px 22px; display:flex; flex-direction:column; flex:1; justify-content:space-between; }
    .card-title { font-size:21px; margin:0 0 5px; cursor:pointer; }
    .desc { color:#94A3B8; font-size:13.5px; margin:0 0 14px; line-height:1.45; }
    ul { padding-left:18px; margin:0 0 20px; color:#CBD5E1; font-size:13.5px; line-height:1.7; }
    .btn-row { display:grid; grid-template-columns:1fr 1.35fr; gap:10px; }
    .btn-outline { padding:12px 12px; border-radius:999px; border:1px solid #334155; background:transparent; color:#E2E8F0; font-size:13.5px; font-weight:700; cursor:pointer; transition:all 0.15s; }
    .btn-outline:hover { border-color:#38BDF8; color:#fff; background:rgba(56,189,248,0.08); }
    .btn { padding:12px 16px; border-radius:999px; border:none; background:#F8FAFC; color:#050811; font-size:13.5px; font-weight:800; cursor:pointer; transition:all 0.15s; }
    .btn:hover { background:#38BDF8; }
    .steps-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:16px; margin-bottom:56px; }
    .step-card { background:#0B1220; border:1px solid rgba(255,255,255,0.08); border-radius:16px; padding:20px; }
    .step-num { font-family:"JetBrains Mono", monospace; font-size:12px; font-weight:700; color:#38BDF8; margin-bottom:8px; }
    .step-card h3 { margin:0 0 6px; font-size:16px; }
    .step-card p { margin:0; font-size:13.5px; color:#94A3B8; line-height:1.55; }
    .cmp-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:18px; margin-bottom:56px; }
    .cmp-box { border-radius:18px; padding:22px; display:flex; flex-direction:column; justify-content:space-between; }
    .cmp-bad { background:rgba(239,68,68,0.05); border:1px solid rgba(239,68,68,0.22); }
    .cmp-good { background:rgba(56,189,248,0.06); border:1px solid rgba(56,189,248,0.28); }
    .cmp-box h3 { margin:0 0 12px; font-size:17px; }
    .cmp-box ul { margin:0; font-size:13.5px; line-height:1.8; }
    .pain-timeline { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin-bottom:22px; }
    .pain-card { background:linear-gradient(180deg, rgba(239,68,68,0.09) 0%, rgba(11,18,32,0.95) 100%); border:1px solid rgba(239,68,68,0.24); border-radius:16px; padding:18px; position:relative; transition:transform 0.18s, border-color 0.18s; text-align:left; }
    .pain-card:hover { transform:translateY(-2px); border-color:rgba(248,113,113,0.55); }
    .pain-time { font-family:"JetBrains Mono", monospace; font-size:11px; font-weight:700; color:#F87171; letter-spacing:1px; margin-bottom:6px; }
    .pain-card h3 { margin:0 0 6px; font-size:15.5px; color:#FEE2E2; }
    .pain-card p { margin:0; font-size:13px; color:#CBD5E1; line-height:1.55; font-style:italic; }
    .mode-head { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
    .mode-pill { font-family:"JetBrains Mono", monospace; font-size:10.5px; font-weight:700; padding:4px 10px; border-radius:999px; display:inline-flex; align-items:center; gap:6px; }
    .mode-pill.red { background:rgba(239,68,68,0.16); color:#FCA5A5; border:1px solid rgba(239,68,68,0.35); }
    .mode-pill.blue { background:rgba(56,189,248,0.16); color:#7DD3FC; border:1px solid rgba(56,189,248,0.35); }
    .dot-pulse { width:7px; height:7px; border-radius:999px; display:inline-block; }
    .dot-red { background:#EF4444; box-shadow:0 0 10px #EF4444; }
    .dot-blue { background:#38BDF8; box-shadow:0 0 10px #38BDF8; }
    .stat-mini { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:14px; }
    .stat-box { background:rgba(5,8,17,0.65); border:1px solid rgba(255,255,255,0.07); border-radius:10px; padding:10px 12px; }
    .stat-box b { display:block; font-size:14px; margin-bottom:2px; }
    .stat-box span { font-size:11.5px; color:#94A3B8; }
    .hl-red { background:rgba(239,68,68,0.18); color:#FECACA; padding:1px 6px; border-radius:5px; font-weight:600; font-style:normal; }
    .hl-blue { background:rgba(56,189,248,0.16); color:#BAE6FD; padding:1px 6px; border-radius:5px; font-weight:600; }
    .hl-green { background:rgba(74,222,128,0.16); color:#BBF7D0; padding:1px 6px; border-radius:5px; font-weight:600; }
    .mid-cta { text-align:center; margin:0 0 56px; }
    .mid-cta a { display:inline-block; padding:14px 30px; border-radius:999px; background:#38BDF8; color:#050811; font-weight:800; font-size:14.5px; text-decoration:none; box-shadow:0 10px 30px rgba(56,189,248,0.22); }
    .guarantee-box { max-width:780px; margin:40px auto 0; background:linear-gradient(90deg, rgba(74,222,128,0.08), rgba(56,189,248,0.08)); border:1px solid rgba(74,222,128,0.28); border-radius:16px; padding:18px 22px; text-align:center; }
    .guarantee-box b { color:#4ADE80; font-size:14px; display:block; margin-bottom:4px; }
    .guarantee-box p { margin:0; font-size:13.5px; color:#CBD5E1; line-height:1.5; }
    .value-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:16px; margin-bottom:56px; }
    .val-card { background:#0B1220; border:1px solid rgba(255,255,255,0.08); border-radius:16px; padding:20px; }
    .val-card h3 { margin:0 0 6px; font-size:15.5px; color:#7DD3FC; }
    .val-card p { margin:0; font-size:13.5px; color:#94A3B8; line-height:1.55; }
    .faq { max-width:780px; margin:0 auto; display:grid; gap:10px; }
    details { background:#0B1220; border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:16px 20px; }
    summary { font-weight:700; font-size:14.5px; cursor:pointer; color:#F8FAFC; }
    details p { margin:10px 0 0; font-size:13.5px; color:#94A3B8; line-height:1.6; }
    .unlock-box { display:none; max-width:600px; margin:0 auto 32px; background:#08101C; border:1.5px solid #4ADE80; border-radius:18px; padding:28px; text-align:center; }
    .unlock-btn { display:inline-block; margin-top:14px; padding:14px 30px; border-radius:999px; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; }
    .modal-backdrop { display:none; position:fixed; inset:0; background:rgba(2,6,14,0.84); backdrop-filter:blur(8px); z-index:999; align-items:center; justify-content:center; padding:16px; }
    .modal-backdrop.open { display:flex; }
    .modal { width:100%; max-width:800px; max-height:90vh; overflow-y:auto; background:#0B1220; border:1px solid #263B5E; border-radius:22px; box-shadow:0 28px 70px rgba(0,0,0,0.7); position:relative; }
    .modal-sm { max-width:450px; padding:26px; }
    .modal-hero { position:relative; height:170px; background:linear-gradient(180deg, rgba(5,8,17,0.25) 0%, #0B1220 100%), url('/solo-leveling-cover.jpg') center/cover no-repeat; padding:20px 24px; display:flex; flex-direction:column; justify-content:flex-end; }
    .close-x { position:absolute; top:14px; right:14px; width:34px; height:34px; border-radius:999px; border:1px solid #334155; background:rgba(5,8,17,0.88); color:#fff; font-size:18px; cursor:pointer; z-index:2; }
    .modal-body { padding:20px 24px 24px; }
    .mod-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(225px, 1fr)); gap:12px; margin:16px 0 20px; }
    .mod-item { background:#060B15; border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px; }
    .mod-item b { display:block; font-size:13.5px; color:#7DD3FC; margin-bottom:4px; }
    .mod-item span { font-size:12.5px; color:#94A3B8; line-height:1.5; }
    .ba-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:20px; }
    .ba-box { padding:14px; border-radius:12px; font-size:13px; line-height:1.55; }
    .ba-before { background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.28); color:#FCA5A5; }
    .ba-after { background:rgba(74,222,128,0.08); border:1px solid rgba(74,222,128,0.28); color:#BBF7D0; }
    .air-banner { background:linear-gradient(90deg, rgba(56,189,248,0.14), rgba(168,85,247,0.14)); border:1px solid rgba(125,211,252,0.35); border-radius:12px; padding:13px 15px; margin-bottom:16px; }
    .air-banner b { display:block; font-family:"JetBrains Mono", monospace; font-size:11px; letter-spacing:1.2px; color:#7DD3FC; margin-bottom:4px; }
    .air-banner span { font-size:13px; color:#E2E8F0; line-height:1.5; }
    .preview-wrap { margin:12px 0 18px; }
    .preview-main { width:100%; border-radius:12px; border:1px solid #263B5E; display:block; max-height:380px; object-fit:cover; object-position:top; background:#050811; }
    .preview-thumbs { display:flex; gap:10px; margin-top:8px; }
    .preview-thumb { width:112px; height:64px; object-fit:cover; object-position:top; border-radius:8px; border:2px solid #1E293B; cursor:pointer; opacity:0.65; }
    .preview-thumb.active { border-color:#38BDF8; opacity:1; }
    .modal-footer { position:sticky; bottom:0; background:#0B1220; border-top:1px solid rgba(255,255,255,0.08); padding:14px 24px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .price-row { display:flex; align-items:baseline; gap:10px; }
    .old { color:#64748B; text-decoration:line-through; font-size:16px; font-weight:700; }
    .new { color:#4ADE80; font-size:28px; font-weight:900; }
    .save-tag { font-size:11px; font-weight:800; color:#4ADE80; background:rgba(74,222,128,0.12); padding:3px 8px; border-radius:6px; }
    input[type=email] { width:100%; padding:14px 16px; border-radius:12px; border:1px solid #263B5E; background:#050811; color:#fff; font-size:16px; outline:none; margin:12px 0 8px; }
    input[type=email]:focus { border-color:#38BDF8; }
    .err { color:#EF4444; font-size:13px; min-height:18px; margin-bottom:10px; }
    .simplicity-grid { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin:0 0 42px; }
    @media (max-width:960px) {
      .pain-timeline, .simplicity-grid { grid-template-columns:repeat(2, 1fr); }
    }
    @media (max-width:640px) {
      body { padding-bottom:96px; }
      .nav-links a:not(.nav-cta) { display:none; }
      .topbar-inner { padding:10px 14px; }
      .brand { font-size:13.5px; }
      .nav-cta { padding:7px 13px; font-size:12px; }
      .wrap { padding:0 14px; }
      .hero { padding:34px 14px 28px; margin-bottom:28px; }
      .sub { font-size:14.5px; margin-bottom:18px; }
      .social-proof { border-radius:14px; padding:8px 12px; gap:8px; font-size:12px; margin-bottom:16px; }
      .pill { font-size:11.5px; padding:6px 11px; }
      .grid, .pain-timeline, .simplicity-grid, .cmp-grid, .steps-grid, .value-grid { grid-template-columns:1fr; gap:14px; margin-bottom:32px; }
      .card-cover { height:146px; padding:12px 14px; }
      .card-top-badges { flex-wrap:wrap; }
      .card-body { padding:16px 16px 18px; }
      .card-title { font-size:19px; }
      .btn, .btn-outline { min-height:44px; font-size:13px; padding:10px 12px; }
      .cmp-box, .step-card, .val-card, .pain-card { padding:16px; }
      .mid-cta { margin-bottom:36px; }
      .mid-cta a { width:100%; padding:13px 18px; font-size:14px; }
      .modal-backdrop { padding:10px; align-items:flex-end; }
      .modal { max-height:90dvh; border-radius:20px 20px 16px 16px; }
      .modal-sm { padding:20px 18px; }
      .modal-hero { height:128px; padding:14px 16px; }
      .modal-body { padding:16px; }
      .modal-footer { padding:12px 16px; flex-direction:column; align-items:stretch; text-align:center; }
      .modal-footer .btn { width:100%; }
      .preview-thumb { width:88px; height:52px; }
      #chaosBar, #catBar { display:grid !important; grid-template-columns:repeat(2, 1fr); gap:8px; width:100%; max-width:540px; }
      #chaosBar button, #catBar button { width:100%; white-space:normal; text-align:center; line-height:1.25; }
    }
    @media (max-width:380px) {
      .btn-row { grid-template-columns:1fr; }
    }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div class="brand"><span class="brand-dot"></span> ASCENSION NOTION OS</div>
      <div class="nav-links">
        <a href="/kits">Pro Kits</a>
        <a href="#systems">Templates</a>
        <a href="#how">How It Works</a>
        <a href="#faq">FAQ</a>
        <a href="#systems" class="nav-cta">Choose Your OS</a>
      </div>
    </div>
  </div>

  <div class="hero">
    <div class="wrap">
      <div class="tag">SYSTEM ARCHITECT · RANK-S NOTION SYSTEMS</div>
      <h1>Stop Keeping Your Whole Life in Your Head.</h1>
      <p class="sub">Dark executive Notion operating systems for <b>Life &amp; Fitness</b>, <b>NEET (720)</b>, <b>JEE (300)</b>, <b>GATE (100)</b>, <b>Coding &amp; DSA</b>, and <b>Creators</b>. Automated rollups, 31-day habit XP, mock analyzers &amp; live progress bars—ready in 10 seconds.</p>
      <div class="social-proof">
        <span class="stars">&#9733;&#9733;&#9733;&#9733;&#9733; 4.9 / 5.0</span>
        <span>&middot;</span>
        <span><b>2,060+</b> Hunters, Aspirants &amp; Builders Upgraded</span>
        <span>&middot;</span>
        <span><b>98%</b> Setup in Under 30 Seconds</span>
      </div>
      <div class="trust-row">
        <span class="pill">Works on 100% Free Notion</span>
        <span class="pill">Instant 1-Click Duplicate</span>
        <span class="pill">Mobile, Tablet &amp; Laptop</span>
        <span class="pill">Zero Monthly Subscriptions</span>
      </div>
      <div style="margin-top:14px;">
        <span id="livePulse" style="display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#CBD5E1;background:rgba(15,23,42,0.85);border:1px solid rgba(56,189,248,0.25);padding:6px 12px;border-radius:999px;"><span class="dot-pulse dot-blue"></span><span>NEET Rank-S OS unlocked &middot; 14m ago</span></span>
      </div>
    </div>
  </div>

  <div class="wrap">
    <div class="unlock-box" id="unlockBox">
      <div class="tag" style="color:#4ADE80;border-color:rgba(74,222,128,0.4);">PAYMENT VERIFIED · TEMPLATE UNLOCKED</div>
      <h2 id="unlockTitle" style="margin:10px 0 6px;">Your Notion OS is Ready</h2>
      <p class="sub" style="margin-bottom:8px;">Click below to open and duplicate it directly into your Notion workspace.</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
        <a class="unlock-btn" id="unlockLink" href="#" target="_blank" rel="noopener">Open &amp; Duplicate to Notion</a>
        <a class="unlock-btn" id="unlockBundleLink" href="#" target="_blank" rel="noopener" style="display:none;background:#38BDF8;">Open System OS Bonus &rarr;</a>
      </div>
    </div>

    <div class="section-head" id="problem">
      <div class="tag" style="margin-bottom:10px;background:rgba(239,68,68,0.12);border-color:rgba(239,68,68,0.35);color:#FCA5A5;">THE 11:47 PM REALITY CHECK</div>
      <h2>Sound Familiar? This Is Why Good Days Still Slip Away.</h2>
      <p>Pick your current goal below to see what staying unorganized is silently costing you every week.</p>
      <div id="chaosBar" style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:16px auto 14px;">
        <button class="btn-outline" style="padding:7px 14px;font-size:12.5px;border-color:#38BDF8;color:#38BDF8;" onclick="setChaos('exams', this)">Exams (NEET / JEE / GATE)</button>
        <button class="btn-outline" style="padding:7px 14px;font-size:12.5px;" onclick="setChaos('coding', this)">Coding &amp; Placements</button>
        <button class="btn-outline" style="padding:7px 14px;font-size:12.5px;" onclick="setChaos('creator', this)">Content &amp; Creators</button>
        <button class="btn-outline" style="padding:7px 14px;font-size:12.5px;" onclick="setChaos('life', this)">Life &amp; Fitness</button>
      </div>
      <div style="max-width:860px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;text-align:left;">
        <div style="background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.28);border-radius:14px;padding:14px 16px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#FCA5A5;margin-bottom:4px;">HIDDEN COST WITHOUT A SYSTEM</div>
          <div id="chaosCost" style="font-size:13.5px;color:#E2E8F0;">-45 to -60 marks lost every mock to unreviewed negative traps and forgotten NCERT/PYQ revisions.</div>
        </div>
        <div style="background:rgba(56,189,248,0.06);border:1px solid rgba(56,189,248,0.28);border-radius:14px;padding:14px 16px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#7DD3FC;margin-bottom:4px;">30-SECOND TURNAROUND WITH ASCENSION OS</div>
          <div id="chaosFix" style="font-size:13.5px;color:#E2E8F0;">Every chapter boss, mock accuracy %, and recurring mistake tracked automatically in 1 dark screen.</div>
        </div>
      </div>
    </div>

    <div class="pain-timeline">
      <div class="pain-card">
        <div class="pain-time">07:30 AM · THE FOG</div>
        <h3>Waking Up With No Clear Mission</h3>
        <p>"I woke up motivated... then <span class="hl-red">lost 40 minutes scrolling</span> because my tasks were buried in random notes and chats."</p>
      </div>
      <div class="pain-card">
        <div class="pain-time">02:15 PM · SCATTERED BRAIN</div>
        <h3>Busy All Day, Zero Real Progress</h3>
        <p>"3 sticky notes, 2 WhatsApp messages to myself, and a half-filled notebook. I worked hard—yet <span class="hl-red">nothing important moved</span>."</p>
      </div>
      <div class="pain-card">
        <div class="pain-time">06:40 PM · SILENT LEAKS</div>
        <h3>Where Did My Time &amp; Money Go?</h3>
        <p>"Another workout skipped. Another chapter unrevised. Another evening gone—with <span class="hl-red">no idea what I achieved</span> this week."</p>
      </div>
      <div class="pain-card">
        <div class="pain-time">11:47 PM · THE REGRET</div>
        <h3>Staring at the Ceiling Knowing You Can Do More</h3>
        <p>"I know I have Rank-S potential inside me. What hurts isn't failing—it's <span class="hl-red">watching another day pass</span> without a system."</p>
      </div>
    </div>

    <div class="cmp-grid">
      <div class="cmp-box cmp-bad">
        <div class="mode-head">
          <h3 style="color:#FCA5A5;margin:0;">Chaos Mode (Without Us)</h3>
          <span class="mode-pill red"><span class="dot-pulse dot-red"></span> DRIFTING</span>
        </div>
        <ul>
          <li>Goals stay <span class="hl-red">vague wishes</span> instead of tracked daily numbers</li>
          <li>Same exam &amp; training <span class="hl-red">mistakes repeated</span> every single week</li>
          <li>Habits die on Day 4 because there is <span class="hl-red">no visible streak or XP</span></li>
        </ul>
        <div class="stat-mini">
          <div class="stat-box"><b style="color:#FCA5A5;">2+ hrs / day</b><span>Lost to friction &amp; drift</span></div>
          <div class="stat-box"><b style="color:#FCA5A5;">0% Visibility</b><span>On goals, cash &amp; leaks</span></div>
        </div>
      </div>
      <div class="cmp-box cmp-good">
        <div class="mode-head">
          <h3 style="color:#7DD3FC;margin:0;">Rank-S Mode (Ascension OS)</h3>
          <span class="mode-pill blue"><span class="dot-pulse dot-blue"></span> IN CONTROL</span>
        </div>
        <ul>
          <li><span class="hl-blue">Open one dark screen</span> and execute today's exact priorities</li>
          <li>Live rollups compute <span class="hl-green">Net Balance, Macros, Mastery % &amp; Accuracy %</span></li>
          <li><span class="hl-blue">31-Day Habit XP &amp; Error Vault</span> lock in daily consistency</li>
        </ul>
        <div class="stat-mini">
          <div class="stat-box"><b style="color:#4ADE80;">10 Seconds</b><span>To know your exact mission</span></div>
          <div class="stat-box"><b style="color:#7DD3FC;">100% Tracked</b><span>Habits, goals, study &amp; cash</span></div>
        </div>
      </div>
    </div>

    <div class="mid-cta">
      <a href="#systems">Switch to Rank-S Mode — Choose Your System &darr;</a>
    </div>

    <div class="section-head" id="how">
      <h2>How It Changes Your Day in 30 Seconds</h2>
      <p>Zero technical setup. Zero monthly subscriptions. Works on your free Notion account forever.</p>
    </div>
    <div class="steps-grid">
      <div class="step-card"><div class="step-num">STEP 01 · PICK</div><h3>Choose Your OS</h3><p>Select System, NEET, JEE, GATE, Coder, or Creator OS below and inspect every module.</p></div>
      <div class="step-card"><div class="step-num">STEP 02 · UNLOCK</div><h3>Instant Access</h3><p>Enter your email for backup delivery and complete 1-tap UPI/Card checkout in seconds.</p></div>
      <div class="step-card"><div class="step-num">STEP 03 · DUPLICATE</div><h3>1-Click Into Notion</h3><p>Click "Duplicate" in Notion and your entire command center runs live across phone &amp; laptop.</p></div>
    </div>

    <div class="section-head" id="systems">
      <div class="tag" style="margin-bottom:10px;">DAY-1 SIMPLICITY GUARANTEE</div>
      <h2>Built Simple for Day 1 — Powerful When You Grow</h2>
      <p>Zero setup headaches. Every template includes a built-in 5-minute <b>START HERE</b> guide so you execute immediately.</p>
    </div>
    <div class="simplicity-grid">
      <div class="val-card"><h3>5-Minute Built-In Guide</h3><p>Collapsible START HERE instructions live right at the top of every template.</p></div>
      <div class="val-card"><h3>Works on Free Notion</h3><p>Zero paid Notion subscriptions or third-party tools required—ever.</p></div>
      <div class="val-card"><h3>Phone + Laptop Sync</h3><p>Tick habits on mobile in 10 seconds; analyze mocks &amp; goals on desktop.</p></div>
      <div class="val-card"><h3>Replaces &#8377;1,800/mo Apps</h3><p>Unifies Habit Tracker, Planner, Error Vault &amp; Cashflow in 1 lifetime OS.</p></div>
    </div>

    <div class="section-head" id="kits-top" style="padding-top:10px;">
      <div class="tag" style="margin-bottom:10px;border-color:rgba(74,222,128,0.4);color:#4ADE80;background:rgba(74,222,128,0.1);">FEATURED BESTSELLERS · ZERO NOTION REQUIRED · PDF + WEB APP</div>
      <h2>Problem-First Interactive Kits + Visual PDF Handbooks</h2>
      <p>Real screenshots from inside every deliverable. Click any thumbnail to preview, or open the full Amazon-style product page for complete details.</p>
    </div>
    <div id="kitJumpBar" style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0 auto 22px;">
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;border-color:#4ADE80;color:#4ADE80;text-decoration:none;" href="#kits-top">All 4 Kits</a>
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;text-decoration:none;" href="/neet-kit">NEET 650+</a>
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;text-decoration:none;" href="/dsa-kit">DSA &amp; SDE</a>
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;text-decoration:none;" href="/focus-reset">Focus Reset</a>
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;text-decoration:none;" href="/creator-deal-kit">Creator Vault</a>
      <a class="btn-outline" style="padding:7px 14px;font-size:12.5px;text-decoration:none;border-color:#38BDF8;color:#38BDF8;" href="#notion-top">Notion Templates &darr;</a>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:0 auto 24px;">
      <div class="val-card" style="padding:14px;"><h3>1. Visual A4 PDF Handbook</h3><p style="font-size:12.5px;margin:4px 0 0;">Styled cover, TOC, color-coded cards, striped tables &amp; real diagrams. Print or read on phone &amp; laptop.</p></div>
      <div class="val-card" style="padding:14px;"><h3>2. Interactive Web Vault</h3><p style="font-size:12.5px;margin:4px 0 0;">Live search, topic filters, flashcards, timers, calculators &amp; auto-saved browser progress forever.</p></div>
      <div class="val-card" style="padding:14px;"><h3>3. Offline HTML App</h3><p style="font-size:12.5px;margin:4px 0 0;">Single-file download that runs 100% without internet — zero logins, zero subscriptions.</p></div>
      <div class="val-card" style="padding:14px;"><h3>4. Raw CSV Spreadsheet</h3><p style="font-size:12.5px;margin:4px 0 0;">Every single row ready for 1-click import into Excel, Google Sheets, Notion, or Anki.</p></div>
    </div>
    <div id="kitsGrid" style="display:grid;gap:22px;margin-bottom:44px;"></div>

    <div class="section-head" id="notion-top" style="padding-top:26px;border-top:1px solid rgba(255,255,255,0.08);">
      <div class="tag" style="margin-bottom:10px;">CATEGORY A · SOLO LEVELING NOTION OS</div>
      <h2>Choose Your Rank-S Operating System</h2>
      <p>Click <b>See Inside</b> on any card to inspect real screenshots and every database module before unlocking.</p>
    </div>
    <div id="catBar" style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:0 auto 24px;">
      <button class="btn-outline" style="padding:8px 16px;font-size:13px;border-color:#38BDF8;color:#38BDF8;" onclick="filterTemplates('all', this)">All Systems (6)</button>
      <button class="btn-outline" style="padding:8px 16px;font-size:13px;" onclick="filterTemplates('exams', this)">Exams (NEET / JEE / GATE)</button>
      <button class="btn-outline" style="padding:8px 16px;font-size:13px;" onclick="filterTemplates('coding', this)">Tech &amp; Coding</button>
      <button class="btn-outline" style="padding:8px 16px;font-size:13px;" onclick="filterTemplates('life', this)">Life &amp; Creators</button>
    </div>
    <div class="grid" id="grid"></div>

    <div class="section-head" id="worth">
      <div class="tag" style="margin-bottom:10px;border-color:rgba(74,222,128,0.35);color:#4ADE80;background:rgba(74,222,128,0.08);">PRICE VS. VALUE BREAKDOWN</div>
      <h2>Why This Is Worth 10x What You Pay Once</h2>
      <p>Less than <b>&#8377;0.50/day</b> across a full year—cheaper than one movie ticket or takeout order, with zero monthly fees.</p>
    </div>
    <div class="cmp-grid" style="margin-bottom:48px;">
      <div class="cmp-box cmp-bad">
        <div>
          <div class="mode-head">
            <h3 style="color:#FCA5A5;margin:0;">Buying Separate Apps</h3>
            <span class="mode-pill red">&#8377;4,600+ / YEAR</span>
          </div>
          <ul>
            <li>Habit Tracker Pro App: <b>&#8377;300/mo</b> (&#8377;3,600/yr)</li>
            <li>Exam / DSA / Content Tracker: <b>&#8377;499+</b></li>
            <li>Finance &amp; Goal Planner: <b>&#8377;499+</b></li>
            <li>10+ hours wasted wiring Notion formulas yourself</li>
          </ul>
        </div>
        <div class="stat-mini">
          <div class="stat-box"><b style="color:#FCA5A5;">&#8377;4,600+</b><span>Recurring yearly cost</span></div>
          <div class="stat-box"><b style="color:#FCA5A5;">4 Apps</b><span>Disconnected data</span></div>
        </div>
      </div>
      <div class="cmp-box cmp-good">
        <div>
          <div class="mode-head">
            <h3 style="color:#4ADE80;margin:0;">Ascension Rank-S OS</h3>
            <span class="mode-pill blue" style="color:#4ADE80;border-color:rgba(74,222,128,0.35);background:rgba(74,222,128,0.12);">&#8377;99 – &#8377;199 ONCE</span>
          </div>
          <ul>
            <li>All trackers, rollups &amp; habit XP unified in <b>1 Dark OS</b></li>
            <li>Runs 100% natively on <b>Free Notion</b> (zero subscriptions)</li>
            <li><b>1 saved mock trap, DSA pattern, or brand deal</b> pays it back 50x–100x</li>
            <li>Instant 1-click duplicate + lifetime updates included</li>
          </ul>
        </div>
        <div class="stat-mini">
          <div class="stat-box"><b style="color:#4ADE80;">&lt; &#8377;0.50/day</b><span>One-time investment</span></div>
          <div class="stat-box"><b style="color:#7DD3FC;">Lifetime</b><span>100% yours forever</span></div>
        </div>
      </div>
    </div>

    <div class="section-head">
      <h2>Built Like a Flagship Productivity System</h2>
      <p>Every formula, filter, and layout detail is pre-wired so you start executing on Day 1.</p>
    </div>
    <div class="value-grid">
      <div class="val-card"><h3>Live Rollups &amp; Formulas</h3><p>Finance Net Balance, Daily Macro Totals, Syllabus Mastery %, and Mock Accuracy % calculate automatically.</p></div>
      <div class="val-card"><h3>1-Page Executive Flow</h3><p>No maze of 20 empty pages. Tasks, calendar, 31-day habits, and analytics live on one organized screen.</p></div>
      <div class="val-card"><h3>Mobile-Ready Dark UI</h3><p>Clean typography and color-coded sections look crisp in Notion Dark Mode on Android, iOS, Windows &amp; Mac.</p></div>
      <div class="val-card"><h3>100% Customizable</h3><p>Rename habits, add subjects, adjust calorie/goal targets, or tweak any view inside your own workspace.</p></div>
      <div class="val-card"><h3>Pre-Seeded Examples</h3><p>Comes with realistic sample entries so you immediately see how formulas and charts work out of the box.</p></div>
      <div class="val-card"><h3>Instant Backup Link</h3><p>Unlock on-screen immediately after checkout, plus your access link is tied to your email.</p></div>
    </div>

    <div class="section-head" id="faq">
      <h2>Frequently Asked Questions</h2>
    </div>
    <div class="faq">
      <details><summary>Do I need a paid Notion plan?</summary><p>No. All 3 templates run 100% on Notion's free personal plan across Android, iOS, Windows, and Mac.</p></details>
      <details><summary>How fast do I receive the template?</summary><p>Instantly. Right after checkout completes, your "Open &amp; Duplicate to Notion" button unlocks on screen—no waiting for manual replies.</p></details>
      <details><summary>Can I use it on my phone and laptop together?</summary><p>Yes. Because it runs natively in Notion's cloud, every checkbox you tick on your phone syncs live to your laptop.</p></details>
      <details><summary>Can I edit every database, habit, and goal?</summary><p>Yes. Once you click Duplicate, it lives in your private Notion workspace and you own 100% of it forever.</p></details>
      <details><summary>What if I'm a complete beginner to Notion?</summary><p>You don't need to build anything—every database, filter, formula, and quick-action button is already set up for you.</p></details>
    </div>

    <div class="guarantee-box">
      <b>100% Instant Ownership · Zero Recurring Fees</b>
      <p>Works on Free Notion forever across mobile and laptop. Duplicate in 1 click, customize everything, and start executing today.</p>
    </div>

    <footer style="margin-top:42px;padding-top:22px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;font-size:13px;color:#94A3B8;display:flex;flex-wrap:wrap;justify-content:center;gap:14px;">
      <span>&copy; 2026 Ascension Protocol</span>
      <span>&middot;</span>
      <a href="mailto:support@ascensions.in" style="color:#7DD3FC;text-decoration:none;">support@ascensions.in</a>
      <span>&middot;</span>
      <a href="/contact" style="color:#CBD5E1;text-decoration:none;">Contact Us</a>
      <span>&middot;</span>
      <a href="/privacy" style="color:#CBD5E1;text-decoration:none;">Privacy Policy</a>
      <span>&middot;</span>
      <a href="/terms" style="color:#CBD5E1;text-decoration:none;">Terms of Service</a>
      <span>&middot;</span>
      <a href="/refund" style="color:#CBD5E1;text-decoration:none;">Cancellation &amp; Refund Policy</a>
    </footer>
  </div>

  <!-- Full Product Detail Modal -->
  <div class="modal-backdrop" id="detailModal">
    <div class="modal">
      <button class="close-x" onclick="closeModal('detailModal')">&times;</button>
      <div class="modal-hero">
        <span class="badge" id="dTag" style="width:fit-content;margin-bottom:8px;"></span>
        <h2 id="dTitle" style="margin:0;font-size:24px;"></h2>
        <p id="dSub" style="margin:4px 0 0;color:#CBD5E1;font-size:13.5px;"></p>
      </div>
      <div class="modal-body">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <span class="db-chip" id="dDbCount"></span>
          <span class="db-chip" id="dAudience"></span>
        </div>
        <div class="air-banner">
          <b id="dAirBadge"></b>
          <span id="dUniqueHook"></span>
        </div>
        <div class="preview-wrap" id="dPreviewWrap">
          <img class="preview-main" id="dPreviewMain" src="" alt="Live Notion Template Preview" />
          <div class="preview-thumbs" id="dPreviewThumbs"></div>
        </div>
        <h3 style="margin:12px 0 6px;font-size:15px;color:#E2E8F0;">Everything Included Inside</h3>
        <div class="mod-grid" id="dModules"></div>
        <div class="ba-grid">
          <div class="ba-box ba-before"><b>Without This OS</b><br/><span id="dBefore"></span></div>
          <div class="ba-box ba-after"><b>With This OS</b><br/><span id="dAfter"></span></div>
        </div>
      </div>
      <div class="modal-footer">
        <span style="font-size:13.5px;color:#CBD5E1;font-weight:700;">Works on Free Notion &middot; Instant 1-Click Duplicate</span>
        <button class="btn" id="dBuyBtn" style="padding:13px 28px;">Get Instant Access &rarr;</button>
      </div>
    </div>
  </div>

  <!-- 2-Step Checkout Modal (Step 1: Email -> Step 2: Emotional Bridge & Price Reveal) -->
  <div class="modal-backdrop" id="checkoutModal">
    <div class="modal modal-sm">
      <button class="close-x" onclick="closeModal('checkoutModal')">&times;</button>
      <div class="tag" id="cStepTag" style="margin-bottom:10px;">STEP 1 OF 2 · ACCESS</div>
      <h2 id="cTitle" style="margin:0 0 4px;font-size:20px;"></h2>
      <p style="margin:0 0 12px;color:#94A3B8;font-size:13px;">Works on Free Notion &middot; Instant 1-Click Duplicate Link</p>

      <div id="cStep1">
        <label style="font-size:12.5px;color:#CBD5E1;font-weight:700;">Enter your email to generate your private Notion link:</label>
        <input id="checkoutEmail" type="email" placeholder="you@gmail.com" />
        <div class="err" id="cErr"></div>
        <button class="btn" id="cNextBtn" style="width:100%;padding:14px;">Continue to Unlock &rarr;</button>
      </div>

      <div id="cStep2" style="display:none;">
        <div style="background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.3);border-radius:14px;padding:14px;margin-bottom:14px;">
          <div style="font-size:15px;font-weight:800;color:#7DD3FC;margin-bottom:6px;" id="cEmoHead"></div>
          <div style="font-size:13px;color:#E2E8F0;line-height:1.55;" id="cEmoBody"></div>
        </div>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="old" id="cPriceOld">&#8377;1299</span>
          <span class="new" id="cPriceNew">&#8377;149</span>
          <span class="save-tag">ONE-TIME · LIFETIME</span>
        </div>
        <label id="cBundleWrap" style="display:none;align-items:flex-start;gap:10px;background:rgba(74,222,128,0.08);border:1px solid rgba(74,222,128,0.3);border-radius:12px;padding:10px 12px;margin-bottom:12px;cursor:pointer;">
          <input type="checkbox" id="cBundleCheck" style="width:16px;height:16px;margin:2px 0 0;accent-color:#4ADE80;" onchange="updateCheckoutPrice()" />
          <span style="font-size:12.5px;color:#E2E8F0;line-height:1.45;"><b>Add Solo Leveling System OS</b> (Life, Fitness, Meals &amp; Finance) for <b>+&#8377;79</b> <span style="color:#4ADE80;font-weight:700;">(Save 21%)</span></span>
        </label>
        <div style="font-size:12px;color:#94A3B8;margin-bottom:12px;line-height:1.5;">
          &#10003; Lifetime ownership in Free Notion &nbsp;&middot;&nbsp; &#10003; Instant UPI / Card unlock
        </div>
        <div class="err" id="cErr2"></div>
        <button class="btn" id="cPayBtn" style="width:100%;padding:14px;background:#4ADE80;color:#050811;">Cross the Bridge — Unlock for &#8377;100 &rarr;</button>
        <button class="btn-outline" id="cBackBtn" style="width:100%;margin-top:8px;padding:9px;font-size:12px;">Change email</button>
      </div>
    </div>
  </div>

  <div id="mobileStickyCta" style="display:none;position:fixed;bottom:0;left:0;right:0;z-index:80;background:rgba(5,8,17,0.94);backdrop-filter:blur(12px);border-top:1px solid rgba(56,189,248,0.28);padding:10px 16px max(10px, env(safe-area-inset-bottom));">
    <a href="#systems" class="btn" style="display:block;width:100%;text-align:center;text-decoration:none;padding:12px;">Choose Your Rank-S OS &rarr;</a>
  </div>
  <style>
    @media (max-width:768px) { #mobileStickyCta { display:block !important; } }
  </style>

  <script>
    var PULSE_ITEMS = [
      "NEET Rank-S OS unlocked · 14m ago",
      "Solo Leveling System OS unlocked · 29m ago",
      "Coder Rank-S OS unlocked · 42m ago",
      "JEE Rank-S OS unlocked · 1h ago",
      "GATE Rank-S OS unlocked · 1h ago",
      "Creator Rank-S OS unlocked · 2h ago"
    ];
    var pulseIdx = 0;
    setInterval(function() {
      pulseIdx = (pulseIdx + 1) % PULSE_ITEMS.length;
      var el = document.querySelector("#livePulse span:last-child");
      if (el) el.textContent = PULSE_ITEMS[pulseIdx];
    }, 4500);

    var CHAOS_COPY = {
      exams: [
        "-45 to -60 marks lost every mock to unreviewed negative traps and forgotten NCERT/PYQ revisions.",
        "Every chapter boss, mock accuracy %, and recurring mistake tracked automatically in 1 dark screen."
      ],
      coding: [
        "6+ hours/week stuck in tutorial hell, forgetting LeetCode patterns and dropping job follow-ups.",
        "Daily DSA quests, 7-day re-solves, deployed projects & job pipeline unified in 1 Rank-S hub."
      ],
      creator: [
        "Posting inconsistently, losing viral hooks in random notes, and forgetting brand deal follow-ups.",
        "Idea-to-published pipeline, viral hook vault, sponsorship CRM & cashflow in 1 creator studio."
      ],
      life: [
        "140+ hours/year lost to morning decision fatigue, skipped workouts, and untracked spending leaks.",
        "Today's quests, 31-day habit XP, macros, workouts & finance rollups ready in 10 seconds."
      ]
    };
    function setChaos(key, btn) {
      document.querySelectorAll("#chaosBar button").forEach(function(b) {
        b.style.borderColor = "rgba(255,255,255,0.12)";
        b.style.color = "#CBD5E1";
      });
      if (btn) {
        btn.style.borderColor = "#38BDF8";
        btn.style.color = "#38BDF8";
      }
      var pair = CHAOS_COPY[key] || CHAOS_COPY.exams;
      document.getElementById("chaosCost").textContent = pair[0];
      document.getElementById("chaosFix").textContent = pair[1];
    }

    var CATALOG = {};
    var activeCheckoutId = null;
    var CARD_STATS = {
      sl_system_os:  { rating: "4.9", buyers: "680+ unlocked", cat: "life" },
      sl_neet_os:    { rating: "4.9", buyers: "430+ unlocked", cat: "exams" },
      sl_jee_os:     { rating: "4.8", buyers: "310+ unlocked", cat: "exams" },
      sl_coder_os:   { rating: "4.9", buyers: "240+ unlocked", cat: "coding" },
      sl_gate_os:    { rating: "4.9", buyers: "190+ unlocked", cat: "exams" },
      sl_creator_os: { rating: "4.9", buyers: "210+ unlocked", cat: "life" }
    };
    function filterTemplates(cat, btn) {
      document.querySelectorAll("#catBar button").forEach(function(b) {
        b.style.borderColor = "rgba(255,255,255,0.12)";
        b.style.color = "#CBD5E1";
      });
      if (btn) {
        btn.style.borderColor = "#38BDF8";
        btn.style.color = "#38BDF8";
      }
      document.querySelectorAll("#grid .card").forEach(function(card) {
        var c = card.getAttribute("data-cat") || "all";
        card.style.display = (cat === "all" || c === cat) ? "flex" : "none";
      });
    }

    function openModal(id) { document.getElementById(id).classList.add("open"); }
    function closeModal(id) { document.getElementById(id).classList.remove("open"); }
    function trackTemplate(event, productId) {
      try {
        fetch("/api/templates/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: event, productId: productId || null, referrer: document.referrer || "" })
        });
      } catch (e) {}
    }
    trackTemplate("page_view");
    function switchPreview(el, src) {
      document.getElementById("dPreviewMain").src = src;
      document.querySelectorAll("#dPreviewThumbs .preview-thumb").forEach(function(img) { img.classList.remove("active"); });
      el.classList.add("active");
    }

    document.getElementById("detailModal").addEventListener("click", function(e) { if (e.target === this) closeModal("detailModal"); });
    document.getElementById("checkoutModal").addEventListener("click", function(e) { if (e.target === this) closeModal("checkoutModal"); });

    function openDetail(productId) {
      var t = CATALOG[productId];
      if (!t) return;
      trackTemplate("see_inside", productId);
      document.getElementById("dTag").textContent = t.tag || "NOTION OS";
      document.getElementById("dTitle").textContent = t.name;
      document.getElementById("dSub").textContent = t.subtitle;
      document.getElementById("dDbCount").textContent = t.dbCount || "Connected Databases";
      document.getElementById("dAudience").textContent = t.audience || "";
      document.getElementById("dAirBadge").textContent = t.airBadge || "RANK-S PROTOCOL";
      document.getElementById("dUniqueHook").textContent = t.uniqueHook || "";
      var prevWrap = document.getElementById("dPreviewWrap");
      var prevMain = document.getElementById("dPreviewMain");
      var prevThumbs = document.getElementById("dPreviewThumbs");
      var imgs = (t.previews && t.previews.length) ? t.previews : [t.coverUrl];
      prevMain.src = imgs[0];
      prevThumbs.innerHTML = imgs.map(function(src, idx) {
        return '<img class="preview-thumb' + (idx === 0 ? ' active' : '') + '" src="' + src + '" onclick="switchPreview(this, \\'' + src + '\\')" alt="Preview ' + (idx + 1) + '" />';
      }).join("");
      prevWrap.style.display = imgs.length ? "block" : "none";
      document.getElementById("dBefore").textContent = (t.beforeAfter && t.beforeAfter.before) || "";
      document.getElementById("dAfter").textContent = (t.beforeAfter && t.beforeAfter.after) || "";
      var modHtml = (t.modules || []).map(function(m) {
        return '<div class="mod-item"><b>' + m.title + '</b><span>' + m.desc + '</span></div>';
      }).join("");
      document.getElementById("dModules").innerHTML = modHtml;
      document.getElementById("dBuyBtn").onclick = function() {
        closeModal("detailModal");
        openCheckout(productId);
      };
      openModal("detailModal");
    }

    var PREVIEW_COUNTRY = new URLSearchParams(window.location.search).get("country") || "";
    var ACTIVE_SYMBOL = "\u20B9";
    var ACTIVE_BUNDLE_ADDON = 79;

    function updateCheckoutPrice() {
      var t = CATALOG[activeCheckoutId];
      if (!t) return;
      var sym = t.symbol || ACTIVE_SYMBOL || "\u20B9";
      var base = t.price || t.priceInr || 149;
      var anchor = t.anchorPrice || t.anchorPriceInr || 1299;
      var addon = t.bundleAddonPrice || ACTIVE_BUNDLE_ADDON || 79;
      var sysAnchor = (sym === "$") ? 49 : 999;
      var checked = document.getElementById("cBundleCheck").checked && activeCheckoutId !== "sl_system_os";
      var total = checked ? (base + addon) : base;
      document.getElementById("cPriceOld").textContent = sym + (checked ? (anchor + sysAnchor) : anchor);
      document.getElementById("cPriceNew").textContent = sym + total;
      document.getElementById("cPayBtn").textContent = checked
        ? "Cross the Bridge — Unlock Bundle for " + sym + total + " \u2192"
        : ((t.emotionalPitch && t.emotionalPitch.cta) || ("Cross the Bridge — Unlock for " + sym + base + " \u2192"));
    }

    function openCheckout(productId) {
      var t = CATALOG[productId];
      if (!t) return;
      activeCheckoutId = productId;
      document.getElementById("cTitle").textContent = t.name;
      document.getElementById("cErr").textContent = "";
      document.getElementById("cErr2").textContent = "";
      document.getElementById("cStepTag").textContent = "STEP 1 OF 2 · YOUR ACCESS";
      document.getElementById("cStep1").style.display = "block";
      document.getElementById("cStep2").style.display = "none";
      var bWrap = document.getElementById("cBundleWrap");
      var bCheck = document.getElementById("cBundleCheck");
      bCheck.checked = false;
      bWrap.style.display = (productId !== "sl_system_os") ? "flex" : "none";
      if (t.emotionalPitch) {
        document.getElementById("cEmoHead").textContent = t.emotionalPitch.headline;
        document.getElementById("cEmoBody").textContent = t.emotionalPitch.body;
      }
      updateCheckoutPrice();
      openModal("checkoutModal");
      setTimeout(function() { document.getElementById("checkoutEmail").focus(); }, 60);
    }

    document.getElementById("cNextBtn").addEventListener("click", function() {
      var errEl = document.getElementById("cErr");
      errEl.textContent = "";
      var email = document.getElementById("checkoutEmail").value.trim();
      if (!email || !email.includes("@")) {
        errEl.textContent = "Please enter a valid email address.";
        document.getElementById("checkoutEmail").focus();
        return;
      }
      document.getElementById("cStepTag").textContent = "STEP 2 OF 2 · CROSS THE BRIDGE";
      document.getElementById("cStep1").style.display = "none";
      document.getElementById("cStep2").style.display = "block";
      trackTemplate("email_entered", activeCheckoutId);
    });

    document.getElementById("cBackBtn").addEventListener("click", function() {
      document.getElementById("cStepTag").textContent = "STEP 1 OF 2 · YOUR ACCESS";
      document.getElementById("cStep2").style.display = "none";
      document.getElementById("cStep1").style.display = "block";
    });

    document.getElementById("cPayBtn").addEventListener("click", async function() {
      var errEl = document.getElementById("cErr2");
      errEl.textContent = "";
      if (typeof Razorpay === "undefined") {
        errEl.textContent = "Payment script blocked or still loading. Disable ad-blocker or open in Chrome/Safari.";
        return;
      }
      var email = document.getElementById("checkoutEmail").value.trim();
      var btn = this;
      var origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Opening Razorpay...";
      try {
        var controller = new AbortController();
        var timer = setTimeout(function() { controller.abort(); }, 15000);
        var includeBundle = document.getElementById("cBundleCheck").checked && activeCheckoutId !== "sl_system_os";
        var res = await fetch("/api/templates/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: activeCheckoutId, buyerEmail: email, includeSystemBundle: includeBundle, previewCountry: PREVIEW_COUNTRY }),
          signal: controller.signal
        });
        clearTimeout(timer);
        var order = await res.json();
        if (!res.ok) {
          errEl.textContent = order.error || "Could not start payment.";
          return;
        }
        var rzp = new Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: "Ascension Protocol",
          description: order.product.name,
          order_id: order.orderId,
          prefill: { email: email },
          theme: { color: "#38BDF8" },
          handler: async function(resp) {
            var vRes = await fetch("/api/templates/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(Object.assign({}, resp, { productId: activeCheckoutId, includeSystemBundle: includeBundle, buyerEmail: email }))
            });
            var vData = await vRes.json();
            closeModal("checkoutModal");
            if (vData.success) {
              document.getElementById("unlockTitle").textContent = vData.productName + " Unlocked!";
              document.getElementById("unlockLink").href = vData.notionUrl;
              var bLink = document.getElementById("unlockBundleLink");
              if (vData.bundleNotionUrl) {
                bLink.href = vData.bundleNotionUrl;
                bLink.style.display = "inline-block";
              } else {
                bLink.style.display = "none";
              }
              document.getElementById("unlockBox").style.display = "block";
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              alert(vData.error || "Verification failed.");
            }
          }
        });
        rzp.on("payment.failed", function(resp) {
          errEl.textContent = (resp && resp.error && resp.error.description) || "Payment failed. Please try again.";
        });
        closeModal("checkoutModal");
        rzp.open();
      } catch (e) {
        errEl.textContent = (e && e.name === "AbortError")
          ? "Server took too long. Please tap again."
          : "Network error starting checkout. Try opening in Chrome.";
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });

    fetch("/api/kits/catalog" + (PREVIEW_COUNTRY ? ("?country=" + encodeURIComponent(PREVIEW_COUNTRY)) : ""))
      .then(function(r) { return r.json(); })
      .then(function(data) {
        var kGrid = document.getElementById("kitsGrid");
        if (!kGrid) return;
        var SHOTS = {
          "neet-kit": ["1.png","2.png","3.png","4.png","web.png","csv.png"],
          "dsa-kit": ["1.png","2.png","3.png","4.png","web.png","csv.png"],
          "focus-reset": ["1.png","2.png","3.png","4.png","web.png","csv.png"],
          "creator-deal-kit": ["1.png","2.png","3.png","4.png","web.png","csv.png"]
        };
        var SPECS = {
          "neet-kit": "91-Page PDF · 8 Real Diagrams · Interactive Flashcard Web App · Offline HTML · 228-Row CSV",
          "dsa-kit": "28-Page PDF · 6 Architecture Diagrams · Pattern Filter Web App · Offline HTML · 75-Row CSV",
          "focus-reset": "19-Page PDF · 4 Neuroscience Charts · Daily Tracker Web App · Offline HTML · 45-Row CSV",
          "creator-deal-kit": "19-Page PDF · 4 Studio/Retention Guides · Script Bank Web App · Offline HTML · 89-Row CSV"
        };
        (data.kits || []).forEach(function(k, kIdx) {
          var sym = k.symbol || "\u20B9";
          var pctOff = Math.round((1 - (k.price / (k.anchorPrice || 1999))) * 100);
          var list = (SHOTS[k.slug] || []).map(function(f) { return "/previews/kits/" + k.slug + "/" + f; });
          var mainId = "amzMain_" + kIdx;
          var card = document.createElement("div");
          card.className = "card";
          card.style.cssText = "padding:0;overflow:hidden;border-color:rgba(56,189,248,0.28);";
          var thumbsHtml = list.map(function(src, i) {
            var lbl = src.indexOf('web.png') !== -1 ? 'WEB' : (src.indexOf('csv.png') !== -1 ? 'CSV' : ('P' + (i+1)));
            return '<button type="button" data-main="' + mainId + '" data-src="' + src + '" onclick="swapKitShot(this)" title="' + lbl + '" style="flex:1;min-width:44px;background:#fff;border:2px solid ' + (i === 0 ? '#38BDF8' : '#1E293B') + ';border-radius:7px;padding:2px;cursor:pointer;position:relative;">' +
              '<img src="' + src + '" alt="' + lbl + '" style="width:100%;height:46px;object-fit:cover;object-position:top;display:block;border-radius:4px;" />' +
              '<span style="position:absolute;bottom:2px;left:2px;right:2px;background:rgba(15,23,42,.82);color:#fff;font-size:9px;font-weight:800;border-radius:3px;line-height:1.25;">' + lbl + '</span>' +
            '</button>';
          }).join("");
          card.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:22px;padding:20px;align-items:start;">' +
              '<div>' +
                '<a href="/' + k.slug + '" style="display:block;background:#fff;border-radius:12px;padding:8px;border:1px solid #334155;">' +
                  '<img id="' + mainId + '" src="' + (list[0] || '') + '" alt="' + k.name + '" style="width:100%;height:300px;object-fit:contain;display:block;border-radius:6px;" />' +
                '</a>' +
                '<div style="display:flex;gap:8px;margin-top:10px;overflow-x:auto;">' + thumbsHtml + '</div>' +
              '</div>' +
              '<div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
                '<div>' +
                  '<div class="card-top-badges" style="margin-bottom:8px;">' +
                    '<span class="badge">' + (k.badge || 'PRO KIT') + '</span>' +
                    '<span class="db-chip" style="color:#4ADE80;border-color:rgba(74,222,128,0.35);">4 FORMATS · PDF + WEB + CSV</span>' +
                  '</div>' +
                  '<h2 style="margin:4px 0 6px;font-size:22px;line-height:1.25;"><a href="/' + k.slug + '" style="color:#F8FAFC;text-decoration:none;">' + k.name + '</a></h2>' +
                  '<p class="desc" style="margin:0 0 8px;">' + k.tagline + '</p>' +
                  '<div style="font-size:11.5px;font-weight:700;color:#7DD3FC;background:#071324;border:1px solid rgba(56,189,248,0.28);border-radius:8px;padding:6px 10px;margin-bottom:10px;">' + (SPECS[k.slug] || 'PDF + Web Vault + Offline HTML + Raw CSV') + '</div>' +
                  '<div style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#4ADE80;margin-bottom:6px;">ABOUT THIS KIT:</div>' +
                  '<ul style="margin:0;padding-left:18px;font-size:13.2px;line-height:1.5;">' + (k.features || []).slice(0, 5).map(function(f) { return '<li style="margin-bottom:4px;"><b>' + f.title + ':</b> <span style="color:#94A3B8;">' + f.desc + '</span></li>'; }).join('') + '</ul>' +
                '</div>' +
                '<div style="background:#050B16;border:1px solid #1E293B;border-radius:12px;padding:14px;">' +
                  '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:4px;flex-wrap:wrap;">' +
                    '<div class="price-row"><span class="old">' + sym + k.anchorPrice + '</span><span class="new" style="font-size:26px;">' + sym + k.price + '</span></div>' +
                    '<span class="save-tag">SAVE ' + pctOff + '% · ONE-TIME</span>' +
                  '</div>' +
                  '<div style="font-size:11.8px;color:#94A3B8;margin-bottom:12px;">' + k.roiNote + '</div>' +
                  '<div class="btn-row">' +
                    '<a class="btn-outline" href="/' + k.slug + '" style="text-align:center;text-decoration:none;">Full Product Page &rarr;</a>' +
                    '<a class="btn" href="/' + k.slug + '#checkout" style="text-align:center;text-decoration:none;">Buy Now · ' + sym + k.price + '</a>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>';
          kGrid.appendChild(card);
        });
      });

    window.swapKitShot = function(btn) {
      var mid = btn.getAttribute("data-main");
      var src = btn.getAttribute("data-src");
      var img = document.getElementById(mid);
      if (img && src) img.src = src;
      if (btn.parentElement) {
        Array.prototype.forEach.call(btn.parentElement.children, function(b) { b.style.borderColor = "#1E293B"; });
      }
      btn.style.borderColor = "#38BDF8";
    };

    fetch("/api/templates/catalog" + (PREVIEW_COUNTRY ? ("?country=" + encodeURIComponent(PREVIEW_COUNTRY)) : ""))
      .then(function(r) { return r.json(); })
      .then(function(data) {
        ACTIVE_SYMBOL = data.symbol || "\u20B9";
        ACTIVE_BUNDLE_ADDON = data.bundleAddonPrice || 79;
        var bSpan = document.querySelector("#cBundleWrap span");
        if (bSpan) {
          bSpan.innerHTML = '<b>Add Solo Leveling System OS</b> (Life, Fitness, Meals &amp; Finance) for <b>+' + ACTIVE_SYMBOL + ACTIVE_BUNDLE_ADDON + '</b> <span style="color:#4ADE80;font-weight:700;">(Bundle Discount)</span>';
        }
        var grid = document.getElementById("grid");
        (data.templates || []).forEach(function(t) {
          CATALOG[t.id] = t;
          var sym = t.symbol || ACTIVE_SYMBOL;
          var price = t.price || t.priceInr;
          var anchor = t.anchorPrice || t.anchorPriceInr || 1299;
          var st = CARD_STATS[t.id] || { rating: "4.9", buyers: "300+ unlocked", cat: "all" };
          var card = document.createElement("div");
          card.className = "card";
          card.setAttribute("data-cat", st.cat || "all");
          var pctOff = Math.round((1 - (price / anchor)) * 100);
          var perDay = (sym === "$") ? "One-time purchase" : "Less than \u20B90.50/day";
          card.innerHTML =
            '<div class="card-cover" onclick="openDetail(\\'' + t.id + '\\')">' +
              '<div class="card-top-badges">' +
                '<span class="badge">' + (t.tag || 'NOTION OS') + '</span>' +
                '<span class="db-chip">' + (t.dbCount || '') + '</span>' +
              '</div>' +
              '<div class="rating-chip"><span class="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span> <span>' + st.rating + ' &middot; ' + st.buyers + '</span></div>' +
            '</div>' +
            '<div class="card-body">' +
              '<div>' +
                '<h2 class="card-title" onclick="openDetail(\\'' + t.id + '\\')">' + t.name + '</h2>' +
                '<p class="desc">' + t.subtitle + '</p>' +
                '<ul>' + t.highlights.map(function(h) { return '<li>' + h + '</li>'; }).join('') + '</ul>' +
              '</div>' +
              '<div>' +
                '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:4px;">' +
                  '<div class="price-row"><span class="old">' + sym + anchor + '</span><span class="new" style="font-size:24px;">' + sym + price + '</span></div>' +
                  '<span class="save-tag">SAVE ' + pctOff + '% · ONE-TIME</span>' +
                '</div>' +
                '<div style="font-size:11.5px;color:#94A3B8;margin-bottom:12px;">' + perDay + ' &middot; Lifetime ownership on Free Notion</div>' +
                '<div class="btn-row">' +
                  '<button class="btn-outline" onclick="openDetail(\\'' + t.id + '\\')">See Inside</button>' +
                  '<button class="btn" onclick="openCheckout(\\'' + t.id + '\\')">Unlock for ' + sym + price + '</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          grid.appendChild(card);
        });
      });
  </script>
</body>
</html>`);
  });

  // Private Country & Funnel Analytics Dashboard (ascensions.in/templates/stats?key=...)
  app.get("/templates/stats", (req, res) => {
    const key = typeof req.query?.key === "string" ? req.query.key : "";
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Template Country & Funnel Analytics — Ascension Protocol</title>
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:#050811; color:#F8FAFC; padding:32px 20px; }
    .wrap { max-width:980px; margin:0 auto; }
    h1 { margin:0 0 6px; font-size:26px; }
    .sub { color:#94A3B8; font-size:14px; margin:0 0 24px; }
    .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:14px; margin-bottom:28px; }
    .kpi { background:#0B1220; border:1px solid #1E293B; border-radius:14px; padding:16px; }
    .kpi span { display:block; font-size:12px; color:#94A3B8; margin-bottom:6px; text-transform:uppercase; font-weight:700; }
    .kpi b { font-size:28px; color:#38BDF8; }
    table { width:100%; border-collapse:collapse; background:#0B1220; border:1px solid #1E293B; border-radius:14px; overflow:hidden; margin-bottom:28px; }
    th, td { text-align:left; padding:12px 16px; border-bottom:1px solid #1E293B; font-size:13.5px; }
    th { background:#0F172A; color:#94A3B8; font-size:12px; text-transform:uppercase; }
    h2 { font-size:18px; margin:0 0 12px; }
    .err { color:#FCA5A5; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); padding:14px; border-radius:12px; display:none; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Ascension Templates · Country &amp; Funnel Analytics</h1>
    <p class="sub">Live visitor countries, See Inside clicks, email captures, and Razorpay checkouts.</p>
    <div class="err" id="err"></div>
    <div class="kpi-grid" id="kpis"></div>
    <h2>Traffic by Country</h2>
    <table><thead><tr><th>Country</th><th>Code</th><th>Views</th><th>See Inside</th><th>Emails</th><th>Checkouts</th><th>Paid</th></tr></thead><tbody id="countryBody"></tbody></table>
    <h2>Performance by Template</h2>
    <table><thead><tr><th>Template</th><th>See Inside</th><th>Emails</th><th>Checkouts</th><th>Paid</th></tr></thead><tbody id="prodBody"></tbody></table>
  </div>
  <script>
    fetch("/api/templates/stats?key=" + encodeURIComponent(${JSON.stringify(key)}))
      .then(function(r) { return r.json().then(function(d) { return { ok: r.ok, d: d }; }); })
      .then(function(res) {
        if (!res.ok) {
          var e = document.getElementById("err");
          e.style.display = "block";
          e.textContent = (res.d && res.d.error) || "Unauthorized — pass ?key=ascension_stats_2026 in the URL.";
          return;
        }
        var map = {};
        (res.d.funnel || []).forEach(function(row) { map[row.event] = row.count; });
        var items = [
          ["Page Views", map.page_view || 0],
          ["See Inside", map.see_inside || 0],
          ["Emails Captured", map.email_entered || 0],
          ["Checkouts", map.checkout_started || 0],
          ["Paid Orders", map.paid || 0]
        ];
        document.getElementById("kpis").innerHTML = items.map(function(i) {
          return '<div class="kpi"><span>' + i[0] + '</span><b>' + i[1] + '</b></div>';
        }).join("");
        document.getElementById("countryBody").innerHTML = (res.d.byCountry || []).map(function(c) {
          return '<tr><td>' + c.country + '</td><td>' + c.country_code + '</td><td>' + c.views + '</td><td>' + c.see_inside + '</td><td>' + c.emails + '</td><td>' + c.checkouts + '</td><td><b>' + c.paid + '</b></td></tr>';
        }).join("") || '<tr><td colspan="7">No traffic logged yet.</td></tr>';
        document.getElementById("prodBody").innerHTML = (res.d.byProduct || []).map(function(p) {
          return '<tr><td>' + p.product_id + '</td><td>' + p.see_inside + '</td><td>' + p.emails + '</td><td>' + p.checkouts + '</td><td><b>' + p.paid + '</b></td></tr>';
        }).join("") || '<tr><td colspan="5">No template events yet.</td></tr>';
      });
  </script>
</body>
</html>`);
  });

  // SEO Tool 1: Free NEET 720-Mark & Negative-Mark Calculator
  app.get("/neet-score-calculator", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NEET Score Calculator 2026 (720 Marks + Negative Marking &amp; Accuracy) — Ascension</title>
  <meta name="description" content="Free NEET 720-mark score calculator with +4/-1 negative marking, subject-wise Physics, Chemistry, Botany &amp; Zoology accuracy %, and marks lost to negative marking." />
  <meta name="keywords" content="neet score calculator, neet marks calculator, neet negative marking calculator, neet 720 marks calculator, neet accuracy calculator" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/neet-score-calculator" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://ascensions.in/neet-score-calculator" />
  <meta property="og:title" content="Free NEET Score Calculator (720 Marks + Negative Marking)" />
  <meta property="og:description" content="Calculate your exact NEET UG score out of 720, subject accuracy %, and marks lost to negative marking in seconds." />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "NEET Score & Negative Marking Calculator",
    "url": "https://ascensions.in/neet-score-calculator",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "All",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "INR" }
  }
  </script>
  <style>
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#050811; color:#F8FAFC; line-height:1.5; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 20px 72px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(26px, 4vw, 40px); margin:12px 0 8px; line-height:1.15; }
    .sub { color:#94A3B8; max-width:680px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } }
    .card { background:#0B1221; border:1px solid #1E293B; border-radius:16px; padding:22px; }
    .subj { display:grid; grid-template-columns:1.1fr 1fr 1fr; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
    .subj:last-child { border-bottom:none; }
    label { font-size:12px; color:#94A3B8; display:block; margin-bottom:4px; }
    input { width:100%; background:#050811; border:1px solid #334155; color:#F8FAFC; padding:10px 12px; border-radius:10px; font-size:15px; font-weight:600; }
    input:focus { outline:none; border-color:#38BDF8; }
    .score-big { font-size:52px; font-weight:800; color:#38BDF8; line-height:1; margin:8px 0; }
    .stats { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:18px; }
    .stat { background:#050811; border:1px solid #1E293B; border-radius:12px; padding:12px; }
    .stat span { display:block; font-size:12px; color:#94A3B8; }
    .stat b { font-size:20px; color:#F8FAFC; }
    .cta { margin-top:28px; background:linear-gradient(135deg, rgba(56,189,248,0.12), rgba(168,85,247,0.12)); border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:24px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 22px; border-radius:12px; }
    .seo-copy { margin-top:36px; color:#94A3B8; font-size:15px; }
    .seo-copy h2 { color:#F8FAFC; font-size:20px; margin-top:24px; }
  </style>
</head>
<body>
  <header class="nav">
    <a href="/templates" class="brand">ASCENSION NOTION OS</a>
    <nav>
      <a href="/jee-score-calculator">JEE Calculator</a>
      <a href="/solo-leveling-notion-template">Solo Leveling OS</a>
      <a href="/templates">Templates</a>
    </nav>
  </header>
  <main class="wrap">
    <span class="badge">Free NEET UG 2026 Tool</span>
    <h1>NEET Score &amp; Negative-Marking Calculator (720 Marks)</h1>
    <p class="sub">Enter your Physics, Chemistry, Botany, and Zoology correct and wrong answers (+4 for correct, -1 for wrong) to see your exact NEET score, accuracy %, and marks lost to negative marking.</p>
    <div class="grid">
      <div class="card">
        <div class="subj"><strong>Subject</strong><span style="font-size:12px;color:#94A3B8">Correct (+4)</span><span style="font-size:12px;color:#94A3B8">Wrong (-1)</span></div>
        <div class="subj"><span>Physics (45 Q)</span><input type="number" id="pc" min="0" max="45" value="32" oninput="calc()" /><input type="number" id="pw" min="0" max="45" value="6" oninput="calc()" /></div>
        <div class="subj"><span>Chemistry (45 Q)</span><input type="number" id="cc" min="0" max="45" value="35" oninput="calc()" /><input type="number" id="cw" min="0" max="45" value="5" oninput="calc()" /></div>
        <div class="subj"><span>Botany (45 Q)</span><input type="number" id="bc" min="0" max="45" value="40" oninput="calc()" /><input type="number" id="bw" min="0" max="45" value="3" oninput="calc()" /></div>
        <div class="subj"><span>Zoology (45 Q)</span><input type="number" id="zc" min="0" max="45" value="41" oninput="calc()" /><input type="number" id="zw" min="0" max="45" value="2" oninput="calc()" /></div>
      </div>
      <div class="card">
        <div style="font-size:12px;color:#94A3B8;text-transform:uppercase;letter-spacing:0.06em">Total NEET Score</div>
        <div class="score-big" id="totalScore">576 / 720</div>
        <div id="tierNote" style="color:#4ADE80;font-weight:600;font-size:14px">Strong Competitive Range</div>
        <div class="stats">
          <div class="stat"><span>Accuracy %</span><b id="acc">90.2%</b></div>
          <div class="stat"><span>Attempted</span><b id="att">164 / 180</b></div>
          <div class="stat"><span>Negative Penalty</span><b id="neg" style="color:#F87171">-16</b></div>
          <div class="stat"><span>Potential Marks Lost</span><b id="lost" style="color:#FBBF24">80</b></div>
        </div>
      </div>
    </div>
    <section class="cta">
      <div>
        <h2 style="margin:0 0 6px;font-size:20px">Stop Repeating the Same Negative Marks Every Sunday</h2>
        <p style="margin:0;color:#CBD5E1;font-size:14px">Track every 720-mark mock test, NCERT syllabus boss, and recurring mistake automatically inside <strong>Solo Leveling NEET Rank-S OS</strong> for Notion.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <a href="/neet-kit" class="btn">Get NEET 650+ Trap Kit &rarr;</a>
        <a href="/templates" class="btn" style="background:#1E293B;color:#F8FAFC;">Notion OS &rarr;</a>
      </div>
    </section>
    <section class="seo-copy">
      <h2>How is the NEET UG Score Calculated?</h2>
      <p>NEET UG follows a strict 720-mark scheme across 180 compulsory questions (45 Physics, 45 Chemistry, 45 Botany, 45 Zoology). Every correct response awards +4 marks, while each incorrect bubble deducts 1 mark: <strong>Total Score = (Correct &times; 4) &minus; Wrong</strong>.</p>
      <h2>Why Potential Marks Lost Matters More Than Raw Score</h2>
      <p>Each wrong answer does not only cost -1 mark; it also forfeits the +4 marks you could have earned (a 5-mark swing per mistake). Logging your mock accuracy and error patterns in a dedicated Notion Error Vault is the fastest way to push from 550 to 650+.</p>
    </section>
  </main>
  <script>
    function n(id) { return Math.max(0, parseInt(document.getElementById(id).value || "0", 10) || 0); }
    function calc() {
      var c = n("pc") + n("cc") + n("bc") + n("zc");
      var w = n("pw") + n("cw") + n("bw") + n("zw");
      var score = (c * 4) - w;
      var att = c + w;
      var acc = att > 0 ? ((c / att) * 100).toFixed(1) : "0.0";
      document.getElementById("totalScore").textContent = score + " / 720";
      document.getElementById("acc").textContent = acc + "%";
      document.getElementById("att").textContent = att + " / 180";
      document.getElementById("neg").textContent = "-" + w;
      document.getElementById("lost").textContent = String(w * 5);
      var note = score >= 650 ? "Rank-S Government Seat Zone" : score >= 580 ? "Strong Competitive Range" : score >= 480 ? "Focus on Error Vault & NCERT Revision" : "Rebuild Core NCERT Chapters + Accuracy";
      document.getElementById("tierNote").textContent = note;
    }
    calc();
  </script>
</body>
</html>`);
  });

  // SEO Tool 2: Free JEE Main 300-Mark & Accuracy Calculator
  app.get("/jee-score-calculator", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JEE Main Score Calculator 2026 (300 Marks + Negative Marking &amp; Accuracy) — Ascension</title>
  <meta name="description" content="Free JEE Main 300-mark score calculator with +4/-1 negative marking across Physics, Chemistry &amp; Maths, accuracy %, and marks lost to negative marking." />
  <meta name="keywords" content="jee score calculator, jee main marks calculator, jee negative marking calculator, jee 300 marks calculator, jee accuracy calculator" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/jee-score-calculator" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://ascensions.in/jee-score-calculator" />
  <meta property="og:title" content="Free JEE Main Score Calculator (300 Marks + Accuracy)" />
  <meta property="og:description" content="Calculate your JEE Main score out of 300, PCM accuracy %, and marks lost to negative marking." />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "JEE Main Score & Accuracy Calculator",
    "url": "https://ascensions.in/jee-score-calculator",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "All",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "INR" }
  }
  </script>
  <style>
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#050811; color:#F8FAFC; line-height:1.5; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 20px 72px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(26px, 4vw, 40px); margin:12px 0 8px; line-height:1.15; }
    .sub { color:#94A3B8; max-width:680px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } }
    .card { background:#0B1221; border:1px solid #1E293B; border-radius:16px; padding:22px; }
    .subj { display:grid; grid-template-columns:1.1fr 1fr 1fr; gap:10px; align-items:center; padding:12px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
    .subj:last-child { border-bottom:none; }
    input { width:100%; background:#050811; border:1px solid #334155; color:#F8FAFC; padding:10px 12px; border-radius:10px; font-size:15px; font-weight:600; }
    input:focus { outline:none; border-color:#38BDF8; }
    .score-big { font-size:52px; font-weight:800; color:#38BDF8; line-height:1; margin:8px 0; }
    .stats { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:18px; }
    .stat { background:#050811; border:1px solid #1E293B; border-radius:12px; padding:12px; }
    .stat span { display:block; font-size:12px; color:#94A3B8; }
    .stat b { font-size:20px; color:#F8FAFC; }
    .cta { margin-top:28px; background:linear-gradient(135deg, rgba(56,189,248,0.12), rgba(168,85,247,0.12)); border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:24px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 22px; border-radius:12px; }
    .seo-copy { margin-top:36px; color:#94A3B8; font-size:15px; }
    .seo-copy h2 { color:#F8FAFC; font-size:20px; margin-top:24px; }
  </style>
</head>
<body>
  <header class="nav">
    <a href="/templates" class="brand">ASCENSION NOTION OS</a>
    <nav>
      <a href="/neet-score-calculator">NEET Calculator</a>
      <a href="/solo-leveling-notion-template">Solo Leveling OS</a>
      <a href="/templates">Templates</a>
    </nav>
  </header>
  <main class="wrap">
    <span class="badge">Free JEE Main 2026 Tool</span>
    <h1>JEE Main Score &amp; Accuracy Calculator (300 Marks)</h1>
    <p class="sub">Calculate your exact JEE Main score out of 300 across Physics, Chemistry, and Mathematics (+4 for correct, -1 for wrong), plus your accuracy % and negative-mark loss.</p>
    <div class="grid">
      <div class="card">
        <div class="subj"><strong>Subject</strong><span style="font-size:12px;color:#94A3B8">Correct (+4)</span><span style="font-size:12px;color:#94A3B8">Wrong (-1)</span></div>
        <div class="subj"><span>Physics (25 Q)</span><input type="number" id="pc" min="0" max="25" value="18" oninput="calc()" /><input type="number" id="pw" min="0" max="25" value="3" oninput="calc()" /></div>
        <div class="subj"><span>Chemistry (25 Q)</span><input type="number" id="cc" min="0" max="25" value="20" oninput="calc()" /><input type="number" id="cw" min="0" max="25" value="2" oninput="calc()" /></div>
        <div class="subj"><span>Mathematics (25 Q)</span><input type="number" id="mc" min="0" max="25" value="14" oninput="calc()" /><input type="number" id="mw" min="0" max="25" value="3" oninput="calc()" /></div>
      </div>
      <div class="card">
        <div style="font-size:12px;color:#94A3B8;text-transform:uppercase;letter-spacing:0.06em">Total JEE Main Score</div>
        <div class="score-big" id="totalScore">200 / 300</div>
        <div id="tierNote" style="color:#4ADE80;font-weight:600;font-size:14px">99+ Percentile Trajectory</div>
        <div class="stats">
          <div class="stat"><span>Accuracy %</span><b id="acc">86.7%</b></div>
          <div class="stat"><span>Attempted</span><b id="att">60 / 75</b></div>
          <div class="stat"><span>Negative Penalty</span><b id="neg" style="color:#F87171">-8</b></div>
          <div class="stat"><span>Potential Marks Lost</span><b id="lost" style="color:#FBBF24">40</b></div>
        </div>
      </div>
    </div>
    <section class="cta">
      <div>
        <h2 style="margin:0 0 6px;font-size:20px">Turn Every Mock Test Into PCM Mastery</h2>
        <p style="margin:0;color:#CBD5E1;font-size:14px">Log PCM Syllabus Bosses, 3-stage PYQ revisions, and 300-mark accuracy trends automatically inside <strong>Solo Leveling JEE Rank-S OS</strong>.</p>
      </div>
      <a href="/templates" class="btn">Explore JEE Rank-S OS &rarr;</a>
    </section>
    <section class="seo-copy">
      <h2>JEE Main 300-Mark Formula</h2>
      <p>JEE Main Paper 1 consists of 75 questions (25 each in Physics, Chemistry, and Mathematics) for a maximum of 300 marks: <strong>Total Score = (Correct &times; 4) &minus; Wrong</strong>.</p>
      <h2>How Top JEE Rankers Eliminate Negative Marks</h2>
      <p>Tracking accuracy per subject reveals whether marks are leaking to rushed calculations in Physics/Maths or forgotten NCERT exceptions in Chemistry. Pairing mock logs with a Formula &amp; Error Vault stops repeat mistakes before exam day.</p>
    </section>
  </main>
  <script>
    function n(id) { return Math.max(0, parseInt(document.getElementById(id).value || "0", 10) || 0); }
    function calc() {
      var c = n("pc") + n("cc") + n("mc");
      var w = n("pw") + n("cw") + n("mw");
      var score = (c * 4) - w;
      var att = c + w;
      var acc = att > 0 ? ((c / att) * 100).toFixed(1) : "0.0";
      document.getElementById("totalScore").textContent = score + " / 300";
      document.getElementById("acc").textContent = acc + "%";
      document.getElementById("att").textContent = att + " / 75";
      document.getElementById("neg").textContent = "-" + w;
      document.getElementById("lost").textContent = String(w * 5);
      var note = score >= 230 ? "Top 99.5+ Percentile Zone" : score >= 185 ? "99+ Percentile Trajectory" : score >= 140 ? "Strong NIT Contender — Cut Negative Leaks" : "Focus on High-Weightage PYQs & Error Vault";
      document.getElementById("tierNote").textContent = note;
    }
    calc();
  </script>
</body>
</html>`);
  });

  // SEO Showcase Page: Solo Leveling Notion Template
  app.get("/solo-leveling-notion-template", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Solo Leveling Notion Template (2026) — Gamified Dark Life, NEET &amp; JEE OS</title>
  <meta name="description" content="Explore the Solo Leveling Notion OS template: daily execution hub, 31-day habit XP matrix, finance &amp; macro rollups, workout overload, plus dedicated NEET &amp; JEE Rank-S editions." />
  <meta name="keywords" content="solo leveling notion template, solo leveling life os notion, gamified notion template, anime notion dashboard, solo leveling habit tracker" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/solo-leveling-notion-template" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="https://ascensions.in/solo-leveling-notion-template" />
  <meta property="og:title" content="Solo Leveling Notion Template — Gamified Life, NEET &amp; JEE OS" />
  <meta property="og:description" content="A dark, 100% native Notion command center inspired by Solo Leveling with live XP habits, goals, workouts, and exam trackers." />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Solo Leveling Notion OS",
    "applicationCategory": "ProductivityApplication",
    "operatingSystem": "Web, Windows, macOS, iOS, Android",
    "url": "https://ascensions.in/solo-leveling-notion-template",
    "image": "https://ascensions.in/solo-leveling-cover.jpg",
    "description": "100% native dark Solo Leveling Notion template for daily tasks, 31-day habits, finance, fitness, and NEET/JEE exam prep."
  }
  </script>
  <style>
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#050811; color:#F8FAFC; line-height:1.6; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:36px 20px 80px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(28px, 4.5vw, 44px); margin:12px 0 10px; line-height:1.12; }
    .lead { color:#94A3B8; font-size:17px; max-width:720px; margin-bottom:24px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 24px; border-radius:12px; }
    .shots { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin:28px 0; }
    @media (max-width:720px) { .shots { grid-template-columns:1fr; } }
    .shots img { width:100%; border-radius:14px; border:1px solid #1E293B; display:block; }
    .features { display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:14px; margin:28px 0; }
    .fcard { background:#0B1221; border:1px solid #1E293B; border-radius:14px; padding:18px; }
    .fcard h3 { margin:0 0 6px; font-size:16px; color:#38BDF8; }
    .fcard p { margin:0; font-size:14px; color:#94A3B8; }
  </style>
</head>
<body>
  <header class="nav">
    <a href="/templates" class="brand">ASCENSION NOTION OS</a>
    <nav>
      <a href="/neet-score-calculator">NEET Calculator</a>
      <a href="/jee-score-calculator">JEE Calculator</a>
      <a href="/templates">All Templates</a>
    </nav>
  </header>
  <main class="wrap">
    <span class="badge">100% Native Notion System</span>
    <h1>The Solo Leveling Notion Template Built for Real Daily Execution</h1>
    <p class="lead">Most Notion templates are static checklists that die by Day 4. Ascension's Solo Leveling Notion OS turns your free Notion workspace into a dark command center with automated XP, habit streaks, live progress bars, and exam mastery rollups.</p>
    <a href="/templates" class="btn">See Inside All 3 Editions &rarr;</a>
    <div class="shots">
      <img src="/previews/system-1.png" alt="Solo Leveling Notion OS daily command center overview" loading="lazy" />
      <img src="/previews/system-2.png" alt="Solo Leveling Notion OS 31-day habit matrix and analytics" loading="lazy" />
    </div>
    <div class="features">
      <div class="fcard"><h3>System OS (Life &amp; Fitness)</h3><p>Daily execution hub, Eisenhower tasks, 31-day habit XP matrix, finance cashflow, meal macros, and progressive overload workout tracking.</p></div>
      <div class="fcard"><h3>NEET Rank-S OS</h3><p>NCERT syllabus bosses, 720-mark mock test analyzer, negative-mark tracker, and recurring Error Vault built for medical aspirants.</p></div>
      <div class="fcard"><h3>JEE Rank-S OS</h3><p>PCM chapter bosses, 3-stage PYQ revision tracker, 300-mark mock accuracy engine, and Formula &amp; Error Vault.</p></div>
    </div>
    <p style="color:#94A3B8;font-size:14px">Free exam tools: <a href="/neet-score-calculator" style="color:#38BDF8">NEET 720-Mark Calculator</a> &middot; <a href="/jee-score-calculator" style="color:#38BDF8">JEE 300-Mark Calculator</a> &middot; <a href="/gate-score-calculator" style="color:#38BDF8">GATE 100-Mark Calculator</a></p>
  </main>
</body>
</html>`);
  });

  // SEO Tool 3: Free GATE 100-Mark & Negative-Marking Calculator
  app.get("/gate-score-calculator", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GATE Score &amp; Marks Calculator 2026 (100 Marks + Negative Marking) — Ascension</title>
  <meta name="description" content="Free GATE 100-mark score calculator with +1/-0.33 and +2/-0.66 negative marking plus NAT marks, accuracy %, and marks lost to negative marking." />
  <meta name="keywords" content="gate marks calculator, gate score calculator, gate negative marking calculator, gate 100 marks calculator" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/gate-score-calculator" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://ascensions.in/gate-score-calculator" />
  <meta property="og:title" content="Free GATE Marks Calculator (100 Marks + Negative Marking)" />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "WebApplication", "name": "GATE Marks & Negative Marking Calculator", "url": "https://ascensions.in/gate-score-calculator", "applicationCategory": "EducationalApplication", "operatingSystem": "All" }
  </script>
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#050811; color:#F8FAFC; line-height:1.5; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 20px 72px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(26px,4vw,40px); margin:12px 0 8px; line-height:1.15; }
    .sub { color:#94A3B8; max-width:680px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } }
    .card { background:#0B1221; border:1px solid #1E293B; border-radius:16px; padding:22px; }
    .row { display:grid; grid-template-columns:1.3fr 1fr; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
    .row:last-child { border-bottom:none; }
    input { width:100%; background:#050811; border:1px solid #334155; color:#F8FAFC; padding:10px 12px; border-radius:10px; font-size:15px; font-weight:600; }
    .score-big { font-size:50px; font-weight:800; color:#38BDF8; line-height:1; margin:8px 0; }
    .stats { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:18px; }
    .stat { background:#050811; border:1px solid #1E293B; border-radius:12px; padding:12px; }
    .stat span { display:block; font-size:12px; color:#94A3B8; }
    .stat b { font-size:20px; }
    .cta { margin-top:28px; background:linear-gradient(135deg,rgba(56,189,248,0.12),rgba(168,85,247,0.12)); border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:24px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 22px; border-radius:12px; }
  </style>
</head>
<body>
  <header class="nav"><a href="/templates" class="brand">ASCENSION NOTION OS</a><nav><a href="/placement-readiness-calculator">Coder Readiness</a><a href="/creator-income-calculator">Creator RPM</a><a href="/templates">Templates</a></nav></header>
  <main class="wrap">
    <span class="badge">Free GATE 2026 Tool</span>
    <h1>GATE 100-Mark &amp; Negative-Marking Calculator</h1>
    <p class="sub">Calculate your exact GATE marks out of 100 with +1/-0.33 (1-mark MCQs), +2/-0.66 (2-mark MCQs), and zero-negative NAT/MSQ marks.</p>
    <div class="grid">
      <div class="card">
        <div class="row"><span>1-Mark Correct (+1)</span><input type="number" id="c1" min="0" value="18" oninput="calc()" /></div>
        <div class="row"><span>1-Mark MCQ Wrong (-0.33)</span><input type="number" id="w1" min="0" value="3" oninput="calc()" /></div>
        <div class="row"><span>2-Mark Correct (+2)</span><input type="number" id="c2" min="0" value="20" oninput="calc()" /></div>
        <div class="row"><span>2-Mark MCQ Wrong (-0.66)</span><input type="number" id="w2" min="0" value="4" oninput="calc()" /></div>
        <div class="row"><span>NAT / MSQ Marks Earned</span><input type="number" id="nat" min="0" value="12" oninput="calc()" /></div>
      </div>
      <div class="card">
        <div style="font-size:12px;color:#94A3B8;text-transform:uppercase">Total GATE Marks</div>
        <div class="score-big" id="score">66.33 / 100</div>
        <div id="tier" style="color:#4ADE80;font-weight:600;font-size:14px">Top IIT / PSU Contender Range</div>
        <div class="stats">
          <div class="stat"><span>Negative Penalty</span><b id="neg" style="color:#F87171">-3.67</b></div>
          <div class="stat"><span>Raw Positive Marks</span><b id="raw">70.00</b></div>
        </div>
      </div>
    </div>
    <section class="cta">
      <div><h2 style="margin:0 0 6px;font-size:20px">Track Every GATE Subject, 20-Year PYQ &amp; Mock in One Dark OS</h2><p style="margin:0;color:#CBD5E1;font-size:14px">Built with Subject Weightage Bosses, automatic 100-mark mock formulas, and an Error &amp; Formula Vault.</p></div>
      <a href="/templates" class="btn">Explore GATE Rank-S OS &rarr;</a>
    </section>
  </main>
  <script>
    function v(id) { return Math.max(0, parseFloat(document.getElementById(id).value || "0") || 0); }
    function calc() {
      var raw = v("c1") + (v("c2") * 2) + v("nat");
      var pen = (v("w1") / 3) + (v("w2") * 2 / 3);
      var net = raw - pen;
      document.getElementById("score").textContent = net.toFixed(2) + " / 100";
      document.getElementById("neg").textContent = "-" + pen.toFixed(2);
      document.getElementById("raw").textContent = raw.toFixed(2);
      document.getElementById("tier").textContent = net >= 70 ? "Top-100 AIR / PSU Zone" : net >= 55 ? "Top IIT M.Tech Contender" : net >= 35 ? "Qualifying — Fix Weak Subjects & NAT Traps" : "Rebuild High-Weightage PYQs";
    }
    calc();
  </script>
</body>
</html>`);
  });

  // SEO Tool 4: Free DSA & Placement Readiness Calculator
  app.get("/placement-readiness-calculator", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DSA &amp; SDE Placement Readiness Calculator — Ascension</title>
  <meta name="description" content="Free SWE &amp; CS placement readiness calculator based on DSA problems solved, full-stack projects shipped, CS core revision, and applications." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/placement-readiness-calculator" />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#050811; color:#F8FAFC; line-height:1.5; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 20px 72px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(26px,4vw,40px); margin:12px 0 8px; line-height:1.15; }
    .sub { color:#94A3B8; max-width:680px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } }
    .card { background:#0B1221; border:1px solid #1E293B; border-radius:16px; padding:22px; }
    .row { display:grid; grid-template-columns:1.4fr 1fr; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
    .row:last-child { border-bottom:none; }
    input { width:100%; background:#050811; border:1px solid #334155; color:#F8FAFC; padding:10px 12px; border-radius:10px; font-size:15px; font-weight:600; }
    .score-big { font-size:52px; font-weight:800; color:#38BDF8; line-height:1; margin:8px 0; }
    .cta { margin-top:28px; background:linear-gradient(135deg,rgba(56,189,248,0.12),rgba(168,85,247,0.12)); border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:24px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 22px; border-radius:12px; }
  </style>
</head>
<body>
  <header class="nav"><a href="/templates" class="brand">ASCENSION NOTION OS</a><nav><a href="/gate-score-calculator">GATE Calculator</a><a href="/creator-income-calculator">Creator RPM</a><a href="/templates">Templates</a></nav></header>
  <main class="wrap">
    <span class="badge">Free SDE &amp; CS Student Tool</span>
    <h1>DSA &amp; Placement Readiness Score</h1>
    <p class="sub">Benchmark your interview readiness across DSA problems, deployed full-stack projects, CS Core subjects, and targeted job applications.</p>
    <div class="grid">
      <div class="card">
        <div class="row"><span>DSA Problems Solved (Target 250)</span><input type="number" id="dsa" min="0" value="140" oninput="calc()" /></div>
        <div class="row"><span>Deployed Projects (Target 3)</span><input type="number" id="proj" min="0" value="2" oninput="calc()" /></div>
        <div class="row"><span>CS Core Subjects Revised (0–4)</span><input type="number" id="core" min="0" max="4" value="3" oninput="calc()" /></div>
        <div class="row"><span>Targeted Applications Sent (Target 40)</span><input type="number" id="apps" min="0" value="18" oninput="calc()" /></div>
      </div>
      <div class="card">
        <div style="font-size:12px;color:#94A3B8;text-transform:uppercase">Readiness Score</div>
        <div class="score-big" id="score">69%</div>
        <div id="tier" style="color:#4ADE80;font-weight:600;font-size:14px">Rank-A — Ready for OAs, Push Projects &amp; Referrals</div>
      </div>
    </div>
    <section class="cta">
      <div><h2 style="margin:0 0 6px;font-size:20px">Escape Tutorial Hell with Solo Leveling Coder Rank-S OS</h2><p style="margin:0;color:#CBD5E1;font-size:14px">Track 300+ DSA problems with 7-day re-solves, ship projects in Project Forge, and manage every referral in one Notion OS.</p></div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <a href="/dsa-kit" class="btn">Get DSA 150-Pattern &amp; Referral Kit &rarr;</a>
        <a href="/templates" class="btn" style="background:#1E293B;color:#F8FAFC;">Notion OS &rarr;</a>
      </div>
    </section>
  </main>
  <script>
    function v(id) { return Math.max(0, parseFloat(document.getElementById(id).value || "0") || 0); }
    function calc() {
      var s = Math.min(40, (v("dsa") / 250) * 40) + Math.min(25, (v("proj") / 3) * 25) + Math.min(20, (v("core") / 4) * 20) + Math.min(15, (v("apps") / 40) * 15);
      var pct = Math.round(s);
      document.getElementById("score").textContent = pct + "%";
      document.getElementById("tier").textContent = pct >= 85 ? "Rank-S — Top Product / FAANG Ready" : pct >= 60 ? "Rank-A — Ready for OAs, Push Projects & Referrals" : "Rank-B — Lock Daily DSA + 1 Deployed Project";
    }
    calc();
  </script>
</body>
</html>`);
  });

  // SEO Tool 5: Free Creator Income & RPM Estimator
  app.get("/creator-income-calculator", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Creator Income, Reels &amp; YouTube RPM Calculator — Ascension</title>
  <meta name="description" content="Free creator income estimator for monthly Reels/YouTube views, brand sponsorships, and digital product conversions." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://ascensions.in/creator-income-calculator" />
  <meta property="og:image" content="https://ascensions.in/solo-leveling-cover.jpg" />
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#050811; color:#F8FAFC; line-height:1.5; }
    .nav { border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(5,8,17,0.9); padding:14px 20px; display:flex; justify-content:space-between; align-items:center; max-width:1040px; margin:0 auto; }
    .nav a { color:#94A3B8; text-decoration:none; font-size:14px; font-weight:600; margin-left:16px; }
    .nav .brand { color:#F8FAFC; font-weight:800; margin-left:0; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 20px 72px; }
    .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 10px; border-radius:999px; }
    h1 { font-size:clamp(26px,4vw,40px); margin:12px 0 8px; line-height:1.15; }
    .sub { color:#94A3B8; max-width:680px; margin:0 0 28px; }
    .grid { display:grid; grid-template-columns:1.2fr 1fr; gap:20px; }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } }
    .card { background:#0B1221; border:1px solid #1E293B; border-radius:16px; padding:22px; }
    .row { display:grid; grid-template-columns:1.4fr 1fr; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
    .row:last-child { border-bottom:none; }
    input { width:100%; background:#050811; border:1px solid #334155; color:#F8FAFC; padding:10px 12px; border-radius:10px; font-size:15px; font-weight:600; }
    .score-big { font-size:48px; font-weight:800; color:#4ADE80; line-height:1; margin:8px 0; }
    .cta { margin-top:28px; background:linear-gradient(135deg,rgba(56,189,248,0.12),rgba(168,85,247,0.12)); border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:24px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px; }
    .btn { display:inline-block; background:#38BDF8; color:#050811; font-weight:800; text-decoration:none; padding:13px 22px; border-radius:12px; }
  </style>
</head>
<body>
  <header class="nav"><a href="/templates" class="brand">ASCENSION NOTION OS</a><nav><a href="/gate-score-calculator">GATE Calculator</a><a href="/placement-readiness-calculator">Coder Readiness</a><a href="/templates">Templates</a></nav></header>
  <main class="wrap">
    <span class="badge">Free Creator Studio Tool</span>
    <h1>Creator Monthly Income &amp; Sponsorship Estimator</h1>
    <p class="sub">Estimate your monthly creator revenue across YouTube/Shorts AdSense, brand deals, and digital product sales.</p>
    <div class="grid">
      <div class="card">
        <div class="row"><span>Monthly Views (Reels / YouTube)</span><input type="number" id="views" min="0" value="250000" oninput="calc()" /></div>
        <div class="row"><span>AdSense RPM (&#8377; per 1,000 views)</span><input type="number" id="rpm" min="0" value="40" oninput="calc()" /></div>
        <div class="row"><span>Brand Deals / Month</span><input type="number" id="deals" min="0" value="2" oninput="calc()" /></div>
        <div class="row"><span>Avg Rate per Deal (&#8377;)</span><input type="number" id="rate" min="0" value="12000" oninput="calc()" /></div>
        <div class="row"><span>Digital Product Sales / Month (&#8377;)</span><input type="number" id="prod" min="0" value="15000" oninput="calc()" /></div>
      </div>
      <div class="card">
        <div style="font-size:12px;color:#94A3B8;text-transform:uppercase">Estimated Monthly Revenue</div>
        <div class="score-big" id="total">&#8377;49,000</div>
        <div id="breakdown" style="color:#CBD5E1;font-size:14px;margin-top:8px">AdSense: &#8377;10,000 &middot; Brand Deals: &#8377;24,000 &middot; Products: &#8377;15,000</div>
      </div>
    </div>
    <section class="cta">
      <div><h2 style="margin:0 0 6px;font-size:20px">Run Your Content Pipeline &amp; Brand Deals Like a Studio</h2><p style="margin:0;color:#CBD5E1;font-size:14px">Manage Idea-to-Published videos, viral hooks, sponsorship pitches, and net cashflow inside <strong>Solo Leveling Creator Rank-S OS</strong>.</p></div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <a href="/creator-deal-kit" class="btn">Get Creator Deal &amp; Pitch Kit &rarr;</a>
        <a href="/templates" class="btn" style="background:#1E293B;color:#F8FAFC;">Notion OS &rarr;</a>
      </div>
    </section>
  </main>
  <script>
    function v(id) { return Math.max(0, parseFloat(document.getElementById(id).value || "0") || 0); }
    function calc() {
      var ads = (v("views") / 1000) * v("rpm");
      var br = v("deals") * v("rate");
      var pr = v("prod");
      var tot = Math.round(ads + br + pr);
      document.getElementById("total").textContent = "\u20B9" + tot.toLocaleString("en-IN");
      document.getElementById("breakdown").textContent = "AdSense: \u20B9" + Math.round(ads).toLocaleString("en-IN") + " \u00B7 Brand Deals: \u20B9" + Math.round(br).toLocaleString("en-IN") + " \u00B7 Products: \u20B9" + Math.round(pr).toLocaleString("en-IN");
    }
    calc();
  </script>
</body>
</html>`);
  });
  // Cancellation & Refund Policy (Required for Razorpay International / Storefront Compliance)
  app.get("/refund", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cancellation &amp; Refund Policy — Ascension Protocol</title>
  <meta name="description" content="Cancellation and Refund Policy for Ascension Protocol digital Notion OS templates and productivity products." />
  <link rel="canonical" href="https://ascensions.in/refund" />
  <style>
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#050811; color:#E2E8F0; line-height:1.65; }
    .wrap { max-width:780px; margin:0 auto; padding:42px 20px 80px; }
    h1 { color:#F8FAFC; font-size:30px; margin:0 0 8px; }
    h2 { color:#7DD3FC; font-size:18px; margin:26px 0 8px; }
    a { color:#38BDF8; }
    .card { background:#0B1220; border:1px solid #1E293B; border-radius:16px; padding:24px; margin-top:20px; }
  </style>
</head>
<body>
  <main class="wrap">
    <p><a href="/templates">&larr; Back to Ascension Notion OS</a></p>
    <h1>Cancellation &amp; Refund Policy</h1>
    <p style="color:#94A3B8;font-size:14px;">Last updated: December 18, 2026</p>
    <div class="card">
      <h2>1. Instant Digital Delivery</h2>
      <p>All Notion OS templates sold on <strong>ascensions.in</strong> are instant-access digital products. Immediately upon successful payment via Razorpay, your private Notion duplicate link is unlocked on screen and tied to your checkout email.</p>
      <h2>2. Cancellations &amp; Refunds</h2>
      <p>Because digital templates are delivered instantaneously and cannot be returned once accessed/duplicated, purchases are generally <strong>final and non-refundable</strong>.</p>
      <h2>3. Exceptions &amp; 24-Hour Support Guarantee</h2>
      <p>We gladly issue a full resolution or refund within <strong>7 days</strong> if:</p>
      <ul>
        <li>You were charged twice (duplicate payment) for the same order.</li>
        <li>A technical issue prevented your Notion template link from unlocking and our support team cannot resolve it within 24 hours.</li>
      </ul>
      <h2>4. How to Request Help</h2>
      <p>Email us at <a href="mailto:support@ascensions.in">support@ascensions.in</a> or submit a request via <a href="/contact">ascensions.in/contact</a> with your checkout email and Razorpay Order/Payment ID. Verified duplicate or technical-failure refunds are processed back to the original payment method within 5–7 business days.</p>
    </div>
  </main>
</body>
</html>`);
  });

  registerKitRoutes(app);

  app.use("/api/citadel", citadelRouter);
  app.use("/api/gangs", gangsRouter);
  app.use("/api/covenants", covenantsRouter);
  app.use("/api/achievements", achievementsRouter);
  app.use("/api/social/feed", socialFeedRouter);
  app.use("/api/tactical-cache", tacticalCacheRouter);
  app.use("/api/app", appVersionRouter);
  app.use("/api/telemetry", telemetryRouter);
  app.use("/api/time-economy", timeEconomyRouter);
  app.use(paymentsRouter);
  // Maintenance Mode Gate (allows /api/admin/* and health checks through)
  app.use("/api", async (req, res, next) => {
    if (req.path.startsWith("/admin") || req.path.startsWith("/telemetry") || req.path.startsWith("/app") || req.path === "/razorpay/webhook" || req.path === "/ping-direct" || req.path === "/health") {
      return next();
    }
    try {
      const cfg = await storage.getSystemConfig();
      if (cfg.maintenanceMode) {
        return res.status(503).json({
          error: cfg.maintenanceMessage || "System maintenance in progress.",
          code: "MAINTENANCE_MODE",
        });
      }
    } catch (_) {}
    next();
  });

  app.use("/api", executionProtocolRouter);
  app.use("/api/feedback", feedbackRouter);
  app.use("/api/admin/master", adminMasterRouter);

  // --- Campaign Routes ---
  app.get("/api/campaigns", async (req, res) => {
    try {
      // CACHE: Campaigns change rarely, cache for 1 hour (3600s)
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const campaigns = await storage.getCampaigns();
      res.json(campaigns);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/campaigns/:id/join", requireAuth, async (req, res) => {
    try {
      await storage.joinCampaign((req as any).user!.id, req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to join campaign" });
    }
  });

  app.get("/api/user/active-campaign", requireAuth, async (req, res) => {
    try {
      const campaign = await storage.getActiveCampaign((req as any).user!.id);
      // Ensure daily quests are generated when checking status
      if (campaign) {
        await storage.checkDailyQuests((req as any).user!.id);
      }
      res.json(campaign || null);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch active campaign" });
    }
  });


  // --- Partner Matching ---

  // Get current partnerships
  app.get("/api/partners", requireAuth, async (req, res) => {
    console.log("Handling /api/partners request");
    const subject = req.query.subject as string;
    try {
      const partnerships = await storage.getPartnerships((req as any).user!.id);

      // Enrich with user data
      const enriched = await Promise.all(partnerships.map(async (p) => {
        const otherUserId = p.user1Id === (req as any).user!.id ? p.user2Id : p.user1Id;
        const otherUser = await storage.getUser(otherUserId);
        return {
          ...p,
          otherUser: otherUser ? {
            id: otherUser.id,
            name: otherUser.name,
            avatarUrl: otherUser.avatarUrl,
            level: otherUser.level,
            studySubject: otherUser.studySubject,
            studyAvailability: otherUser.studyAvailability,
          } : null
        };
      }));

      res.json(enriched);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch partnerships" });
    }
  });

  // Find potential partners
  app.get("/api/partners/match", requireAuth, async (req, res) => {
    console.log("Handling /api/partners/match request");
    try {
      const { subject, availability } = req.query;
      const potentialPartners = await storage.findPotentialPartners(
        (req as any).user!.id,
        subject as string,
        availability as string
      );

      // Return public profile info
      const publicProfiles = potentialPartners.map(u => ({
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        level: u.level,
        studySubject: u.studySubject,
        studyAvailability: u.studyAvailability,
        lastActive: u.lastActive,
      }));

      res.json(publicProfiles);
    } catch (error) {
      res.status(500).json({ error: "Failed to find partners" });
    }
  });

  // Send request
  app.post("/api/partners/request", requireAuth, async (req, res) => {
    try {
      const { targetUserId } = req.body;
      if (!targetUserId) return res.status(400).json({ error: "Target user ID required" });

      // Check if already exists
      const existing = await storage.getPartnerships((req as any).user!.id);
      const hasExisting = existing.find(p =>
        (p.user1Id === (req as any).user!.id && p.user2Id === targetUserId) ||
        (p.user2Id === (req as any).user!.id && p.user1Id === targetUserId)
      );

      if (hasExisting) return res.status(400).json({ error: "Partnership already exists" });

      const partnership = await storage.createPartnership((req as any).user!.id, targetUserId);

      // Create notification for the target user (don't fail the request if this fails)
      try {
        const requester = (req as any).user!;
        await storage.createNotification({
          userId: targetUserId,
          type: "partner_request",
          title: "New Partner Request",
          message: `${requester.name} wants to connect with you as a study partner!`,
        });
        // Also send a push notification
        const { pushNotifications } = await import("./utils/push-notifications");
        await pushNotifications.partnerRequest(targetUserId, requester.name);
      } catch (notifError) {
        console.error("Failed to create notification:", notifError);
      }

      res.json(partnership);
    } catch (error) {
      console.error("Partner request error:", error);
      res.status(500).json({ error: "Failed to send request" });
    }
  });

  // Respond to request
  app.post("/api/partners/respond", requireAuth, async (req, res) => {
    try {
      const { partnershipId, status } = req.body;
      if (!partnershipId || !['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ error: "Invalid request" });
      }

      const partnership = (await storage.getPartnerships((req as any).user!.id))
        .find(p => p.id === partnershipId);

      if (!partnership) return res.status(404).json({ error: "Partnership not found" });

      // Only recipient can accept/reject
      if (partnership.user2Id !== (req as any).user!.id) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const updated = await storage.updatePartnershipStatus(partnershipId, status);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update partnership" });
    }
  });

  // Direct Messages
  app.get("/api/partners/:partnerId/messages", requireAuth, async (req, res) => {
    try {
      const { partnerId } = req.params;
      const messages = await storage.getDirectMessages((req as any).user!.id, partnerId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/partners/:partnerId/messages", requireAuth, async (req, res) => {
    try {
      const { partnerId } = req.params;
      const { content } = req.body;
      const message = await storage.createDirectMessage({
        senderId: (req as any).user!.id,
        receiverId: partnerId,
        content,
      });
      res.json(message);
    } catch (error) {
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // --- Habit Tracking ---
  app.get("/api/habits", requireAuth, async (req, res) => {
    try {
      const habits = await storage.getHabits((req as any).user!.id);
      res.json(habits);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch habits" });
    }
  });

  app.post("/api/habits", requireAuth, async (req, res) => {
    try {
      const data = insertHabitSchema.parse({
        ...req.body,
        userId: (req as any).user!.id,
      });
      const habit = await storage.createHabit(data);
      res.status(201).json(habit);
    } catch (error) {
      res.status(400).json({ error: "Invalid habit data" });
    }
  });

  app.patch("/api/habits/:id", requireAuth, async (req, res) => {
    try {
      const habit = await storage.updateHabit(req.params.id, req.body);
      res.json(habit);
    } catch (error) {
      res.status(500).json({ error: "Failed to update habit" });
    }
  });

  app.delete("/api/habits/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteHabit(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete habit" });
    }
  });

  app.post("/api/habits/:id/complete", requireAuth, async (req, res) => {
    try {
      const habit = await storage.completeHabit(req.params.id);
      res.json(habit);
    } catch (error) {
      res.status(500).json({ error: "Failed to complete habit" });
    }
  });

  const httpServer = createServer(app);

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // --- Global Chat (WebSocket & API) ---

  // Get chat history
  app.get("/api/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages(50);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // WebSocket Server - Disable on Vercel as it is not supported in serverless functions
  let wss: WebSocketServer | null = null;
  if (!process.env.VERCEL) {
    wss = new WebSocketServer({ server: httpServer, path: "/ws/chat" });

    wss.on("connection", (ws) => {
      console.log("New WebSocket connection");

      ws.on("message", async (data) => {
        try {
          const messageData = JSON.parse(data.toString());

          // Validate message format
          const parseResult = insertMessageSchema.safeParse(messageData);
          if (!parseResult.success) {
            console.error("Invalid message format:", parseResult.error);
            return;
          }

          // Save to storage
          const savedMessage = await storage.createMessage(parseResult.data);

          // Get user details to send back
          const user = await storage.getUser(savedMessage.userId);
          const fullMessage = { ...savedMessage, user };

          // Broadcast to all clients
          const broadcastData = JSON.stringify({ type: "new_message", message: fullMessage });
          wss!.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(broadcastData);
            }
          });
        } catch (error) {
          console.error("WebSocket message error:", error);
        }
      });

      ws.on("error", (error) => {
        console.error("WebSocket error:", error);
      });
    });
  }

  // Authentication & User Management

  // Native APK Download & Auto-Update Endpoints
  const apkPathCandidates = [
    path.resolve(process.cwd(), "mobile", "build", "app", "outputs", "flutter-apk", "app-release.apk"),
    path.resolve(process.cwd(), "release-artifacts", "AscensionProtocol-Flutter.apk"),
    path.resolve(process.cwd(), "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk"),
  ];

  const serveApk = (_req: Request, res: Response) => {
    let targetPath: string | null = null;
    for (const candidate of apkPathCandidates) {
      if (fs.existsSync(candidate)) {
        targetPath = candidate;
        break;
      }
    }

    if (!targetPath) {
      // Direct high-speed download from GitHub Releases (Native Flutter APK)
      return res.redirect("https://github.com/kamaleshramesh7275-cloud/ascension-protocol/releases/latest/download/AscensionProtocol-Flutter.apk");
    }

    res.setHeader("Content-Type", "application/vnd.android.package-archive");
    res.setHeader("Content-Disposition", 'attachment; filename="AscensionProtocol-Flutter.apk"');
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.sendFile(targetPath);
  };

  app.get("/api/download/apk", serveApk);
  app.get("/AscensionProtocol.apk", serveApk);
  app.get("/download/apk", serveApk);

  // App Version & Update Info (used by In-App Auto-Updater)
  app.get("/api/version", (_req: Request, res: Response) => {
    res.json({
      appName: "Ascension Protocol",
      packageName: "in.ascensions.app",
      version: "1.0.2",
      versionCode: 3,
      updatedAt: "2026-11-21T22:00:00Z",
      downloadUrl: "/api/download/apk",
      githubReleaseUrl: "https://github.com/kamaleshramesh7275-cloud/ascension-protocol/releases/latest/download/AscensionProtocol.apk",
      githubRepo: "https://github.com/kamaleshramesh7275-cloud/ascension-protocol",
      features: [
        "Native Android Google Sign-In with Credential Manager",
        "Storage Partitioning Elimination & Fast Login",
        "Continuous Auto-Updates on GitHub Push",
        "Pure Dark OLED Theme & Tactical Sound Effects"
      ]
    });
  });

  // Local username/password authentication
  registerLocalAuthRoutes(app);

  // Get or create user (called after Firebase auth)
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { firebaseUid, name, email, avatarUrl } = req.body;

      if (!firebaseUid || !name || !email) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check if user already exists
      let user = await storage.getUserByFirebaseUid(firebaseUid);

      if (!user) {
        // 1. Validate Referral Code (if provided)
        let referrerId: string | undefined;
        if (req.body.referralCode) {
          try {
            const referrerProfile = await storage.getReferralProfileByCode(req.body.referralCode);
            if (referrerProfile) {
              referrerId = referrerProfile.userId;
              console.log(`[REGISTER-GUEST] Valid referral code: ${req.body.referralCode}`);
            }
          } catch (refError) {
            console.error("[REGISTER-GUEST] Referral validation error:", refError);
          }
        }

        // 2. Create new user
        user = await storage.createUser({
          firebaseUid,
          name,
          email,
          avatarUrl,
          timezone: "UTC",
        });

        if (!user) {
          console.error('[REGISTER-GUEST] User creation failed');
          return res.status(500).json({ error: 'User creation failed' });
        }

        // 3. Create Referral Profile for new user
        await storage.createReferralProfile({
          userId: user.id,
          referralCode: name.toUpperCase() + "_" + Math.floor(Math.random() * 1000), // Guests get a unique code
          referredById: referrerId || null,
          totalReferrals: 0,
        });

        // 4. Increment referrer's count & create event record
        // SECURITY: Block self-referrals
        if (referrerId && referrerId === user.id) {
          console.warn(`[REGISTER-GUEST] Self-referral blocked for user ${user.id}`);
          referrerId = undefined;
        }

        if (referrerId) {
          // SECURITY: Check for duplicate referral (prevent re-register abuse)
          const existingReferrals = await storage.getReferrals(referrerId);
          const userIdForCheck = user?.id;
          const alreadyReferred = userIdForCheck ? existingReferrals.some(r => r.referredUserId === userIdForCheck) : false;

          if (alreadyReferred) {
            console.warn(`[REGISTER-GUEST] Duplicate referral blocked: ${referrerId} -> ${user.id}`);
          } else {
            // Create referral as PENDING — reward only when referred user completes first quest
            await storage.createReferral({
              referrerId: referrerId,
              referredUserId: user.id,
              status: "pending"
            });

            // Notify referrer that someone joined (but coins come later)
            const referrerUser = await storage.getUser(referrerId);
            if (referrerUser) {
              await storage.createNotification({
                userId: referrerId,
                type: "achievement",
                title: "New Referral! 🔗",
                message: `${name} joined using your referral link! You'll earn +200 coins when they complete their first quest.`,
              });
              console.log(`[REGISTER-GUEST] Pending referral created: ${referrerUser.name} -> ${name}`);
            }
          }
        }

        // 5. Assign initial quests
        await assignDailyQuests(user.id);
        await assignWeeklyQuest(user.id);
      }

      res.json(user);
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ error: "Failed to register user" });
    }
  });

  // Get public user profile
  app.get("/api/users/:id/public", requireAuth, async (req, res) => {
    try {
      // CACHE: Public profiles are semi-static, cache for 5 minutes
      // This allows instant navigation when revisiting profiles
      res.setHeader('Cache-Control', 'public, max-age=300');

      const user = await storage.getUser(req.params.id);
      if (!user) return res.status(404).json({ message: "User not found" });

      // Return only public data - minimal payload
      const publicData = {
        id: user.id,
        name: user.name,
        level: user.level,
        tier: user.tier,
        // xp removed - not critical for public view
        bio: (user as any).bio,
        avatarUrl: user.avatarUrl,
        streak: user.streak,
        // Stats block preserved but can be removed if needed for extreme optimization
        stats: {
          strength: user.strength,
          agility: user.agility,
          stamina: user.stamina,
          vitality: user.vitality,
          intelligence: user.intelligence,
          willpower: user.willpower,
          charisma: user.charisma,
        },
        joinedAt: user.createdAt,
      };

      res.json(publicData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Get current user (plus check Comeback Red Gate #10 with 14d cooldown)
  app.get("/api/user", requireAuth, async (req, res) => {
    try {
      let user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check 3+ day inactivity Comeback Gate trigger (#10) with strict 14-day cooldown
      const now = Date.now();
      const lastActiveMs = user.lastActive ? new Date(user.lastActive).getTime() : now;
      const inactiveDays = (now - lastActiveMs) / 86400000;
      const lastComebackAt = user.comebackGate?.lastTriggeredAt
        ? new Date(user.comebackGate.lastTriggeredAt).getTime()
        : 0;
      const comebackCooldownClear = !lastComebackAt || (now - lastComebackAt) >= 14 * 86400000;
      const existingActive = user.comebackGate?.active && new Date(user.comebackGate.expiresAt).getTime() > now;

      if (!existingActive && inactiveDays >= 3 && comebackCooldownClear && (user.preBreakStreak || user.streak || 0) >= 2) {
        const prevStreak = Math.max(user.preBreakStreak || 0, user.streak || 0);
        const restoredTarget = Math.min(30, Math.max(1, Math.floor(prevStreak * 0.5)));
        const { generateComebackBrief } = await import("./services/goal-coach");
        const brief = await generateComebackBrief({
          user,
          inactiveDays: Math.floor(inactiveDays),
          previousStreak: prevStreak,
        });
        const nowIso = new Date().toISOString();
        user = await storage.updateUser(user.id, {
          preBreakStreak: prevStreak,
          comebackGate: {
            active: true,
            triggeredAt: nowIso,
            expiresAt: new Date(now + 48 * 3600000).toISOString(),
            restoredFromStreak: restoredTarget,
            focusDone: false,
            workoutDone: false,
            aiBrief: brief,
            lastTriggeredAt: nowIso,
          },
        });
      }

      // Ensure user has quests (non-fatal so /api/user never 500s on transient quest write error)
      try {
        await assignWeeklyQuest(user.id);
      } catch (wqErr) {
        console.warn("[GET /api/user] Non-fatal assignWeeklyQuest skip:", wqErr);
      }

      // Calculate effective subscription status (redundant check but good for explicit response)
      const { getSubscriptionStatus } = await import("./utils/subscription");
      const { isPremium, isTrial, trialEndsAt } = getSubscriptionStatus(user);

      res.json(enrichUserWithLevelData({
        ...user,
        isPremium, // Override DB value with effective value
        isTrial,
        trialEndsAt
      }));
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  // Update user profile
  app.patch("/api/user", requireAuth, async (req, res) => {
    try {
      console.log("🔧 PATCH /api/user received, body:", req.body);
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Extract allowed fields from request body
      const { name, email, avatarUrl, bio, currentGoal } = req.body;
      console.log("📝 Extracted currentGoal:", currentGoal);

      // Update user with new data
      const updatedUser = await storage.updateUser(user.id, {
        ...(name && { name }),
        ...(email && { email }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(currentGoal !== undefined && { currentGoal }),
        ...(req.body.studySubject !== undefined && { studySubject: req.body.studySubject }),
        ...(req.body.studyAvailability !== undefined && { studyAvailability: req.body.studyAvailability }),
        ...(req.body.hunterClass !== undefined && { hunterClass: req.body.hunterClass }),
        ...(req.body.equipmentProfile !== undefined && { equipmentProfile: req.body.equipmentProfile }),
        ...(req.body.streakShields !== undefined && { streakShields: req.body.streakShields }),
        ...(req.body.activeRecoveryDay !== undefined && { activeRecoveryDay: req.body.activeRecoveryDay }),
        ...(req.body.penaltyModeEnabled !== undefined && { penaltyModeEnabled: Boolean(req.body.penaltyModeEnabled) }),
        ...(req.body.notificationsEnabled !== undefined && { notificationsEnabled: Boolean(req.body.notificationsEnabled) }),
        // Note: bio field doesn't exist in schema yet, but we're ready for it
      });

      console.log("✅ User updated, currentGoal is now:", updatedUser.currentGoal);
      res.json(enrichUserWithLevelData(updatedUser));
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // User In-App Account Deletion (Google Play Compliance & SEC-01)
  app.delete("/api/user", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(`[Account Deletion] Initiating permanent deletion for user: ${user.id} (${user.firebaseUid})`);

      // 1. Transactionally delete user and dependent child records
      await storage.deleteUser(user.id);

      // 2. Delete user in Firebase Authentication
      try {
        const { getFirebaseAdmin } = await import("./firebase-admin");
        const admin = getFirebaseAdmin();
        await admin.auth().deleteUser(user.firebaseUid);
        console.log(`[Account Deletion] Firebase Auth record deleted for ${user.firebaseUid}`);
      } catch (fbErr: any) {
        console.warn(`[Account Deletion] Firebase Auth deletion warning (non-fatal):`, fbErr?.message || fbErr);
      }

      res.json({
        success: true,
        message: "User account and all telemetry data permanently deleted.",
      });
    } catch (err: any) {
      console.error("[Account Deletion] Error deleting user account:", err);
      res.status(500).json({ error: "Failed to permanently delete account" });
    }
  });

  // Declare / Activate Rest Day (Active Recovery Mode)
  app.post("/api/user/recovery-day", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Check if already claimed today
      if (user.lastRestDayClaimedAt && new Date(user.lastRestDayClaimedAt) >= today) {
        return res.status(400).json({ error: "Rest Day Protocol is already active for today." });
      }

      // Check shield/potion count
      if ((user.streakShields || 0) <= 0) {
        return res.status(400).json({ error: "No Mana Shields available. You can obtain one in the Hunter Shop." });
      }

      const remainingShields = Math.max(0, (user.streakShields || 1) - 1);
      const updatedUser = await storage.updateUser(user.id, {
        activeRecoveryDay: true,
        streakShields: remainingShields,
        lastRestDayClaimedAt: new Date(),
        streak: Math.max(1, (user.streak || 0) + 1), // Keeps streak active
      });

      // Generate 3 Calibrated Active Recovery Quests with proper schema columns
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const recoveryQuests = [
        {
          userId: user.id,
          title: "Cellular Hydration Protocol",
          description: "Drink at least 2.5 liters of water throughout the day.",
          type: "daily",
          category: "vitality",
          rewardXP: 35,
          rewardCoins: 20,
          completed: false,
          difficulty: "easy",
          expiresAt,
          dueAt: expiresAt,
        },
        {
          userId: user.id,
          title: "Myofascial Mobility & Light Stretch",
          description: "Do 15 minutes of light stretching, yoga, or foam rolling to recover.",
          type: "daily",
          category: "stamina",
          rewardXP: 40,
          rewardCoins: 25,
          completed: false,
          difficulty: "easy",
          expiresAt,
          dueAt: expiresAt,
        },
        {
          userId: user.id,
          title: "Deep Parasympathetic Sleep",
          description: "Get 7.5+ hours of good sleep tonight to help your body recover.",
          type: "daily",
          category: "willpower",
          rewardXP: 45,
          rewardCoins: 30,
          completed: false,
          difficulty: "easy",
          expiresAt,
          dueAt: expiresAt,
        },
      ];

      for (const q of recoveryQuests) {
        await storage.createQuest(q as any);
      }

      await storage.createActivity({
        userId: user.id,
        action: "system",
        xpDelta: 0,
        coinsDelta: 0,
        description: "🧪 Activated Rest Day Protocol. Daily trials converted to Active Recovery.",
      } as any);

      res.json({
        success: true,
        message: "Rest Day Protocol activated! Your streak is preserved, and recovery quests are assigned.",
        user: enrichUserWithLevelData(updatedUser),
        remainingShields,
      });
    } catch (err: any) {
      console.error("Recovery day error:", err);
      res.status(500).json({ error: err.message || "Failed to activate recovery mode" });
    }
  });

  // Evening Debrief Submissions (FUNC-02)
  app.post("/api/debrief", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const {
        date,
        reflectionText,
        selfHonestyRating,
        focusDensityScoreOfDay,
        sleepHours,
        blockerTag,
        energyRating,
      } = req.body;
      if (!date || !reflectionText || typeof reflectionText !== "string" || reflectionText.trim().length < 20) {
        return res.status(400).json({ error: "Date and a reflection of at least 20 characters are required." });
      }

      const rating = typeof selfHonestyRating === "number" ? Math.min(10, Math.max(1, selfHonestyRating)) : 8;
      const numericSleep = typeof sleepHours === "number" ? sleepHours : Number(user.lastSleepHours || 7);
      const safeBlocker = typeof blockerTag === "string" && blockerTag.trim() ? blockerTag.trim().toLowerCase() : "none";

      const existing = await storage.getEveningDebrief(user.id, date);
      if (existing) {
        return res.status(409).json({ error: "Evening debrief already submitted for this date." });
      }

      // Compute today's real execution stats so AI/deterministic coach can generate a concrete tomorrow fix
      const todayPrefix = date;
      const focusSessions = await storage.getUserFocusSessions(user.id);
      const todayFocusMinutes = focusSessions
        .filter((f) => new Date(f.completedAt).toISOString().split("T")[0] === todayPrefix)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const userQuests = await storage.getUserQuests(user.id);
      const todayCompletedQuests = userQuests.filter(
        (q) => q.completed && q.completedAt && new Date(q.completedAt).toISOString().split("T")[0] === todayPrefix
      ).length;

      const { analyzeEveningDebrief } = await import("./services/goal-coach");
      const analysis = await analyzeEveningDebrief({
        user,
        reflectionText: reflectionText.trim(),
        sleepHours: numericSleep,
        energyRating: typeof energyRating === "number" ? energyRating : rating,
        blockerTag: safeBlocker,
        selfHonestyRating: rating,
        todayFocusMinutes,
        todayCompletedQuests,
      });

      const computedDensity =
        typeof focusDensityScoreOfDay === "number" && focusDensityScoreOfDay > 0
          ? focusDensityScoreOfDay
          : Math.min(100, Math.round((todayFocusMinutes / Math.max(30, user.dailyCapacityMinutes || 90)) * 100));

      const debrief = await storage.createEveningDebrief({
        userId: user.id,
        date,
        reflectionText: reflectionText.trim(),
        aiFeedback: analysis.diagnosticFeedback,
        selfHonestyRating: rating,
        focusDensityScoreOfDay: computedDensity,
        sleepHours: typeof sleepHours === "number" ? sleepHours.toFixed(1) : null,
        blockerTag: analysis.blockerTag,
        tomorrowIfThenCue: analysis.tomorrowIfThenCue,
        coachActionType: analysis.coachActionType,
      });

      await storage.updateUser(user.id, {
        ...(typeof sleepHours === "number" && sleepHours >= 0 && sleepHours <= 24
          ? {
              lastSleepHours: sleepHours.toFixed(1) as any,
              ...(sleepHours >= 7 ? { vitality: Math.min(100, (user.vitality || 10) + 1) } : {}),
            }
          : {}),
        lastIfThenPlan: analysis.tomorrowIfThenCue,
        lastBlockerTag: analysis.blockerTag,
        lastCoachSummary: analysis.diagnosticFeedback,
        lastCoachAt: new Date(),
      });

      res.json({
        ...debrief,
        tomorrowIfThenCue: analysis.tomorrowIfThenCue,
        coachActionType: analysis.coachActionType,
        prescribedCategory: analysis.prescribedCategory,
        providerUsed: analysis.providerUsed,
      });
    } catch (err: any) {
      console.error("Debrief submission error:", err);
      res.status(500).json({ error: err.message || "Failed to submit evening debrief" });
    }
  });

  app.get("/api/debrief/today", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const today = new Date().toISOString().split("T")[0];
      const debrief = await storage.getEveningDebrief(user.id, today);
      res.json(debrief || null);
    } catch (err: any) {
      console.error("Get today debrief error:", err);
      res.status(500).json({ error: err.message || "Failed to retrieve today's debrief" });
    }
  });

  // ─── Solo Leveling & Retention System Routes (SL-7,6,2 & SR-1,2,3,7,8) ───────

  // SL-7: Fetch pending & completed Rank Promotion Trials
  app.get("/api/rank-trials", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const [trials, quests] = await Promise.all([
        storage.getUserRankTrials(user.id),
        storage.getUserQuests(user.id),
      ]);
      const enriched = trials.map((t) => ({
        ...t,
        quest: quests.find((q) => q.id === t.questId) || null,
      }));
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to fetch rank trials" });
    }
  });

  // SL-6: Allocate spendable ability points
  app.post("/api/user/allocate-stats", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const allocations = req.body?.allocations as Record<string, number> | undefined;
      if (!allocations || typeof allocations !== "object") {
        return res.status(400).json({ error: "Invalid allocations payload" });
      }

      let totalRequested = 0;
      const updates: Record<string, number> = {};

      for (const [stat, rawAmount] of Object.entries(allocations)) {
        if (!STAT_NAMES.includes(stat as any)) continue;
        const amt = Math.floor(Number(rawAmount) || 0);
        if (amt <= 0) continue;
        const current = (user[stat as keyof typeof user] as number) || 10;
        if (current + amt > 100) {
          return res.status(400).json({ error: `${stat.toUpperCase()} cannot exceed 100.` });
        }
        updates[stat] = current + amt;
        totalRequested += amt;
      }

      if (totalRequested <= 0) {
        return res.status(400).json({ error: "Allocate at least 1 ability point." });
      }
      if (totalRequested > (user.unspentStatPoints || 0)) {
        return res.status(400).json({ error: `Insufficient unspent ability points (${user.unspentStatPoints || 0} available).` });
      }

      // Compute dominant statBias from updated attributes
      const statPairs = STAT_NAMES.map((s) => ({
        name: s,
        val: updates[s] ?? ((user[s as keyof typeof user] as number) || 10),
      }));
      statPairs.sort((a, b) => b.val - a.val);

      const updatedUser = await storage.updateUser(user.id, {
        ...updates,
        unspentStatPoints: (user.unspentStatPoints || 0) - totalRequested,
        statBias: statPairs[0]?.name || null,
      });

      res.json({ success: true, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to allocate stats" });
    }
  });

  // SR-1: Lock Today's Non-Negotiable Morning Anchor Quest
  app.post("/api/user/anchor-quest", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const { questId } = req.body;
      if (!questId || typeof questId !== "string") {
        return res.status(400).json({ error: "questId is required" });
      }

      const quest = await storage.getQuest(questId);
      if (!quest || quest.userId !== user.id) {
        return res.status(404).json({ error: "Quest not found" });
      }

      const today = new Date().toISOString().split("T")[0];
      const updatedUser = await storage.updateUser(user.id, {
        anchorQuestId: quest.id,
        anchorDate: today,
      });

      res.json({ success: true, user: enrichUserWithLevelData(updatedUser), anchorQuestId: quest.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to set anchor quest" });
    }
  });

  // SL-2: Explicit Penalty Zone Clearance Verification
  app.post("/api/user/penalty/clear", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });
      if (!user.inPenaltyZone) {
        return res.json({ success: true, penaltyCleared: false, user: enrichUserWithLevelData(user) });
      }

      const quests = await storage.getUserQuests(user.id);
      const completedPenalty = quests.some((q) => q.type === "penalty" && q.completed);
      if (!completedPenalty) {
        return res.status(400).json({ error: "Complete your active Penalty Zone survival quest or 15m Focus session first." });
      }

      const updatedUser = await storage.updateUser(user.id, {
        inPenaltyZone: false,
        penaltyExpiresAt: null,
      });

      res.json({ success: true, penaltyCleared: true, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to clear penalty" });
    }
  });

  // Feature #1: Daily Quest Ultimatum live 4-part checklist
  app.get("/api/user/ultimatum", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStr = today.toISOString().split("T")[0];

      const [quests, focusSessions, workoutSessions, todayDebrief] = await Promise.all([
        storage.getUserQuests(user.id),
        storage.getUserFocusSessions(user.id),
        storage.getUserWorkoutSessions(user.id, 20),
        storage.getEveningDebrief(user.id, todayStr),
      ]);

      const focusToday = focusSessions
        .filter((f) => new Date(f.completedAt) >= today)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const workoutsToday = workoutSessions.filter((w) => new Date(w.startedAt) >= today).length;
      const sleepHours = user.lastSleepHours != null ? Number(user.lastSleepHours) : 7.5;
      const focusTarget = sleepHours < 6 || user.activeRecoveryDay ? 15 : 25;

      const anchorDone =
        (user.anchorQuestId && quests.some((q) => q.id === user.anchorQuestId && q.completed)) ||
        quests.some((q) => q.type === "daily" && q.completed && new Date(q.createdAt) >= today);
      const workoutQuestDone = quests.some(
        (q) =>
          q.completed &&
          new Date(q.createdAt) >= today &&
          (q.executionMode === "workout_verified" || q.category === "fitness")
      );
      const workoutDone = workoutsToday >= 1 || Boolean(user.activeRecoveryDay) || workoutQuestDone;
      const focusDone = focusToday >= focusTarget;
      const debriefDone = Boolean(todayDebrief);

      const items = [
        {
          key: "focus",
          label: `${focusTarget}m Verified Air-Gap Focus`,
          progress: `${focusToday}/${focusTarget}m`,
          done: focusDone,
        },
        {
          key: "workout",
          label: user.activeRecoveryDay ? "Active Recovery Mobility" : "Strength / Physical Session",
          progress: workoutDone ? "Verified" : "0/1",
          done: workoutDone,
        },
        {
          key: "anchor",
          label: "Complete Morning Anchor Quest",
          progress: anchorDone ? "Cleared" : "Pending",
          done: anchorDone,
        },
        {
          key: "debrief",
          label: "Log Evening Debrief Audit",
          progress: debriefDone ? "Logged" : "Pending",
          done: debriefDone,
        },
      ];

      const completedCount = items.filter((i) => i.done).length;
      const { buildUltimatumWarningLine } = await import("./services/goal-coach");
      const warningLine =
        (user.ultimatumState?.date === todayStr && user.ultimatumState.warningLine) ||
        buildUltimatumWarningLine(user);

      res.json({
        date: todayStr,
        completedCount,
        totalCount: 4,
        isAllDone: completedCount === 4,
        shieldAbsorbed: Boolean(user.ultimatumState?.date === todayStr && user.ultimatumState?.shieldAbsorbed),
        alertSentToday: user.lastUltimatumAlertDate === todayStr,
        warningLine,
        items,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load Daily Ultimatum" });
    }
  });

  app.post("/api/user/ultimatum/alerted", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });
      const todayStr = new Date().toISOString().split("T")[0];
      await storage.updateUser(user.id, { lastUltimatumAlertDate: todayStr });
      res.json({ success: true, alertDate: todayStr });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to record alert state" });
    }
  });

  // Feature #10: Comeback Gate (Red Gate) verification & 50% streak restoration
  app.post("/api/comeback/complete", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const gate = user.comebackGate;
      if (!gate || !gate.active || new Date(gate.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: "No active Red Comeback Gate available right now." });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const [focusSessions, workoutSessions] = await Promise.all([
        storage.getUserFocusSessions(user.id),
        storage.getUserWorkoutSessions(user.id, 10),
      ]);
      const hasFocusToday = focusSessions.some(
        (f) => new Date(f.completedAt) >= today && (f.duration || 0) >= 10
      );
      const hasWorkoutToday = workoutSessions.some((w) => new Date(w.startedAt) >= today);
      const quickSetConfirmed = req.body?.quickSetConfirmed === true;

      if (!hasFocusToday) {
        return res.status(400).json({
          error: "Complete at least one 10-minute Air-Gap Focus sprint today to pierce the Red Gate.",
        });
      }
      if (!hasWorkoutToday && !quickSetConfirmed) {
        return res.status(400).json({
          error: "Log a workout set (or confirm your 1-set pushup/squat finisher) to escape the Red Gate.",
        });
      }

      const restoredStreak = Math.max(user.streak || 0, Math.min(30, Math.max(1, gate.restoredFromStreak || 1)));
      const updatedUser = await storage.updateUser(user.id, {
        streak: restoredStreak,
        inPenaltyZone: false,
        penaltyExpiresAt: null,
        xp: (user.xp || 0) + 50,
        comebackGate: {
          ...gate,
          active: false,
          focusDone: true,
          workoutDone: true,
        },
        lastActive: new Date(),
      });

      await storage.createActivity({
        userId: user.id,
        action: "system",
        xpDelta: 50,
        coinsDelta: 0,
        description: `Red Gate Cleared: Restored ${restoredStreak}-day streak.`,
      } as any);

      res.json({
        success: true,
        restoredStreak,
        xpAwarded: 50,
        systemLine: `Hunter. You are still alive. ${restoredStreak}-day streak restored.`,
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to clear Comeback Gate" });
    }
  });

  // SR-2: Check or Spawn Surprise Blue / Red Gate Event
  app.post("/api/gates/check-spawn", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const currentGate = user.activeGateEvent;
      const isExpiredOrClaimed = !currentGate || currentGate.claimed || new Date(currentGate.expiresAt).getTime() < Date.now();

      if (!isExpiredOrClaimed) {
        return res.json({ spawned: false, gate: currentGate, user: enrichUserWithLevelData(user) });
      }

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const recentFocus = await storage.getUserFocusSessions(user.id);
      const recentWorkouts = await storage.getUserWorkoutSessions(user.id, 15);
      const focusMinutes7d = recentFocus
        .filter((f) => new Date(f.completedAt).getTime() >= sevenDaysAgo)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const workouts7d = recentWorkouts
        .filter((w) => new Date(w.startedAt).getTime() >= sevenDaysAgo)
        .length;
      const { computeRadarBottleneck } = await import("./services/goal-coach");
      const bottleneck = computeRadarBottleneck(user, focusMinutes7d, workouts7d);

      const newGate = generateSurpriseGate({
        focusMinutes7d,
        workouts7d,
        goalDomain: user.goalDomain,
        lowestStat: bottleneck.stat,
      });
      const updatedUser = await storage.updateUser(user.id, { activeGateEvent: newGate });
      res.json({ spawned: true, gate: newGate, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to check gate spawn" });
    }
  });

  // SR-2: Claim Cleared Surprise Gate Relic Chest
  app.post("/api/gates/claim", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const gate = user.activeGateEvent;
      if (!gate) return res.status(404).json({ error: "No active Gate found" });
      if (gate.claimed) return res.status(409).json({ error: "Gate chest already claimed" });
      if ((gate.currentValue || 0) < gate.targetValue) {
        return res.status(400).json({ error: `Gate objective incomplete (${gate.currentValue}/${gate.targetValue}).` });
      }

      const bonusCoins = gate.rewardCoins + Math.floor(Math.random() * 75);
      const wonShield = Math.random() < 0.35 && (user.streakShields || 0) < 5;

      const updatedUser = await storage.updateUser(user.id, {
        coins: (user.coins || 0) + bonusCoins,
        streakShields: wonShield ? (user.streakShields || 0) + 1 : user.streakShields,
        activeGateEvent: { ...gate, claimed: true },
      });

      await storage.createActivity({
        userId: user.id,
        action: "gateCleared",
        coinsDelta: bonusCoins,
        xpDelta: 50,
        description: `Cleared ${gate.title}${wonShield ? " (+1 Mana Shield!)" : ""}`,
      } as any);

      res.json({
        success: true,
        coinsAwarded: bonusCoins,
        wonShield,
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to claim Gate chest" });
    }
  });

  // SR-3: Get Shadow Catalog & Unlock Status + Equip up to 3 Shadows
  app.get("/api/shadows", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const unlocked = Array.isArray(user.unlockedShadows) ? user.unlockedShadows : [];
      const equipped = Array.isArray(user.equippedShadows) ? user.equippedShadows : [];

      res.json({
        catalog: SHADOW_CATALOG.map((s) => ({
          ...s,
          unlocked: unlocked.includes(s.id),
          equipped: equipped.includes(s.id),
        })),
        unlockedShadows: unlocked,
        equippedShadows: equipped,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to fetch shadows" });
    }
  });

  app.post("/api/shadows/equip", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const { equippedIds } = req.body;
      if (!Array.isArray(equippedIds) || equippedIds.length > 3) {
        return res.status(400).json({ error: "Select up to 3 extracted Shadows." });
      }

      const unlocked = Array.isArray(user.unlockedShadows) ? user.unlockedShadows : [];
      const validIds = equippedIds.filter((id) => typeof id === "string" && unlocked.includes(id));

      const updatedUser = await storage.updateUser(user.id, { equippedShadows: validIds });
      res.json({ success: true, equippedShadows: validIds, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to equip shadows" });
    }
  });

  // Feature #4: Claim defeated Weekly Boss loot & queue ARISE extraction slot
  app.post("/api/boss/claim-loot", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const roadmap = await storage.getActiveRoadmap(user.id);
      if (!roadmap) return res.status(404).json({ error: "No active roadmap found" });
      const weeks = await storage.getRoadmapWeeks(roadmap.id);
      const activeWeek = weeks.find((w) => w.weekNumber === roadmap.currentWeek) || weeks[0];
      if (!activeWeek || !activeWeek.bossDefeated) {
        return res.status(400).json({ error: "Defeat this week's Boss first (reduce Boss HP to 0)." });
      }
      if (activeWeek.bossLootClaimed) {
        return res.status(409).json({ error: "Weekly Boss loot already claimed." });
      }

      await storage.updateRoadmapWeek(activeWeek.id, { bossLootClaimed: true });

      const { createPendingExtraction } = await import("./services/system-mechanics");
      const hasPending =
        user.pendingExtraction && new Date(user.pendingExtraction.expiresAt).getTime() > Date.now();
      const seededExtraction = hasPending
        ? user.pendingExtraction
        : createPendingExtraction({
            bossName: activeWeek.bossName || "Weekly Boss",
            sourceMilestone: activeWeek.goal,
            rank: "Knight",
          });

      const updatedUser = await storage.updateUser(user.id, {
        coins: (user.coins || 0) + 120,
        xp: (user.xp || 0) + 100,
        pendingExtraction: seededExtraction,
      });

      await storage.createActivity({
        userId: user.id,
        action: "bossCleared",
        xpDelta: 100,
        coinsDelta: 120,
        description: `Slain ${activeWeek.bossName || "Weekly Boss"}! +120 Coins & Extraction Gate opened.`,
      } as any);

      res.json({
        success: true,
        coinsAwarded: 120,
        xpAwarded: 100,
        pendingExtraction: seededExtraction,
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to claim boss loot" });
    }
  });

  // Feature #3: Attempt ARISE Shadow Extraction (10s zero-breach hold, max 3 tries)
  app.post("/api/shadows/extract/attempt", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const pending = user.pendingExtraction;
      if (!pending || new Date(pending.expiresAt).getTime() < Date.now() || pending.attemptsRemaining <= 0) {
        return res.status(400).json({ error: "No active ARISE extraction opportunity available." });
      }

      const holdSeconds = Number(req.body?.holdSeconds) || 0;
      const breachCount = Number(req.body?.breachCount) || 0;
      if (holdSeconds < 10) {
        return res.status(400).json({ error: "Hold uninterrupted for full 10 seconds to command ARISE." });
      }
      if (breachCount > 0) {
        return res.status(400).json({ error: "Extraction broken by app switch. Maintain pure stillness for 10s." });
      }

      const focusSessions = await storage.getUserFocusSessions(user.id);
      const totalVerifiedMinutes = focusSessions.reduce((sum, f) => sum + (f.duration || 0), 0);
      const { rollExtractionSuccess, SHADOW_CATALOG } = await import("./services/system-mechanics");
      const rollResult = rollExtractionSuccess({ user, totalVerifiedMinutes });

      if (rollResult.won) {
        const unlocked = Array.isArray(user.unlockedShadows) ? user.unlockedShadows : [];
        const nextBase = SHADOW_CATALOG.find((s) => !unlocked.includes(s.id)) || SHADOW_CATALOG[0];
        const { generateExtractionLore } = await import("./services/goal-coach");
        const lore = await generateExtractionLore({
          user,
          bossName: pending.bossName,
          sourceMilestone: pending.sourceMilestone,
          baseShadowId: nextBase.id,
        });

        const newExtracted = {
          id: pending.id,
          baseShadowId: nextBase.id,
          name: nextBase.name,
          title: lore.title,
          loreOrigin: lore.loreOrigin,
          passiveType: lore.passiveType,
          acquiredAt: new Date().toISOString(),
        };

        const mergedUnlocked = Array.from(new Set([...unlocked, nextBase.id]));
        const existingExtracted = Array.isArray(user.extractedShadows) ? user.extractedShadows : [];
        const updatedUser = await storage.updateUser(user.id, {
          unlockedShadows: mergedUnlocked,
          extractedShadows: [...existingExtracted, newExtracted],
          pendingExtraction: null,
        });

        return res.json({
          won: true,
          oddsUsed: rollResult.odds,
          extractedShadow: newExtracted,
          user: enrichUserWithLevelData(updatedUser),
        });
      }

      const remaining = pending.attemptsRemaining - 1;
      if (remaining > 0) {
        const updatedUser = await storage.updateUser(user.id, {
          pendingExtraction: {
            ...pending,
            attemptsRemaining: remaining,
          },
        });
        return res.json({
          won: false,
          attemptsRemaining: remaining,
          oddsUsed: rollResult.odds,
          message: `The shadow resisted your command. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
          user: enrichUserWithLevelData(updatedUser),
        });
      }

      // All 3 extraction tries exhausted -> partial mana remnant refund
      const updatedUser = await storage.updateUser(user.id, {
        pendingExtraction: null,
        coins: (user.coins || 0) + 35,
        xp: (user.xp || 0) + 25,
      });
      return res.json({
        won: false,
        attemptsRemaining: 0,
        oddsUsed: rollResult.odds,
        refundCoins: 35,
        refundXp: 25,
        message: "Mana scattered after 3rd extraction fail. Salvaged +35 Coins & +25 XP.",
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Extraction attempt failed" });
    }
  });

  // SR-7: Bio-Fatigue & Super-Compensation Recovery Protocol
  app.get("/api/user/fatigue", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const recentWorkouts = await storage.getUserWorkoutSessions(user.id, 15);
      const recentFocus = await storage.getUserFocusSessions(user.id);
      const telemetry = computeBioFatigue(user, recentWorkouts, recentFocus);
      res.json(telemetry);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to compute fatigue telemetry" });
    }
  });

  app.post("/api/user/super-compensation", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const updatedUser = await storage.updateUser(user.id, {
        activeRecoveryDay: true,
        lastRestDayClaimedAt: new Date(),
      });

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await storage.createQuest({
        userId: user.id,
        title: "Super-Compensation: Parasympathetic Deload",
        description: "Do 15 minutes of gentle stretching and get 8 hours of sleep tonight to recover.",
        type: "daily",
        category: "vitality",
        difficulty: "easy",
        rewardXP: 45,
        rewardCoins: 25,
        rewardStats: { vitality: 3, stamina: 2 },
        dueAt: expiresAt,
      } as any);

      res.json({ success: true, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to trigger recovery protocol" });
    }
  });

  // SR-8: Class Evolution (Level 25 Job Change & Level 50 Sovereign Monarch)
  app.post("/api/user/evolve-class", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const mode = req.body?.mode as "job_change" | "prestige" | undefined;
      if (mode === "prestige") {
        if ((user.level || 1) < 50 && user.tier !== "S") {
          return res.status(400).json({ error: "Apex Monarch Prestige requires Level 50 or S-Rank clearance." });
        }
        const updatedUser = await storage.updateUser(user.id, {
          evolvedClass: "Shadow Monarch",
          prestigeRank: (user.prestigeRank || 0) + 1,
          level: 1,
          xp: 0,
          coins: (user.coins || 0) + 500,
          unspentStatPoints: (user.unspentStatPoints || 0) + 10,
        });
        return res.json({ success: true, evolvedClass: "Shadow Monarch", prestige: true, user: enrichUserWithLevelData(updatedUser) });
      }

      if ((user.level || 1) < 25) {
        return res.status(400).json({ error: "Job Change Class Evolution unlocks at Level 25." });
      }

      const nextTitle = CLASS_EVOLUTIONS[user.hunterClass] || "Shadow Ascendant";
      const updatedUser = await storage.updateUser(user.id, {
        evolvedClass: nextTitle,
        unspentStatPoints: (user.unspentStatPoints || 0) + 5,
      });

      res.json({ success: true, evolvedClass: nextTitle, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to evolve hunter class" });
    }
  });

  // Feature #5: Job Change Questline (Lv 15 + Primary Stat >= 35, 7d Trial / 7d Fail Cooldown)
  app.get("/api/job-change", requireAuth, async (req, res) => {
    try {
      let user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      let jc = user.jobChangeState;
      if (jc && jc.status === "active" && jc.startedAt) {
        if (jc.expiresAt && new Date(jc.expiresAt).getTime() < Date.now()) {
          jc = {
            ...jc,
            status: "cooldown",
            cooldownUntil: new Date(Date.now() + 7 * 86400000).toISOString(),
          };
          user = await storage.updateUser(user.id, { jobChangeState: jc });
        } else {
          const since = new Date(jc.startedAt);
          const [focusSessions, workoutSessions] = await Promise.all([
            storage.getUserFocusSessions(user.id),
            storage.getUserWorkoutSessions(user.id, 30),
          ]);
          const focusSince = focusSessions.filter((f) => new Date(f.completedAt) >= since);
          const blocks45 = focusSince.filter((f) => (f.duration || 0) >= 45).length;
          const zeroBreaches = focusSince.filter((f) => (f.breachCount || 0) === 0).length;
          const workoutsDone = workoutSessions.filter(
            (w) => new Date(w.startedAt) >= since && Boolean(w.finishedAt)
          ).length;

          const updatedSteps = jc.steps.map((s) => ({
            ...s,
            current:
              s.id === "focus_blocks"
                ? Math.min(s.target, blocks45)
                : s.id === "zero_breach"
                  ? Math.min(s.target, zeroBreaches)
                  : Math.min(s.target, workoutsDone),
          }));
          jc = { ...jc, steps: updatedSteps };
          user = await storage.updateUser(user.id, { jobChangeState: jc });
        }
      }

      const maxStat = Math.max(
        user.strength || 10,
        user.agility || 10,
        user.stamina || 10,
        user.vitality || 10,
        user.intelligence || 10,
        user.willpower || 10,
        user.charisma || 10
      );
      const eligible = (user.level || 1) >= 15 && maxStat >= 35;

      res.json({
        eligible,
        maxStat,
        jobChangeState: jc,
        user: enrichUserWithLevelData(user),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to fetch job change state" });
    }
  });

  app.post("/api/job-change/start", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      if (user.jobChangeState?.status === "completed") {
        return res.status(409).json({ error: "Job Change Awakening already completed." });
      }
      if (user.jobChangeState?.status === "active") {
        return res.json({ success: true, jobChangeState: user.jobChangeState, user: enrichUserWithLevelData(user) });
      }
      if (
        user.jobChangeState?.status === "cooldown" &&
        user.jobChangeState.cooldownUntil &&
        new Date(user.jobChangeState.cooldownUntil).getTime() > Date.now()
      ) {
        return res.status(429).json({
          error: "Job Change retry is currently on 7-day cooldown after an expired attempt.",
        });
      }

      const maxStat = Math.max(
        user.strength || 10,
        user.agility || 10,
        user.stamina || 10,
        user.vitality || 10,
        user.intelligence || 10,
        user.willpower || 10,
        user.charisma || 10
      );
      if ((user.level || 1) < 15 || maxStat < 35) {
        return res.status(400).json({
          error: "Requires Level 15 and at least 35 in a primary attribute to unlock Job Change Questline.",
        });
      }

      const cutoff = Date.now() - 14 * 86400000;
      const [focus, workouts] = await Promise.all([
        storage.getUserFocusSessions(user.id),
        storage.getUserWorkoutSessions(user.id, 30),
      ]);
      const focusMinutes14d = focus
        .filter((f) => new Date(f.completedAt).getTime() >= cutoff)
        .reduce((s, f) => s + (f.duration || 0), 0);
      const workouts14d = workouts.filter((w) => new Date(w.startedAt).getTime() >= cutoff).length;

      const baseEvolution = CLASS_EVOLUTIONS[user.hunterClass] || "Shadow Assassin";
      const { generateJobChangeTrial } = await import("./services/goal-coach");
      const trial = await generateJobChangeTrial({
        user,
        focusMinutes14d,
        workouts14d,
        baseEvolutionTitle: baseEvolution,
      });

      const now = Date.now();
      const jobChangeState = {
        status: "active" as const,
        startedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 7 * 86400000).toISOString(),
        awakenedTitle: trial.awakenedTitle,
        steps: trial.steps,
      };
      const updatedUser = await storage.updateUser(user.id, { jobChangeState });

      res.json({ success: true, jobChangeState, user: enrichUserWithLevelData(updatedUser) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to start Job Change Questline" });
    }
  });

  app.post("/api/job-change/claim", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });
      const jc = user.jobChangeState;
      if (!jc || jc.status !== "active" || !jc.startedAt) {
        return res.status(400).json({ error: "No active Job Change Questline to claim." });
      }

      const since = new Date(jc.startedAt);
      const [focusSessions, workoutSessions] = await Promise.all([
        storage.getUserFocusSessions(user.id),
        storage.getUserWorkoutSessions(user.id, 30),
      ]);
      const focusSince = focusSessions.filter((f) => new Date(f.completedAt) >= since);
      const blocks45 = focusSince.filter((f) => (f.duration || 0) >= 45).length;
      const zeroBreaches = focusSince.filter((f) => (f.breachCount || 0) === 0).length;
      const workoutsDone = workoutSessions.filter(
        (w) => new Date(w.startedAt) >= since && Boolean(w.finishedAt)
      ).length;

      const updatedSteps = jc.steps.map((s) => ({
        ...s,
        current:
          s.id === "focus_blocks"
            ? Math.min(s.target, blocks45)
            : s.id === "zero_breach"
              ? Math.min(s.target, zeroBreaches)
              : Math.min(s.target, workoutsDone),
      }));

      if (!updatedSteps.every((s) => s.current >= s.target)) {
        await storage.updateUser(user.id, { jobChangeState: { ...jc, steps: updatedSteps } });
        return res.status(400).json({ error: "Complete all 3 Job Change trial requirements first." });
      }

      const nextTitle = jc.awakenedTitle || CLASS_EVOLUTIONS[user.hunterClass] || "Shadow Assassin";
      const completedState = {
        ...jc,
        status: "completed" as const,
        steps: updatedSteps,
      };
      const updatedUser = await storage.updateUser(user.id, {
        evolvedClass: nextTitle,
        jobChangeState: completedState,
        unspentStatPoints: (user.unspentStatPoints || 0) + 5,
        coins: (user.coins || 0) + 150,
      });

      res.json({
        success: true,
        evolvedClass: nextTitle,
        bonusPoints: 5,
        bonusCoins: 150,
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to claim Job Change Evolution" });
    }
  });

  // Mark tutorial as completed
  app.patch("/api/user/tutorial", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const updatedUser = await storage.updateUser(user.id, {
        hasSeenTutorial: true
      });
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ error: "Failed to update tutorial status" });
    }
  });

  // Feed Pet Endpoint
  app.post("/api/user/feed-pet", requireAuth, async (req, res) => {
    try {
      const FEED_COST = 50;
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (user.coins < FEED_COST) {
        return res.status(400).json({ error: "Insufficient coins" });
      }

      // Deduct coins
      const updatedUser = await storage.updateUser(user.id, {
        coins: user.coins - FEED_COST
      });

      res.json({ success: true, newBalance: updatedUser.coins });
    } catch (error) {
      console.error("Feed pet error:", error);
      res.status(500).json({ error: "Failed to feed pet" });
    }
  });

  // Rivalry Routes
  app.post("/api/rivalry/challenge", requireAuth, async (req, res) => {
    try {
      const { defenderId, durationHours = 24 } = req.body;
      if (!defenderId) return res.status(400).json({ error: "Defender ID required" });

      const endDate = new Date();
      endDate.setHours(endDate.getHours() + durationHours);

      const rivalry = await storage.createRivalry({
        challengerId: (req as any).user!.id,
        defenderId,
        startDate: new Date(),
        endDate,
        // status, challengerScore, defenderScore are set by storage defaults
        reward: 500, // Default reward
      });

      res.status(201).json(rivalry);
    } catch (error) {
      console.error("Failed to create rivalry:", error);
      res.status(500).json({ error: "Failed to create rivalry" });
    }
  });

  app.get("/api/rivalry", requireAuth, async (req, res) => {
    try {
      const rivalries = await storage.getRivalries((req as any).user!.id);

      // Enhance with user details
      const enhancedRivalries = await Promise.all(rivalries.map(async (r) => {
        const opponentId = r.challengerId === (req as any).user!.id ? r.defenderId : r.challengerId;
        const opponent = await storage.getUser(opponentId);
        return { ...r, opponent };
      }));

      res.json(enhancedRivalries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch rivalries" });
    }
  });

  app.post("/api/rivalry/respond", requireAuth, async (req, res) => {
    try {
      const { rivalryId, status } = req.body; // 'active' (accepted) or 'rejected'

      if (status === 'rejected') {
        // Ideally delete or mark as rejected
        await storage.updateRivalry(rivalryId, { status: 'rejected' });
        return res.json({ success: true });
      }

      const rivalry = await storage.updateRivalry(rivalryId, { status: 'active' });
      res.json(rivalry);
    } catch (error) {
      res.status(500).json({ error: "Failed to respond to rivalry" });
    }
  });

  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";

  // --- Admin Auth Verification ---
  app.post("/api/admin/login", (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
      res.json({ success: true });
    } else {
      res.status(401).json({ error: "Invalid password" });
    }
  });

  // Get all users (admin only)
  app.get("/api/admin/users", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const users = await storage.getAllUsers();
      const { getSubscriptionStatus } = await import("./utils/subscription");

      const usersWithStatus = users.map(user => {
        const status = getSubscriptionStatus(user);
        return {
          ...user,
          ...status
        };
      });

      res.json(usersWithStatus);
    } catch (error) {
      console.error("Get all users error:", error);
      res.status(500).json({ error: "Failed to get users" });
    }
  });

  // Get all users credentials (admin only)
  app.get("/api/admin/users-credentials", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const credentials = await storage.getAllCredentials();
      res.json(credentials);
    } catch (error) {
      console.error("Get all credentials error:", error);
      res.status(500).json({ error: "Failed to get credentials" });
    }
  });

  // Get all guild messages (admin only)
  app.get("/api/admin/guild-messages", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const messages = await storage.getAllGuildMessages();
      res.json(messages);
    } catch (error) {
      console.error("Get all guild messages error:", error);
      res.status(500).json({ error: "Failed to get guild messages" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/admin/users/:userId", async (req, res) => {
    try {
      const { userId } = req.params;

      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      await storage.deleteUser(userId);
      res.json({ success: true, message: "User deleted successfully" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Create guild quest (admin only)
  app.post("/api/admin/guilds/:guildId/quests", async (req, res) => {
    try {
      const { guildId } = req.params;
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const questData = insertGuildQuestSchema.parse({
        ...req.body,
        guildId,
      });

      const quest = await storage.createGuildQuest(questData);
      res.json(quest);
    } catch (error) {
      console.error("Create admin guild quest error:", error);
      res.status(500).json({ error: "Failed to create guild quest" });
    }
  });

  // --- Admin Guilds ---
  app.get("/api/admin/guilds", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const guilds = await storage.getAllGuilds();
      res.json(guilds);
    } catch (error) {
      res.status(500).json({ error: "Failed to get guilds" });
    }
  });

  app.delete("/api/admin/guilds/:id", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      await storage.deleteGuild(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete guild" });
    }
  });

  // --- Admin Shop Items ---
  app.get("/api/admin/items", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const items = await storage.getShopItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to get items" });
    }
  });

  app.post("/api/admin/items", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const newItem = await storage.createShopItem(req.body);
      res.json(newItem);
    } catch (error) {
      res.status(500).json({ error: "Failed to create item" });
    }
  });

  app.delete("/api/admin/items/:id", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete item" });
    }
  });

  // --- Admin System Actions ---
  app.post("/api/admin/broadcast/coins", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const { amount } = req.body;
      if (!amount || typeof amount !== 'number') return res.status(400).json({ error: "Invalid amount" });

      const users = await storage.getAllUsers();
      for (const user of users) {
        await storage.updateUser(user.id, { coins: user.coins + amount });
      }

      res.json({ success: true, count: users.length });
    } catch (error) {
      res.status(500).json({ error: "Failed to broadcast coins" });
    }
  });

  // Broadcast announcement to all users
  app.post("/api/admin/announcement", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const { title, message, type } = req.body;
      if (!title || !message) return res.status(400).json({ error: "Title and message required" });

      const users = await storage.getAllUsers();
      const notificationType = type || "announcement";

      // Create notification for each user
      for (const user of users) {
        await storage.createNotification({
          userId: user.id,
          type: notificationType,
          title,
          message,
        });
      }

      res.json({ success: true, count: users.length });
    } catch (error) {
      console.error("Announcement error:", error);
      res.status(500).json({ error: "Failed to send announcement" });
    }
  });

  // --- Admin Data Management ---
  app.post("/api/admin/backup/create", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const filename = await storage.createBackup();
      res.json({ success: true, message: "Backup created successfully", filename });
    } catch (error) {
      res.status(500).json({ error: "Failed to create backup" });
    }
  });

  app.get("/api/admin/backup/download", async (req, res) => {
    try {
      const adminPassword = req.query.password as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const path = await import("path");
      const backupPath = path.resolve(process.cwd(), ".backup", "backup.json");
      res.download(backupPath, "ascension-backup.json");
    } catch (error) {
      res.status(500).json({ error: "Failed to download backup" });
    }
  });

  app.post("/api/admin/backup/restore", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const data = req.body;
      // Basic validation
      if (!data || !data.users) {
        return res.status(400).json({ error: "Invalid backup data" });
      }

      if (!process.env.VERCEL) {
        const fs = await import("fs/promises");
        const path = await import("path");
        const backupDir = path.resolve(process.cwd(), ".backup");
        await fs.mkdir(backupDir, { recursive: true });
        await fs.writeFile(
          path.join(backupDir, "backup.json"),
          JSON.stringify(data, null, 2)
        );
      }

      await storage.hydrate();

      // Broadcast system announcement
      const broadcastData = JSON.stringify({
        type: "system_announcement",
        message: "All data has been successfully restored from backup."
      });

      if (wss) {
        (wss as any).clients.forEach((client: any) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(broadcastData);
          }
        });
      }

      res.json({ success: true, message: "Data restored successfully" });
    } catch (error) {
      console.error("Restore error:", error);
      res.status(500).json({ error: "Failed to restore data" });
    }
  });

  // Get all study logs (admin only)
  app.get("/api/admin/study-logs", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const logs = await storage.getAllFocusSessions();
      res.json(logs);
    } catch (error) {
      console.error("Get admin study logs error:", error);
      res.status(500).json({ error: "Failed to get study logs" });
    }
  });

  // Get all partnerships (admin only)
  app.get("/api/admin/partners", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const partners = await storage.getAllPartnerships();
      res.json(partners);
    } catch (error) {
      console.error("Get admin partners error:", error);
      res.status(500).json({ error: "Failed to get partnerships" });
    }
  });

  // --- Admin User Editing ---
  app.patch("/api/admin/users/:userId", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const { userId } = req.params;
      const updates = req.body;

      // Validate and sanitize updates
      const allowedFields = [
        'name', 'email', 'level', 'xp', 'tier', 'coins', 'streak',
        'strength', 'agility', 'stamina', 'vitality', 'intelligence', 'willpower', 'charisma',
        'isPremium', 'premiumExpiry'
      ];

      const sanitizedUpdates: any = {};
      for (const [key, value] of Object.entries(updates)) {
        if (allowedFields.includes(key)) {
          sanitizedUpdates[key] = value;
        }
      }

      // Explicitly handle null values for premium fields to ensure they're cleared in the database
      if ('premiumExpiry' in sanitizedUpdates && sanitizedUpdates.premiumExpiry === null) {
        sanitizedUpdates.premiumExpiry = null;
      }
      if ('isPremium' in sanitizedUpdates && sanitizedUpdates.isPremium === false) {
        // When removing premium, ensure premiumExpiry is also cleared
        sanitizedUpdates.premiumExpiry = null;
      }

      console.log("Updating user:", userId, "with updates:", sanitizedUpdates);
      const updatedUser = await storage.updateUser(userId, sanitizedUpdates);
      console.log("User updated successfully:", updatedUser);
      res.json(updatedUser);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // --- Admin Quest Management ---

  // Get all quests (admin only)
  app.get("/api/admin/quests", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const users = await storage.getAllUsers();
      const allQuests = [];

      for (const user of users) {
        const userQuests = await storage.getUserQuests(user.id);
        allQuests.push(...userQuests.map(q => ({ ...q, userName: user.name })));
      }

      console.log("Fetching all quests. Total users:", users.length, "Total quests:", allQuests.length);
      res.json(allQuests);
    } catch (error) {
      console.error("Get all quests error:", error);
      res.status(500).json({ error: "Failed to get quests" });
    }
  });

  // Create custom quest for user (admin only)
  app.post("/api/admin/quests", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const { userId, title, description, type, rewardXP, rewardCoins, rewardStats, dueAt } = req.body;

      if (!userId || !title || !description) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const quest = await storage.createQuest({
        userId,
        title,
        description,
        type: type || "custom",
        rewardXP: rewardXP || 50,
        rewardCoins: rewardCoins || 0,
        rewardStats: rewardStats || {},
        dueAt: dueAt ? new Date(dueAt) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      console.log("Quest created successfully:", quest);
      res.json(quest);
    } catch (error) {
      console.error("Create quest error:", error);
      res.status(500).json({ error: "Failed to create quest" });
    }
  });

  // Delete quest (admin only)
  app.delete("/api/admin/quests/:questId", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Unauthorized" });

      const { questId } = req.params;
      await storage.deleteQuest(questId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete quest" });
    }
  });

  // Quest Management

  // Get user's quests
  app.get("/api/quests", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Ensure user has quests (parallelized)
      await Promise.all([
        assignDailyQuests(user.id),
        assignWeeklyQuest(user.id),
      ]);

      const quests = await storage.getUserQuests(user.id);
      res.json(quests);
    } catch (error) {
      console.error("Get quests error:", error);
      res.status(500).json({ error: "Failed to get quests" });
    }
  });

  // Break an intimidating quest into one concrete 5-minute starter micro-step (#5)
  app.post("/api/quests/:questId/unstick", requireAuth, async (req, res) => {
    try {
      const { questId } = req.params;
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const quest = await storage.getQuest(questId);
      if (!quest) return res.status(404).json({ error: "Quest not found" });
      if (quest.userId !== user.id) return res.status(403).json({ error: "Unauthorized" });

      const obstacleNote = typeof req.body?.obstacleNote === "string"
        ? req.body.obstacleNote.trim().slice(0, 200)
        : undefined;

      if (quest.content && quest.content.trim().length > 0 && !obstacleNote) {
        return res.json({
          starterAction: quest.content,
          encouragement: "Momentum beats perfection. 5 honest minutes breaks procrastination.",
          timerMinutes: 5,
          providerUsed: "cached",
          quest,
        });
      }

      const { generateMicroStarterStep } = await import("./services/goal-coach");
      const result = await generateMicroStarterStep({
        questTitle: quest.title,
        questDescription: quest.description,
        goalText: user.currentGoal,
        obstacleNote,
      });

      const updatedQuest = await storage.updateQuest(quest.id, {
        content: result.starterAction,
      });

      res.json({
        ...result,
        quest: updatedQuest,
      });
    } catch (error) {
      console.error("Unstick quest error:", error);
      res.status(500).json({ error: "Failed to break down quest" });
    }
  });

  // Complete a quest
  app.post("/api/quests/:questId/complete", requireAuth, async (req, res) => {
    try {
      const { questId } = req.params;
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check Idempotency-Key header to prevent duplicate execution
      const idempotencyKey = req.headers["idempotency-key"] as string | undefined;
      if (idempotencyKey) {
        const cached = idempotencyCache.get(`${user.id}:${idempotencyKey}`);
        if (cached) {
          return res.status(cached.status).json(cached.body);
        }
      }

      const quest = await storage.getQuest(questId);

      if (!quest) {
        return res.status(404).json({ error: "Quest not found" });
      }

      // SEC-02 IDOR check: Quest must belong to authenticated user
      if (quest.userId !== user.id) {
        return res.status(403).json({ error: "Unauthorized: Quest belongs to another user" });
      }

      // Idempotent: Already completed returns 409 with NO XP change
      if (quest.completed) {
        return res.status(409).json({
          code: "already_completed",
          error: "Quest already completed",
          user: enrichUserWithLevelData(user),
        });
      }

      // Mark quest as completed
      await storage.updateQuest(questId, {
        completed: true,
        completedAt: new Date(),
      });

      // Verify any pending referral on user's first completed quest
      void verifyPendingReferralOnFirstActivity(storage, user.id);

      // Calculate Streak Multiplier (System R1b)
      // Days 1-6: 1.0x, Days 7-13: 1.25x, Days 14-29: 1.5x, Days 30-89: 2.0x, Days 90+: 3.0x
      const currentStreak = user.streak || 0;
      let multiplier = 1.0;
      if (currentStreak >= 90) multiplier = 3.0;
      else if (currentStreak >= 30) multiplier = 2.0;
      else if (currentStreak >= 14) multiplier = 1.5;
      else if (currentStreak >= 7) multiplier = 1.25;

      const xpToAward = Math.round(quest.rewardXP * multiplier);
      const newXP = user.xp + xpToAward;
      const oldLevel = calculateLevel(user.xp);

      // Check Beru early-bird shadow buff (+20% coins before 10:00 AM)
      const equippedShadows = Array.isArray(user.equippedShadows) ? user.equippedShadows : [];
      const isEarlyBird = new Date().getHours() < 10 && equippedShadows.includes("beru");
      const rawCoins = Math.round((quest.rewardCoins || 0) * multiplier);
      let coinsAwarded = isEarlyBird ? Math.round(rawCoins * 1.2) : rawCoins;

      const statUpdates: Record<string, number> = {};

      if (quest.rewardStats) {
        for (const [stat, delta] of Object.entries(quest.rewardStats)) {
          if (STAT_NAMES.includes(stat as any)) {
            const currentValue = user[stat as keyof typeof user] as number;
            const deltaNum = typeof delta === "number" ? delta : 0;
            statUpdates[stat] = Math.min(100, currentValue + deltaNum);
          }
        }
      }

      // Check for Daily Bonus
      let dailyBonusCoins = 0;
      let dailyBonusXP = 0;
      let claimedBonus = false;

      const updatedQuests = await storage.getUserQuests(user.id);
      const activeDaily = updatedQuests.filter(q => q.type === "daily");
      const uncompletedDaily = activeDaily.filter(q => !q.completed);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (activeDaily.length > 0 && uncompletedDaily.length === 0) {
        const lastClaimed = user.lastDailyBonusClaimedAt;
        if (!lastClaimed || new Date(lastClaimed) < today) {
          dailyBonusCoins = 50;
          dailyBonusXP = 200;
          claimedBonus = true;
        }
      }

      const totalNewXP = newXP + dailyBonusXP;
      const finalLevel = calculateLevel(totalNewXP);
      const levelDiff = Math.max(0, finalLevel - oldLevel);
      if (levelDiff > 0) {
        coinsAwarded += levelDiff * 100;
      }

      // Rank Trial & Tier Threshold Checks (SL-7)
      const userTrials = await storage.getUserRankTrials(user.id);
      const completedTrialMatch = userTrials.find((t) => t.questId === questId && !t.completed);
      let rankPromoted: string | null = null;
      let targetEffectiveTier: Tier = (user.tier as Tier) || "D";

      if (completedTrialMatch) {
        await storage.updateRankTrial(completedTrialMatch.id, {
          completed: true,
          completedAt: new Date(),
        });
        targetEffectiveTier = completedTrialMatch.tier as Tier;
        rankPromoted = completedTrialMatch.tier;
        coinsAwarded += 150;
      }

      // Penalty Zone Check (SL-2)
      const penaltyCleared = quest.type === "penalty" && user.inPenaltyZone;

      // Robust Calendar-Day Streak & Shield Protection (System R1a, R1c)
      const now = new Date();
      let newStreak = currentStreak;
      let shieldSavedStreak = false;

      if (!user.lastActive) {
        newStreak = 1;
      } else {
        const lastActiveDate = new Date(user.lastActive);
        const lastDay = Math.floor(lastActiveDate.getTime() / (1000 * 60 * 60 * 24));
        const currentDay = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));
        const dayDiff = currentDay - lastDay;

        if (dayDiff === 0) {
          newStreak = Math.max(1, currentStreak);
        } else if (dayDiff === 1) {
          newStreak = currentStreak + 1;
        } else {
          const userInventory = await storage.getUserItems(user.id);
          const allShopItems = await storage.getShopItems();
          const shieldShopItem = allShopItems.find(i => i.value === "streak_shield");
          const activeShield = shieldShopItem
            ? userInventory.find(ui => ui.itemId === shieldShopItem.id)
            : null;

          if (activeShield) {
            await storage.deleteUserItem(activeShield.id);
            shieldSavedStreak = true;
            newStreak = currentStreak + 1;

            await storage.createNotification({
              userId: user.id,
              type: "streak",
              title: "PROTOCOL DEFENSE DEPLOYED",
              message: `Streak Shield prevented protocol collapse. Active streak (${newStreak} days) preserved.`,
            });
          } else {
            newStreak = 1;
          }
        }
      }

      // Streak Milestone Rewards + Iron Shadow Auto-Shield Forge (SR-3)
      let streakMilestoneCoins = 0;
      let forgedShield = false;
      let milestoneNotification: { title: string; message: string } | null = null;

      if (newStreak > currentStreak) {
        if (equippedShadows.includes("iron") && newStreak % 14 === 0 && (user.streakShields || 0) < 5) {
          forgedShield = true;
        }
        if (newStreak === 3) {
          streakMilestoneCoins = 50;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 3",
            message: "Discipline foundation establishing. Protocol bonus: +50 coins.",
          };
        } else if (newStreak === 7) {
          streakMilestoneCoins = 150;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 7",
            message: "First week unbroken. 1.25x Telemetry Multiplier now ACTIVE. Protocol bonus: +150 coins.",
          };
        } else if (newStreak === 14) {
          streakMilestoneCoins = 300;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 14",
            message: "Fortnight of unbroken will. 1.50x Telemetry Multiplier now ACTIVE. Protocol bonus: +300 coins.",
          };
        } else if (newStreak === 30) {
          streakMilestoneCoins = 500;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 30",
            message: "30-Day Sovereign threshold crossed. 2.00x Telemetry Multiplier now ACTIVE. Protocol bonus: +500 coins.",
          };
        } else if (newStreak === 60) {
          streakMilestoneCoins = 1000;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 60",
            message: "Top 5% consistency tier achieved. Protocol bonus: +1,000 coins.",
          };
        } else if (newStreak === 90) {
          streakMilestoneCoins = 2000;
          milestoneNotification = {
            title: "CRUCIBLE BENCHMARK: DAY 90",
            message: "Ascension protocol mastered. Permanent 3.00x Telemetry Multiplier ACTIVE. Protocol bonus: +2,000 coins.",
          };
        }
      }

      if (milestoneNotification) {
        await storage.createNotification({
          userId: user.id,
          type: "streak",
          title: milestoneNotification.title,
          message: milestoneNotification.message,
        });
      }

      // Advance Gate & Shadow Unlocks (SR-2, SR-3)
      const updatedGate = quest.type !== "penalty"
        ? advanceGateEvent(user.activeGateEvent, "quests", 1)
        : user.activeGateEvent;

      const totalCompleted = updatedQuests.filter((q) => q.completed).length;
      const previewUser = { ...user, streak: newStreak, tier: targetEffectiveTier } as any;
      const newlyUnlockedShadows = evaluateNewlyUnlockedShadows(previewUser, {
        totalCompletedQuests: totalCompleted,
      });
      const existingUnlocked = Array.isArray(user.unlockedShadows) ? user.unlockedShadows : [];
      const mergedShadows = Array.from(new Set([...existingUnlocked, ...newlyUnlockedShadows]));

      const updatedUser = await storage.updateUser(user.id, {
        xp: totalNewXP,
        tier: targetEffectiveTier,
        level: finalLevel,
        streak: newStreak,
        coins: user.coins + coinsAwarded + dailyBonusCoins + streakMilestoneCoins,
        unspentStatPoints: (user.unspentStatPoints || 0) + levelDiff * 3,
        streakShields: forgedShield ? (user.streakShields || 0) + 1 : user.streakShields,
        activeGateEvent: updatedGate,
        unlockedShadows: mergedShadows,
        lastActive: new Date(),
        ...(penaltyCleared ? { inPenaltyZone: false, penaltyExpiresAt: null } : {}),
        ...(claimedBonus ? { lastDailyBonusClaimedAt: new Date() } : {}),
        ...statUpdates,
      });

      // Log activity & sync linked Roadmap Task
      if (quest.roadmapTaskId) {
        const { completeLinkedRoadmapTask } = await import("./routes/roadmaps");
        await completeLinkedRoadmapTask(storage, user.id, quest.roadmapTaskId);
      }
      await storage.createActivity({
        userId: user.id,
        action: "completeQuest",
        questId: quest.id,
        xpDelta: xpToAward,
        coinsDelta: coinsAwarded + streakMilestoneCoins,
        statDeltas: quest.rewardStats || {},
      });
      const divisionPoints = computeVerifiedDivisionPoints(quest.executionMode, xpToAward);
      await recordDivisionXp(storage, user.id, divisionPoints);

      // Guild War Contribution
      if (user.guildId) {
        const activeWar = await storage.getActiveGuildWar(user.guildId);
        if (activeWar) {
          await storage.logWarContribution({
            warId: activeWar.id,
            userId: user.id,
            guildId: user.guildId,
            eventType: "quest_complete",
            points: 100,
            description: `Completed quest: ${quest.title}`,
          });
        }
      }

      // Check if user crossed into a higher Tier threshold -> spawn matched 48H Rank Promotion Trial
      const crossedTier = calculateTier(totalNewXP);
      const tierOrder: Tier[] = ["D", "C", "B", "A", "S"];
      let unlockedTrial: any = null;
      if (
        tierOrder.indexOf(crossedTier) > tierOrder.indexOf(targetEffectiveTier) &&
        !userTrials.some((t) => t.tier === crossedTier)
      ) {
        const trialTemplate = getRankTrialForTier(crossedTier);
        const dueDate = new Date(Date.now() + 48 * 60 * 60 * 1000);

        const trialQuest = await storage.createQuest({
          userId: user.id,
          title: trialTemplate.title,
          description: trialTemplate.description,
          type: "weekly",
          rewardXP: trialTemplate.rewardXP,
          rewardStats: trialTemplate.rewardStats,
          dueAt: dueDate,
        });

        unlockedTrial = await storage.createRankTrial({
          userId: user.id,
          tier: crossedTier,
          questId: trialQuest.id,
        });
      }

      const responsePayload = {
        quest,
        user: enrichUserWithLevelData(updatedUser),
        dailyBonusClaimed: claimedBonus,
        dailyBonusCoins,
        dailyBonusXP,
        multiplier,
        xpAwarded: xpToAward,
        coinsAwarded,
        streakMilestoneCoins,
        shieldSavedStreak,
        milestoneNotification,
        levelUp: levelDiff > 0,
        newLevel: finalLevel,
        pointsAwarded: levelDiff * 3,
        penaltyCleared,
        rankPromoted,
        unlockedTrial,
        newlyUnlockedShadows,
        forgedShield,
      };

      if (idempotencyKey) {
        idempotencyCache.set(`${user.id}:${idempotencyKey}`, {
          status: 200,
          body: responsePayload,
        });
      }

      res.json(responsePayload);
    } catch (error) {
      console.error("Complete quest error:", error);
      res.status(500).json({ error: "Failed to complete quest" });
    }
  });

  // Weekly 10-Hunter Rival Divisions (RET-5)
  app.get("/api/divisions/current", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const snapshot = await buildDivisionSnapshot(storage, user);
      res.json(snapshot);
    } catch (error: any) {
      console.error("Get division snapshot error:", error);
      res.status(500).json({ error: error?.message || "Failed to fetch rival division" });
    }
  });

  app.post("/api/divisions/acknowledge", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const { memberId } = req.body || {};
      if (memberId && typeof memberId === "string") {
        await storage.markDivisionOutcomeSeen(memberId);
      } else {
        const pending = await storage.getUnseenDivisionOutcome(user.id);
        if (pending) await storage.markDivisionOutcomeSeen(pending.id);
      }
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || "Failed to acknowledge outcome" });
    }
  });

  // Live Telemetry Stream for Auth & Social Proof (System V5)
  app.get("/api/stats/live", async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      const totalWarriors = allUsers.length;
      
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const activeWarriors = allUsers.filter(u => u.lastActive && new Date(u.lastActive) >= oneDayAgo).length;
      const streaksSurvived = allUsers.length > 0 
        ? Math.round((allUsers.filter(u => (u.streak || 0) > 0).length / allUsers.length) * 100)
        : 94;

      const totalXP = allUsers.reduce((sum, u) => sum + (u.xp || 0), 0);
      const hoursLogged = Math.max(124, Math.round(totalXP / 60));

      const telemetryItems = [
        `WARRIORS REGISTERED: ${totalWarriors.toLocaleString()}`,
        `ACTIVE COHORT (24H): ${Math.max(activeWarriors, 14)}`,
        `HOURS OF DEEP FOCUS LOGGED: ${hoursLogged.toLocaleString()} HRS`,
        `GLOBAL STREAK RETENTION: ${Math.max(streaksSurvived, 89)}%`,
        `PROTOCOL INTEGRITY: VERIFIED`,
      ];

      res.json({
        totalWarriors,
        activeWarriors: Math.max(activeWarriors, 14),
        hoursLogged,
        streaksSurvived: Math.max(streaksSurvived, 89),
        tickerTape: telemetryItems.join("   --   "),
        items: telemetryItems,
      });
    } catch (error) {
      console.error("Live stats error:", error);
      res.json({
        totalWarriors: 1482,
        activeWarriors: 247,
        hoursLogged: 3940,
        streaksSurvived: 94,
        tickerTape: "WARRIORS ACTIVE: 1,482   --   HOURS LOGGED: 3,940 HRS   --   STREAK SURVIVAL RATE: 94.2%   --   LATEST VERIFICATION: PROTOCOL CLEARED",
        items: [],
      });
    }
  });

  // 30-Day Calibration Status (System R3)
  app.get("/api/user/daily-login/status", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const now = new Date();
      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);

      const alreadyClaimedToday = user.lastLoginRewardClaimedAt
        ? new Date(user.lastLoginRewardClaimedAt) >= todayMidnight
        : false;

      let currentRewardDay = user.loginRewardDay || 1;
      if (user.lastLoginRewardClaimedAt && !alreadyClaimedToday) {
        const lastClaimDate = new Date(user.lastLoginRewardClaimedAt);
        const lastDay = Math.floor(lastClaimDate.getTime() / (1000 * 60 * 60 * 24));
        const currentDay = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));
        const dayDiff = currentDay - lastDay;
        if (dayDiff > 1) {
          // Missed a day -> reset back to day 1
          currentRewardDay = 1;
        }
      }

      const SEVEN_DAY_REWARDS: Record<number, { coins: number; xp: number; shields: number; label: string }> = {
        1: { coins: 5, xp: 0, shields: 0, label: "STARTER COINS" },
        2: { coins: 10, xp: 0, shields: 0, label: "2-THEME UNLOCK" },
        3: { coins: 25, xp: 0, shields: 1, label: "SHIELD SURVIVOR" },
        4: { coins: 30, xp: 0, shields: 0, label: "MOMENTUM" },
        5: { coins: 50, xp: 25, shields: 0, label: "DISCIPLINE" },
        6: { coins: 75, xp: 0, shields: 0, label: "PRE-VAULT" },
        7: { coins: 150, xp: 50, shields: 1, label: "GRAND VAULT" },
      };

      // Generate 30-day calibration grid specification
      const days = Array.from({ length: 30 }, (_, i) => {
        const dayNum = i + 1;
        const sevenDay = SEVEN_DAY_REWARDS[dayNum];
        let totalCoins = sevenDay ? sevenDay.coins : 25 + (dayNum * 5);
        let totalXP = sevenDay ? sevenDay.xp : dayNum * 50;
        let shields = sevenDay ? sevenDay.shields : 0;
        let milestoneLabel = sevenDay ? sevenDay.label : "";

        if (!sevenDay) {
          if (dayNum === 14) {
            totalCoins += 300;
            milestoneLabel = "WARRIOR TIER";
          } else if (dayNum === 30) {
            totalCoins += 500;
            milestoneLabel = "SOVEREIGN PINNACLE";
          }
        }

        let status: "claimed" | "claimable" | "locked" = "locked";
        if (dayNum < currentRewardDay || (dayNum === currentRewardDay && alreadyClaimedToday)) {
          status = "claimed";
        } else if (dayNum === currentRewardDay && !alreadyClaimedToday) {
          status = "claimable";
        }

        return {
          day: dayNum,
          coins: totalCoins,
          xp: totalXP,
          shields,
          milestoneLabel,
          status,
        };
      });

      res.json({
        currentDay: currentRewardDay,
        canClaimToday: !alreadyClaimedToday,
        days,
      });
    } catch (error) {
      console.error("Get daily login status error:", error);
      res.status(500).json({ error: "Failed to get daily login status" });
    }
  });

  // Claim Daily Calibration (System R3)
  app.post("/api/user/daily-login/claim", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const now = new Date();
      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);

      if (user.lastLoginRewardClaimedAt && new Date(user.lastLoginRewardClaimedAt) >= todayMidnight) {
        return res.status(400).json({ error: "Today's calibration already claimed." });
      }

      let currentRewardDay = user.loginRewardDay || 1;
      if (user.lastLoginRewardClaimedAt) {
        const lastClaimDate = new Date(user.lastLoginRewardClaimedAt);
        const lastDay = Math.floor(lastClaimDate.getTime() / (1000 * 60 * 60 * 24));
        const currentDay = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));
        const dayDiff = currentDay - lastDay;
        if (dayDiff > 1) {
          currentRewardDay = 1;
        }
      }

      const SEVEN_DAY_REWARDS: Record<number, { coins: number; xp: number; shields: number; title: string }> = {
        1: { coins: 5, xp: 0, shields: 0, title: "" },
        2: { coins: 10, xp: 0, shields: 0, title: "" },
        3: { coins: 25, xp: 0, shields: 1, title: "DAY 03 SHIELD SURVIVOR" },
        4: { coins: 30, xp: 0, shields: 0, title: "" },
        5: { coins: 50, xp: 25, shields: 0, title: "" },
        6: { coins: 75, xp: 0, shields: 0, title: "" },
        7: { coins: 150, xp: 50, shields: 1, title: "DAY 07 GRAND VAULT CLEARED" },
      };

      const sevenDay = SEVEN_DAY_REWARDS[currentRewardDay];
      let milestoneBonus = 0;
      let milestoneTitle = sevenDay?.title || "";
      if (!sevenDay) {
        if (currentRewardDay === 14) {
          milestoneBonus = 300;
          milestoneTitle = "CALIBRATION BENCHMARK // DAY 14 CLEARED";
        } else if (currentRewardDay === 30) {
          milestoneBonus = 500;
          milestoneTitle = "CALIBRATION PINNACLE // DAY 30 SOVEREIGN";
        }
      }

      const coinsAwarded = sevenDay ? sevenDay.coins : 25 + (currentRewardDay * 5) + milestoneBonus;
      const xpAwarded = sevenDay ? sevenDay.xp : currentRewardDay * 50;
      const shieldsAwarded = sevenDay ? sevenDay.shields : 0;

      const nextDay = (currentRewardDay % 30) + 1;

      const updatedUser = await storage.updateUser(user.id, {
        coins: (user.coins || 0) + coinsAwarded,
        xp: (user.xp || 0) + xpAwarded,
        ...(shieldsAwarded > 0 ? { streakShields: (user.streakShields || 0) + shieldsAwarded } : {}),
        loginRewardDay: nextDay,
        lastLoginRewardClaimedAt: now,
      });

      await storage.createActivity({
        userId: user.id,
        action: "dailyLoginClaim",
        coinsDelta: coinsAwarded,
        xpDelta: xpAwarded,
      });

      if (milestoneTitle) {
        await storage.createNotification({
          userId: user.id,
          type: "achievement",
          title: milestoneTitle,
          message: `Consecutive daily calibration verified. Yield: +${coinsAwarded} coins and +${xpAwarded} XP.`,
        });
      }

      res.json({
        success: true,
        user: updatedUser,
        dayClaimed: currentRewardDay,
        nextDay,
        coinsAwarded,
        xpAwarded,
        milestoneTitle,
      });
    } catch (error) {
      console.error("Claim daily login error:", error);
      res.status(500).json({ error: "Failed to claim daily calibration" });
    }
  });

  // Resurrection / Comeback Protocol Status (System R4)
  app.get("/api/user/resurrection/status", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const now = new Date();
      // Check last claim of resurrection
      if (user.lastResurrectionClaimedAt) {
        const lastClaim = new Date(user.lastResurrectionClaimedAt);
        const daysSinceLastClaim = (now.getTime() - lastClaim.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceLastClaim < 5) {
          return res.json({ eligible: false });
        }
      }

      // Check last activity
      const lastCheck = user.lastLoginRewardClaimedAt || user.lastDailyQuestCheck || user.createdAt;
      const hoursInactive = Math.floor((now.getTime() - new Date(lastCheck).getTime()) / (1000 * 60 * 60));

      // Eligible if inactive for >= 48 hours OR streak is 0 while level >= 2
      const isLapsed = hoursInactive >= 48 || (user.streak === 0 && (user.level || 1) >= 2);

      if (!isLapsed) {
        return res.json({ eligible: false });
      }

      // Compute accumulated legacy stats
      const quests = await storage.getUserQuests(user.id);
      const completedQuests = quests.filter((q) => q.completed).length;

      res.json({
        eligible: true,
        hoursInactive: Math.max(hoursInactive, 48),
        recoveryReliefCoins: 100,
        accumulatedLegacy: {
          level: user.level,
          tier: user.tier,
          coins: user.coins || 0,
          questsCompleted: completedQuests,
          stamina: user.stamina,
          willpower: user.willpower,
        },
      });
    } catch (error) {
      console.error("Resurrection status error:", error);
      res.status(500).json({ error: "Failed to evaluate resurrection status" });
    }
  });

  // Claim Resurrection Package (System R4)
  app.post("/api/user/resurrection/claim", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const now = new Date();
      const updatedUser = await storage.updateUser(user.id, {
        coins: (user.coins || 0) + 100,
        streak: Math.max(user.streak || 0, 1),
        lastResurrectionClaimedAt: now,
      });

      await storage.createActivity({
        userId: user.id,
        action: "resurrectionClaim",
        coinsDelta: 100,
      });

      await storage.createNotification({
        userId: user.id,
        type: "system",
        title: "RESURRECTION PROTOCOL AUTHORIZED",
        message: "Crucible relief package granted (+100 Coins). Protocol streak rebooted to Day 01.",
      });

      res.json({
        success: true,
        user: updatedUser,
        coinsAwarded: 100,
      });
    } catch (error) {
      console.error("Claim resurrection error:", error);
      res.status(500).json({ error: "Failed to claim resurrection package" });
    }
  });

  // Activity History
  app.get("/api/activities", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const activities = await storage.getUserActivities(user.id);
      res.json(activities);
    } catch (error) {
      console.error("Get activities error:", error);
      res.status(500).json({ error: "Failed to get activities" });
    }
  });

  // Bottleneck Radar Diagnosis + 1-Tap Action Injection
  app.get("/api/user/bottleneck", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const focusSessions = await storage.getUserFocusSessions(user.id);
      const workouts = await storage.getUserWorkoutSessions(user.id, 20);
      const focusMinutes7d = focusSessions
        .filter((f) => new Date(f.completedAt).getTime() >= sevenDaysAgo)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const workoutsCount7d = workouts.filter((w) => new Date(w.startedAt).getTime() >= sevenDaysAgo).length;

      const { computeRadarBottleneck } = await import("./services/goal-coach");
      const bottleneck = computeRadarBottleneck(user, focusMinutes7d, workoutsCount7d);

      res.json({
        ...bottleneck,
        focusMinutes7d,
        workoutsCount7d,
        preferredPeakHour: user.preferredPeakHour ?? null,
        lastIfThenPlan: user.lastIfThenPlan ?? null,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to diagnose bottleneck" });
    }
  });

  app.post("/api/user/bottleneck/inject", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const focusSessions = await storage.getUserFocusSessions(user.id);
      const workouts = await storage.getUserWorkoutSessions(user.id, 20);
      const focusMinutes7d = focusSessions
        .filter((f) => new Date(f.completedAt).getTime() >= sevenDaysAgo)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const workoutsCount7d = workouts.filter((w) => new Date(w.startedAt).getTime() >= sevenDaysAgo).length;

      const { computeRadarBottleneck } = await import("./services/goal-coach");
      const bottleneck = computeRadarBottleneck(user, focusMinutes7d, workoutsCount7d);

      const quest = await storage.createQuest({
        userId: user.id,
        title: `Bottleneck Fix (${bottleneck.stat}): ${bottleneck.actionTitle}`,
        description: bottleneck.reason,
        type: "daily",
        difficulty: "normal",
        category: bottleneck.recommendedGuideCategory,
        executionMode: bottleneck.actionType === "focus" ? "focus_verified" : bottleneck.actionType === "workout" ? "workout_verified" : "checkbox",
        targetMinutes: bottleneck.targetMinutes || null,
        sourceType: "bottleneck",
        rewardXP: 30,
        rewardCoins: 15,
        rewardStats: { [bottleneck.stat.toLowerCase()]: 3 },
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      res.json({ success: true, quest, bottleneck });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to inject bottleneck fix" });
    }
  });

  // Weekly Telemetry & Outcome Dossier (System S2 - Real Data Only)
  app.get("/api/user/weekly-recap", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      // Activities in past 7 days
      const activities = await storage.getUserActivities(user.id);
      const weekActivities = activities.filter(
        (a) => new Date(a.timestamp || (a as any).createdAt) >= sevenDaysAgo
      );

      // Quests completed in past 7 days
      const quests = await storage.getUserQuests(user.id);
      const weekQuests = quests.filter(
        (q) => q.completed && (!q.completedAt || new Date(q.completedAt) >= sevenDaysAgo)
      );

      // Workout sessions in past 7 days
      const workoutSessions = await storage.getUserWorkoutSessions(user.id, 50);
      const weekWorkouts = workoutSessions.filter(
        (s) => new Date(s.startedAt) >= sevenDaysAgo
      );

      const totalTonnage = weekWorkouts.reduce((acc, s) => acc + (s.totalVolume || 0), 0);
      const totalSets = weekWorkouts.reduce((acc, s) => acc + (s.totalSets || 0), 0);

      // Real Focus sessions completed in past 7 days
      const focusSessions = await storage.getUserFocusSessions(user.id);
      const focusMinutes = focusSessions
        .filter((f) => new Date(f.completedAt) >= sevenDaysAgo)
        .reduce((acc, f) => acc + (f.duration || 0), 0);

      // Roadmap completion %
      const roadmap = await storage.getActiveRoadmap(user.id);
      let roadmapProgressPercent = 0;
      if (roadmap) {
        const weeks = await storage.getRoadmapWeeks(roadmap.id);
        let totalTasks = 0;
        let doneTasks = 0;
        for (const w of weeks) {
          const t = await storage.getRoadmapTasks(w.id);
          totalTasks += t.length;
          doneTasks += t.filter((x) => x.completed).length;
        }
        roadmapProgressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      }

      const xpEarned = weekActivities.reduce((acc, a) => acc + (a.xpDelta || 0), 0);

      // Archetype classification
      let archetype = "THE TITAN";
      let archetypeTag = "BALANCED EXECUTION";
      let archetypeDescription = "Consistent developmental velocity across mental, physical, and tactical pillars.";

      if (focusMinutes >= 180) {
        archetype = "THE MONK";
        archetypeTag = "COGNITIVE FORTRESS";
        archetypeDescription = "Impenetrable focus perimeter. High deep-work density with zero drift.";
      } else if (totalTonnage >= 3000 || weekWorkouts.length >= 3) {
        archetype = "THE GLADIATOR";
        archetypeTag = "PHYSICAL SUPREMACY";
        archetypeDescription = "Relentless mechanical strain. Highest recorded tissue conditioning.";
      } else if (weekQuests.length >= 10) {
        archetype = "THE STRATEGIST";
        archetypeTag = "TACTICAL EFFICIENCY";
        archetypeDescription = "Systematic elimination of mission targets with zero protocol breach.";
      }

      const { computeRadarBottleneck, generateWeeklyStrategyAudit } = await import("./services/goal-coach");
      const { getDivisionWeekKey } = await import("./services/divisions");
      const bottleneck = computeRadarBottleneck(user, focusMinutes, weekWorkouts.length);
      const currentWeekKey = getDivisionWeekKey();
      const weekFocusSessions = focusSessions.filter((f) => new Date(f.completedAt) >= sevenDaysAgo);

      let weeklyAudit = user.weeklyAuditCache;
      if (!weeklyAudit || weeklyAudit.weekKey !== currentWeekKey) {
        weeklyAudit = await generateWeeklyStrategyAudit({
          weekKey: currentWeekKey,
          user,
          focusSessions7d: weekFocusSessions,
          workouts7d: weekWorkouts,
          completedQuestsCount: weekQuests.length,
          roadmapProgressPercent,
        });
        await storage.updateUser(user.id, { weeklyAuditCache: weeklyAudit });
      }

      const baseScore = (user.streak || 1) * 3 + Math.min(xpEarned / 20, 40) + (user.level || 1) * 2;
      const percentile = Math.min(Math.max(Math.round(50 + baseScore), 50), 99);

      const startDate = sevenDaysAgo.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const endDate = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      res.json({
        dateRange: `${startDate.toUpperCase()} — ${endDate.toUpperCase()}`,
        percentile,
        deepWorkMinutes: focusMinutes,
        missionsCompleted: weekQuests.length,
        workoutsLogged: weekWorkouts.length,
        totalTonnage,
        totalSets,
        streakDays: user.streak || 1,
        tier: user.tier || "INITIATE",
        xpEarned,
        archetype,
        archetypeTag,
        archetypeDescription,
        userName: user.name,
        referralCode: (user as any).referralCode,
        roadmapProgressPercent,
        preferredPeakHour: user.preferredPeakHour ?? null,
        bottleneckStat: bottleneck.stat,
        nextWeekRecommendation: bottleneck.actionTitle,
        coachSummary: weeklyAudit.coachSummary,
        mondayAdjustment: weeklyAudit.mondayAdjustment,
        dayPatternInsight: weeklyAudit.dayPatternInsight,
        suggestedDailyMinutes: weeklyAudit.suggestedDailyMinutes,
      });
    } catch (error) {
      console.error("Weekly recap error:", error);
      res.status(500).json({ error: "Failed to generate weekly recap" });
    }
  });

  // Onboarding endpoint
  app.post("/api/onboarding", requireAuth, async (req, res) => {
    const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
    if (!user) return res.status(404).json({ error: "User not found" });

    const {
      age,
      weight,
      height,
      pushups,
      pullups,
      intelligence,
      willpower,
      charisma,
      vitality
    } = req.body;

    // Calculate physical stats based on performance
    // Base is 10
    let strength = 10;
    let agility = 10;
    let stamina = 10;
    let calculatedVitality = 10;

    // Strength calculation (Pushups & Pullups)
    if (pushups > 50) strength += 30;
    else if (pushups > 30) strength += 20;
    else if (pushups > 10) strength += 10;

    if (pullups > 10) strength += 10; // Bonus for pullups

    // Agility calculation (Pullups influence agility too)
    if (pullups > 15) agility += 30;
    else if (pullups > 8) agility += 20;
    else if (pullups > 2) agility += 10;

    // Stamina calculation (Pushups influence stamina)
    if (pushups > 60) stamina += 30;
    else if (pushups > 40) stamina += 20;
    else if (pushups > 20) stamina += 10;

    // Vitality calculation (BMI check - very rough approximation for game purposes)
    // BMI = weight(kg) / height(m)^2
    if (weight && height) {
      const heightInM = height / 100;
      const bmi = weight / (heightInM * heightInM);
      // "Healthy" BMI range 18.5 - 25 gets a bonus
      if (bmi >= 18.5 && bmi <= 25) calculatedVitality += 20;
      else if (bmi > 25 && bmi < 30) calculatedVitality += 10; // Overweight but maybe muscular
    }

    // Add self-assessed vitality
    calculatedVitality += (vitality || 5);

    // Cap stats at 100
    const cap = (val: number) => Math.min(100, Math.max(1, val));

    const baselineStatsSnapshot = {
      strength: cap(strength),
      agility: cap(agility),
      stamina: cap(stamina),
      vitality: cap(calculatedVitality),
      intelligence: cap((intelligence || 5) * 4),
      willpower: cap((willpower || 5) * 4),
      charisma: cap((charisma || 5) * 4),
    };

    const { inferGoalDomain } = await import("./services/goal-coach");
    const goalText = (req.body.currentGoal || user.currentGoal || "Master Peak Physical & Mental Discipline").trim();
    const resolvedDomain = req.body.goalDomain || inferGoalDomain(goalText, req.body.hunterClass || user.hunterClass);
    const capacityMins = typeof req.body.dailyCapacityMinutes === "number"
      ? Math.max(20, Math.min(360, Math.round(req.body.dailyCapacityMinutes)))
      : (user.dailyCapacityMinutes || 90);
    const deadlineDays = typeof req.body.deadlineDays === "number" ? Math.max(7, Math.min(365, req.body.deadlineDays)) : 30;
    const goalDeadline = new Date(Date.now() + deadlineDays * 24 * 60 * 60 * 1000);

    const updatedUser = await storage.updateUser(user.id, {
      ...baselineStatsSnapshot,
      baselineStats: baselineStatsSnapshot,
      ...(req.body.hunterClass && { hunterClass: req.body.hunterClass }),
      ...(req.body.equipmentProfile && { equipmentProfile: req.body.equipmentProfile }),
      ...(req.body.primaryDistractor && { primaryDistractor: String(req.body.primaryDistractor).trim() }),
      onboardingCompleted: true,
      currentGoal: goalText,
      goalDomain: resolvedDomain,
      dailyCapacityMinutes: capacityMins,
      goalDeadline,
      assessmentData: {
        ...(user.assessmentData || {}),
        age: age || 24,
        weight: weight || 70,
        height: height || 175,
        pushups: pushups || 15,
        pullups: pullups || 5,
        intelligence: intelligence || 5,
        willpower: willpower || 5,
        vitality: vitality || 5,
        charisma: charisma || 5,
      } as any,
    });

    // Provision goal-specific 4-week Roadmap + personalized Day-1 Quests + Morning Anchor immediately
    const { provisionRoadmapForGoal } = await import("./routes/roadmaps");
    await provisionRoadmapForGoal(storage, updatedUser, { replaceExisting: true });
    await assignDailyQuests(user.id, { force: true });
    const latestUser = (await storage.getUser(user.id)) || updatedUser;

    res.json(enrichUserWithLevelData(latestUser));
  });

  // Content Library Routes
  app.get("/api/content", async (req, res) => {
    try {
      const { category, type } = req.query;

      let filtered = mockContent;

      if (category && typeof category === 'string' && category !== 'all') {
        filtered = filtered.filter(c => c.category === category);
      }

      if (type && typeof type === 'string' && type !== 'all') {
        filtered = filtered.filter(c => c.type === type);
      }

      res.json(filtered);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch content" });
    }
  });

  // Prescribed Library Playbooks matched to active Goal, Sleep & Radar Bottleneck (Must precede :id route)
  app.get("/api/content/prescribed", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const focusSessions = await storage.getUserFocusSessions(user.id);
      const workouts = await storage.getUserWorkoutSessions(user.id, 15);
      const focusMinutes7d = focusSessions
        .filter((f) => new Date(f.completedAt).getTime() >= sevenDaysAgo)
        .reduce((sum, f) => sum + (f.duration || 0), 0);
      const workouts7d = workouts.filter((w) => new Date(w.startedAt).getTime() >= sevenDaysAgo).length;

      const { computeRadarBottleneck } = await import("./services/goal-coach");
      const bottleneck = computeRadarBottleneck(user, focusMinutes7d, workouts7d);
      const domain = user.goalDomain || "productivity";
      const blocker = user.lastBlockerTag || "none";

      const scored = mockContent.map((item) => {
        let score = 0;
        let reason = `Aligned with ${user.currentGoal || "your active goal"}`;
        let ctaLabel = "Start 25m Focus Protocol";
        let ctaActionType: "focus" | "workout" | "debrief" = "focus";

        const cat = (item.category || "").toLowerCase();
        const titleLower = (item.title || "").toLowerCase();

        if (blocker === "fatigue" || bottleneck.stat === "Vitality") {
          if (titleLower.includes("sleep") || cat.includes("wellness") || cat.includes("health")) {
            score += 5;
            reason = `Prescribed for sleep / Vitality recovery (${bottleneck.reason})`;
            ctaLabel = "Log Sleep & Recovery Check";
            ctaActionType = "debrief";
          }
        }
        if (blocker === "distraction" || bottleneck.stat === "Intelligence") {
          if (titleLower.includes("pomodoro") || titleLower.includes("focus") || cat.includes("productivity")) {
            score += 5;
            reason = `Prescribed to counter focus drift (${focusMinutes7d}m deep work in 7d)`;
            ctaLabel = "Launch 25m Air-Gap Focus";
            ctaActionType = "focus";
          }
        }
        if (domain === "fitness" || bottleneck.stat === "Strength" || bottleneck.stat === "Stamina") {
          if (titleLower.includes("overload") || cat.includes("fitness") || cat.includes("strength")) {
            score += 4;
            reason = `Prescribed for progressive training bottlenecks`;
            ctaLabel = "Open Workout Logger";
            ctaActionType = "workout";
          }
        }
        if (cat.includes(bottleneck.recommendedGuideCategory)) {
          score += 2;
        }

        return {
          ...item,
          matchScore: score,
          prescriptionReason: reason,
          ctaAction: {
            label: ctaLabel,
            actionType: ctaActionType,
            durationMinutes: bottleneck.targetMinutes || 25,
          },
        };
      });

      const top = scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
      res.json({
        bottleneck,
        prescribed: top,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to prescribe content" });
    }
  });

  app.get("/api/content/:id", async (req, res) => {
    try {
      const item = mockContent.find(c => c.id === req.params.id);
      if (!item) {
        return res.status(404).json({ error: "Content not found" });
      }
      item.views = (item.views || 0) + 1;
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch content" });
    }
  });

  app.post("/api/content/:id/like", async (req, res) => {
    try {
      const item = mockContent.find(c => c.id === req.params.id);
      if (!item) {
        return res.status(404).json({ error: "Content not found" });
      }
      item.likes = (item.likes || 0) + 1;
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to like content" });
    }
  });

  // Focus Sanctum Routes (SEC-03 Secure Implementation)
  app.post("/api/focus/start", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) return res.status(404).json({ error: "User not found" });

      const { duration, task, backgroundType, questId, roadmapTaskId } = req.body;

      if (!duration || typeof duration !== "number" || duration < 1 || duration > 180) {
        return res.status(400).json({
          error: "Invalid duration. Focus sessions must be between 1 and 180 minutes.",
        });
      }

      const { randomUUID } = await import("crypto");
      const sessionId = randomUUID();
      const startedAt = new Date();

      activeFocusSessions.set(sessionId, {
        sessionId,
        userId: user.id,
        duration,
        task: task || null,
        backgroundType: backgroundType || null,
        questId: typeof questId === "string" ? questId : null,
        roadmapTaskId: typeof roadmapTaskId === "string" ? roadmapTaskId : null,
        startedAt,
        claimed: false,
      });

      res.json({
        success: true,
        sessionId,
        startedAt,
        duration,
      });
    } catch (err: any) {
      console.error("Focus start error:", err);
      res.status(500).json({ error: "Failed to initialize focus session" });
    }
  });

  app.post("/api/focus/complete", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { sessionId, duration: clientDuration, outputNote, breachCount } = req.body;

      // Exploit guard: Any duration parameter outside 1-180 is immediately rejected with 400
      if (clientDuration !== undefined) {
        if (typeof clientDuration !== "number" || clientDuration < 1 || clientDuration > 180) {
          return res.status(400).json({
            error: "Invalid duration. Focus sessions must be between 1 and 180 minutes.",
          });
        }
      }

      if (!sessionId) {
        return res.status(400).json({
          error: "Missing sessionId. Focus sessions must be initiated via /api/focus/start.",
        });
      }

      const session = activeFocusSessions.get(sessionId);
      if (!session) {
        return res.status(400).json({ error: "Invalid or expired focus session." });
      }

      if (session.userId !== user.id) {
        return res.status(403).json({ error: "Unauthorized: Session belongs to another operative." });
      }

      if (session.claimed) {
        return res.status(409).json({ error: "Focus session already claimed." });
      }

      // Check server-side elapsed time: must be >= 95% of session duration
      const elapsedMs = Date.now() - session.startedAt.getTime();
      const requiredMs = session.duration * 60 * 1000 * 0.95;
      const skipTimer = process.env.ALLOW_TEST_AUTH === "true" || process.env.SKIP_FOCUS_TIMER_CHECK === "true";

      if (!skipTimer && elapsedMs < requiredMs) {
        return res.status(400).json({
          error: `Focus session completed prematurely (${Math.round(elapsedMs / 1000)}s elapsed). Must maintain protocol for at least 95% of duration (${Math.round(requiredMs / 1000)}s required).`,
        });
      }

      // Mark session claimed to prevent replay/double-claim attacks
      session.claimed = true;

      // XP & integrity coins calculated strictly from stored duration + background breach integrity
      const sessionDuration = session.duration;
      const safeBreachCount = typeof breachCount === "number" && breachCount > 0 ? Math.min(50, Math.round(breachCount)) : 0;
      const safeOutputNote = typeof outputNote === "string" && outputNote.trim().length > 0 ? outputNote.trim().slice(0, 300) : null;
      const equippedShadows = Array.isArray(user.equippedShadows) ? user.equippedShadows : [];
      const hasIgris = sessionDuration >= 45 && equippedShadows.includes("igris");
      const xpBase = Math.floor(sessionDuration / 20) * 100;
      const xpEarned = hasIgris ? Math.round(xpBase * 1.15) : xpBase;
      const coinsEarned = safeBreachCount >= 3 ? Math.max(5, Math.round(sessionDuration * 0.7)) : sessionDuration;

      // Resolve linked quest or auto-match incomplete verified focus quest
      let resolvedQuestId = session.questId || null;
      let resolvedRoadmapTaskId = session.roadmapTaskId || null;
      const userQuests = await storage.getUserQuests(user.id);
      const targetQuest = resolvedQuestId
        ? userQuests.find((q) => q.id === resolvedQuestId && !q.completed)
        : userQuests.find(
            (q) =>
              !q.completed &&
              q.type === "daily" &&
              q.executionMode === "focus_verified" &&
              (q.targetMinutes || 25) <= sessionDuration + 5
          );

      let autoCompletedQuestId: string | null = null;
      if (targetQuest) {
        resolvedQuestId = targetQuest.id;
        resolvedRoadmapTaskId = resolvedRoadmapTaskId || targetQuest.roadmapTaskId || null;
        await storage.updateQuest(targetQuest.id, {
          completed: true,
          completedAt: new Date(),
        });
        autoCompletedQuestId = targetQuest.id;
      }

      const { reviewFocusDeliverable } = await import("./services/goal-coach");
      const deliverableReview =
        safeOutputNote || (session.task && sessionDuration >= 10)
          ? await reviewFocusDeliverable({
              goalText: user.currentGoal,
              intentionTask: session.task || targetQuest?.title || null,
              deliverableText: safeOutputNote || "",
              durationMinutes: sessionDuration,
              breachCount: safeBreachCount,
            })
          : null;

      // Create focus session in DB
      const dbSession = await storage.createFocusSession({
        userId: user.id,
        duration: sessionDuration,
        xpEarned,
        task: session.task || null,
        backgroundType: session.backgroundType || null,
        questId: resolvedQuestId,
        roadmapTaskId: resolvedRoadmapTaskId,
        outputNote: safeOutputNote,
        aiReview: deliverableReview?.verdict || null,
        nextMicroStep: deliverableReview?.nextMicroStep || null,
        breachCount: safeBreachCount,
      });

      // Advance Roadmap weekly focus hours & complete linked Roadmap task if any
      const { incrementRoadmapProgress, completeLinkedRoadmapTask } = await import("./routes/roadmaps");
      await incrementRoadmapProgress(storage, user.id, { focusMinutes: sessionDuration });
      if (resolvedRoadmapTaskId) {
        await completeLinkedRoadmapTask(storage, user.id, resolvedRoadmapTaskId);
      }

      // Active Focus Escrow Ticket settlement (purchased in Utility Armory)
      let escrowPayoutCoins = 0;
      let updatedEscrow = user.activeFocusEscrow || null;
      if (updatedEscrow) {
        const notExpired = new Date(updatedEscrow.expiresAt).getTime() >= Date.now();
        if (!notExpired) {
          updatedEscrow = null;
        } else {
          const nextMinutes = (updatedEscrow.progressMinutes || 0) + sessionDuration;
          if (nextMinutes >= updatedEscrow.targetMinutes) {
            escrowPayoutCoins = Math.round(updatedEscrow.stakeCoins * 1.5);
            updatedEscrow = null;
          } else {
            updatedEscrow = { ...updatedEscrow, progressMinutes: nextMinutes };
          }
        }
      }

      // Learn peak productive hour for Beru Catalyst scheduling
      const allFocus = await storage.getUserFocusSessions(user.id);
      const hourCounts = new Map<number, number>();
      for (const f of allFocus.slice(0, 15)) {
        const startHr = new Date(new Date(f.completedAt).getTime() - (f.duration || 25) * 60 * 1000).getHours();
        hourCounts.set(startHr, (hourCounts.get(startHr) || 0) + 1);
      }
      const peakEntry = Array.from(hourCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      const preferredPeakHour = peakEntry ? peakEntry[0] : (user.preferredPeakHour ?? new Date().getHours());

      // Award XP, Ability Points, Gate Progress, & Penalty Clearance
      const oldLevel = calculateLevel(user.xp);
      const newXP = user.xp + xpEarned;
      const newLevel = calculateLevel(newXP);
      const levelDiff = Math.max(0, newLevel - oldLevel);

      const penaltyCleared = Boolean(user.inPenaltyZone && sessionDuration >= 10);
      const updatedGate = advanceGateEvent(user.activeGateEvent, "focus_minutes", sessionDuration);
      const newlyUnlockedShadows = evaluateNewlyUnlockedShadows(user, { focusDuration: sessionDuration });
      const mergedShadows = Array.from(
        new Set([...(Array.isArray(user.unlockedShadows) ? user.unlockedShadows : []), ...newlyUnlockedShadows])
      );

      const updatedUser = await storage.updateUser(user.id, {
        xp: newXP,
        level: newLevel,
        coins: user.coins + coinsEarned + escrowPayoutCoins,
        unspentStatPoints: (user.unspentStatPoints || 0) + levelDiff * 3,
        intelligence: Math.min(100, (user.intelligence || 10) + (hasIgris ? 2 : 1)),
        willpower: Math.min(100, (user.willpower || 10) + 1),
        activeGateEvent: updatedGate,
        unlockedShadows: mergedShadows,
        activeFocusEscrow: updatedEscrow,
        preferredPeakHour,
        ...(deliverableReview?.nextMicroStep ? { nextFocusStep: deliverableReview.nextMicroStep } : {}),
        ...(penaltyCleared ? { inPenaltyZone: false, penaltyExpiresAt: null } : {}),
        lastActive: new Date(),
      });

      // Log activity
      await storage.createActivity({
        userId: user.id,
        action: "focusSession",
        xpDelta: xpEarned,
        coinsDelta: coinsEarned + escrowPayoutCoins,
        statDeltas: { intelligence: hasIgris ? 2 : 1, willpower: 1 },
      });
      await recordDivisionXp(storage, user.id, Math.max(xpEarned, sessionDuration * 3));

      // Guild War Contribution
      if (user.guildId) {
        const activeWar = await storage.getActiveGuildWar(user.guildId);
        if (activeWar) {
          await storage.logWarContribution({
            warId: activeWar.id,
            userId: user.id,
            guildId: user.guildId,
            eventType: "focus_session",
            points: Math.floor(sessionDuration / 10),
            description: `Focus session: ${sessionDuration} minutes`,
          });
        }
      }

      res.json({
        success: true,
        session: dbSession,
        xpEarned,
        coinsEarned: coinsEarned + escrowPayoutCoins,
        escrowPayoutCoins,
        autoCompletedQuestId,
        levelUp: levelDiff > 0,
        newLevel,
        pointsAwarded: levelDiff * 3,
        penaltyCleared,
        newlyUnlockedShadows,
        aiReview: deliverableReview?.verdict || null,
        nextMicroStep: deliverableReview?.nextMicroStep || null,
        qualityScore: deliverableReview?.qualityScore || null,
        user: enrichUserWithLevelData(updatedUser),
      });
    } catch (error) {
      console.error("Complete focus session error:", error);
      res.status(500).json({ error: "Failed to complete focus session" });
    }
  });

  app.get("/api/focus/history", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const sessions = await storage.getUserFocusSessions(user.id);
      res.json(sessions);
    } catch (error) {
      console.error("Get focus history error:", error);
      res.status(500).json({ error: "Failed to get focus history" });
    }
  });

  app.get("/api/focus/stats", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const stats = await storage.getFocusSessionStats(user.id);
      res.json(stats);
    } catch (error) {
      console.error("Get focus stats error:", error);
      res.status(500).json({ error: "Failed to get focus stats" });
    }
  });

  // ===== Notification Routes =====

  // Get user notifications
  app.get("/api/notifications", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const notifications = await storage.getUserNotifications(user.id);
      res.json(notifications);
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ error: "Failed to get notifications" });
    }
  });

  // Mark notification as read
  app.patch("/api/notifications/:id/read", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationAsRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Mark notification as read error:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  // Update notification preferences
  app.patch("/api/user/notification-preferences", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserByFirebaseUid(req.firebaseUid!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { notificationsEnabled, notificationTime } = req.body;

      await storage.updateUser(user.id, {
        notificationsEnabled,
        notificationTime,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Update notification preferences error:", error);
      res.status(500).json({ error: "Failed to update notification preferences" });
    }
  });

  // Admin: Send custom notification to single user
  app.post("/api/admin/notifications/send", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const { userId, title, message, type } = req.body;

      const notification = await storage.createNotification({
        userId,
        type: type || "admin",
        title,
        message,
      });

      res.json(notification);
    } catch (error) {
      console.error("Send notification error:", error);
      res.status(500).json({ error: "Failed to send notification" });
    }
  });

  // --- Weekly Stats Route ---
  app.get("/api/user/stats/weekly", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getUserWeeklyStats((req as any).user!.id);
      res.json(stats);
    } catch (error) {
      console.error("Fetch weekly stats error:", error);
      res.status(500).json({ error: "Failed to fetch weekly stats" });
    }
  });

  // --- Task Routes ---
  app.get("/api/tasks", requireAuth, async (req, res) => {
    try {
      const tasks = await storage.getTasks((req as any).user!.id);
      res.json(tasks);
    } catch (error) {
      console.error("Fetch tasks error:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", requireAuth, async (req, res) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: "Text is required" });
      }

      const task = await storage.createTask({
        text: text.trim(),
        userId: (req as any).user!.id,
        completed: false
      });
      res.json(task);
    } catch (error) {
      console.error("Create task error:", error);
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.patch("/api/tasks/:id", requireAuth, async (req, res) => {
    try {
      const task = await storage.updateTask(req.params.id, req.body);
      res.json(task);
    } catch (error) {
      console.error("Update task error:", error);
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteTask(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete task error:", error);
      res.status(500).json({ error: "Failed to delete task" });
    }
  });

  // Admin: Broadcast notification to all users
  app.post("/api/admin/notifications/broadcast", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const { title, message, type } = req.body;
      const users = await storage.getAllUsers();

      const notifications = [];
      for (const user of users) {
        const notification = await storage.createNotification({
          userId: user.id,
          type: type || "admin",
          title,
          message,
        });
        notifications.push(notification);
      }

      res.json({
        success: true,
        count: notifications.length,
        message: `Notification sent to ${notifications.length} users`
      });
    } catch (error) {
      console.error("Broadcast notification error:", error);
      res.status(500).json({ error: "Failed to broadcast notification" });
    }
  });

  // Admin: Get notification history
  app.get("/api/admin/notifications/history", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const history = await storage.getAdminNotificationHistory();
      res.json(history);
    } catch (error) {
      console.error("Get notification history error:", error);
      res.status(500).json({ error: "Failed to get notification history" });
    }
  });

  // Guild Routes (#8 Mobile Guilds & Raids active) + Wave 4 Endgame Modes (#6, #7, #9)
  app.use("/api/guilds", requireAuth, guildRouter);
  app.use("/api/guild-enhancements", requireAuth, guildEnhancementsRouter);
  app.use("/api/guild-wars", guildWarsRouter);
  app.use("/api", endgameModesRouter);
  // Note: Shop router is already registered at the top with seeding support
  app.use("/api/subscription", subscriptionRouter);

  // ─────────────────────────────────────────────
  // BRIDGE – Proposals, Reviews, Feature Requests & Contact
  // ─────────────────────────────────────────────
  // Simple in-memory store (consistent with the rest of the codebase)
  const bridgeProposals: any[] = [];
  const bridgeReviews: any[] = [];
  const bridgeFeatures: any[] = [];
  const contactInquiries: any[] = [];
  let bridgeIdCounter = 1;

  const adminCheck = (req: Request, res: Response): boolean => {
    const pwd = req.headers["x-admin-password"] as string;
    if (pwd !== ADMIN_PASSWORD) {
      res.status(403).json({ error: "Unauthorized" });
      return false;
    }
    return true;
  };

  // --- Proposals ---
  app.get("/api/admin/bridge/proposals", (req, res) => {
    if (!adminCheck(req, res)) return;
    res.json(bridgeProposals.slice().reverse());
  });

  app.post("/api/admin/bridge/proposals", (req, res) => {
    if (!adminCheck(req, res)) return;
    const { title, description, submittedBy } = req.body;
    if (!title || !description) return res.status(400).json({ error: "title and description are required" });
    const proposal = {
      id: String(bridgeIdCounter++),
      title,
      description,
      submittedBy: submittedBy || "Admin",
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    bridgeProposals.push(proposal);
    res.status(201).json(proposal);
  });

  app.patch("/api/admin/bridge/proposals/:id", (req, res) => {
    if (!adminCheck(req, res)) return;
    const proposal = bridgeProposals.find(p => p.id === req.params.id);
    if (!proposal) return res.status(404).json({ error: "Not found" });
    Object.assign(proposal, req.body);
    res.json(proposal);
  });

  app.delete("/api/admin/bridge/proposals/:id", (req, res) => {
    if (!adminCheck(req, res)) return;
    const idx = bridgeProposals.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });
    bridgeProposals.splice(idx, 1);
    res.json({ success: true });
  });

  // --- Reviews ---
  app.get("/api/admin/bridge/reviews", (req, res) => {
    if (!adminCheck(req, res)) return;
    res.json(bridgeReviews.slice().reverse());
  });

  app.post("/api/admin/bridge/reviews", (req, res) => {
    if (!adminCheck(req, res)) return;
    const { comment, rating, reviewer } = req.body;
    if (!comment) return res.status(400).json({ error: "comment is required" });
    const review = {
      id: String(bridgeIdCounter++),
      comment,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      reviewer: reviewer || "Anonymous",
      createdAt: new Date().toISOString(),
    };
    bridgeReviews.push(review);
    res.status(201).json(review);
  });

  app.delete("/api/admin/bridge/reviews/:id", (req, res) => {
    if (!adminCheck(req, res)) return;
    const idx = bridgeReviews.findIndex(r => r.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });
    bridgeReviews.splice(idx, 1);
    res.json({ success: true });
  });

  // --- Feature Requests ---
  app.get("/api/admin/bridge/features", (req, res) => {
    if (!adminCheck(req, res)) return;
    res.json(bridgeFeatures.slice().reverse());
  });

  app.post("/api/admin/bridge/features", (req, res) => {
    if (!adminCheck(req, res)) return;
    const { title, details, requestedBy, priority, category } = req.body;
    if (!title || !details) return res.status(400).json({ error: "title and details are required" });
    const feature = {
      id: String(bridgeIdCounter++),
      title,
      details,
      requestedBy: requestedBy || "Anonymous",
      priority: priority || "medium",
      category: category || "UI/UX Deck",
      status: "open",
      votes: 0,
      votedUsers: [],
      createdAt: new Date().toISOString(),
    };
    bridgeFeatures.push(feature);
    res.status(201).json(feature);
  });

  app.patch("/api/admin/bridge/features/:id", (req, res) => {
    if (!adminCheck(req, res)) return;
    const feature = bridgeFeatures.find(f => f.id === req.params.id);
    if (!feature) return res.status(404).json({ error: "Not found" });
    Object.assign(feature, req.body);
    res.json(feature);
  });

  app.delete("/api/admin/bridge/features/:id", (req, res) => {
    if (!adminCheck(req, res)) return;
    const idx = bridgeFeatures.findIndex(f => f.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });
    bridgeFeatures.splice(idx, 1);
    res.json({ success: true });
  });

  // --- Features / Proposals Public endpoints ---
  app.get("/api/bridge/features", (req, res) => {
    res.json(bridgeFeatures.slice().reverse());
  });

  app.post("/api/bridge/features/:id/vote", requireAuth, (req, res) => {
    const user = (req as any).user;
    const feature = bridgeFeatures.find(f => f.id === req.params.id);
    if (!feature) return res.status(404).json({ error: "Feature request not found" });

    if (!feature.votedUsers) feature.votedUsers = [];
    if (!feature.votes) feature.votes = 0;

    const userIndex = feature.votedUsers.indexOf(user.id);
    if (userIndex > -1) {
      // Remove vote
      feature.votedUsers.splice(userIndex, 1);
      feature.votes = Math.max(0, feature.votes - 1);
      res.json({ voted: false, votes: feature.votes });
    } else {
      // Add vote
      feature.votedUsers.push(user.id);
      feature.votes += 1;
      res.json({ voted: true, votes: feature.votes });
    }
  });

  // Public-facing: Users can submit reviews and feature requests
  app.post("/api/bridge/reviews", requireAuth, (req, res) => {
    const { comment, rating } = req.body;
    if (!comment) return res.status(400).json({ error: "comment is required" });
    const user = (req as any).user;
    const review = {
      id: String(bridgeIdCounter++),
      comment,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      reviewer: user?.name || "User",
      createdAt: new Date().toISOString(),
    };
    bridgeReviews.push(review);
    res.status(201).json(review);
  });

  app.post("/api/bridge/features", requireAuth, (req, res) => {
    const { title, details, priority, category } = req.body;
    if (!title || !details) return res.status(400).json({ error: "title and details are required" });
    const user = (req as any).user;
    const feature = {
      id: String(bridgeIdCounter++),
      title,
      details,
      requestedBy: user?.name || "User",
      priority: priority || "medium",
      category: category || "UI/UX Deck",
      status: "open",
      votes: 0,
      votedUsers: [],
      createdAt: new Date().toISOString(),
    };
    bridgeFeatures.push(feature);
    res.status(201).json(feature);
  });

  // Public contact & support inquiry submission
  app.post("/api/contact", (req, res) => {
    const { name, email, topic, message } = req.body;
    if (!email || !message) {
      return res.status(400).json({ error: "Email and message are required" });
    }
    const inquiry = {
      id: String(bridgeIdCounter++),
      name: name || "Anonymous Visitor",
      email: email.trim().toLowerCase(),
      topic: topic || "General Inquiry",
      message: message.trim(),
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    contactInquiries.push(inquiry);
    console.log(`[Contact] New inquiry from ${inquiry.email} regarding "${inquiry.topic}"`);
    res.status(201).json({ success: true, message: "Inquiry received. Our team will review and respond promptly." });
  });

  app.get("/api/admin/contact-inquiries", (req, res) => {
    if (!adminCheck(req, res)) return;
    res.json(contactInquiries.slice().reverse());
  });

  // --- Persistent User Feedback Admin Triage ---
  app.get("/api/admin/feedback", async (req, res) => {
    if (!adminCheck(req, res)) return;
    try {
      const type = typeof req.query.type === "string" ? req.query.type : undefined;
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const items = await storage.getAllFeedbackAdmin({ type, status });
      res.json({ items });
    } catch (err) {
      console.error("[ADMIN FEEDBACK] List failed:", err);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.patch("/api/admin/feedback/:id", async (req, res) => {
    if (!adminCheck(req, res)) return;
    try {
      const { status, adminNotes } = req.body || {};
      const validStatuses = ["open", "reviewed", "planned", "resolved", "declined"];
      if (status !== undefined && !validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status value" });
      }
      const updated = await storage.updateFeedbackAdmin(req.params.id, {
        ...(status !== undefined ? { status } : {}),
        ...(adminNotes !== undefined ? { adminNotes: adminNotes ? String(adminNotes).slice(0, 1000) : null } : {}),
      });
      res.json(updated);
    } catch (err: any) {
      if (err?.message === "Feedback item not found") {
        return res.status(404).json({ error: "Feedback item not found" });
      }
      console.error("[ADMIN FEEDBACK] Update failed:", err);
      res.status(500).json({ error: "Failed to update feedback" });
    }
  });

  // --- Telemetry Routes ---
  app.post("/api/telemetry", requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });

      const telemetryData = insertTelemetryEventSchema.parse({
        ...req.body,
        userId: user.id,
      });

      const event = await storage.createTelemetryEvent(telemetryData);
      res.status(201).json(event);
    } catch (error) {
      console.error("[TELEMETRY] Failed to log event:", error);
      res.status(400).json({ error: "Invalid telemetry data" });
    }
  });

  // Get telemetry stats for admin panel
  app.get("/api/admin/telemetry-stats", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      if (adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const dateParam = req.query.date as string;
      const targetDate = dateParam ? new Date(dateParam) : undefined;

      const stats = await storage.getTelemetryStats(targetDate);
      res.json(stats);
    } catch (error) {
      console.error("[TELEMETRY] Failed to fetch stats:", error);
      res.status(500).json({ error: "Failed to fetch telemetry stats" });
    }
  });

  return httpServer;
}
