import { Router } from "express";
import type { IStorage } from "../storage";
import { requireAuth } from "../middleware/auth";
import { db } from "../db";
import { referralProfiles, storyClaims, users } from "@shared/schema";
import { desc, eq, sql } from "drizzle-orm";
import {
  applyReferralCode,
  ensureReferralProfile,
  grantMilestoneRewardsIfNeeded,
} from "../services/referral-rewards";

export function createReferralRouter(storage: IStorage): Router {
  const router = Router();

  // Public invite preview for ascensions.in/join/:code (increments inviteLinkOpens)
  router.get("/preview/:code", async (req, res) => {
    try {
      const code = (req.params.code || "").trim().toUpperCase();
      if (!code || !db) {
        return res.status(404).json({ valid: false, message: "Invalid code" });
      }

      const [profile] = await db
        .select()
        .from(referralProfiles)
        .where(eq(referralProfiles.referralCode, code))
        .limit(1);

      if (!profile) {
        return res.status(404).json({ valid: false, message: "Invite not found" });
      }

      await db
        .update(referralProfiles)
        .set({ inviteLinkOpens: sql`${referralProfiles.inviteLinkOpens} + 1` })
        .where(eq(referralProfiles.id, profile.id));

      const [inviter] = await db
        .select({
          name: users.name,
          level: users.level,
          tier: users.tier,
          streak: users.streak,
          currentGoal: users.currentGoal,
        })
        .from(users)
        .where(eq(users.id, profile.userId))
        .limit(1);

      res.json({
        valid: true,
        referralCode: profile.referralCode,
        inviter: inviter || {
          name: "Shadow Hunter",
          level: 1,
          tier: "D",
          streak: 1,
          currentGoal: "Build Muscle",
        },
      });
    } catch (error) {
      console.error("Error fetching referral preview:", error);
      res.status(500).json({ valid: false, message: "Server error" });
    }
  });

  // Validate a referral code
  router.post("/validate", async (req, res) => {
    try {
      const { code } = req.body;
      if (!code || typeof code !== "string") {
        return res.status(400).json({
          valid: false,
          message: "Referral code is required",
        });
      }

      const profile = await storage.getReferralProfileByCode(code.trim().toUpperCase());
      if (!profile) {
        return res.status(404).json({
          valid: false,
          message: "Invalid referral code",
        });
      }

      const referrer = await storage.getUser(profile.userId);
      res.json({
        valid: true,
        referrerId: profile.userId,
        referrerName: referrer?.name || "Hunter",
      });
    } catch (error) {
      console.error("Error validating referral code:", error);
      res.status(500).json({ valid: false, message: "Server error" });
    }
  });

  // Apply a referral code after Google Sign-In / calibration
  router.post("/apply", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const code = typeof req.body?.code === "string" ? req.body.code : "";
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const result = await applyReferralCode({
        referredUserId: userId,
        referredUserName: user.name,
        code,
      });

      if (!result.applied) {
        return res.status(400).json(result);
      }
      res.json(result);
    } catch (error) {
      console.error("Error applying referral code:", error);
      res.status(500).json({ applied: false, message: "Failed to apply code" });
    }
  });

  // Track shares & card downloads (story | whatsapp | download)
  router.post("/track-share", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      if (!userId || !db) return res.status(401).json({ message: "Unauthorized" });

      const channel = (req.body?.channel || "other").toString().toLowerCase();
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const profile = await ensureReferralProfile(userId, user.name);
      if (!profile) return res.status(500).json({ message: "Profile unavailable" });

      await db
        .update(referralProfiles)
        .set({
          totalShares: sql`${referralProfiles.totalShares} + 1`,
          storyShares:
            channel === "instagram_story" || channel === "story"
              ? sql`${referralProfiles.storyShares} + 1`
              : referralProfiles.storyShares,
          whatsappShares:
            channel === "whatsapp"
              ? sql`${referralProfiles.whatsappShares} + 1`
              : referralProfiles.whatsappShares,
          cardDownloads:
            channel === "download"
              ? sql`${referralProfiles.cardDownloads} + 1`
              : referralProfiles.cardDownloads,
        })
        .where(eq(referralProfiles.userId, userId));

      const [updated] = await db
        .select()
        .from(referralProfiles)
        .where(eq(referralProfiles.userId, userId))
        .limit(1);

      res.json({
        success: true,
        shareStats: {
          totalShares: updated?.totalShares ?? 0,
          storyShares: updated?.storyShares ?? 0,
          whatsappShares: updated?.whatsappShares ?? 0,
          cardDownloads: updated?.cardDownloads ?? 0,
          inviteLinkOpens: updated?.inviteLinkOpens ?? 0,
        },
      });
    } catch (error) {
      console.error("Error tracking share:", error);
      res.status(500).json({ message: "Failed to track share" });
    }
  });

  // Submit Instagram Story screenshot proof (starts 24-hour verification countdown)
  router.post("/story-claim", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      if (!userId || !db) return res.status(401).json({ message: "Unauthorized" });

      const existing = await db
        .select()
        .from(storyClaims)
        .where(eq(storyClaims.userId, userId))
        .orderBy(desc(storyClaims.submittedAt))
        .limit(1);

      if (existing.length > 0 && existing[0].status === "pending") {
        return res.json({
          success: true,
          alreadyPending: true,
          claim: existing[0],
        });
      }

      const instagramHandle =
        typeof req.body?.instagramHandle === "string"
          ? req.body.instagramHandle.trim().slice(0, 60)
          : null;
      const cardType =
        typeof req.body?.cardType === "string" ? req.body.cardType : "workout";

      const now = new Date();
      const verifyAfter = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const [claim] = await db
        .insert(storyClaims)
        .values({
          userId,
          instagramHandle,
          cardType,
          status: "pending",
          submittedAt: now,
          verifyAfter,
        })
        .returning();

      res.status(201).json({
        success: true,
        claim,
      });
    } catch (error) {
      console.error("Error submitting story claim:", error);
      res.status(500).json({ message: "Failed to submit story claim" });
    }
  });

  // Get current user's referral & share statistics
  router.get("/user/stats", requireAuth, async (req: any, res) => {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const profile = await ensureReferralProfile(userId, user.name);
      const userReferrals = await storage.getReferrals(userId);
      const referralsWithNames = await Promise.all(
        userReferrals.map(async (ref) => {
          const referredUser = await storage.getUser(ref.referredUserId);
          return {
            id: ref.id,
            status: ref.status,
            referredUserName: referredUser?.name || "Hunter",
            createdAt: ref.createdAt,
          };
        })
      );

      let latestStoryClaim: any = null;
      if (db) {
        const claims = await db
          .select()
          .from(storyClaims)
          .where(eq(storyClaims.userId, userId))
          .orderBy(desc(storyClaims.submittedAt))
          .limit(1);
        latestStoryClaim = claims[0] || null;
      }

      const total = profile?.totalReferrals || 0;
      const tiers = [
        {
          threshold: 1,
          reward: "SQUAD LEADER TITLE + 2 MANA SHIELDS",
          bonusCoins: 0,
          achieved: total >= 1,
        },
        {
          threshold: 3,
          reward: "SHADOW THEME UNLOCK + 250 COINS",
          bonusCoins: 250,
          achieved: total >= 3,
        },
        {
          threshold: 5,
          reward: "7-DAY MONARCH BOOST + 500 COINS",
          bonusCoins: 500,
          achieved: total >= 5,
        },
        {
          threshold: 10,
          reward: "PREMIUM HUNTER PASS (FULL UNLOCK)",
          bonusCoins: 1000,
          achieved: total >= 10,
        },
      ];

      const nextTier = tiers.find((t) => !t.achieved) || null;

      res.json({
        referralCode: profile?.referralCode || null,
        inviteUrl: profile?.referralCode
          ? `https://ascensions.in/join/${profile.referralCode}`
          : null,
        totalReferrals: total,
        shareStats: {
          totalShares: profile?.totalShares ?? 0,
          storyShares: profile?.storyShares ?? 0,
          whatsappShares: profile?.whatsappShares ?? 0,
          cardDownloads: profile?.cardDownloads ?? 0,
          inviteLinkOpens: profile?.inviteLinkOpens ?? 0,
        },
        latestStoryClaim,
        tiers,
        nextTier,
        referrals: referralsWithNames,
      });
    } catch (error) {
      console.error("Error fetching user referrals:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Admin: Approve IG Story proof (+500 XP, +3 Mana Shields, +200 Coins, +2 Referral Points toward Premium Pass)
  router.post("/admin/approve-story/:claimId", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      const EXPECTED_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";
      if (!adminPassword || adminPassword !== EXPECTED_PASSWORD) {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (!db) return res.status(500).json({ message: "Database unavailable" });

      const [claim] = await db
        .select()
        .from(storyClaims)
        .where(eq(storyClaims.id, req.params.claimId))
        .limit(1);

      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (claim.rewardGranted) {
        return res.json({ success: true, message: "Reward already granted", claim });
      }

      const user = await storage.getUser(claim.userId);
      if (user) {
        await storage.updateUser(user.id, {
          xp: (user.xp || 0) + 500,
          streakShields: (user.streakShields || 0) + 3,
          coins: (user.coins || 0) + 200,
        });
        await ensureReferralProfile(user.id, user.name);
        await db
          .update(referralProfiles)
          .set({ totalReferrals: sql`${referralProfiles.totalReferrals} + 2` })
          .where(eq(referralProfiles.userId, user.id));
        await grantMilestoneRewardsIfNeeded(storage, user.id);
      }

      const [updatedClaim] = await db
        .update(storyClaims)
        .set({
          status: "approved",
          verifiedAt: new Date(),
          rewardGranted: true,
        })
        .where(eq(storyClaims.id, claim.id))
        .returning();

      res.json({ success: true, claim: updatedClaim });
    } catch (error) {
      console.error("Error approving story claim:", error);
      res.status(500).json({ message: "Failed to approve story claim" });
    }
  });

  // Get all referrals (admin only)
  router.get("/admin/all", async (req, res) => {
    try {
      const adminPassword = req.headers["x-admin-password"] as string;
      const EXPECTED_PASSWORD = process.env.ADMIN_PASSWORD || "admin@123";

      if (!adminPassword || adminPassword !== EXPECTED_PASSWORD) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const allReferrals = await storage.getAllReferrals(adminPassword);
      res.json(allReferrals);
    } catch (error) {
      console.error("Error fetching all referrals:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  return router;
}
