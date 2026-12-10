import { db } from "../db";
import { referralProfiles, referrals, users } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import type { IStorage } from "../storage";

function sanitizeCodePrefix(name: string): string {
  const cleaned = (name || "HUNTER")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  return cleaned.length >= 2 ? cleaned : "HUNTER";
}

function randomSuffix(): string {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export async function ensureReferralProfile(userId: string, name: string) {
  if (!db) return null;
  const existing = await db
    .select()
    .from(referralProfiles)
    .where(eq(referralProfiles.userId, userId))
    .limit(1);
  if (existing.length > 0) return existing[0];

  const prefix = sanitizeCodePrefix(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `${prefix}_${randomSuffix()}`;
    try {
      const [created] = await db
        .insert(referralProfiles)
        .values({
          userId,
          referralCode: candidate,
          referredById: null,
          totalReferrals: 0,
        })
        .returning();
      return created;
    } catch {
      // Retry if rare code collision occurs
    }
  }
  return null;
}

export async function applyReferralCode(params: {
  referredUserId: string;
  referredUserName: string;
  code: string;
}): Promise<{ applied: boolean; message: string; referrerName?: string }> {
  if (!db) return { applied: false, message: "Database unavailable" };

  const cleanCode = params.code.trim().toUpperCase();
  if (!cleanCode) return { applied: false, message: "Empty referral code" };

  const myProfile = await ensureReferralProfile(
    params.referredUserId,
    params.referredUserName
  );
  if (myProfile?.referredById) {
    return { applied: false, message: "Referral code already applied to this account" };
  }

  const existingRef = await db
    .select()
    .from(referrals)
    .where(eq(referrals.referredUserId, params.referredUserId))
    .limit(1);
  if (existingRef.length > 0) {
    return { applied: false, message: "Referral already recorded for this account" };
  }

  const [referrerProfile] = await db
    .select()
    .from(referralProfiles)
    .where(eq(referralProfiles.referralCode, cleanCode))
    .limit(1);

  if (!referrerProfile) {
    return { applied: false, message: "Invalid referral code" };
  }
  if (referrerProfile.userId === params.referredUserId) {
    return { applied: false, message: "Self-referrals are not allowed" };
  }

  await db.insert(referrals).values({
    referrerId: referrerProfile.userId,
    referredUserId: params.referredUserId,
    status: "pending",
  });

  await db
    .update(referralProfiles)
    .set({ referredById: referrerProfile.userId })
    .where(eq(referralProfiles.userId, params.referredUserId));

  const [referrer] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, referrerProfile.userId))
    .limit(1);

  return {
    applied: true,
    message: `Linked to ${referrer?.name || "Hunter"}'s squad! Complete 1 workout or quest to unlock +2 Mana Shields.`,
    referrerName: referrer?.name || "Hunter",
  };
}

export async function grantMilestoneRewardsIfNeeded(
  storage: IStorage,
  referrerId: string
) {
  if (!db) return;
  const [profile] = await db
    .select()
    .from(referralProfiles)
    .where(eq(referralProfiles.userId, referrerId))
    .limit(1);
  if (!profile) return;

  const user = await storage.getUser(referrerId);
  if (!user) return;

  const total = profile.totalReferrals || 0;
  const claimed = Array.isArray(profile.claimedMilestones)
    ? [...profile.claimedMilestones]
    : [];
  const userUpdates: Record<string, any> = {};
  let shieldsAdded = 0;
  let coinsAdded = 0;

  if (total >= 1 && !claimed.includes(1)) {
    claimed.push(1);
    shieldsAdded += 2;
    if (!user.activeTitle) userUpdates.activeTitle = "Squad Leader";
  }
  if (total >= 3 && !claimed.includes(3)) {
    claimed.push(3);
    coinsAdded += 250;
  }
  if (total >= 5 && !claimed.includes(5)) {
    claimed.push(5);
    coinsAdded += 500;
    shieldsAdded += 2;
  }
  if (total >= 10 && !claimed.includes(10)) {
    claimed.push(10);
    userUpdates.isPremium = true;
    userUpdates.activeTitle = "Founding Monarch";
  }

  if (shieldsAdded > 0) {
    userUpdates.streakShields = (user.streakShields || 0) + shieldsAdded;
  }
  if (coinsAdded > 0) {
    userUpdates.coins = (user.coins || 0) + coinsAdded;
  }

  if (Object.keys(userUpdates).length > 0) {
    await storage.updateUser(referrerId, userUpdates);
  }
  if (claimed.length !== (profile.claimedMilestones?.length || 0)) {
    await db
      .update(referralProfiles)
      .set({ claimedMilestones: claimed })
      .where(eq(referralProfiles.userId, referrerId));
  }
}

/**
 * Atomically promotes a pending referral to completed on the friend's
 * 1st completed Quest or Workout, granting double-sided Mana Shields + XP.
 */
export async function verifyPendingReferralOnFirstActivity(
  storage: IStorage,
  referredUserId: string
) {
  if (!db) return;
  try {
    const [pendingRef] = await db
      .select()
      .from(referrals)
      .where(
        and(
          eq(referrals.referredUserId, referredUserId),
          eq(referrals.status, "pending")
        )
      )
      .limit(1);

    if (!pendingRef) return;

    const updated = await db
      .update(referrals)
      .set({ status: "completed" })
      .where(
        and(eq(referrals.id, pendingRef.id), eq(referrals.status, "pending"))
      )
      .returning();

    if (updated.length === 0) return; // Already verified concurrently

    // Credit Friend (+2 Mana Shields, +100 XP)
    const friend = await storage.getUser(referredUserId);
    if (friend) {
      await storage.updateUser(referredUserId, {
        streakShields: (friend.streakShields || 0) + 2,
        xp: (friend.xp || 0) + 100,
      });
    }

    // Credit Inviter (+2 Mana Shields, +150 XP, +1 totalReferrals)
    const inviter = await storage.getUser(pendingRef.referrerId);
    if (inviter) {
      await storage.updateUser(pendingRef.referrerId, {
        streakShields: (inviter.streakShields || 0) + 2,
        xp: (inviter.xp || 0) + 150,
      });
    }

    await db
      .update(referralProfiles)
      .set({ totalReferrals: sql`${referralProfiles.totalReferrals} + 1` })
      .where(eq(referralProfiles.userId, pendingRef.referrerId));

    await grantMilestoneRewardsIfNeeded(storage, pendingRef.referrerId);
  } catch (err) {
    console.error("[REFERRAL VERIFY] Error:", err);
  }
}
