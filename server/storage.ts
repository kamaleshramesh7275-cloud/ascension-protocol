import {
  type User,
  type InsertUser,
  type Quest,
  type InsertQuest,
  type Activity,
  type InsertActivity,
  type RankTrial,
  type InsertRankTrial,
  type ShopItem,
  type InsertShopItem,
  type UserItem,
  type InsertUserItem,
  type Guild,
  type InsertGuild,
  type FocusSession,
  type InsertFocusSession,
  type Notification,
  type InsertNotification,
  type Message,
  type InsertMessage,
  type Partnership,
  type InsertPartnership,
  type DirectMessage,
  type InsertDirectMessage,
  type Credential,
  type InsertCredential,
  type GuildMessage,
  type InsertGuildMessage,
  type Rivalry,
  type InsertRivalry,
  type GuildQuest,
  type InsertGuildQuest,
  type GuildQuestProgress,
  type InsertGuildQuestProgress,
  type GuildPerk,
  type InsertGuildPerk,
  type GuildDonation,
  type InsertGuildDonation,
  type Task,
  type InsertTask,
  type GuildWar,
  type GuildWarParticipant,
  type GuildWarEvent,
  type InsertGuildWarEvent,
  type InsertPremiumRequest,
  type PremiumRequest,
  type InsertCampaign,
  type Campaign,
  type UserCampaign,
  TIER_THRESHOLDS,
  Tier,
  users,
  quests,
  tasks,
  activityHistory,
  rankTrials,
  shopItems,
  userItems,
  guilds,
  focusSessions,
  notifications,
  messages,
  partnerships,
  directMessages,
  credentials,
  guildMessages,
  campaigns,
  userCampaigns,
  contentLibrary,
  sleepLogs,
  nutritionLogs,
  rivalries,
  guildQuests,
  guildQuestProgress,
  guildPerks,
  guildDonations,
  guildWars,
  guildWarParticipants,
  guildWarEvents,
  premiumRequests,
  insertCampaignSchema,
  insertShopItemSchema,
  type Roadmap,
  type InsertRoadmap,
  type RoadmapWeek,
  type InsertRoadmapWeek,
  type RoadmapTask,
  type InsertRoadmapTask,
  roadmapWeeks,
  roadmapTasks,
  roadmaps,
  referrals,
  type Referral,
  type InsertReferral,
  habitTracking,
  type HabitTracking,
  type InsertHabit,
  referralProfiles,
  type ReferralProfile,
  type InsertReferralProfile,
  telemetryEvents,
  type TelemetryEvent,
  type InsertTelemetryEvent,
  exercises,
  type Exercise,
  type InsertExercise,
  workoutTemplates,
  type WorkoutTemplate,
  type InsertWorkoutTemplate,
  workoutSessions,
  type WorkoutSession,
  type InsertWorkoutSession,
  workoutSets,
  type WorkoutSet,
  type InsertWorkoutSet,
  personalRecords,
  type PersonalRecord,
  type InsertPersonalRecord,
  type WorkoutSessionWithSets,
  type WorkoutSetWithExercise,
  gangGroups,
  type GangGroup,
  type InsertGangGroup,
  gangMembers,
  type GangMember,
  type InsertGangMember,
  gangCoopQuests,
  type GangCoopQuest,
  type InsertGangCoopQuest,
  gangDuels,
  type GangDuel,
  type InsertGangDuel,
  executionProfiles,
  type ExecutionProfile,
  type InsertExecutionProfile,
  dailyMissions,
  type DailyMission,
  type InsertDailyMission,
  focusDensitySessions,
  type FocusDensitySession,
  type InsertFocusDensitySession,
  disciplineBreaches,
  type DisciplineBreach,
  type InsertDisciplineBreach,
  disciplineScores,
  type DisciplineScore,
  type InsertDisciplineScore,
  commitmentContracts,
  type CommitmentContract,
  type InsertCommitmentContract,
  eveningDebriefs,
  type EveningDebrief,
  type InsertEveningDebrief,
  squadPacts,
  type SquadPact,
  type InsertSquadPact,
  squadPactMembers,
  type SquadPactMember,
  type InsertSquadPactMember,
  publicCommitments,
  type PublicCommitment,
  type InsertPublicCommitment,
  performanceCourtAudits,
  type PerformanceCourtAudit,
  type InsertPerformanceCourtAudit,
  midDayPulses,
  type MidDayPulse,
  type InsertMidDayPulse,
  hallOfAscension,
  type HallOfAscensionEntry,
  type InsertHallOfAscensionEntry,
  wallOfConsequence,
  type WallOfConsequenceEntry,
  type InsertWallOfConsequenceEntry,
  peerCovenants,
  type PeerCovenant,
  type InsertPeerCovenant,
  rivalDivisions,
  type RivalDivision,
  type InsertRivalDivision,
  rivalDivisionMembers,
  feedback,
  type FeedbackItem,
  type InsertFeedbackItem,
  feedbackUpvotes,
  type FeedbackUpvote,
  systemConfig,
  DEFAULT_SYSTEM_CONFIG,
  type GlobalSystemConfigValue,
  aiUsageLogs,
  type AiUsageLog,
  type InsertAiUsageLog,
  adminAuditLogs,
  type AdminAuditLog,
  type InsertAdminAuditLog,
  systemAnomalies,
  type SystemAnomaly,
  type InsertSystemAnomaly,
  userDailyTime,
  type UserDailyTime,
  type InsertUserDailyTime,
  dailyTimeInvoices,
  type DailyTimeInvoice,
  type InsertDailyTimeInvoice,
  type RivalDivisionMember,
  type InsertRivalDivisionMember
} from "@shared/schema";
import { eq, and, desc, asc, lt, gt, gte, lte, ne, or, inArray, isNotNull, sql } from "drizzle-orm"; // Import operators
import { CAMPAIGNS_DATA, getCampaignDailyQuests } from "./data/campaigns";
import { DEFAULT_EXERCISES } from "./data/exercises";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { db } from "./db";
import fs from "node:fs/promises";
import path from "node:path";

// Helper function to calculate 1RM using Brzycki formula
function calculateOneRepMax(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (36 / (37 - reps));
}

const activities = activityHistory;

function generateReferralCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  phoneExists(phone: string): Promise<boolean>;
  isUserDeleted(firebaseUid: string): Promise<boolean>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Quest operations
  getQuest(id: string): Promise<Quest | undefined>;
  getUserQuests(userId: string): Promise<Quest[]>;
  createQuest(quest: InsertQuest): Promise<Quest>;
  updateQuest(id: string, updates: Partial<Quest>): Promise<Quest>;

  deleteQuest(id: string): Promise<void>;
  checkDailyQuests(userId: string): Promise<void>;

  // Campaign operations
  getCampaigns(): Promise<any[]>;
  joinCampaign(userId: string, campaignId: string): Promise<void>;
  getActiveCampaign(userId: string): Promise<any | undefined>;

  // Activity operations
  getActivity(id: string): Promise<Activity | undefined>;
  getUserActivities(userId: string): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Rank Trial operations
  getRankTrial(id: string): Promise<RankTrial | undefined>;
  getUserRankTrials(userId: string): Promise<RankTrial[]>;
  createRankTrial(trial: InsertRankTrial): Promise<RankTrial>;
  updateRankTrial(id: string, updates: Partial<RankTrial>): Promise<RankTrial>;

  // Shop operations
  getShopItems(): Promise<ShopItem[]>;
  getShopItem(id: string): Promise<ShopItem | undefined>;
  createShopItem(item: InsertShopItem): Promise<ShopItem>;

  // User Item operations
  getUserItems(userId: string): Promise<UserItem[]>;
  createUserItem(item: InsertUserItem): Promise<UserItem>;
  updateUserItem(id: string, updates: Partial<UserItem>): Promise<UserItem>;
  deleteUserItem(id: string): Promise<boolean>;

  // Guild operations
  getGuild(id: string): Promise<Guild | undefined>;
  getAllGuilds(): Promise<Guild[]>;
  getGuildMembers(guildId: string): Promise<User[]>;
  createGuild(guild: InsertGuild): Promise<Guild>;
  updateGuild(id: string, updates: Partial<Guild>): Promise<Guild>;
  deleteGuild(id: string): Promise<void>;

  // Gang System operations
  getGang(id: string): Promise<GangGroup | undefined>;
  getGangByInviteCode(inviteCode: string): Promise<GangGroup | undefined>;
  getUserGang(userId: string): Promise<GangGroup | undefined>;
  getGangMembers(gangId: string): Promise<(GangMember & { user: User })[]>;
  createGang(gang: InsertGangGroup): Promise<GangGroup>;
  joinGang(gangId: string, userId: string, role?: string): Promise<GangMember>;
  updateGang(id: string, updates: Partial<GangGroup>): Promise<GangGroup>;
  createGangCoopQuest(quest: InsertGangCoopQuest): Promise<GangCoopQuest>;
  getGangCoopQuest(gangId: string): Promise<GangCoopQuest | undefined>;
  updateGangCoopQuest(id: string, updates: Partial<GangCoopQuest>): Promise<GangCoopQuest>;
  createGangDuel(duel: InsertGangDuel): Promise<GangDuel>;
  getGangDuels(gangId: string): Promise<GangDuel[]>;
  updateGangDuel(id: string, updates: Partial<GangDuel>): Promise<GangDuel>;
  matchmakeGangDuel(gangId: string): Promise<GangGroup | undefined>;

  // Guild Messages
  addGuildMessage(message: any): Promise<any>;
  getGuildMessages(guildId: string): Promise<any[]>;
  getAllGuildMessages(): Promise<any[]>;

  // Credentials
  saveCredentials(username: string, passwordHash: string, password: string, userId: string): Promise<void>;
  getCredentialsByUsername(username: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined>;
  getCredentialsByUserId(userId: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined>;
  usernameExists(username: string): Promise<boolean>;
  getAllCredentials(): Promise<{ username: string; passwordHash: string; userId: string }[]>;

  // Focus Session operations
  createFocusSession(session: InsertFocusSession): Promise<FocusSession>;
  getUserFocusSessions(userId: string): Promise<FocusSession[]>;
  getAllFocusSessions(): Promise<(FocusSession & { user: User })[]>;
  getFocusSessionStats(userId: string): Promise<{ totalMinutes: number; totalXP: number; sessionCount: number }>;

  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;
  getAdminNotificationHistory(): Promise<any[]>;

  // Global Chat operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessages(limit?: number): Promise<(Message & { user: User })[]>;

  // Store & Inventory (Mixed)
  purchaseItem(userId: string, itemId: string): Promise<UserItem>;
  equipItem(userId: string, itemId: string, type: 'title' | 'badge' | 'theme'): Promise<User>;
  awardCoins(userId: string, amount: number): Promise<User>;

  // Partnership operations
  createPartnership(user1Id: string, user2Id: string): Promise<Partnership>;
  getAllPartnerships(): Promise<(Partnership & { user1: User; user2: User })[]>;
  getPartnerships(userId: string): Promise<Partnership[]>;
  updatePartnership(id: string, updates: Partial<Partnership>): Promise<Partnership>;
  updatePartnershipStatus(id: string, status: string): Promise<Partnership>;
  findPotentialPartners(userId: string, subject?: string, availability?: string): Promise<User[]>;

  // Direct Messages
  createDirectMessage(message: InsertDirectMessage): Promise<DirectMessage>;
  getDirectMessages(user1Id: string, user2Id: string): Promise<DirectMessage[]>;
  persist(): Promise<void>;
  createBackup(): Promise<string>;
  hydrate(): Promise<void>;
  // Rivalry operations
  createRivalry(rivalry: InsertRivalry): Promise<Rivalry>;
  getRivalries(userId: string): Promise<Rivalry[]>;
  getRivalry(id: string): Promise<Rivalry | undefined>;
  updateRivalry(id: string, updates: Partial<Rivalry>): Promise<Rivalry>;

  // Guild Quest operations
  createGuildQuest(quest: InsertGuildQuest): Promise<GuildQuest>;
  getGuildQuests(guildId: string): Promise<GuildQuest[]>;
  updateGuildQuest(id: string, updates: Partial<GuildQuest>): Promise<GuildQuest>;
  contributeToGuildQuest(questId: string, userId: string, amount: number): Promise<void>;
  getGuildQuestProgress(questId: string): Promise<GuildQuestProgress[]>;

  // Guild Perk operations
  getAllGuildPerks(): Promise<GuildPerk[]>;
  purchaseGuildPerk(guildId: string, perkId: string): Promise<void>;
  getGuildActivePerks(guildId: string): Promise<GuildPerk[]>;

  // Guild Donation operations
  donateToGuild(guildId: string, userId: string, amount: number): Promise<GuildDonation>;
  getGuildDonations(guildId: string, limit?: number): Promise<GuildDonation[]>;
  getGuildTreasury(guildId: string): Promise<number>;

  // Tasks
  getTasks(userId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, task: Partial<Task>): Promise<Task>;
  deleteTask(id: string): Promise<void>;

  // Stats
  getUserWeeklyStats(userId: string): Promise<{ date: string; xp: number }[]>;

  // Guild War operations
  getActiveGuildWar(guildId: string): Promise<GuildWar | undefined>;
  getGuildWar(warId: string): Promise<GuildWar | undefined>;
  getWarParticipants(warId: string): Promise<(GuildWarParticipant & { user: User })[]>;
  getWarEvents(warId: string): Promise<GuildWarEvent[]>;
  getGuildWarHistory(guildId: string): Promise<GuildWar[]>;
  logWarContribution(contribution: { warId: string, userId: string, guildId: string, eventType: string, points: number, description: string }): Promise<void>;
  findOrCreateGuildWarMatch(guildId: string): Promise<GuildWar>;
  updateGuildWar(warId: string, updates: Partial<GuildWar>): Promise<GuildWar>;

  // Premium Request operations
  createPremiumRequest(request: InsertPremiumRequest): Promise<PremiumRequest>;
  getPendingPremiumRequests(): Promise<(PremiumRequest & { user: User })[]>;
  getAllPremiumRequests(): Promise<(PremiumRequest & { user: User })[]>;
  updatePremiumRequestStatus(id: string, status: "approved" | "rejected", adminNotes?: string): Promise<PremiumRequest>;
  getUserPremiumRequests(userId: string): Promise<PremiumRequest[]>;

  // Cleanup
  deleteOldMessages(retentionHours: number): Promise<void>;

  // Roadmap operations
  createRoadmap(roadmap: InsertRoadmap): Promise<Roadmap>;
  getActiveRoadmap(userId: string): Promise<Roadmap | undefined>;
  getRoadmap(id: string): Promise<Roadmap | undefined>;
  getAllRoadmaps(): Promise<(Roadmap & { user: User })[]>;
  getRoadmapWeeks(roadmapId: string): Promise<RoadmapWeek[]>;
  getRoadmapWeek(id: string): Promise<RoadmapWeek | undefined>;
  createRoadmapWeek(week: InsertRoadmapWeek): Promise<RoadmapWeek>;
  updateRoadmap(id: string, updates: Partial<Roadmap>): Promise<Roadmap>;
  updateRoadmapWeek(id: string, updates: Partial<RoadmapWeek>): Promise<RoadmapWeek>;
  getRoadmapTasks(weekId: string): Promise<RoadmapTask[]>;
  createRoadmapTask(task: InsertRoadmapTask): Promise<RoadmapTask>;
  updateRoadmapTask(id: string, updates: Partial<RoadmapTask>): Promise<RoadmapTask>;
  bulkUpdateRoadmapTasks(params: { roadmapId?: string; weekId?: string; dayNumber?: number; updates: Partial<RoadmapTask> }): Promise<void>;
  deleteRoadmapTask(id: string): Promise<void>;
  toggleRoadmapTask(taskId: string): Promise<RoadmapTask>;

  // Habit operations
  getHabits(userId: string): Promise<HabitTracking[]>;
  createHabit(habit: InsertHabit): Promise<HabitTracking>;
  updateHabit(id: string, updates: Partial<HabitTracking>): Promise<HabitTracking>;
  deleteHabit(id: string): Promise<void>;
  completeHabit(id: string): Promise<HabitTracking>;

  // Referral operations
  getReferrals(userId: string): Promise<(Referral & { referredUser: User })[]>;
  getAllReferrals(adminPassword?: string): Promise<(Referral & { referrer: User, referredUser: User })[]>;
  createReferral(referral: InsertReferral): Promise<Referral>;
  getUserByReferralCode(code: string): Promise<User | undefined>;

  // Decoupled Referral Profile operations
  createReferralProfile(profile: InsertReferralProfile): Promise<ReferralProfile>;
  getReferralProfile(userId: string): Promise<ReferralProfile | undefined>;
  getReferralProfileByCode(code: string): Promise<ReferralProfile | undefined>;
  incrementReferralCount(userId: string): Promise<void>;
  backfillReferrals(): Promise<{ success: boolean; created: number }>;

  // Telemetry operations
  createTelemetryEvent(event: InsertTelemetryEvent): Promise<TelemetryEvent>;
  getTelemetryStats(date?: Date): Promise<any>;

  // Workout operations
  getExercises(query?: string): Promise<Exercise[]>;
  getExercise(id: string): Promise<Exercise | undefined>;
  createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSession>;
  finishWorkoutSession(id: string, sets: InsertWorkoutSet[], notes?: string): Promise<WorkoutSession>;
  getUserWorkoutSessions(userId: string, limit?: number): Promise<WorkoutSession[]>;
  getWorkoutSession(id: string): Promise<WorkoutSessionWithSets | undefined>;
  getUserPersonalRecords(userId: string, exerciseId?: string): Promise<PersonalRecord[]>;
  getWorkoutTemplates(userId: string): Promise<WorkoutTemplate[]>;
  createWorkoutTemplate(template: InsertWorkoutTemplate): Promise<WorkoutTemplate>;
  getLastSetsForExercise(userId: string, exerciseId: string): Promise<WorkoutSet[]>;

  // ─── 4-Pillars Uncompromising Human Execution Engine Operations ───
  // Execution Profile
  getExecutionProfile(userId: string): Promise<ExecutionProfile | undefined>;
  upsertExecutionProfile(profile: InsertExecutionProfile): Promise<ExecutionProfile>;

  // Daily Missions
  getDailyMission(userId: string, date: string): Promise<DailyMission | undefined>;
  getDailyMissions(userId: string, limit?: number): Promise<DailyMission[]>;
  createDailyMission(mission: InsertDailyMission): Promise<DailyMission>;
  updateDailyMission(id: string, updates: Partial<DailyMission>): Promise<DailyMission>;

  // Air-Gap Focus Density Sessions
  getActiveFocusDensitySession(userId: string): Promise<FocusDensitySession | undefined>;
  getFocusDensitySessions(userId: string, limit?: number): Promise<FocusDensitySession[]>;
  createFocusDensitySession(session: InsertFocusDensitySession): Promise<FocusDensitySession>;
  updateFocusDensitySession(id: string, updates: Partial<FocusDensitySession>): Promise<FocusDensitySession>;

  // Discipline Breaches & Reputation Score
  createDisciplineBreach(breach: InsertDisciplineBreach): Promise<DisciplineBreach>;
  getDisciplineBreaches(userId: string, limit?: number): Promise<DisciplineBreach[]>;
  getDisciplineScore(userId: string): Promise<DisciplineScore | undefined>;
  upsertDisciplineScore(score: Partial<InsertDisciplineScore> & { userId: string }): Promise<DisciplineScore>;

  // Commitment Contracts
  getActiveCommitmentContract(userId: string): Promise<CommitmentContract | undefined>;
  createCommitmentContract(contract: InsertCommitmentContract): Promise<CommitmentContract>;
  updateCommitmentContract(id: string, updates: Partial<CommitmentContract>): Promise<CommitmentContract>;

  // Evening Debriefs
  getEveningDebrief(userId: string, date: string): Promise<EveningDebrief | undefined>;
  createEveningDebrief(debrief: InsertEveningDebrief): Promise<EveningDebrief>;

  // Phase 2: Squad Pacts Operations
  getUserSquadPact(userId: string): Promise<{ pact: SquadPact; members: (SquadPactMember & { user: User })[] } | undefined>;
  getSquadPactByInviteCode(code: string): Promise<SquadPact | undefined>;
  createSquadPact(pact: InsertSquadPact): Promise<SquadPact>;
  joinSquadPact(inviteCode: string, userId: string): Promise<SquadPactMember>;
  updateSquadPactMemberLiveStatus(userId: string, status: string, sessionMinutes?: number): Promise<void>;
  distributeSquadPactPool(pactId: string): Promise<any>;

  // Phase 2: Public Commitments
  getAllPublicCommitments(limit?: number): Promise<(PublicCommitment & { user: User })[]>;
  getUserPublicCommitment(userId: string): Promise<PublicCommitment | undefined>;
  createPublicCommitment(commitment: InsertPublicCommitment): Promise<PublicCommitment>;
  addCommitmentWitness(commitmentId: string): Promise<PublicCommitment>;

  // Phase 2: Performance Court
  getPerformanceCourtAudits(userId: string): Promise<PerformanceCourtAudit[]>;
  createPerformanceCourtAudit(audit: InsertPerformanceCourtAudit): Promise<PerformanceCourtAudit>;

  // Apex Features: Mid-Day Pulse, Hall of Ascension, Wall of Consequence & Focus Leaderboard
  getMidDayPulse(userId: string, date: string): Promise<MidDayPulse | undefined>;
  createMidDayPulse(pulse: InsertMidDayPulse): Promise<MidDayPulse>;
  getHallOfAscensionEntries(): Promise<HallOfAscensionEntry[]>;
  createHallOfAscensionEntry(entry: InsertHallOfAscensionEntry): Promise<HallOfAscensionEntry>;
  getWallOfConsequenceEntries(): Promise<WallOfConsequenceEntry[]>;
  createWallOfConsequenceEntry(entry: InsertWallOfConsequenceEntry): Promise<WallOfConsequenceEntry>;
  getFocusDensityLeaderboard(limit?: number): Promise<Array<{ user: User; focusDensityScore: number; verifiedMinutes: number; disciplineScore: number }>>;

  // Bilateral Discipline Covenants (SR-4 Persistent)
  getCovenantByCode(code: string): Promise<PeerCovenant | undefined>;
  createCovenant(covenant: InsertPeerCovenant): Promise<PeerCovenant>;
  updateCovenant(code: string, updates: Partial<PeerCovenant>): Promise<PeerCovenant>;
  getUserCovenants(userId: string): Promise<PeerCovenant[]>;

  // Weekly 10-Hunter Rival Divisions (RET-5)
  getRivalDivisionsByWeek(weekKey: string): Promise<RivalDivision[]>;
  createRivalDivision(division: InsertRivalDivision): Promise<RivalDivision>;
  updateRivalDivision(id: string, updates: Partial<RivalDivision>): Promise<RivalDivision>;
  getRivalDivisionMembers(divisionId: string): Promise<RivalDivisionMember[]>;
  getUserDivisionMembership(userId: string, weekKey: string): Promise<{ division: RivalDivision; member: RivalDivisionMember } | undefined>;
  addRivalDivisionMember(member: InsertRivalDivisionMember): Promise<RivalDivisionMember>;
  updateRivalDivisionMember(id: string, updates: Partial<RivalDivisionMember>): Promise<RivalDivisionMember>;
  getUnsettledPastDivisions(currentWeekKey: string): Promise<RivalDivision[]>;
  getUnseenDivisionOutcome(userId: string): Promise<(RivalDivisionMember & { divisionTier: string; weekKey: string }) | undefined>;
  markDivisionOutcomeSeen(memberId: string): Promise<void>;

  // User Feedback, Bug Reports & Feature Requests
  createFeedback(item: InsertFeedbackItem): Promise<FeedbackItem>;
  countUserFeedbackSince(userId: string, since: Date): Promise<number>;
  getUserFeedback(userId: string): Promise<FeedbackItem[]>;
  getPublicFeatureRequests(userId: string, options?: { status?: string; sort?: "top" | "new" }): Promise<Array<FeedbackItem & { hasVoted: boolean }>>;
  toggleFeedbackUpvote(feedbackId: string, userId: string): Promise<{ voted: boolean; upvoteCount: number }>;
  getAllFeedbackAdmin(filters?: { type?: string; status?: string }): Promise<FeedbackItem[]>;
  updateFeedbackAdmin(id: string, updates: { status?: string; adminNotes?: string | null }): Promise<FeedbackItem>;

  // Master Admin Config, AI Usage Logs & Audit Logs
  getSystemConfig(): Promise<GlobalSystemConfigValue>;
  updateSystemConfig(patch: Partial<GlobalSystemConfigValue>): Promise<GlobalSystemConfigValue>;
  logAiUsage(entry: InsertAiUsageLog): Promise<void>;
  getAiUsageLogsSince(since: Date): Promise<AiUsageLog[]>;
  createAdminAuditLog(entry: InsertAdminAuditLog): Promise<AdminAuditLog>;
  getAdminAuditLogs(limit?: number): Promise<AdminAuditLog[]>;
  createSystemAnomaly(entry: InsertSystemAnomaly): Promise<SystemAnomaly>;
  getSystemAnomalies(limit?: number): Promise<SystemAnomaly[]>;
  getAllTelemetryEventsSince(since: Date): Promise<TelemetryEvent[]>;
  getAllTelemetryEventsAll(): Promise<TelemetryEvent[]>;
  getAllFocusSessionsAll(): Promise<FocusSession[]>;
  getAllFocusDensitySessionsAll(): Promise<FocusDensitySession[]>;
  getAllWorkoutSessionsAll(): Promise<WorkoutSession[]>;
  getAllQuestsAll(): Promise<Quest[]>;
  getAllNotificationsAdmin(limit?: number): Promise<Notification[]>;
  recordUserDailyTime(userId: string, date: string, increments: { activeSeconds?: number; focusSeconds?: number; workoutSeconds?: number; screenSeconds?: Record<string, number> } | number, isPreAuth?: boolean): Promise<void>;
  claimPreAuthTime(anonDeviceId: string, targetUserId: string): Promise<number>;
  getUserDailyTime(userId: string, date: string): Promise<UserDailyTime | null>;
  getAllUserDailyTimeForDate(date: string): Promise<UserDailyTime[]>;
  getAllUserDailyTime(): Promise<UserDailyTime[]>;
  getUserDailyTimeHistory(userId: string, limit?: number): Promise<UserDailyTime[]>;
  getDailyTimeInvoice(userId: string, date: string): Promise<DailyTimeInvoice | null>;
  upsertDailyTimeInvoice(invoice: InsertDailyTimeInvoice): Promise<DailyTimeInvoice>;
  getDailyTimeInvoiceHistory(userId: string, limit?: number): Promise<DailyTimeInvoice[]>;
  getAllDailyTimeInvoicesAdmin(): Promise<DailyTimeInvoice[]>;
}

// Shop Items
const DEFAULT_SHOP_ITEMS: InsertShopItem[] = [
  { name: "Novice", description: "Title for beginners", type: "title", rarity: "common", value: "Novice", cost: 100, isPremium: false },
  { name: "Apprentice", description: "Title for learners", type: "title", rarity: "common", value: "Apprentice", cost: 500, isPremium: false },
  { name: "Scholar", description: "Title for dedicated students", type: "title", rarity: "rare", value: "Scholar", cost: 1000, isPremium: false },
  { name: "Focus Master", description: "Title for focus experts", type: "title", rarity: "epic", value: "Focus Master", cost: 5000, isPremium: false },
  { name: "Bronze Medal", description: "A bronze medal for effort", type: "badge", rarity: "common", value: "medal_bronze", cost: 200, isPremium: false },
  { name: "Silver Medal", description: "A silver medal for achievement", type: "badge", rarity: "rare", value: "medal_silver", cost: 1000, isPremium: false },
  { name: "Gold Medal", description: "A gold medal for excellence", type: "badge", rarity: "epic", value: "medal_gold", cost: 5000, isPremium: false },
  // Global Themes (User Requested)
  { name: "Midnight Mirage", description: "Deep blue and mysterious night aesthetic.", type: "theme", rarity: "rare", value: "midnight-mirage", cost: 500, isPremium: true },
  { name: "Cyberpunk Neon", description: "Vibrant neon pinks and cyans.", type: "theme", rarity: "epic", value: "cyberpunk-neon", cost: 1200, isPremium: true },
  { name: "Golden Age", description: "Opulent gold and black luxury.", type: "theme", rarity: "legendary", value: "golden-age", cost: 5000, isPremium: true },
  { name: "Nature's Wrath", description: "Deep greens and earthy tones.", type: "theme", rarity: "rare", value: "natures-wrath", cost: 600, isPremium: true },
  { name: "Arctic Frost", description: "Cool whites and icy blues.", type: "theme", rarity: "rare", value: "arctic-frost", cost: 700, isPremium: true },
  { name: "Vampire's Kiss", description: "Deep red and black gothic vibes.", type: "theme", rarity: "epic", value: "vampires-kiss", cost: 1000, isPremium: true },
];

// Helper to normalize user data and handle legacy fields/values
function normalizeUser(user: any): User {
  if (!user) return user;

  // Ensure all stat fields exist
  const stats = {
    strength: user.strength ?? 10,
    agility: user.agility ?? 10,
    stamina: user.stamina ?? 10,
    vitality: user.vitality ?? 10,
    intelligence: user.intelligence ?? 10,
    willpower: user.willpower ?? 10,
    charisma: user.charisma ?? 10,
  };

  // Map legacy tier names to valid Tier values
  let tier: Tier = "D";
  const validTiers: Tier[] = ["D", "C", "B", "A", "S"];
  if (user.tier && validTiers.includes(user.tier as Tier)) {
    tier = user.tier as Tier;
  } else if (user.tier === "Iron" || user.tier === "Bronze") {
    tier = "D"; // Map legacy "Iron/Bronze" to "D"
  } else if (user.tier === "Silver") {
    tier = "C";
  } else if (user.tier === "Gold") {
    tier = "B";
  } else if (user.tier === "Platinum") {
    tier = "A";
  } else if (user.tier === "Diamond" || user.tier === "Master") {
    tier = "S";
  }

  return {
    ...user,
    ...stats,
    tier,
    xp: user.xp ?? 0,
    level: user.level ?? 1,
    coins: user.coins ?? 0,
    streak: user.streak ?? 0,
    onboardingCompleted: user.onboardingCompleted ?? true, // Assume true for old users
    lastActive: user.lastActive || new Date(),
    theme: user.theme || "default",
    role: user.role || "user",
    timezone: user.timezone || "UTC",
    hunterClass: user.hunterClass || "assassin",
    equipmentProfile: user.equipmentProfile || "bodyweight",
    streakShields: user.streakShields ?? 1,
    activeRecoveryDay: user.activeRecoveryDay ?? false,
    lastRestDayClaimedAt: user.lastRestDayClaimedAt || null,
    unspentStatPoints: user.unspentStatPoints ?? 0,
    statBias: user.statBias || null,
    inPenaltyZone: user.inPenaltyZone ?? false,
    penaltyExpiresAt: user.penaltyExpiresAt || null,
    penaltyModeEnabled: user.penaltyModeEnabled ?? true,
    baselineStats: user.baselineStats || null,
    anchorQuestId: user.anchorQuestId || null,
    anchorDate: user.anchorDate || null,
    activeGateEvent: user.activeGateEvent || null,
    unlockedShadows: Array.isArray(user.unlockedShadows) ? user.unlockedShadows : [],
    equippedShadows: Array.isArray(user.equippedShadows) ? user.equippedShadows : [],
    evolvedClass: user.evolvedClass || null,
    prestigeRank: user.prestigeRank ?? 0,
    lastSleepHours: user.lastSleepHours || null,
    divisionTier: user.divisionTier || "Bronze",
    goalDomain: user.goalDomain || null,
    dailyCapacityMinutes: user.dailyCapacityMinutes ?? 90,
    goalDeadline: user.goalDeadline || null,
    primaryDistractor: user.primaryDistractor || null,
    lastIfThenPlan: user.lastIfThenPlan || null,
    lastBlockerTag: user.lastBlockerTag || null,
    lastCoachSummary: user.lastCoachSummary || null,
    lastCoachAt: user.lastCoachAt || null,
    preferredPeakHour: user.preferredPeakHour ?? null,
    nextFocusStep: user.nextFocusStep || null,
    weeklyAuditCache: user.weeklyAuditCache || null,
    activeFocusEscrow: user.activeFocusEscrow || null,
    ultimatumState: user.ultimatumState || null,
    lastUltimatumAlertDate: user.lastUltimatumAlertDate || null,
    preBreakStreak: user.preBreakStreak ?? 0,
    comebackGate: user.comebackGate || null,
    pendingExtraction: user.pendingExtraction || null,
    extractedShadows: Array.isArray(user.extractedShadows) ? user.extractedShadows : [],
    jobChangeState: user.jobChangeState || null,
    doubleDungeonState: user.doubleDungeonState || null,
    reawakeningState: user.reawakeningState || null,
    monarchDomainState: user.monarchDomainState || null,
    guildCooldownUntil: user.guildCooldownUntil || null,
  } as User;
}

/** Compute workout XP (with Tank shadow buff) and level-up ability point rewards. */
function computeWorkoutCompletionRewards(user: User, setsCount: number, totalVolume: number) {
  const baseXP = Math.min(200, Math.floor(totalVolume / 1000) * 10 + setsCount * 5);
  const hasTankShadow = Array.isArray(user.equippedShadows) && user.equippedShadows.includes("tank") && setsCount >= 12;
  const xpEarned = hasTankShadow ? Math.round(baseXP * 1.15) : baseXP;
  const oldLevel = Math.floor((user.xp || 0) / 100) + 1;
  const newXP = (user.xp || 0) + xpEarned;
  const newLevel = Math.floor(newXP / 100) + 1;
  const levelDiff = Math.max(0, newLevel - oldLevel);

  return {
    xpEarned,
    newXP,
    newLevel,
    unspentStatPoints: (user.unspentStatPoints ?? 0) + levelDiff * 3,
    strength: Math.min(100, (user.strength ?? 10) + 1),
    stamina: Math.min(100, (user.stamina ?? 10) + 1),
  };
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private quests: Map<string, Quest>;
  private activities: Map<string, Activity>;
  private rankTrials: Map<string, RankTrial>;
  private shopItems: Map<string, ShopItem>;
  private userItems: Map<string, UserItem>;
  private guilds: Map<string, Guild>;
  private deletedUids: Set<string>;
  private userCredentials: Map<string, { username: string; passwordHash: string; userId: string }>;
  private guildMessages: Map<string, any>;
  private focusSessions: Map<string, FocusSession>;
  private notifications: Map<string, Notification>;
  private messages: Map<string, Message>;
  private partnerships: Map<string, Partnership>;
  private directMessages: Map<string, DirectMessage>;
  private rivalries: Map<string, Rivalry>;
  private guildQuests: Map<string, GuildQuest>;
  private guildQuestProgress: Map<string, GuildQuestProgress>;
  private guildPerks: Map<string, GuildPerk>;
  private guildDonations: Map<string, GuildDonation>;
  private campaigns: Map<string, any>;
  private userCampaigns: Map<string, any>;
  private tasks: Map<string, Task>;
  private roadmaps: Map<string, Roadmap>;
  private roadmapWeeks: Map<string, RoadmapWeek>;
  private referralProfiles: Map<string, ReferralProfile>;
  private roadmapTasks: Map<string, RoadmapTask>;
  private guildWars: Map<string, GuildWar>;
  private guildWarParticipants: Map<string, GuildWarParticipant>;
  private guildWarEvents: Map<string, GuildWarEvent>;
  private premiumRequests: Map<string, PremiumRequest>;
  private habitTracking: Map<string, HabitTracking>;
  private referrals: Map<string, Referral>;
  private telemetryEvents: Map<string, TelemetryEvent>;
  private exercises: Map<string, Exercise>;
  private workoutTemplates: Map<string, WorkoutTemplate>;
  private workoutSessions: Map<string, WorkoutSession>;
  private workoutSets: Map<string, WorkoutSet>;
  private personalRecords: Map<string, PersonalRecord>;
  private peerCovenantsMap: Map<string, PeerCovenant>;
  private rivalDivisionsMap: Map<string, RivalDivision>;
  private rivalDivisionMembersMap: Map<string, RivalDivisionMember>;
  private feedbackMap: Map<string, FeedbackItem>;
  private feedbackUpvotesMap: Map<string, FeedbackUpvote>;
  private systemConfigValue: GlobalSystemConfigValue;
  private aiUsageLogsList: AiUsageLog[];
  private adminAuditLogsList: AdminAuditLog[];
  private systemAnomaliesList: SystemAnomaly[];
  private userDailyTimeMap: Map<string, UserDailyTime>;
  private dailyTimeInvoicesMap: Map<string, DailyTimeInvoice>;

  constructor() {
    this.guilds = new Map();
    // Pre-populate standard guilds
    /*
    const standardNames = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta"];
    standardNames.forEach((name, idx) => {
      const id = `guild-${idx + 1}`;
      this.guilds.set(id, {
        id,
        name,
        description: `${name} guild`,
        leaderId: "",
        avatarUrl: null,
        createdAt: new Date(),
        level: 1,
        xp: 0,
        memberCount: 0,
        maxMembers: 50,
        isPublic: true,
        vicePresidentIds: [],
        treasury: 0,
        activePerks: [],
      });
    });
    */
    this.users = new Map();
    this.quests = new Map();
    this.activities = new Map();
    this.rankTrials = new Map();
    this.shopItems = new Map();
    this.tasks = new Map();
    this.roadmaps = new Map();
    this.roadmapWeeks = new Map();
    this.roadmapTasks = new Map();
    this.referralProfiles = new Map();
    this.campaigns = new Map();
    this.userCampaigns = new Map();
    this.telemetryEvents = new Map();

    // SEED CAMPAIGNS FROM DATA
    CAMPAIGNS_DATA.forEach(c => {
      const id = randomUUID();
      this.campaigns.set(id, {
        id,
        title: c.title,
        description: c.description,
        category: c.category,
        difficulty: c.difficulty,
        durationDays: c.durationDays,
        totalQuests: c.totalQuests,
        rewardXP: c.rewardXP,
        rewardCoins: c.rewardCoins,
        imageUrl: c.imageUrl || null,
        createdAt: new Date()
      });
    });

    DEFAULT_SHOP_ITEMS.forEach(item => {
      const id = randomUUID();
      this.shopItems.set(id, {
        ...item,
        id,
        createdAt: new Date(),
        rarity: item.rarity || "common",
        isPremium: item.isPremium || false
      });
    });

    this.userItems = new Map();
    this.deletedUids = new Set();
    this.userCredentials = new Map();
    this.guildMessages = new Map();
    this.focusSessions = new Map();
    this.notifications = new Map();
    this.messages = new Map();
    this.partnerships = new Map();
    this.directMessages = new Map();
    this.rivalries = new Map();
    this.guildQuests = new Map();
    this.guildQuestProgress = new Map();
    this.guildPerks = new Map();
    this.guildDonations = new Map();
    this.guildWars = new Map();
    this.guildWarParticipants = new Map();
    this.guildWarEvents = new Map();
    this.premiumRequests = new Map();
    this.habitTracking = new Map();
    this.referrals = new Map();
    this.exercises = new Map();
    this.workoutTemplates = new Map();
    this.workoutSessions = new Map();
    this.workoutSets = new Map();
    this.personalRecords = new Map();
    this.peerCovenantsMap = new Map();
    this.rivalDivisionsMap = new Map();
    this.rivalDivisionMembersMap = new Map();
    this.feedbackMap = new Map();
    this.feedbackUpvotesMap = new Map();
    this.systemConfigValue = structuredClone(DEFAULT_SYSTEM_CONFIG);
    this.aiUsageLogsList = [];
    this.adminAuditLogsList = [];
    this.systemAnomaliesList = [];
    this.userDailyTimeMap = new Map();
    this.dailyTimeInvoicesMap = new Map();

    // Seed default exercises in MemStorage for workout logging without Postgres
    DEFAULT_EXERCISES.forEach((ex, idx) => {
      const id = `ex_${idx + 1}`;
      this.exercises.set(id, {
        id,
        name: ex.name,
        category: ex.category,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment ?? "bodyweight",
        instructions: ex.instructions ?? null,
        isCustom: false,
        createdByUserId: null,
        createdAt: new Date(),
      });
    });

    // Pre-populate guild perks catalog
    const defaultPerks: InsertGuildPerk[] = [
      { name: "XP Boost I", description: "+10% XP for all guild members", cost: 1000, effect: "xp_boost_10", iconName: "zap", tier: 1 },
      { name: "XP Boost II", description: "+20% XP for all guild members", cost: 3000, effect: "xp_boost_20", iconName: "zap", tier: 2 },
      { name: "Coin Boost I", description: "+15% coins for all guild members", cost: 1500, effect: "coin_boost_15", iconName: "coins", tier: 1 },
      { name: "Coin Boost II", description: "+30% coins for all guild members", cost: 4000, effect: "coin_boost_30", iconName: "coins", tier: 2 },
      { name: "Extra Quest Slot", description: "+1 daily quest slot for all members", cost: 2000, effect: "quest_slots_1", iconName: "list-plus", tier: 1 },
      { name: "Guild Treasury Boost", description: "+25% to all donations", cost: 2500, effect: "donation_boost_25", iconName: "piggy-bank", tier: 1 },
    ];

    defaultPerks.forEach(perk => {
      const id = randomUUID();
      this.guildPerks.set(id, { ...perk, id, tier: perk.tier || 1, iconName: perk.iconName || null });
    });

    // Pre-populate default quests for each guild
    const guildIds = Array.from(this.guilds.keys());
    guildIds.forEach(guildId => {
      const defaultQuests: InsertGuildQuest[] = [
        {
          guildId,
          title: "First Steps Together",
          description: "Guild members collectively earn 5,000 XP",
          type: "collective_xp",
          targetValue: 5000,
          rewardCoins: 100,
          rewardXP: 200,
          status: "active",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
        {
          guildId,
          title: "Focused Unity",
          description: "Guild members collectively focus for 300 minutes",
          type: "collective_focus",
          targetValue: 300,
          rewardCoins: 150,
          rewardXP: 300,
          status: "active",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        {
          guildId,
          title: "Active Community",
          description: "Have 5 different members complete any quest",
          type: "member_participation",
          targetValue: 5,
          rewardCoins: 200,
          rewardXP: 400,
          status: "active",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      ];

      defaultQuests.forEach(quest => {
        const id = randomUUID();
        this.guildQuests.set(id, {
          ...quest,
          id,
          createdAt: new Date(),
          completedAt: null,
          currentValue: 0,
        } as GuildQuest);
      });
    });

    // --- Inject Demo User for Vercel Persistence ---
    this.createDemoUser();
  }

  async hydrate_unused(): Promise<void> {
    try {
      const backupDir = path.resolve(process.cwd(), ".backup");
      const backupFile = path.join(backupDir, "backup.json");
      try {
        const content = await fs.readFile(backupFile, 'utf-8');
        const data = JSON.parse(content);

        // Restore users
        if (data.users && Array.isArray(data.users)) {
          this.users.clear();
          data.users.forEach((u: User) => this.users.set(u.id, normalizeUser(u)));
        }

        // Restore other entities as needed... 
        // For quick fix, we assume this is sufficient or we can expand later
        console.log("Hypothetically hydrated MemStorage from backup");
      } catch (e) {
        console.log("No backup found to hydrate or parse error");
      }
    } catch (err) {
      console.error("Hydrate failed", err);
    }
  }

  private createDemoUser() {
    try {
      const demoUsername = "demo"; // Fixed username
      const demoPassword = "password123";
      const demoFirebaseUid = "local_demo_uid";

      // 1. Create User
      const demoUser: User = {
        id: "100", // Fixed numeric/string ID often used in seeding
        firebaseUid: demoFirebaseUid,
        name: demoUsername,
        email: "demo@ascension.local",
        avatarUrl: null,
        timezone: "UTC",
        onboardingCompleted: true,
        level: 5,
        xp: 2500,
        tier: "Iron",
        streak: 3,
        createdAt: new Date(),
        coins: 500,
        strength: 20,
        agility: 15,
        stamina: 18,
        vitality: 25,
        intelligence: 30,
        willpower: 28,
        charisma: 22,
        currentGoal: "Master the demo",
        bio: "I am the persistent demo user.",
        stats: {
          strength: 20, agility: 15, stamina: 18, vitality: 25, intelligence: 30, willpower: 28, charisma: 22
        },
        studySubject: "Demoology",
        studyAvailability: "Always",
        lastNotificationSent: null,
        // referralCode: "DEMO1234",
      } as any;

      this.users.set(demoUser.id.toString(), demoUser);
      console.log("✅ Demo user created in MemStorage");

      // 2. Create Credentials
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync(demoPassword, salt);

      const creds = {
        id: randomUUID(),
        userId: demoUser.id.toString(),
        username: demoUsername,
        passwordHash: hash,
        createdAt: new Date()
      };

      this.userCredentials.set(creds.id, creds);
      console.log("✅ Demo credentials created");

    } catch (err) {
      console.error("Failed to create demo user:", err);
    }
  }

  // Rivalry operations
  async createRivalry(insertRivalry: InsertRivalry): Promise<Rivalry> {
    const id = randomUUID();
    const rivalry: Rivalry = {
      ...insertRivalry,
      id,
      status: "pending",
      challengerScore: 0,
      defenderScore: 0,
      winnerId: null,
      reward: insertRivalry.reward || 500,
      createdAt: new Date(),
      startDate: insertRivalry.startDate || new Date(),
    };
    this.rivalries.set(id, rivalry);
    this.autoSave();
    return rivalry;
  }

  async getRivalries(userId: string): Promise<Rivalry[]> {
    return Array.from(this.rivalries.values()).filter(
      (r) => r.challengerId === userId || r.defenderId === userId
    );
  }

  async getRivalry(id: string): Promise<Rivalry | undefined> {
    return this.rivalries.get(id);
  }

  async updateRivalry(id: string, updates: Partial<Rivalry>): Promise<Rivalry> {
    const existing = await this.getRivalry(id);
    if (!existing) throw new Error("Rivalry not found");
    const updated = { ...existing, ...updates };
    this.rivalries.set(id, updated);
    await this.persist();
    return updated;
  }

  // Guild Quest operations

  async createGuildQuest(quest: InsertGuildQuest): Promise<GuildQuest> {
    const id = randomUUID();
    const newQuest: GuildQuest = {
      ...quest,
      id,
      createdAt: new Date(),
      completedAt: null,
      currentValue: 0,
      status: quest.status ?? "active",
      contributors: [], // Initialize contributors array
    } as any; // Cast mainly because of contributors not being in InsertGuildQuest but needed for logic
    this.guildQuests.set(id, newQuest);
    return newQuest;
  }

  async getGuildQuests(guildId: string): Promise<GuildQuest[]> {
    return Array.from(this.guildQuests.values()).filter(q => q.guildId === guildId);
  }

  async updateGuildQuest(id: string, updates: Partial<GuildQuest>): Promise<GuildQuest> {
    const quest = this.guildQuests.get(id);
    if (!quest) throw new Error("Guild quest not found");
    const updated = { ...quest, ...updates };
    this.guildQuests.set(id, updated);
    this.autoSave();
    return updated;
  }

  async contributeToGuildQuest(questId: string, userId: string, amount: number): Promise<void> {
    const existing = Array.from(this.guildQuestProgress.values()).find(
      p => p.questId === questId && p.userId === userId
    );

    if (existing) {
      existing.contribution += amount;
      existing.updatedAt = new Date();
      this.guildQuestProgress.set(existing.id, existing);
    } else {
      const id = randomUUID();
      const progress: GuildQuestProgress = {
        id,
        questId,
        userId,
        contribution: amount,
        updatedAt: new Date(),
      };
      this.guildQuestProgress.set(id, progress);
    }

    const quest = this.guildQuests.get(questId);
    if (quest) {
      quest.currentValue += amount;

      if (quest.currentValue >= quest.targetValue && quest.status === "active") {
        quest.status = "completed";
        quest.completedAt = new Date();

        const contributors = Array.from(this.guildQuestProgress.values())
          .filter(p => p.questId === questId);

        for (const contributor of contributors) {
          const user = this.users.get(contributor.userId);
          if (user) {
            user.xp += quest.rewardXP;
            user.coins += quest.rewardCoins;
            this.users.set(user.id, user);
          }
        }
      }

      this.guildQuests.set(questId, quest);
    }

    this.autoSave();
  }

  async getGuildQuestProgress(questId: string): Promise<GuildQuestProgress[]> {
    return Array.from(this.guildQuestProgress.values()).filter(p => p.questId === questId);
  }

  async getAllGuildPerks(): Promise<GuildPerk[]> {
    return Array.from(this.guildPerks.values());
  }

  async purchaseGuildPerk(guildId: string, perkId: string): Promise<void> {
    const guild = this.guilds.get(guildId);
    if (!guild) throw new Error("Guild not found");

    const perk = this.guildPerks.get(perkId);
    if (!perk) throw new Error("Perk not found");

    if (guild.treasury < perk.cost) {
      throw new Error("Insufficient guild treasury");
    }

    guild.treasury -= perk.cost;
    if (!guild.activePerks) guild.activePerks = [];
    if (!guild.activePerks.includes(perkId)) {
      guild.activePerks.push(perkId);
    }

    this.guilds.set(guildId, guild);
    this.autoSave();
  }

  async getGuildActivePerks(guildId: string): Promise<GuildPerk[]> {
    const guild = this.guilds.get(guildId);
    if (!guild || !guild.activePerks) return [];

    return guild.activePerks
      .map(perkId => this.guildPerks.get(perkId))
      .filter((perk): perk is GuildPerk => perk !== undefined);
  }

  async donateToGuild(guildId: string, userId: string, amount: number): Promise<GuildDonation> {
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");

    const guild = this.guilds.get(guildId);
    if (!guild) throw new Error("Guild not found");

    if (user.coins < amount) {
      throw new Error("Insufficient coins");
    }

    user.coins -= amount;
    this.users.set(userId, user);

    const activePerks = await this.getGuildActivePerks(guildId);
    const donationBoost = activePerks.find(p => p.effect.startsWith("donation_boost"));
    const boostMultiplier = donationBoost ? 1 + parseInt(donationBoost.effect.split("_")[2]) / 100 : 1;
    const finalAmount = Math.floor(amount * boostMultiplier);

    guild.treasury += finalAmount;
    this.guilds.set(guildId, guild);

    const id = randomUUID();
    const donation: GuildDonation = {
      id,
      guildId,
      userId,
      amount,
      createdAt: new Date(),
    };
    this.guildDonations.set(id, donation);

    this.autoSave();
    return donation;
  }

  async getGuildDonations(guildId: string, limit: number = 50): Promise<GuildDonation[]> {
    return Array.from(this.guildDonations.values())
      .filter(d => d.guildId === guildId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async getGuildTreasury(guildId: string): Promise<number> {
    const guild = this.guilds.get(guildId);
    return guild?.treasury || 0;
  }

  async getCampaigns(): Promise<any[]> {
    return Array.from(this.campaigns.values());
  }

  async getActiveCampaign(userId: string): Promise<any | undefined> {
    const uc = Array.from(this.userCampaigns.values()).find(uc => uc.userId === userId && !uc.completed);
    if (!uc) return undefined;
    return this.campaigns.get(uc.campaignId);
  }

  async joinCampaign(userId: string, campaignId: string): Promise<void> {
    // Check if duplicate
    const existing = Array.from(this.userCampaigns.values()).find(uc => uc.userId === userId && uc.campaignId === campaignId);
    if (existing) return;

    // End other active campaigns? Optional, but let's allow only 1 active for simplicity or many?
    // Let's allow one active per category maybe? For now just add it.

    // Seed Start Date
    const id = randomUUID();
    this.userCampaigns.set(id, {
      id, userId, campaignId, questsCompleted: 0, completed: false, startedAt: new Date(), completedAt: null
    });

    // Trigger daily quest check immediately
    await this.checkDailyQuests(userId);
  }

  async checkDailyQuests(userId: string): Promise<void> {
    // 1. Get user active campaigns
    const activeUCs = Array.from(this.userCampaigns.values()).filter(uc => uc.userId === userId && !uc.completed);
    const now = new Date();

    for (const uc of activeUCs) {
      const campaign = this.campaigns.get(uc.campaignId);
      if (!campaign) continue;

      // Calculate Day Number
      const msPerDay = 1000 * 60 * 60 * 24;
      const daysSinceStart = Math.floor((now.getTime() - uc.startedAt.getTime()) / msPerDay) + 1;

      if (daysSinceStart > campaign.durationDays) continue;

      // Check if quests exist for this campaign + dayNumber
      const existingQuests = Array.from(this.quests.values()).filter(q =>
        q.userId === userId &&
        q.campaignId === campaign.id &&
        (q as any).dayNumber === daysSinceStart
      );

      if (existingQuests.length === 0) {
        const dailyTemplates = getCampaignDailyQuests(campaign.title, daysSinceStart);
        const expiresAt = new Date(now.getTime() + msPerDay);

        for (const template of dailyTemplates) {
          await this.createQuest({
            userId,
            title: template.title || "Daily Quest",
            description: template.description || "Quest",
            difficulty: template.difficulty || campaign.difficulty,
            rewardXP: template.rewardXP || 50,
            rewardCoins: 20,
            type: "daily",
            campaignId: campaign.id,
            dayNumber: daysSinceStart,
            content: template.content || null,
            expiresAt: expiresAt,
            dueAt: expiresAt,
            rewardStats: template.rewardStats || null,
            parentQuestId: null,
            isBoss: false,
            bossHealth: null,
            bossMaxHealth: null
          });
        }
      }
    }
  }

  // --- Implementation of IStorage Methods (In-Memory) ---

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    if (!firebaseUid) return undefined;
    const user = Array.from(this.users.values()).find(u => u.firebaseUid === firebaseUid || u.id === firebaseUid);
    return user ? normalizeUser(user) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!email) return undefined;
    const lowerEmail = email.toLowerCase().trim();
    const user = Array.from(this.users.values()).find(u => u.email?.toLowerCase().trim() === lowerEmail);
    return user ? normalizeUser(user) : undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    if (!phone) return undefined;
    const digits = phone.replace(/\D/g, "");
    const target = digits.length >= 10 ? digits.slice(-10) : digits;
    const user = Array.from(this.users.values()).find(u => {
      if (!u.phone) return false;
      const uDigits = u.phone.replace(/\D/g, "");
      const uTarget = uDigits.length >= 10 ? uDigits.slice(-10) : uDigits;
      return uTarget === target;
    });
    return user ? normalizeUser(user) : undefined;
  }

  async phoneExists(phone: string): Promise<boolean> {
    const user = await this.getUserByPhone(phone);
    return !!user;
  }

  async isUserDeleted(firebaseUid: string): Promise<boolean> {
    return this.deletedUids.has(firebaseUid);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    this.autoSave();
    return updatedUser;
  }

  // Guild War operations (MemStorage)
  async getActiveGuildWar(guildId: string): Promise<GuildWar | undefined> {
    return Array.from(this.guildWars.values()).find(
      w => (w.guild1Id === guildId || w.guild2Id === guildId) && w.status === "active"
    );
  }

  async getGuildWar(warId: string): Promise<GuildWar | undefined> {
    return this.guildWars.get(warId);
  }

  async getWarParticipants(warId: string): Promise<(GuildWarParticipant & { user: User })[]> {
    const participants = Array.from(this.guildWarParticipants.values()).filter(p => p.warId === warId);
    return participants.map(p => {
      const user = this.users.get(p.userId);
      if (!user) throw new Error(`User ${p.userId} not found`);
      return { ...p, user };
    });
  }

  async getWarEvents(warId: string): Promise<GuildWarEvent[]> {
    return Array.from(this.guildWarEvents.values())
      .filter(e => e.warId === warId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getGuildWarHistory(guildId: string): Promise<GuildWar[]> {
    return Array.from(this.guildWars.values())
      .filter(w => (w.guild1Id === guildId || w.guild2Id === guildId) && w.status === "completed")
      .sort((a, b) => b.endDate.getTime() - a.endDate.getTime());
  }

  async logWarContribution(contribution: { warId: string, userId: string, guildId: string, eventType: string, points: number, description: string }): Promise<void> {
    const war = this.guildWars.get(contribution.warId);
    if (!war || war.status !== "active") return;

    // Create event
    const eventId = randomUUID();
    const event: GuildWarEvent = {
      id: eventId,
      warId: contribution.warId,
      userId: contribution.userId,
      guildId: contribution.guildId,
      eventType: contribution.eventType,
      points: contribution.points,
      description: contribution.description,
      timestamp: new Date()
    };
    this.guildWarEvents.set(eventId, event);

    // Update war score
    if (war.guild1Id === contribution.guildId) {
      war.guild1Score += contribution.points;
    } else if (war.guild2Id === contribution.guildId) {
      war.guild2Score += contribution.points;
    }
    this.guildWars.set(war.id, war);

    // Update participant stats
    const participantKey = Array.from(this.guildWarParticipants.keys()).find(k => {
      const p = this.guildWarParticipants.get(k);
      return p?.warId === contribution.warId && p?.userId === contribution.userId;
    });

    if (participantKey) {
      const p = this.guildWarParticipants.get(participantKey)!;
      p.pointsContributed += contribution.points;
      if (contribution.eventType === "quest_complete") p.questsCompleted += 1;
      if (contribution.eventType === "focus_session") p.focusMinutes += Math.floor(contribution.points); // Assuming points = minutes for focus
      p.updatedAt = new Date();
      this.guildWarParticipants.set(participantKey, p);
    } else {
      const id = randomUUID();
      this.guildWarParticipants.set(id, {
        id,
        warId: contribution.warId,
        userId: contribution.userId,
        guildId: contribution.guildId,
        pointsContributed: contribution.points,
        questsCompleted: contribution.eventType === "quest_complete" ? 1 : 0,
        focusMinutes: contribution.eventType === "focus_session" ? contribution.points : 0,
        updatedAt: new Date()
      });
    }

    this.autoSave();
  }

  async findOrCreateGuildWarMatch(guildId: string): Promise<GuildWar> {
    const guild = this.guilds.get(guildId);
    if (!guild) throw new Error("Guild not found");

    // Look for other guilds in matchmaking status (in a real app this would be more complex)
    // For now, let's find a guild of similar level that isn't already in a war
    const opponent = Array.from(this.guilds.values()).find(g =>
      g.id !== guildId &&
      Math.abs(g.level - guild.level) <= 2 &&
      !Array.from(this.guildWars.values()).some(w => (w.guild1Id === g.id || w.guild2Id === g.id) && w.status === "active")
    );

    if (!opponent) {
      throw new Error("No suitable opponent found in matchmaking. Please try again later.");
    }

    const id = randomUUID();
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + 7); // 7 day war

    const war: GuildWar = {
      id,
      season: 1,
      status: "active",
      guild1Id: guildId,
      guild2Id: opponent.id,
      guild1Score: 0,
      guild2Score: 0,
      winnerId: null,
      startDate,
      endDate,
      rewards: {
        winnerGuildXP: 5000,
        winnerGuildCoins: 2000,
        winnerMemberXP: 500,
        winnerMemberCoins: 200,
        loserGuildXP: 2000,
        loserGuildCoins: 500,
        loserMemberXP: 200,
        loserMemberCoins: 50
      },
      createdAt: new Date()
    };

    this.guildWars.set(id, war);
    this.autoSave();
    return war;
  }

  async updateGuildWar(warId: string, updates: Partial<GuildWar>): Promise<GuildWar> {
    const war = this.guildWars.get(warId);
    if (!war) throw new Error("Guild war not found");
    const updated = { ...war, ...updates };
    this.guildWars.set(warId, updated);
    this.autoSave();
    return updated;
  }

  // Premium Request operations
  async createPremiumRequest(request: InsertPremiumRequest): Promise<PremiumRequest> {
    const id = randomUUID();
    const newRequest: PremiumRequest = {
      ...request,
      id,
      status: "pending",
      adminNotes: request.adminNotes || null,
      createdAt: new Date(),
      resolvedAt: null,
    };
    this.premiumRequests.set(id, newRequest);
    this.autoSave();
    return newRequest;
  }

  async getPendingPremiumRequests(): Promise<(PremiumRequest & { user: User })[]> {
    return Array.from(this.premiumRequests.values())
      .filter(r => r.status === "pending")
      .map(r => ({
        ...r,
        user: this.users.get(r.userId)!
      }));
  }

  async getAllPremiumRequests(): Promise<(PremiumRequest & { user: User })[]> {
    return Array.from(this.premiumRequests.values())
      .map(r => ({
        ...r,
        user: this.users.get(r.userId)!
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updatePremiumRequestStatus(id: string, status: "approved" | "rejected", adminNotes?: string): Promise<PremiumRequest> {
    const request = this.premiumRequests.get(id);
    if (!request) throw new Error("Premium request not found");

    request.status = status;
    request.adminNotes = adminNotes || null;
    request.resolvedAt = new Date();

    this.premiumRequests.set(id, request);
    this.autoSave();
    return request;
  }

  async getUserPremiumRequests(userId: string): Promise<PremiumRequest[]> {
    return Array.from(this.premiumRequests.values()).filter(r => r.userId === userId);
  }


  async deleteUser(id: string): Promise<void> {
    const user = this.users.get(id);
    if (user) this.deletedUids.add(user.firebaseUid);
    this.users.delete(id);
    this.autoSave();
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getQuest(id: string): Promise<Quest | undefined> {
    return this.quests.get(id);
  }

  async getUserQuests(userId: string): Promise<Quest[]> {
    return Array.from(this.quests.values()).filter(q => q.userId === userId);
  }

  // Task Methods
  async getTasks(userId: string): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(t => t.userId === userId);
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const task: Task = {
      id,
      ...insertTask,
      createdAt: new Date(),
      completed: insertTask.completed || false
    };
    this.tasks.set(id, task);
    return task;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const task = this.tasks.get(id);
    if (!task) throw new Error("Task not found");
    const updated = { ...task, ...updates };
    this.tasks.set(id, updated);
    return updated;
  }

  async deleteTask(id: string): Promise<void> {
    this.tasks.delete(id);
  }

  // Weekly Stats
  async getUserWeeklyStats(userId: string): Promise<{ date: string; xp: number }[]> {
    const now = new Date();
    const stats: { date: string; xp: number }[] = [];

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short' });
      stats.push({ date: dateStr, xp: 0 });
    }

    // Since activityHistory is not tracked in MemStorage fully in this snippets context (using separate map?), 
    // we will mock return simpler based on quests if available, or just empty for MemStorage as it's dev only usually.
    // However, existing MemStorage has activities map? Let's check.
    // MemStorage has `activities` map.
    const userActivities = Array.from(this.activities.values())
      .filter(a => a.userId === userId);

    userActivities.forEach(activity => {
      // Logic to bucket by day would go here, 
      // but simplistic approach for MemStorage: return random/mock or calculate
      // Let's implement basic calculation
      const dayName = new Date(activity.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
      const dayStat = stats.find(s => s.date === dayName);
      if (dayStat) {
        dayStat.xp += activity.xpDelta;
      }
    });

    return stats;
  }

  async deleteOldMessages(retentionHours: number): Promise<void> {
    const cutoff = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    // Cleanup global messages
    let deletedGlobal = 0;
    for (const [id, msg] of Array.from(this.messages.entries())) {
      if (msg.createdAt < cutoff) {
        this.messages.delete(id);
        deletedGlobal++;
      }
    }

    // Cleanup guild messages
    let deletedGuild = 0;
    for (const [id, msg] of Array.from(this.guildMessages.entries())) {
      const createdAt = new Date(msg.createdAt);
      if (createdAt < cutoff) {
        this.guildMessages.delete(id);
        deletedGuild++;
      }
    }

    if (deletedGlobal > 0 || deletedGuild > 0) {
      console.log(`[MemStorage] Cleaned up ${deletedGlobal} global and ${deletedGuild} guild messages older than ${retentionHours} hours`);
      this.autoSave();
    }
  }

  async createQuest(insertQuest: InsertQuest): Promise<Quest> {
    const id = randomUUID();
    const quest: Quest = {
      id,
      ...insertQuest,
      // Ensure required fields have defaults to satisfy strict types
      category: insertQuest.category || "general",
      createdAt: new Date(),
      completed: false,
      completedAt: null,
      campaignId: null,
      parentQuestId: null,
      isBoss: false,
      bossHealth: null,
      bossMaxHealth: null,
      difficulty: insertQuest.difficulty || "normal",
      rewardCoins: insertQuest.rewardCoins || 0,
      rewardStats: insertQuest.rewardStats || null,
      content: insertQuest.content || null,
      dayNumber: insertQuest.dayNumber || null,
      roadmapTaskId: insertQuest.roadmapTaskId || null,
      executionMode: insertQuest.executionMode || "checkbox",
      targetMinutes: insertQuest.targetMinutes ?? null,
      sourceType: insertQuest.sourceType || "goal",
      expiresAt: insertQuest.expiresAt || null,
    };
    this.quests.set(id, quest);
    this.autoSave();
    return quest;
  }

  async updateQuest(id: string, updates: Partial<Quest>): Promise<Quest> {
    const quest = this.quests.get(id);
    if (!quest) throw new Error("Quest not found");
    const updated = { ...quest, ...updates };
    this.quests.set(id, updated);
    this.autoSave();
    return updated;
  }

  async deleteQuest(id: string): Promise<void> {
    this.quests.delete(id);
    this.autoSave();
  }

  async getActivity(id: string): Promise<Activity | undefined> {
    return this.activities.get(id);
  }

  async getUserActivities(userId: string): Promise<Activity[]> {
    return Array.from(this.activities.values())
      .filter(a => a.userId === userId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    const id = randomUUID();
    const activity: Activity = {
      id,
      ...insertActivity,
      questId: insertActivity.questId || null,
      xpDelta: insertActivity.xpDelta || 0,
      coinsDelta: insertActivity.coinsDelta || 0,
      statDeltas: insertActivity.statDeltas || null,
      timestamp: new Date()
    };
    this.activities.set(id, activity);

    // Update rivalry scores
    if ((activity.xpDelta || 0) > 0) {
      const activeRivalries = Array.from(this.rivalries.values()).filter(r =>
        (r.challengerId === activity.userId || r.defenderId === activity.userId) &&
        r.status === "active"
      );

      for (const rivalry of activeRivalries) {
        if (rivalry.challengerId === activity.userId) {
          rivalry.challengerScore += (activity.xpDelta || 0);
        } else {
          rivalry.defenderScore += (activity.xpDelta || 0);
        }
        this.rivalries.set(rivalry.id, rivalry);
      }
    }

    this.autoSave();
    return activity;
  }

  async getRankTrial(id: string): Promise<RankTrial | undefined> {
    return this.rankTrials.get(id);
  }

  async getUserRankTrials(userId: string): Promise<RankTrial[]> {
    return Array.from(this.rankTrials.values()).filter(t => t.userId === userId);
  }

  async createRankTrial(insertTrial: InsertRankTrial): Promise<RankTrial> {
    const id = randomUUID();
    const trial: RankTrial = {
      id,
      ...insertTrial,
      completed: false,
      completedAt: null,
      createdAt: new Date()
    };
    this.rankTrials.set(id, trial);
    this.autoSave();
    return trial;
  }

  async updateRankTrial(id: string, updates: Partial<RankTrial>): Promise<RankTrial> {
    const trial = this.rankTrials.get(id);
    if (!trial) throw new Error("Trial not found");
    const updated = { ...trial, ...updates };
    this.rankTrials.set(id, updated);
    this.autoSave();
    return updated;
  }

  async getShopItems(): Promise<ShopItem[]> {
    return Array.from(this.shopItems.values());
  }

  async getShopItem(id: string): Promise<ShopItem | undefined> {
    return this.shopItems.get(id);
  }

  async createShopItem(item: InsertShopItem): Promise<ShopItem> {
    const id = randomUUID();
    const shopItem: ShopItem = {
      id,
      ...item,
      createdAt: new Date(),
      isPremium: item.isPremium ?? false,
      rarity: item.rarity ?? "common"
    };
    this.shopItems.set(id, shopItem);
    this.autoSave();
    return shopItem;
  }

  async getUserItems(userId: string): Promise<UserItem[]> {
    return Array.from(this.userItems.values()).filter(i => i.userId === userId);
  }

  async createUserItem(item: InsertUserItem): Promise<UserItem> {
    const id = randomUUID();
    const userItem: UserItem = {
      id, ...item, equipped: false, acquiredAt: new Date()
    };
    this.userItems.set(id, userItem);
    this.autoSave();
    return userItem;
  }

  async deleteUserItem(id: string): Promise<boolean> {
    const deleted = this.userItems.delete(id);
    if (deleted) this.autoSave();
    return deleted;
  }

  // Referral operations
  async getReferrals(userId: string): Promise<(Referral & { referredUser: User })[]> {
    const userReferrals = Array.from(this.referrals.values()).filter(r => r.referrerId === userId);
    return userReferrals.map(r => ({
      ...r,
      referredUser: this.users.get(r.referredUserId)!
    })).filter(r => r.referredUser);
  }

  async getAllReferrals(adminPassword?: string): Promise<(Referral & { referrer: User, referredUser: User })[]> {
    // Admin password check should be handled in route, but interface has it.
    // For storage, we just return data.
    return Array.from(this.referrals.values()).map(r => ({
      ...r,
      referrer: this.users.get(r.referrerId)!,
      referredUser: this.users.get(r.referredUserId)!
    })).filter(r => r.referrer && r.referredUser);
  }

  async createReferral(insertReferral: InsertReferral): Promise<Referral> {
    const id = randomUUID();
    const referral: Referral = {
      id,
      ...insertReferral,
      status: insertReferral.status || "completed",
      createdAt: new Date()
    };
    this.referrals.set(id, referral);
    this.autoSave();
    return referral;
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    // return Array.from(this.users.values()).find(u => u.referralCode === code);
    return undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = randomUUID();
    const newUser: User = {
      ...user,
      id,
      coins: (user as any).coins ?? 500, // Starting coins
      role: user.role ?? "user",
      tier: "D", // Default tier as per schema
      xp: 0,
      level: 1,
      hunterClass: (user as any).hunterClass || "assassin",
      equipmentProfile: (user as any).equipmentProfile || "bodyweight",
      streakShields: (user as any).streakShields ?? 1,
      activeRecoveryDay: false,
      lastRestDayClaimedAt: null,
      unspentStatPoints: 0,
      statBias: null,
      inPenaltyZone: false,
      penaltyExpiresAt: null,
      penaltyModeEnabled: true,
      baselineStats: null,
      anchorQuestId: null,
      anchorDate: null,
      activeGateEvent: null,
      unlockedShadows: [],
      equippedShadows: [],
      evolvedClass: null,
      prestigeRank: 0,
      lastSleepHours: null,
      divisionTier: "Bronze",
      goalDomain: (user as any).goalDomain || null,
      dailyCapacityMinutes: (user as any).dailyCapacityMinutes ?? 90,
      goalDeadline: (user as any).goalDeadline || null,
      primaryDistractor: (user as any).primaryDistractor || null,
      lastIfThenPlan: null,
      lastBlockerTag: null,
      lastCoachSummary: null,
      lastCoachAt: null,
      preferredPeakHour: null,
      nextFocusStep: null,
      weeklyAuditCache: null,
      activeFocusEscrow: null,
      ultimatumState: null,
      lastUltimatumAlertDate: null,
      preBreakStreak: 0,
      comebackGate: null,
      pendingExtraction: null,
      extractedShadows: [],
      jobChangeState: null,
      doubleDungeonState: null,
      reawakeningState: null,
      monarchDomainState: null,
      guildCooldownUntil: null,
      createdAt: new Date(),
      lastActive: new Date(),
      streak: 0,
      onboardingCompleted: false, // Start onboarding
      activePerks: [],
      stats: {
        strength: 10, agility: 10, stamina: 10, vitality: 10, intelligence: 10, willpower: 10, charisma: 10
      },
      hasSeenTutorial: false,
      // referralCode: generateReferralCode(),
      // referredBy: user.referredBy || null
    } as any;

    this.users.set(id, newUser);

    // If referred, create referral record
    // if (user.referredBy) {
    //   const referrer = await this.getUser(user.referredBy);
    //   if (referrer) {
    //     const referralId = randomUUID();
    //     this.referrals.set(referralId, {
    //       id: referralId,
    //       referrerId: referrer.id,
    //       referredUserId: id,
    //       status: "completed",
    //       createdAt: new Date()
    //     });

    //     // Bonus for referrer? Could add here or separate logic.
    //     // For now, just track.
    //   }
    // }

    this.autoSave();
    return newUser;
  }

  async getUser(id: string): Promise<User | undefined> {
    const user = this.users.get(id);
    if (user /*&& !user.referralCode */) {
      // user.referralCode = generateReferralCode();
      this.users.set(id, user); // Lazy update
      this.autoSave();
    }
    return user;
  }

  async updateUserItem(id: string, updates: Partial<UserItem>): Promise<UserItem> {
    const item = this.userItems.get(id);
    if (!item) throw new Error("Item not found");
    const updated = { ...item, ...updates };
    this.userItems.set(id, updated);
    this.autoSave();
    return updated;
  }

  async getGuild(id: string): Promise<Guild | undefined> {
    return this.guilds.get(id);
  }

  async getAllGuilds(): Promise<Guild[]> {
    return Array.from(this.guilds.values());
  }

  async getGuildMembers(guildId: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.guildId === guildId);
  }

  async createGuild(insertGuild: InsertGuild): Promise<Guild> {
    const id = randomUUID();
    const guild: Guild = {
      id,
      ...insertGuild,
      description: insertGuild.description ?? null,
      avatarUrl: null,
      createdAt: new Date(),
      level: 1, xp: 0, memberCount: 0, maxMembers: 50, isPublic: true, vicePresidentIds: [],
      treasury: 0, activePerks: [],
      raidBossName: null, raidBossMaxHp: 5000, raidBossCurrentHp: 5000,
      raidWeekKey: null, weeklyDispatchCache: null,
    };
    this.guilds.set(id, guild);
    this.autoSave();
    return guild;
  }

  async updateGuild(id: string, updates: Partial<Guild>): Promise<Guild> {
    const guild = this.guilds.get(id);
    if (!guild) throw new Error("Guild not found");
    const updated = { ...guild, ...updates };
    this.guilds.set(id, updated);
    this.autoSave();
    return updated;
  }

  async deleteGuild(id: string): Promise<void> {
    this.guilds.delete(id);
    this.autoSave();
  }

  async addGuildMessage(message: any): Promise<any> {
    const id = `msg_${Date.now()}`;
    // Ensure content is stored as 'content' to match schema/DB
    const content = message.content || message.message;

    // Fetch user for enrichment
    const user = this.users.get(message.userId);

    const msg = {
      id,
      guildId: message.guildId,
      userId: message.userId,
      content: content,
      type: message.type || "chat",
      createdAt: new Date()
    };

    this.guildMessages.set(id, msg);
    this.autoSave();

    // Return with adaptable fields for frontend and enriched user info
    return {
      ...msg,
      message: content, // Frontend expects 'message'
      userName: user?.name || "Unknown",
      userAvatar: user?.avatarUrl
    };
  }

  async getGuildMessages(guildId: string): Promise<any[]> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const msgs = Array.from(this.guildMessages.values())
      .filter(m => m.guildId === guildId && m.createdAt > oneDayAgo)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 50);

    // Enrich with user info and frontend mapping
    return msgs.map(msg => {
      const user = this.users.get(msg.userId);
      return {
        ...msg,
        message: msg.content, // Frontend expects 'message'
        userName: user?.name || "Unknown",
        userAvatar: user?.avatarUrl
      };
    });
  }

  async getAllGuildMessages(): Promise<any[]> {
    return Array.from(this.guildMessages.values());
  }

  async saveCredentials(username: string, passwordHash: string, password: string, userId: string): Promise<void> {
    this.userCredentials.set(username.toLowerCase(), { username, passwordHash, userId });
    this.autoSave();
  }

  async getCredentialsByUsername(username: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined> {
    return this.userCredentials.get(username.toLowerCase());
  }

  async getCredentialsByUserId(userId: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined> {
    return Array.from(this.userCredentials.values()).find(c => c.userId === userId);
  }

  async usernameExists(username: string): Promise<boolean> {
    return this.userCredentials.has(username.toLowerCase());
  }

  async getAllCredentials(): Promise<{ username: string; passwordHash: string; userId: string }[]> {
    return Array.from(this.userCredentials.values());
  }

  async createFocusSession(insertSession: InsertFocusSession): Promise<FocusSession> {
    const id = randomUUID();
    const session: FocusSession = {
      id,
      ...insertSession,
      task: insertSession.task || null,
      backgroundType: insertSession.backgroundType || null,
      questId: insertSession.questId || null,
      roadmapTaskId: insertSession.roadmapTaskId || null,
      outputNote: insertSession.outputNote || null,
      aiReview: insertSession.aiReview || null,
      nextMicroStep: insertSession.nextMicroStep || null,
      breachCount: insertSession.breachCount ?? 0,
      completedAt: new Date(),
    };
    this.focusSessions.set(id, session);
    this.autoSave();
    return session;
  }

  async getUserFocusSessions(userId: string): Promise<FocusSession[]> {
    return Array.from(this.focusSessions.values())
      .filter(s => s.userId === userId)
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
  }

  async getAllFocusSessions(): Promise<(FocusSession & { user: User })[]> {
    const sessions = Array.from(this.focusSessions.values())
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
    return await Promise.all(sessions.map(async s => {
      const user = await this.getUser(s.userId);
      return { ...s, user: user! };
    }));
  }

  async getFocusSessionStats(userId: string): Promise<{ totalMinutes: number; totalXP: number; sessionCount: number }> {
    const sessions = await this.getUserFocusSessions(userId);
    return {
      totalMinutes: sessions.reduce((sum, s) => sum + s.duration, 0),
      totalXP: sessions.reduce((sum, s) => sum + s.xpEarned, 0),
      sessionCount: sessions.length,
    };
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const id = randomUUID();
    const notification: Notification = {
      id,
      ...insertNotification,
      read: false,
      createdAt: new Date(),
    };
    this.notifications.set(id, notification);
    this.autoSave();
    return notification;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    const n = this.notifications.get(notificationId);
    if (n) {
      n.read = true;
      this.autoSave();
    }
  }

  async getAdminNotificationHistory(): Promise<any[]> {
    return Array.from(this.notifications.values()).filter(n =>
      ["admin", "announcement", "update", "event"].includes(n.type)
    );
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      userId: insertMessage.userId,
      content: insertMessage.content,
      createdAt: new Date(),
    };
    this.messages.set(id, message);
    this.autoSave();
    return message;
  }

  async getMessages(limit = 50): Promise<(Message & { user: User })[]> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const msgs = Array.from(this.messages.values())
      .filter(m => m.createdAt > oneDayAgo)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(-limit);

    return Promise.all(msgs.map(async m => {
      const user = await this.getUser(m.userId) || { id: "deleted", name: "Deleted", avatarUrl: null } as User;
      return { ...m, user };
    }));
  }

  async purchaseItem(userId: string, itemId: string): Promise<UserItem> {
    const user = await this.getUser(userId);
    const item = await this.getShopItem(itemId);
    if (!user || !item) throw new Error("User or Item not found");
    if (user.coins < item.cost) throw new Error("Insufficient coins");

    const updatedUser = { ...user, coins: user.coins - item.cost };
    this.users.set(userId, updatedUser);

    const userItem = await this.createUserItem({ userId, itemId });
    this.autoSave();
    return userItem;
  }

  async equipItem(userId: string, itemId: string, type: 'title' | 'badge' | 'theme'): Promise<User> {
    const user = await this.getUser(userId);
    const userItems = await this.getUserItems(userId);
    const shopItem = await this.getShopItem(itemId);

    // Check if user actually owns this item
    const ownsItem = userItems.some(ui => ui.itemId === itemId);

    if (!user || !ownsItem || !shopItem) throw new Error("Item not found or not owned");

    let updates: Partial<User> = {};
    if (type === 'title') updates.activeTitle = shopItem.name;
    if (type === 'badge') updates.activeBadgeId = shopItem.value;
    if (type === 'theme') updates.theme = shopItem.value;

    const updated = { ...user, ...updates };
    this.users.set(userId, updated);
    this.autoSave();
    return updated;
  }

  async awardCoins(userId: string, amount: number): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");
    const updated = { ...user, coins: user.coins + amount };
    this.users.set(userId, updated);
    this.autoSave();
    return updated;
  }

  async createPartnership(user1Id: string, user2Id: string): Promise<Partnership> {
    const id = randomUUID();
    const p: Partnership = {
      id, user1Id, user2Id, status: "pending", createdAt: new Date(), acceptedAt: null
    };
    this.partnerships.set(id, p);
    this.autoSave();
    return p;
  }

  async getPartnerships(userId: string): Promise<Partnership[]> {
    return Array.from(this.partnerships.values()).filter(p => p.user1Id === userId || p.user2Id === userId);
  }

  async getAllPartnerships(): Promise<(Partnership & { user1: User; user2: User })[]> {
    const all = Array.from(this.partnerships.values());
    return await Promise.all(all.map(async p => {
      const u1 = await this.getUser(p.user1Id);
      const u2 = await this.getUser(p.user2Id);
      return { ...p, user1: u1!, user2: u2! };
    }));
  }

  async updatePartnership(id: string, updates: Partial<Partnership>): Promise<Partnership> {
    const p = this.partnerships.get(id);
    if (!p) throw new Error("Partnership not found");
    const updated = { ...p, ...updates };
    this.partnerships.set(id, updated);
    this.autoSave();
    return updated;
  }

  async updatePartnershipStatus(id: string, status: string): Promise<Partnership> {
    const p = this.partnerships.get(id);
    if (!p) throw new Error("Not found");
    const updated: Partnership = { ...p, status, acceptedAt: status === "accepted" ? new Date() : p.acceptedAt };
    this.partnerships.set(id, updated);
    this.autoSave();
    return updated;
  }

  async findPotentialPartners(userId: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.id !== userId);
  }

  async createDirectMessage(insertMessage: InsertDirectMessage): Promise<DirectMessage> {
    const id = randomUUID();
    const dm: DirectMessage = { id, ...insertMessage, read: false, createdAt: new Date() };
    this.directMessages.set(id, dm);
    this.autoSave();
    return dm;
  }

  async getDirectMessages(user1Id: string, user2Id: string): Promise<DirectMessage[]> {
    return Array.from(this.directMessages.values())
      .filter(m => (m.senderId === user1Id && m.receiverId === user2Id) || (m.senderId === user2Id && m.receiverId === user1Id))
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }


  // --- Persistence Logic ---

  async persist(): Promise<void> {
    if (process.env.VERCEL) return;
    const data = {
      users: Array.from(this.users.entries()),
      quests: Array.from(this.quests.entries()),
      activities: Array.from(this.activities.entries()),
      rankTrials: Array.from(this.rankTrials.entries()),
      shopItems: Array.from(this.shopItems.entries()),
      userItems: Array.from(this.userItems.entries()),
      guilds: Array.from(this.guilds.entries()),
      deletedUids: Array.from(this.deletedUids),
      userCredentials: Array.from(this.userCredentials.entries()),
      guildMessages: Array.from(this.guildMessages.entries()),
      focusSessions: Array.from(this.focusSessions.entries()),
      notifications: Array.from(this.notifications.entries()),
      messages: Array.from(this.messages.entries()),
      partnerships: Array.from(this.partnerships.entries()),
      directMessages: Array.from(this.directMessages.entries()),
      premiumRequests: Array.from(this.premiumRequests.entries()),
      habitTracking: Array.from(this.habitTracking.entries()),
      peerCovenants: Array.from(this.peerCovenantsMap.entries()),
      rivalDivisions: Array.from(this.rivalDivisionsMap.entries()),
      rivalDivisionMembers: Array.from(this.rivalDivisionMembersMap.entries()),
    };
    try {
      const backupDir = path.resolve(process.cwd(), ".backup");
      await fs.mkdir(backupDir, { recursive: true });
      await fs.writeFile(path.join(backupDir, "backup.json"), JSON.stringify(data, null, 2));
      console.log("💾 Data persisted to backup.json");
    } catch (error) {
      console.error("Failed to persist data:", error);
    }
  }

  async createBackup(): Promise<string> {
    if (process.env.VERCEL) return "vercel-unsupported";
    const now = new Date();
    const timestamp = now.toISOString().replace(/T/, '-').replace(/\..+/, '').replace(/:/g, '-');
    const filename = `backup-${timestamp}.json`;

    const data = {
      users: Array.from(this.users.entries()),
      quests: Array.from(this.quests.entries()),
      activities: Array.from(this.activities.entries()),
      rankTrials: Array.from(this.rankTrials.entries()),
      shopItems: Array.from(this.shopItems.entries()),
      userItems: Array.from(this.userItems.entries()),
      guilds: Array.from(this.guilds.entries()),
      deletedUids: Array.from(this.deletedUids),
      userCredentials: Array.from(this.userCredentials.entries()),
      guildMessages: Array.from(this.guildMessages.entries()),
      focusSessions: Array.from(this.focusSessions.entries()),
      notifications: Array.from(this.notifications.entries()),
      messages: Array.from(this.messages.entries()),
      partnerships: Array.from(this.partnerships.entries()),
      directMessages: Array.from(this.directMessages.entries()),
      premiumRequests: Array.from(this.premiumRequests.entries()),
      habitTracking: Array.from(this.habitTracking.entries()),
    };

    try {
      const backupDir = path.resolve(process.cwd(), ".backup");
      await fs.mkdir(backupDir, { recursive: true });
      await fs.writeFile(path.join(backupDir, filename), JSON.stringify(data, null, 2));
      console.log(`💾 Backup created: ${filename}`);
      return filename;
    } catch (error) {
      console.error("Failed to create backup:", error);
      throw error;
    }
  }

  async hydrate(): Promise<void> {
    try {
      const backupPath = path.resolve(process.cwd(), ".backup", "backup.json");
      const content = await fs.readFile(backupPath, "utf-8");

      // JSON Reviver to safely restore Date objects
      const reviver = (key: string, value: any) => {
        if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
          return new Date(value);
        }
        return value;
      };

      const data = JSON.parse(content, reviver);

      this.users = new Map(data.users);
      this.quests = new Map(data.quests);
      this.activities = new Map(data.activities);
      this.rankTrials = new Map(data.rankTrials);
      // DON'T load shopItems from backup - always use DEFAULT_SHOP_ITEMS
      // this.shopItems = new Map(data.shopItems);
      this.userItems = new Map(data.userItems);
      this.guilds = new Map(data.guilds);
      this.deletedUids = new Set(data.deletedUids);
      this.userCredentials = new Map(data.userCredentials);
      this.guildMessages = new Map(data.guildMessages);
      this.focusSessions = new Map(data.focusSessions);
      this.notifications = new Map(data.notifications);
      this.messages = new Map(data.messages);
      this.partnerships = new Map(data.partnerships || []);
      this.directMessages = new Map(data.directMessages || []);
      this.tasks = new Map(data.tasks || []);
      this.premiumRequests = new Map(data.premiumRequests || []);
      this.habitTracking = new Map(data.habitTracking || []);
      this.peerCovenantsMap = new Map(data.peerCovenants || []);
      this.rivalDivisionsMap = new Map(data.rivalDivisions || []);
      this.rivalDivisionMembersMap = new Map(data.rivalDivisionMembers || []);

      console.log(`🌊 Data hydrated from backup.json. Users: ${this.users.size}`);
    } catch (e) {
      console.log("No backup found or failed to load. Starting fresh.");
    }
  }

  private async autoSave() {
    this.persist().catch(err => console.error(err));
  }

  // Roadmap operations
  async createRoadmap(roadmap: InsertRoadmap): Promise<Roadmap> {
    const id = randomUUID();
    const newRoadmap: Roadmap = {
      ...roadmap,
      id,
      startDate: new Date(),
      status: roadmap.status ?? "active",
      currentWeek: roadmap.currentWeek ?? 1,
      linkedGoalText: roadmap.linkedGoalText ?? null,
      goalDomain: roadmap.goalDomain ?? null,
    };
    this.roadmaps.set(id, newRoadmap);
    return newRoadmap;
  }

  async getActiveRoadmap(userId: string): Promise<Roadmap | undefined> {
    return Array.from(this.roadmaps.values()).find(r => r.userId === userId && r.status === "active");
  }

  async getRoadmap(id: string): Promise<Roadmap | undefined> {
    return this.roadmaps.get(id);
  }

  async getRoadmapWeeks(roadmapId: string): Promise<RoadmapWeek[]> {
    return Array.from(this.roadmapWeeks.values())
      .filter(w => w.roadmapId === roadmapId)
      .sort((a, b) => a.weekNumber - b.weekNumber);
  }

  async getRoadmapWeek(id: string): Promise<RoadmapWeek | undefined> {
    return this.roadmapWeeks.get(id);
  }

  async createRoadmapWeek(week: InsertRoadmapWeek): Promise<RoadmapWeek> {
    const id = randomUUID();
    const newWeek: RoadmapWeek = {
      ...week,
      id,
      description: week.description ?? null,
      isLocked: week.isLocked ?? true,
      targetFocusMinutes: week.targetFocusMinutes ?? 180,
      loggedFocusMinutes: week.loggedFocusMinutes ?? 0,
      targetWorkouts: week.targetWorkouts ?? 3,
      loggedWorkouts: week.loggedWorkouts ?? 0,
      bossName: (week as any).bossName ?? null,
      bossTitle: (week as any).bossTitle ?? null,
      bossWeaknessRule: (week as any).bossWeaknessRule ?? null,
      bossMaxHp: (week as any).bossMaxHp ?? 1000,
      bossCurrentHp: (week as any).bossCurrentHp ?? 1000,
      bossDamageToday: 0,
      bossDamageDate: null,
      bossRegenCount: 0,
      bossDefeated: false,
      bossLootClaimed: false,
    };
    this.roadmapWeeks.set(id, newWeek);
    return newWeek;
  }

  async getRoadmapTasks(weekId: string): Promise<RoadmapTask[]> {
    return Array.from(this.roadmapTasks.values())
      .filter(t => t.weekId === weekId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }

  async createRoadmapTask(task: InsertRoadmapTask): Promise<RoadmapTask> {
    const id = randomUUID();
    const newTask: RoadmapTask = {
      ...task,
      id,
      isBoss: task.isBoss ?? false,
      completed: task.completed ?? false,
      order: task.order ?? 0
    };
    this.roadmapTasks.set(id, newTask);
    return newTask;
  }

  async toggleRoadmapTask(taskId: string): Promise<RoadmapTask> {
    const task = this.roadmapTasks.get(taskId);
    if (!task) throw new Error("Task not found");
    const updatedTask = { ...task, completed: !task.completed };
    this.roadmapTasks.set(taskId, updatedTask);
    return updatedTask;
  }

  async getAllRoadmaps(): Promise<(Roadmap & { user: User; progress?: { completed: number; total: number } })[]> {
    const roadmapsArray = Array.from(this.roadmaps.values());
    const results = [];

    for (const r of roadmapsArray) {
      const user = this.users.get(r.userId);
      if (!user) continue;

      const weeks = Array.from(this.roadmapWeeks.values()).filter(w => w.roadmapId === r.id);
      let total = 0;
      let completed = 0;

      for (const week of weeks) {
        const tasks = Array.from(this.roadmapTasks.values()).filter(t => t.weekId === week.id);
        total += tasks.length;
        completed += tasks.filter(t => t.completed).length;
      }

      results.push({ ...r, user, progress: { total, completed } });
    }

    return results;
  }

  async updateRoadmap(id: string, updates: Partial<Roadmap>): Promise<Roadmap> {
    const roadmap = this.roadmaps.get(id);
    if (!roadmap) throw new Error("Roadmap not found");
    const updated = { ...roadmap, ...updates };
    this.roadmaps.set(id, updated);
    return updated;
  }

  async updateRoadmapWeek(id: string, updates: Partial<RoadmapWeek>): Promise<RoadmapWeek> {
    const week = this.roadmapWeeks.get(id);
    if (!week) throw new Error("Week not found");
    const updatedWeek = { ...week, ...updates };
    this.roadmapWeeks.set(id, updatedWeek);
    return updatedWeek;
  }

  async updateRoadmapTask(id: string, updates: Partial<RoadmapTask>): Promise<RoadmapTask> {
    const task = this.roadmapTasks.get(id);
    if (!task) throw new Error("Task not found");
    const updatedTask = { ...task, ...updates };
    this.roadmapTasks.set(id, updatedTask);
    return updatedTask;
  }

  async bulkUpdateRoadmapTasks(params: { roadmapId?: string; weekId?: string; dayNumber?: number; updates: Partial<RoadmapTask> }): Promise<void> {
    const tasksArray = Array.from(this.roadmapTasks.values());

    for (const task of tasksArray) {
      let match = false;
      if (params.weekId) {
        match = task.weekId === params.weekId;
        if (match && params.dayNumber) {
          match = task.dayNumber === params.dayNumber;
        }
      } else if (params.roadmapId) {
        const week = this.roadmapWeeks.get(task.weekId);
        match = week?.roadmapId === params.roadmapId;
      }

      if (match) {
        this.roadmapTasks.set(task.id, { ...task, ...params.updates });
      }
    }
  }

  async deleteRoadmapTask(id: string): Promise<void> {
    if (!this.roadmapTasks.has(id)) throw new Error("Task not found");
    this.roadmapTasks.delete(id);
  }

  // Habit methods
  async getHabits(userId: string): Promise<HabitTracking[]> {
    return Array.from(this.habitTracking.values()).filter(h => h.userId === userId);
  }

  async createHabit(insertHabit: InsertHabit): Promise<HabitTracking> {
    const id = randomUUID();
    const habit: HabitTracking = {
      id,
      ...insertHabit,
      currentStreak: 0,
      longestStreak: 0,
      totalCompletions: 0,
      lastCompletedAt: null,
      createdAt: new Date(),
    };
    this.habitTracking.set(id, habit);
    return habit;
  }

  async updateHabit(id: string, updates: Partial<HabitTracking>): Promise<HabitTracking> {
    const habit = this.habitTracking.get(id);
    if (!habit) throw new Error("Habit not found");
    const updated = { ...habit, ...updates };
    this.habitTracking.set(id, updated);
    return updated;
  }

  async deleteHabit(id: string): Promise<void> {
    this.habitTracking.delete(id);
  }

  async completeHabit(id: string): Promise<HabitTracking> {
    const habit = this.habitTracking.get(id);
    if (!habit) throw new Error("Habit not found");

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lastCompleted = habit.lastCompletedAt ? new Date(habit.lastCompletedAt) : null;
    const lastDate = lastCompleted ? new Date(lastCompleted.getFullYear(), lastCompleted.getMonth(), lastCompleted.getDate()) : null;

    if (lastDate && lastDate.getTime() === today.getTime()) {
      return habit; // Already completed today
    }

    let newStreak = habit.currentStreak + 1;
    if (lastDate) {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastDate.getTime() < yesterday.getTime()) {
        newStreak = 1; // Streak broken
      }
    }

    const updated = {
      ...habit,
      currentStreak: newStreak,
      longestStreak: Math.max(habit.longestStreak, newStreak),
      totalCompletions: habit.totalCompletions + 1,
      lastCompletedAt: now,
    };

    this.habitTracking.set(id, updated);

    // Award XP (XP Only as requested)
    const user = this.users.get(habit.userId);
    if (user) {
      await this.updateUser(user.id, { xp: user.xp + 25 });
      await this.createActivity({
        userId: user.id,
        action: "completeHabit",
        xpDelta: 25,
        coinsDelta: 0,
        description: `Completed habit: ${habit.habitName}`
      } as any);
    }

    return updated;
  }
  // Decoupled Referral Profile operations
  async createReferralProfile(profile: InsertReferralProfile): Promise<ReferralProfile> {
    const id = randomUUID();
    const newProfile: ReferralProfile = {
      ...profile,
      id,
      userId: profile.userId,
      referredById: profile.referredById || null,
      totalReferrals: 0,
      totalShares: 0,
      storyShares: 0,
      whatsappShares: 0,
      cardDownloads: 0,
      inviteLinkOpens: 0,
      claimedMilestones: [],
      createdAt: new Date(),
    };
    this.referralProfiles.set(id, newProfile);
    return newProfile;
  }

  async getReferralProfile(userId: string): Promise<ReferralProfile | undefined> {
    return Array.from(this.referralProfiles.values()).find(p => p.userId === userId);
  }

  async getReferralProfileByCode(code: string): Promise<ReferralProfile | undefined> {
    const searchCode = code.toUpperCase();
    return Array.from(this.referralProfiles.values()).find(p => p.referralCode === searchCode);
  }

  async incrementReferralCount(userId: string): Promise<void> {
    let profile = await this.getReferralProfile(userId);

    if (!profile) {
      // Lazy create if it doesn't exist
      const user = await this.getUser(userId);
      if (user) {
        profile = await this.createReferralProfile({
          userId,
          referralCode: user.name.toUpperCase(),
          referredById: null,
          totalReferrals: 0,
        });
      }
    }

    if (profile) {
      profile.totalReferrals += 1;
      this.referralProfiles.set(profile.id, profile);

      // Award bonuses at milestone tiers (System V6)
      if (profile.totalReferrals === 1) {
        await this.awardCoins(userId, 100);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 1",
          message: "First warrior inducted into protocol. Yield: +100 coins & Recruiter status.",
        });
      } else if (profile.totalReferrals === 3) {
        await this.awardCoins(userId, 250);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 2",
          message: "3 operatives inducted. Yield: +250 coins & Obsidian Frame clearance.",
        });
      } else if (profile.totalReferrals === 5) {
        await this.awardCoins(userId, 500);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 3",
          message: "5 operatives inducted. Yield: +500 coins & Pro Telemetry unlocked.",
        });
      } else if (profile.totalReferrals === 10) {
        await this.awardCoins(userId, 1500);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT PINNACLE // FOUNDING CIRCLE",
          message: "10 operatives inducted. Highest recruitment clearance. Yield: +1,500 coins.",
        });
      }

      this.autoSave();
    }
  }

  async backfillReferrals(): Promise<{ success: boolean; created: number }> {
    let createdCount = 0;
    const profiles = Array.from(this.referralProfiles.values());

    for (const profile of profiles) {
      if (profile.referredById) {
        try {
          // Check if both users exist
          const referrerExists = !!this.users.get(profile.referredById);
          const referredUserExists = !!this.users.get(profile.userId);

          if (!referrerExists || !referredUserExists) {
            console.warn(`[BACKFILL] Skipping referral for missing users: referrer=${profile.referredById} (${referrerExists}), referred=${profile.userId} (${referredUserExists})`);
            continue;
          }

          // Check if referral event exists
          const exists = Array.from(this.referrals.values()).some(
            r => r.referrerId === profile.referredById && r.referredUserId === profile.userId
          );

          if (!exists) {
            await this.createReferral({
              referrerId: profile.referredById,
              referredUserId: profile.userId,
              status: "completed"
            });
            createdCount++;
          }
        } catch (err) {
          console.error(`[BACKFILL] Error processing profile ${profile.id}:`, err);
        }
      }
    }

    return { success: true, created: createdCount };
  }

  // Telemetry Operations (MemStorage)
  async createTelemetryEvent(event: InsertTelemetryEvent): Promise<TelemetryEvent> {
    const id = randomUUID();
    const newEvent: TelemetryEvent = {
      id,
      userId: event.userId,
      eventType: event.eventType,
      eventName: event.eventName,
      duration: event.duration ?? 0,
      timestamp: new Date(),
    };
    this.telemetryEvents.set(id, newEvent);
    return newEvent;
  }

  async getTelemetryStats(date?: Date): Promise<any> {
    const allUsers = Array.from(this.users.values());
    const allEvents = Array.from(this.telemetryEvents.values());

    const targetDate = date ? new Date(date) : new Date();
    
    // Set to start of the given date (midnight)
    const startOfTargetDay = new Date(targetDate);
    startOfTargetDay.setHours(0, 0, 0, 0);

    // Set to end of the given date (23:59:59.999)
    const endOfTargetDay = new Date(targetDate);
    endOfTargetDay.setHours(23, 59, 59, 999);

    const todayEvents = allEvents.filter(e => {
        const eventTime = new Date(e.timestamp).getTime();
        return eventTime >= startOfTargetDay.getTime() && eventTime <= endOfTargetDay.getTime();
    });
    const activeTodayUserIds = new Set(todayEvents.map(e => e.userId));

    const activeTodayUsers = await Promise.all(
      Array.from(activeTodayUserIds).map(async (userId) => {
        const user = this.users.get(userId);
        if (!user) return null;

        const userTodayEvents = todayEvents.filter(e => e.userId === userId);
        const totalDurationToday = userTodayEvents
          .filter(e => e.eventType === "tab_usage")
          .reduce((sum, e) => sum + e.duration, 0);

        const activities = userTodayEvents.map(e => ({
          eventName: e.eventName,
          eventType: e.eventType,
          timestamp: e.timestamp.toISOString(),
          duration: e.duration,
        }));

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          lastActive: user.lastActive ? user.lastActive.toISOString() : new Date().toISOString(),
          totalDurationToday,
          activities,
        };
      })
    );

    const filteredActiveTodayUsers = activeTodayUsers.filter((u): u is NonNullable<typeof u> => u !== null);

    const tabDurations: Record<string, number> = {};
    allEvents
      .filter(e => e.eventType === "tab_usage")
      .forEach(e => {
        tabDurations[e.eventName] = (tabDurations[e.eventName] || 0) + e.duration;
      });

    let mostUsedTab = { name: "None", count: 0 };
    Object.entries(tabDurations).forEach(([name, duration]) => {
      if (duration > mostUsedTab.count) {
        mostUsedTab = { name, count: duration };
      }
    });

    const featureCounts: Record<string, number> = {};
    allEvents
      .filter(e => e.eventType === "feature_usage")
      .forEach(e => {
        featureCounts[e.eventName] = (featureCounts[e.eventName] || 0) + 1;
      });

    let mostUsedFeature = { name: "None", count: 0 };
    Object.entries(featureCounts).forEach(([name, count]) => {
      if (count > mostUsedFeature.count) {
        mostUsedFeature = { name, count };
      }
    });

    const tabGroups: Record<string, { totalTime: number; uniqueUsers: Set<string>; useCount: number }> = {};
    allEvents
      .filter(e => e.eventType === "tab_usage")
      .forEach(e => {
        if (!tabGroups[e.eventName]) {
          tabGroups[e.eventName] = { totalTime: 0, uniqueUsers: new Set(), useCount: 0 };
        }
        tabGroups[e.eventName].totalTime += e.duration;
        tabGroups[e.eventName].uniqueUsers.add(e.userId);
        tabGroups[e.eventName].useCount += 1;
      });

    const tabUsageStats = Object.entries(tabGroups).map(([name, data]) => ({
      name,
      totalTime: data.totalTime,
      avgTime: data.useCount > 0 ? Math.round(data.totalTime / data.useCount) : 0,
      useCount: data.useCount,
    }));

    const featureGroups: Record<string, { totalTime: number; uniqueUsers: Set<string>; useCount: number }> = {};
    allEvents
      .filter(e => e.eventType === "feature_usage")
      .forEach(e => {
        if (!featureGroups[e.eventName]) {
          featureGroups[e.eventName] = { totalTime: 0, uniqueUsers: new Set(), useCount: 0 };
        }
        featureGroups[e.eventName].totalTime += e.duration;
        featureGroups[e.eventName].uniqueUsers.add(e.userId);
        featureGroups[e.eventName].useCount += 1;
      });

    const featureUsageStats = Object.entries(featureGroups).map(([name, data]) => ({
      name,
      totalTime: data.totalTime,
      avgTime: data.useCount > 0 ? Math.round(data.totalTime / data.useCount) : 0,
      useCount: data.useCount,
    }));

    return {
      totalUsers: allUsers.length,
      activeTodayCount: filteredActiveTodayUsers.length,
      activeTodayUsers: filteredActiveTodayUsers,
      mostUsedTab,
      mostUsedFeature,
      tabUsageStats,
      featureUsageStats,
    };
  }

  // ─── Workout Tracker MemStorage Methods ───
  async getExercises(query?: string): Promise<Exercise[]> {
    const all = Array.from(this.exercises.values());
    if (!query) return all;
    return all.filter(e => e.name.toLowerCase().includes(query.toLowerCase()));
  }

  async getExercise(id: string): Promise<Exercise | undefined> {
    return this.exercises.get(id);
  }

  async createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSession> {
    const id = randomUUID();
    const newSession: WorkoutSession = {
      ...session,
      id,
      finishedAt: null,
      durationSeconds: null,
      totalVolume: 0,
      totalSets: 0,
      xpEarned: 0,
      templateId: session.templateId || null,
      notes: session.notes || null,
      createdAt: new Date(),
    };
    this.workoutSessions.set(id, newSession);
    return newSession;
  }

  async finishWorkoutSession(id: string, sets: InsertWorkoutSet[], notes?: string): Promise<WorkoutSession> {
    const session = this.workoutSessions.get(id);
    if (!session) throw new Error("Session not found");

    let totalVolume = 0;
    const now = new Date();
    const durationSeconds = Math.floor((now.getTime() - session.startedAt.getTime()) / 1000);

    for (const set of sets) {
      const setId = randomUUID();
      let isPR = false;
      
      const weightNum = set.weight ? Number(set.weight) : 0;
      const repsNum = set.reps || 0;
      
      // Calculate PR if strength exercise
      if (weightNum > 0 && repsNum > 0) {
        const estimated1RM = calculateOneRepMax(weightNum, repsNum);
        const setVolume = weightNum * repsNum;
        
        // Get user PRs
        const existingPRs = Array.from(this.personalRecords.values()).filter(pr => 
          pr.userId === session.userId && pr.exerciseId === set.exerciseId
        );
        
        // Check 1RM PR
        const best1RM = existingPRs.find(pr => pr.recordType === "1rm")?.value || 0;
        if (estimated1RM > Number(best1RM)) {
          isPR = true;
          const prId = randomUUID();
          this.personalRecords.set(prId, {
            id: prId,
            userId: session.userId,
            exerciseId: set.exerciseId,
            recordType: "1rm",
            value: estimated1RM.toString() as any, // Zod schema allows number, Drizzle decimal uses string in postgres
            setId: setId,
            achievedAt: now
          });
        }
        
        // Check Best Volume PR
        const bestVolume = existingPRs.find(pr => pr.recordType === "best_set_volume")?.value || 0;
        if (setVolume > Number(bestVolume)) {
          isPR = true;
          const prId = randomUUID();
          this.personalRecords.set(prId, {
            id: prId,
            userId: session.userId,
            exerciseId: set.exerciseId,
            recordType: "best_set_volume",
            value: setVolume.toString() as any,
            setId: setId,
            achievedAt: now
          });
        }
      }

      const newSet: WorkoutSet = {
        ...set,
        id: setId,
        reps: set.reps || null,
        weight: set.weight?.toString() || null,
        durationSeconds: set.durationSeconds || null,
        rpe: set.rpe || null,
        setType: set.setType || "normal",
        isPersonalRecord: isPR,
        createdAt: new Date(),
      };
      this.workoutSets.set(setId, newSet);
      if (set.reps && set.weight) {
        totalVolume += set.reps * set.weight;
      }
    }

    const user = await this.getUser(session.userId);
    const rewardSummary = user
      ? computeWorkoutCompletionRewards(user, sets.length, totalVolume)
      : { xpEarned: Math.min(200, Math.floor(totalVolume / 1000) * 10 + sets.length * 5) };

    const xpEarned = rewardSummary.xpEarned;

    const updatedSession: WorkoutSession = {
      ...session,
      finishedAt: now,
      durationSeconds,
      totalVolume,
      totalSets: sets.length,
      xpEarned,
      notes: notes || session.notes,
    };
    this.workoutSessions.set(id, updatedSession);

    if (user && "newXP" in rewardSummary) {
      await this.updateUser(user.id, {
        xp: rewardSummary.newXP,
        level: rewardSummary.newLevel,
        unspentStatPoints: rewardSummary.unspentStatPoints,
        strength: rewardSummary.strength,
        stamina: rewardSummary.stamina,
        lastActive: now,
      });
    }

    return updatedSession;
  }

  async getUserWorkoutSessions(userId: string, limit = 10): Promise<WorkoutSession[]> {
    return Array.from(this.workoutSessions.values())
      .filter(s => s.userId === userId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);
  }

  async getLastSetsForExercise(userId: string, exerciseId: string): Promise<WorkoutSet[]> {
    // Find the most recent finished session that contains this exercise
    const userSessions = Array.from(this.workoutSessions.values())
      .filter(s => s.userId === userId && s.finishedAt)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());

    for (const session of userSessions) {
      const setsForExercise = Array.from(this.workoutSets.values())
        .filter(s => s.sessionId === session.id && s.exerciseId === exerciseId)
        .sort((a, b) => a.setNumber - b.setNumber);
      if (setsForExercise.length > 0) return setsForExercise;
    }
    return [];
  }

  async getWorkoutSession(id: string): Promise<WorkoutSessionWithSets | undefined> {
    const session = this.workoutSessions.get(id);
    if (!session) return undefined;

    const sessionSets = Array.from(this.workoutSets.values()).filter(s => s.sessionId === id);
    const setsWithExercise: WorkoutSetWithExercise[] = sessionSets.map(set => ({
      ...set,
      exercise: this.exercises.get(set.exerciseId)!
    }));

    return {
      ...session,
      sets: setsWithExercise.sort((a, b) => a.setNumber - b.setNumber)
    };
  }

  async getUserPersonalRecords(userId: string, exerciseId?: string): Promise<PersonalRecord[]> {
    return Array.from(this.personalRecords.values()).filter(pr => 
      pr.userId === userId && (!exerciseId || pr.exerciseId === exerciseId)
    );
  }

  async getWorkoutTemplates(userId: string): Promise<WorkoutTemplate[]> {
    return Array.from(this.workoutTemplates.values()).filter(t => t.userId === userId || t.isPublic);
  }

  async createWorkoutTemplate(template: InsertWorkoutTemplate): Promise<WorkoutTemplate> {
    const id = randomUUID();
    const newTemplate: WorkoutTemplate = {
      ...template,
      id,
      userId: template.userId || null,
      description: template.description || null,
      exerciseIds: template.exerciseIds || [],
      isPublic: template.isPublic || false,
      createdAt: new Date(),
    };
    this.workoutTemplates.set(id, newTemplate);
    return newTemplate;
  }

  // ─── Gang System ────────────────────────────────────────────────────
  private gangGroups: Map<string, GangGroup> = new Map();
  private gangMembersMap: Map<string, GangMember> = new Map();
  private gangCoopQuests: Map<string, GangCoopQuest> = new Map();
  private gangDuels: Map<string, GangDuel> = new Map();

  async getGang(id: string): Promise<GangGroup | undefined> {
    return this.gangGroups.get(id);
  }
  async getGangByInviteCode(inviteCode: string): Promise<GangGroup | undefined> {
    return Array.from(this.gangGroups.values()).find(g => g.inviteCode === inviteCode);
  }
  async getUserGang(userId: string): Promise<GangGroup | undefined> {
    const membership = Array.from(this.gangMembersMap.values()).find(m => m.userId === userId);
    return membership ? this.gangGroups.get(membership.gangId) : undefined;
  }
  async getGangMembers(gangId: string): Promise<(GangMember & { user: User })[]> {
    const members = Array.from(this.gangMembersMap.values()).filter(m => m.gangId === gangId);
    return members.map(m => ({ ...m, user: this.users.get(m.userId)! })).filter(m => m.user);
  }
  async createGang(gang: InsertGangGroup): Promise<GangGroup> {
    const id = randomUUID();
    const newGang: GangGroup = { ...gang, id, icon: gang.icon || null, treasuryCoins: 0, hideoutLevel: 1, createdAt: new Date() };
    this.gangGroups.set(id, newGang);
    return newGang;
  }
  async joinGang(gangId: string, userId: string, role: string = "member"): Promise<GangMember> {
    const id = randomUUID();
    const member: GangMember = { id, gangId, userId, role, joinedAt: new Date() };
    this.gangMembersMap.set(id, member);
    return member;
  }
  async updateGang(id: string, updates: Partial<GangGroup>): Promise<GangGroup> {
    const gang = this.gangGroups.get(id);
    if (!gang) throw new Error("Gang not found");
    const updated = { ...gang, ...updates };
    this.gangGroups.set(id, updated);
    return updated;
  }
  async createGangCoopQuest(quest: InsertGangCoopQuest): Promise<GangCoopQuest> {
    const id = randomUUID();
    const newQuest: GangCoopQuest = { ...quest, id, currentValue: 0, createdAt: new Date(), completedAt: null };
    this.gangCoopQuests.set(id, newQuest);
    return newQuest;
  }
  async getGangCoopQuest(gangId: string): Promise<GangCoopQuest | undefined> {
    return Array.from(this.gangCoopQuests.values()).find(q => q.gangId === gangId && !q.completedAt);
  }
  async updateGangCoopQuest(id: string, updates: Partial<GangCoopQuest>): Promise<GangCoopQuest> {
    const quest = this.gangCoopQuests.get(id);
    if (!quest) throw new Error("Gang co-op quest not found");
    const updated = { ...quest, ...updates };
    this.gangCoopQuests.set(id, updated);
    return updated;
  }
  async createGangDuel(duel: InsertGangDuel): Promise<GangDuel> {
    const id = randomUUID();
    const newDuel: GangDuel = { ...duel, id, status: duel.status || "pending", challengerScore: 0, defenderScore: 0, winnerId: null, createdAt: new Date() };
    this.gangDuels.set(id, newDuel);
    return newDuel;
  }
  async getGangDuels(gangId: string): Promise<GangDuel[]> {
    return Array.from(this.gangDuels.values()).filter(d => d.challengerGangId === gangId || d.defenderGangId === gangId);
  }
  async updateGangDuel(id: string, updates: Partial<GangDuel>): Promise<GangDuel> {
    const duel = this.gangDuels.get(id);
    if (!duel) throw new Error("Gang duel not found");
    const updated = { ...duel, ...updates };
    this.gangDuels.set(id, updated);
    return updated;
  }
  async matchmakeGangDuel(gangId: string): Promise<GangGroup | undefined> {
    const allGangs = Array.from(this.gangGroups.values()).filter(g => g.id !== gangId);
    if (allGangs.length === 0) return undefined;
    return allGangs[Math.floor(Math.random() * allGangs.length)];
  }

  // ─── 4-Pillars Uncompromising Human Execution Engine (MemStorage) ───
  private executionProfilesMap: Map<string, ExecutionProfile> = new Map();
  private dailyMissionsMap: Map<string, DailyMission> = new Map();
  private focusDensitySessionsMap: Map<string, FocusDensitySession> = new Map();
  private disciplineBreachesMap: Map<string, DisciplineBreach> = new Map();
  private disciplineScoresMap: Map<string, DisciplineScore> = new Map();
  private commitmentContractsMap: Map<string, CommitmentContract> = new Map();
  private eveningDebriefsMap: Map<string, EveningDebrief> = new Map();

  async getExecutionProfile(userId: string): Promise<ExecutionProfile | undefined> {
    return Array.from(this.executionProfilesMap.values()).find(p => p.userId === userId);
  }

  async upsertExecutionProfile(profile: InsertExecutionProfile): Promise<ExecutionProfile> {
    const existing = await this.getExecutionProfile(profile.userId);
    const id = existing ? existing.id : randomUUID();
    const targetDeadline = profile.targetDeadline instanceof Date ? profile.targetDeadline : new Date(profile.targetDeadline);
    const newProfile: ExecutionProfile = {
      id,
      userId: profile.userId,
      targetOutcome: profile.targetOutcome,
      targetDeadline,
      failureStatement: profile.failureStatement,
      gapMatrix: profile.gapMatrix,
      failureAutopsy: profile.failureAutopsy,
      cognitiveFingerprint: profile.cognitiveFingerprint,
      commitmentCapacity: profile.commitmentCapacity,
      roadmapMilestones: profile.roadmapMilestones || existing?.roadmapMilestones || [],
      currentMilestoneIndex: profile.currentMilestoneIndex ?? existing?.currentMilestoneIndex ?? 0,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    this.executionProfilesMap.set(id, newProfile);
    return newProfile;
  }

  async getDailyMission(userId: string, date: string): Promise<DailyMission | undefined> {
    return Array.from(this.dailyMissionsMap.values()).find(m => m.userId === userId && m.date === date);
  }

  async getDailyMissions(userId: string, limit = 14): Promise<DailyMission[]> {
    return Array.from(this.dailyMissionsMap.values())
      .filter(m => m.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async createDailyMission(mission: InsertDailyMission): Promise<DailyMission> {
    const id = randomUUID();
    const newMission: DailyMission = {
      id,
      userId: mission.userId,
      date: mission.date,
      title: mission.title,
      tacticalDeliverable: mission.tacticalDeliverable,
      focusTier: mission.focusTier || "L1",
      estimatedMinutes: mission.estimatedMinutes ?? 90,
      executionWindow: mission.executionWindow,
      primingRitual: mission.primingRitual,
      failureCondition: mission.failureCondition,
      proofTypeRequired: mission.proofTypeRequired || "structured_text",
      status: mission.status || "pending",
      committedAt: null,
      startedAt: null,
      completedAt: null,
      abortedAt: null,
      abortReason: mission.abortReason || null,
      proofData: mission.proofData || null,
      proofQualityScore: mission.proofQualityScore ?? null,
      aiReviewFeedback: mission.aiReviewFeedback || null,
      createdAt: new Date(),
    };
    this.dailyMissionsMap.set(id, newMission);
    return newMission;
  }

  async updateDailyMission(id: string, updates: Partial<DailyMission>): Promise<DailyMission> {
    const mission = this.dailyMissionsMap.get(id);
    if (!mission) throw new Error("Daily mission not found");
    const updated = { ...mission, ...updates };
    this.dailyMissionsMap.set(id, updated);
    return updated;
  }

  async getActiveFocusDensitySession(userId: string): Promise<FocusDensitySession | undefined> {
    return Array.from(this.focusDensitySessionsMap.values())
      .find(s => s.userId === userId && s.status === "active");
  }

  async getFocusDensitySessions(userId: string, limit = 20): Promise<FocusDensitySession[]> {
    return Array.from(this.focusDensitySessionsMap.values())
      .filter(s => s.userId === userId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);
  }

  async createFocusDensitySession(session: InsertFocusDensitySession): Promise<FocusDensitySession> {
    const id = randomUUID();
    const newSession: FocusDensitySession = {
      id,
      userId: session.userId,
      missionId: session.missionId || null,
      declarationOutput: session.declarationOutput,
      obstaclePreMortem: session.obstaclePreMortem,
      scheduledMinutes: session.scheduledMinutes,
      actualMinutes: session.actualMinutes ?? 0,
      status: session.status || "active",
      oathAcknowledged: session.oathAcknowledged ?? true,
      breachesCount: session.breachesCount ?? 0,
      breachEvents: session.breachEvents || [],
      attentionQualityScore: session.attentionQualityScore ?? 100,
      proofSubmitted: session.proofSubmitted ?? false,
      startedAt: new Date(),
      endedAt: null,
    };
    this.focusDensitySessionsMap.set(id, newSession);
    return newSession;
  }

  async updateFocusDensitySession(id: string, updates: Partial<FocusDensitySession>): Promise<FocusDensitySession> {
    const session = this.focusDensitySessionsMap.get(id);
    if (!session) throw new Error("Focus session not found");
    const updated = { ...session, ...updates };
    this.focusDensitySessionsMap.set(id, updated);
    return updated;
  }

  async createDisciplineBreach(breach: InsertDisciplineBreach): Promise<DisciplineBreach> {
    const id = randomUUID();
    const newBreach: DisciplineBreach = {
      id,
      userId: breach.userId,
      sessionId: breach.sessionId || null,
      type: breach.type,
      severity: breach.severity || "minor",
      description: breach.description,
      penaltyScore: breach.penaltyScore ?? 15,
      createdAt: new Date(),
    };
    this.disciplineBreachesMap.set(id, newBreach);

    // Apply penalty directly to user's discipline score
    const currentScore = await this.getDisciplineScore(breach.userId);
    const scoreVal = Math.max(0, (currentScore?.score ?? 700) - (breach.penaltyScore ?? 15));
    await this.upsertDisciplineScore({
      userId: breach.userId,
      score: scoreVal,
      totalBreaches: (currentScore?.totalBreaches ?? 0) + 1,
    });

    return newBreach;
  }

  async getDisciplineBreaches(userId: string, limit = 25): Promise<DisciplineBreach[]> {
    return Array.from(this.disciplineBreachesMap.values())
      .filter(b => b.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async getDisciplineScore(userId: string): Promise<DisciplineScore | undefined> {
    let score = Array.from(this.disciplineScoresMap.values()).find(s => s.userId === userId);
    if (!score) {
      score = {
        id: randomUUID(),
        userId,
        score: 700,
        tier: "Practitioner",
        totalSessions: 0,
        completedMissions: 0,
        abortedMissions: 0,
        totalBreaches: 0,
        currentStreak: 0,
        highestScore: 700,
        focusDensityAverage: 0,
        lastCalculatedAt: new Date(),
      };
      this.disciplineScoresMap.set(score.id, score);
    }
    return score;
  }

  async upsertDisciplineScore(score: Partial<InsertDisciplineScore> & { userId: string }): Promise<DisciplineScore> {
    const existing = await this.getDisciplineScore(score.userId);
    const id = existing ? existing.id : randomUUID();
    const sVal = score.score ?? existing?.score ?? 700;
    let tier = "Practitioner";
    if (sVal < 500) tier = "Novice";
    else if (sVal < 700) tier = "Apprentice";
    else if (sVal < 850) tier = "Practitioner";
    else if (sVal < 950) tier = "Ironclad";
    else tier = "Ascended";

    const updated: DisciplineScore = {
      id,
      userId: score.userId,
      score: sVal,
      tier,
      totalSessions: score.totalSessions ?? existing?.totalSessions ?? 0,
      completedMissions: score.completedMissions ?? existing?.completedMissions ?? 0,
      abortedMissions: score.abortedMissions ?? existing?.abortedMissions ?? 0,
      totalBreaches: score.totalBreaches ?? existing?.totalBreaches ?? 0,
      currentStreak: score.currentStreak ?? existing?.currentStreak ?? 0,
      highestScore: Math.max(sVal, existing?.highestScore ?? 700),
      focusDensityAverage: score.focusDensityAverage ?? existing?.focusDensityAverage ?? 0,
      lastCalculatedAt: new Date(),
    };
    this.disciplineScoresMap.set(id, updated);
    return updated;
  }

  async getActiveCommitmentContract(userId: string): Promise<CommitmentContract | undefined> {
    return Array.from(this.commitmentContractsMap.values())
      .find(c => c.userId === userId && c.status === "active");
  }

  async createCommitmentContract(contract: InsertCommitmentContract): Promise<CommitmentContract> {
    const id = randomUUID();
    const newContract: CommitmentContract = {
      id,
      userId: contract.userId,
      weekStartDate: contract.weekStartDate,
      weekEndDate: contract.weekEndDate,
      targetMissionsCount: contract.targetMissionsCount ?? 5,
      targetFocusMinutes: contract.targetFocusMinutes ?? 600,
      stakeAmountCents: contract.stakeAmountCents ?? 0,
      antiCharityRecipient: contract.antiCharityRecipient || null,
      status: contract.status || "active",
      verifiedMissionsCount: 0,
      verifiedFocusMinutes: 0,
      outcomeVerdict: null,
      createdAt: new Date(),
    };
    this.commitmentContractsMap.set(id, newContract);
    return newContract;
  }

  async updateCommitmentContract(id: string, updates: Partial<CommitmentContract>): Promise<CommitmentContract> {
    const contract = this.commitmentContractsMap.get(id);
    if (!contract) throw new Error("Commitment contract not found");
    const updated = { ...contract, ...updates };
    this.commitmentContractsMap.set(id, updated);
    return updated;
  }

  async getEveningDebrief(userId: string, date: string): Promise<EveningDebrief | undefined> {
    return Array.from(this.eveningDebriefsMap.values()).find(d => d.userId === userId && d.date === date);
  }

  async createEveningDebrief(debrief: InsertEveningDebrief): Promise<EveningDebrief> {
    const id = randomUUID();
    const newDebrief: EveningDebrief = {
      id,
      userId: debrief.userId,
      date: debrief.date,
      missionId: debrief.missionId || null,
      reflectionText: debrief.reflectionText,
      aiFeedback: debrief.aiFeedback || null,
      selfHonestyRating: debrief.selfHonestyRating ?? 8,
      focusDensityScoreOfDay: debrief.focusDensityScoreOfDay ?? 0,
      sleepHours: debrief.sleepHours !== undefined && debrief.sleepHours !== null ? String(debrief.sleepHours) : null,
      blockerTag: debrief.blockerTag || null,
      tomorrowIfThenCue: debrief.tomorrowIfThenCue || null,
      coachActionType: debrief.coachActionType || null,
      submittedAt: new Date(),
    };
    this.eveningDebriefsMap.set(id, newDebrief);
    return newDebrief;
  }

  // ─── Phase 2: Squad Pacts, Public Commitments & Performance Court (MemStorage) ───
  private squadPactsMap: Map<string, SquadPact> = new Map();
  private squadPactMembersMap: Map<string, SquadPactMember> = new Map();
  private publicCommitmentsMap: Map<string, PublicCommitment> = new Map();
  private performanceCourtAuditsMap: Map<string, PerformanceCourtAudit> = new Map();

  async getUserSquadPact(userId: string): Promise<{ pact: SquadPact; members: (SquadPactMember & { user: User })[] } | undefined> {
    const member = Array.from(this.squadPactMembersMap.values()).find(m => m.userId === userId);
    if (!member) return undefined;
    const pact = this.squadPactsMap.get(member.pactId);
    if (!pact) return undefined;

    const allMembers = Array.from(this.squadPactMembersMap.values()).filter(m => m.pactId === pact.id);
    const membersWithUsers = allMembers.map(m => ({
      ...m,
      user: this.users.get(m.userId)!,
    })).filter(m => !!m.user);

    return { pact, members: membersWithUsers };
  }

  async getSquadPactByInviteCode(code: string): Promise<SquadPact | undefined> {
    return Array.from(this.squadPactsMap.values()).find(p => p.inviteCode === code);
  }

  async createSquadPact(pact: InsertSquadPact): Promise<SquadPact> {
    const id = randomUUID();
    const stake = pact.weeklyStakePoints ?? 50;
    const newPact: SquadPact = {
      id,
      name: pact.name,
      inviteCode: pact.inviteCode,
      creatorId: pact.creatorId,
      weeklyStakePoints: stake,
      totalPool: stake, // Initial creator's stake
      weekNumber: pact.weekNumber ?? 1,
      status: pact.status || "active",
      createdAt: new Date(),
    };
    this.squadPactsMap.set(id, newPact);

    // Creator auto-joins
    const memberId = randomUUID();
    const member: SquadPactMember = {
      id: memberId,
      pactId: id,
      userId: pact.creatorId,
      stakedPoints: stake,
      status: "active",
      bonusReceived: 0,
      currentLiveStatus: "idle",
      activeSessionMinutes: 0,
      joinedAt: new Date(),
    };
    this.squadPactMembersMap.set(memberId, member);

    return newPact;
  }

  async joinSquadPact(inviteCode: string, userId: string): Promise<SquadPactMember> {
    const pact = await this.getSquadPactByInviteCode(inviteCode);
    if (!pact) throw new Error("Squad Pact not found with this invite code");

    // Check if already a member
    const existing = Array.from(this.squadPactMembersMap.values()).find(m => m.pactId === pact.id && m.userId === userId);
    if (existing) return existing;

    const id = randomUUID();
    const member: SquadPactMember = {
      id,
      pactId: pact.id,
      userId,
      stakedPoints: pact.weeklyStakePoints,
      status: "active",
      bonusReceived: 0,
      currentLiveStatus: "idle",
      activeSessionMinutes: 0,
      joinedAt: new Date(),
    };
    this.squadPactMembersMap.set(id, member);

    // Add to pool
    pact.totalPool += pact.weeklyStakePoints;
    this.squadPactsMap.set(pact.id, pact);

    return member;
  }

  async updateSquadPactMemberLiveStatus(userId: string, status: string, sessionMinutes = 0): Promise<void> {
    const member = Array.from(this.squadPactMembersMap.values()).find(m => m.userId === userId);
    if (member) {
      member.currentLiveStatus = status;
      if (sessionMinutes > 0) {
        member.activeSessionMinutes += sessionMinutes;
      }
      this.squadPactMembersMap.set(member.id, member);
    }
  }

  async distributeSquadPactPool(pactId: string): Promise<any> {
    const pact = this.squadPactsMap.get(pactId);
    if (!pact) throw new Error("Pact not found");

    const members = Array.from(this.squadPactMembersMap.values()).filter(m => m.pactId === pactId);
    const failedMembers = members.filter(m => m.status === "forfeited");
    const passedMembers = members.filter(m => m.status === "passed" || m.status === "active");

    const forfeitedTotal = failedMembers.reduce((acc, m) => acc + m.stakedPoints, 0);

    // Distribute forfeited points equally among passed members
    if (passedMembers.length > 0 && forfeitedTotal > 0) {
      const share = Math.floor(forfeitedTotal / passedMembers.length);
      for (const p of passedMembers) {
        p.bonusReceived += share;
        this.squadPactMembersMap.set(p.id, p);

        // Credit to discipline score
        const score = await this.getDisciplineScore(p.userId);
        if (score) {
          await this.upsertDisciplineScore({
            userId: p.userId,
            score: Math.min(1000, score.score + share),
          });
        }
      }
    }

    pact.status = "evaluated";
    this.squadPactsMap.set(pact.id, pact);
    return { forfeitedTotal, passedCount: passedMembers.length };
  }

  async getAllPublicCommitments(limit = 20): Promise<(PublicCommitment & { user: User })[]> {
    const all = Array.from(this.publicCommitmentsMap.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);

    return all.map(c => ({
      ...c,
      user: this.users.get(c.userId)!,
    })).filter(c => !!c.user);
  }

  async getUserPublicCommitment(userId: string): Promise<PublicCommitment | undefined> {
    return Array.from(this.publicCommitmentsMap.values()).find(c => c.userId === userId);
  }

  async createPublicCommitment(commitment: InsertPublicCommitment): Promise<PublicCommitment> {
    const id = randomUUID();
    const deadline = commitment.targetDeadline instanceof Date ? commitment.targetDeadline : new Date(commitment.targetDeadline);
    const userScore = (await this.getDisciplineScore(commitment.userId))?.score ?? 700;

    const newCommitment: PublicCommitment = {
      id,
      userId: commitment.userId,
      declaration: commitment.declaration,
      targetDeadline: deadline,
      currentDisciplineScore: userScore,
      velocityPercent: commitment.velocityPercent ?? 70,
      witnessesCount: 1,
      weeklyUpdates: [],
      createdAt: new Date(),
    };
    this.publicCommitmentsMap.set(id, newCommitment);
    return newCommitment;
  }

  async addCommitmentWitness(commitmentId: string): Promise<PublicCommitment> {
    const commitment = this.publicCommitmentsMap.get(commitmentId);
    if (!commitment) throw new Error("Commitment not found");
    commitment.witnessesCount += 1;
    this.publicCommitmentsMap.set(commitmentId, commitment);
    return commitment;
  }

  async getPerformanceCourtAudits(userId: string): Promise<PerformanceCourtAudit[]> {
    return Array.from(this.performanceCourtAuditsMap.values())
      .filter(a => a.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createPerformanceCourtAudit(audit: InsertPerformanceCourtAudit): Promise<PerformanceCourtAudit> {
    const id = randomUUID();
    const newAudit: PerformanceCourtAudit = {
      id,
      userId: audit.userId,
      weekNumber: audit.weekNumber,
      year: audit.year,
      missionsAssigned: audit.missionsAssigned ?? 7,
      missionsCompleted: audit.missionsCompleted ?? 0,
      targetFocusMinutes: audit.targetFocusMinutes ?? 900,
      actualFocusMinutes: audit.actualFocusMinutes ?? 0,
      focusDensityScore: audit.focusDensityScore ?? 0,
      breachesCount: audit.breachesCount ?? 0,
      aiVerdict: audit.aiVerdict,
      roadmapImpact: audit.roadmapImpact,
      sharedWithSquad: audit.sharedWithSquad ?? true,
      createdAt: new Date(),
    };
    this.performanceCourtAuditsMap.set(id, newAudit);
    return newAudit;
  }

  // ─── Apex Features (MemStorage) ───
  private midDayPulsesMap: Map<string, MidDayPulse> = new Map();
  private hallOfAscensionMap: Map<string, HallOfAscensionEntry> = new Map();
  private wallOfConsequenceMap: Map<string, WallOfConsequenceEntry> = new Map();

  async getMidDayPulse(userId: string, date: string): Promise<MidDayPulse | undefined> {
    return Array.from(this.midDayPulsesMap.values()).find(p => p.userId === userId && p.date === date);
  }

  async createMidDayPulse(pulse: InsertMidDayPulse): Promise<MidDayPulse> {
    const id = randomUUID();
    const newPulse: MidDayPulse = {
      id,
      userId: pulse.userId,
      date: pulse.date,
      missionStatus: pulse.missionStatus,
      committedAction: pulse.committedAction,
      timeBlockMinutes: pulse.timeBlockMinutes ?? 30,
      acknowledgedAt: new Date(),
      executedSuccessfully: pulse.executedSuccessfully ?? null,
    };
    this.midDayPulsesMap.set(id, newPulse);
    return newPulse;
  }

  async getHallOfAscensionEntries(): Promise<HallOfAscensionEntry[]> {
    const entries = Array.from(this.hallOfAscensionMap.values());
    if (entries.length > 0) {
      return entries.sort((a, b) => b.disciplineScore - a.disciplineScore);
    }
    // Seed exemplary inductees if empty
    return [
      {
        id: "hall-1",
        userId: "user-ironclad",
        userName: "Commander Sterling",
        avatarUrl: null,
        goalTitle: "Crack UPSC CSE 2026 Rank < 50",
        disciplineScore: 985,
        verifiedDeepWorkMinutes: 4820,
        consecutiveDays: 42,
        inductedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        status: "active",
      },
      {
        id: "hall-2",
        userId: "user-ascended-2",
        userName: "Valkyrie Dev",
        avatarUrl: null,
        goalTitle: "Build & Ship Rust Micro-Engine",
        disciplineScore: 940,
        verifiedDeepWorkMinutes: 3950,
        consecutiveDays: 35,
        inductedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000),
        status: "active",
      },
      {
        id: "hall-3",
        userId: "user-zenith",
        userName: "Aethelgard",
        avatarUrl: null,
        goalTitle: "USMLE Step 1 Preparation (260+ target)",
        disciplineScore: 915,
        verifiedDeepWorkMinutes: 3410,
        consecutiveDays: 31,
        inductedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        status: "active",
      }
    ];
  }

  async createHallOfAscensionEntry(entry: InsertHallOfAscensionEntry): Promise<HallOfAscensionEntry> {
    const id = randomUUID();
    const created: HallOfAscensionEntry = {
      id,
      userId: entry.userId,
      userName: entry.userName,
      avatarUrl: entry.avatarUrl || null,
      goalTitle: entry.goalTitle,
      disciplineScore: entry.disciplineScore,
      verifiedDeepWorkMinutes: entry.verifiedDeepWorkMinutes,
      consecutiveDays: entry.consecutiveDays,
      inductedAt: new Date(),
      status: entry.status || "active",
    };
    this.hallOfAscensionMap.set(id, created);
    return created;
  }

  async getWallOfConsequenceEntries(): Promise<WallOfConsequenceEntry[]> {
    const entries = Array.from(this.wallOfConsequenceMap.values());
    if (entries.length > 0) {
      return entries.sort((a, b) => b.failedDate.getTime() - a.failedDate.getTime());
    }
    // Seed living deterrence examples
    return [
      {
        id: "wall-1",
        userId: "defaulter-1",
        userName: "Ex-Cadet Marcus",
        contractTarget: "15 Hours Deep Work on Microeconomics",
        failedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        stakeForfeited: "$150 Escrow to Opposing PAC",
        dishonorReason: "Logged 0 verified hours between Friday and Sunday. Bypassed 3 mid-day pulses.",
        breachType: "financial_escrow_liquidated",
        avatarUrl: null,
      },
      {
        id: "wall-2",
        userId: "defaulter-2",
        userName: "Dev Zero",
        contractTarget: "Complete 10 LeetCode Hard Questions",
        failedDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        stakeForfeited: "-250 Reputation Dishonor Penalty",
        dishonorReason: "4 attention breaches in a single Air-Gap session. Defaulted on Squad Pact Pool.",
        breachType: "reputation_dishonor",
        avatarUrl: null,
      }
    ];
  }

  async createWallOfConsequenceEntry(entry: InsertWallOfConsequenceEntry): Promise<WallOfConsequenceEntry> {
    const id = randomUUID();
    const created: WallOfConsequenceEntry = {
      id,
      userId: entry.userId,
      userName: entry.userName,
      contractTarget: entry.contractTarget,
      failedDate: new Date(),
      stakeForfeited: entry.stakeForfeited,
      dishonorReason: entry.dishonorReason,
      breachType: entry.breachType || "contract_default",
      avatarUrl: entry.avatarUrl || null,
    };
    this.wallOfConsequenceMap.set(id, created);
    return created;
  }

  async getFocusDensityLeaderboard(limit = 50): Promise<Array<{ user: User; focusDensityScore: number; verifiedMinutes: number; disciplineScore: number }>> {
    const allUsers = Array.from(this.users.values());
    const results = await Promise.all(allUsers.map(async (u) => {
      const score = await this.getDisciplineScore(u.id);
      const sessions = await this.getFocusDensitySessions(u.id, 30);
      const totalMinutes = sessions.reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
      const densityScore = score?.focusDensityAverage ?? (sessions.length > 0 ? Math.min(100, Math.round((totalMinutes / 600) * 100)) : 45);
      return {
        user: u,
        focusDensityScore: densityScore,
        verifiedMinutes: totalMinutes,
        disciplineScore: score?.score ?? 700,
      };
    }));

    return results.sort((a, b) => b.disciplineScore - a.disciplineScore).slice(0, limit);
  }

  async getCovenantByCode(code: string): Promise<PeerCovenant | undefined> {
    return this.peerCovenantsMap.get(code.toUpperCase());
  }

  async createCovenant(covenant: InsertPeerCovenant): Promise<PeerCovenant> {
    const id = randomUUID();
    const code = covenant.covenantCode.toUpperCase();
    const created: PeerCovenant = {
      id,
      covenantCode: code,
      initiatorId: covenant.initiatorId,
      initiatorName: covenant.initiatorName,
      initiatorStreak: covenant.initiatorStreak ?? 0,
      termsDays: covenant.termsDays ?? 7,
      stakeCoins: covenant.stakeCoins ?? 250,
      protocolObjective: covenant.protocolObjective ?? "Daily Protocol Execution",
      counterpartyId: covenant.counterpartyId ?? null,
      counterpartyName: covenant.counterpartyName ?? null,
      counterpartyStreak: covenant.counterpartyStreak ?? 0,
      status: covenant.status ?? "pending",
      winnerId: covenant.winnerId ?? null,
      createdAt: new Date(),
      acceptedAt: covenant.acceptedAt ?? null,
      expiresAt: covenant.expiresAt ?? null,
    };
    this.peerCovenantsMap.set(code, created);
    this.autoSave();
    return created;
  }

  async updateCovenant(code: string, updates: Partial<PeerCovenant>): Promise<PeerCovenant> {
    const normalizedCode = code.toUpperCase();
    const existing = this.peerCovenantsMap.get(normalizedCode);
    if (!existing) throw new Error("Covenant not found");
    const updated = { ...existing, ...updates };
    this.peerCovenantsMap.set(normalizedCode, updated);
    this.autoSave();
    return updated;
  }

  async getUserCovenants(userId: string): Promise<PeerCovenant[]> {
    return Array.from(this.peerCovenantsMap.values())
      .filter(c => c.initiatorId === userId || c.counterpartyId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getRivalDivisionsByWeek(weekKey: string): Promise<RivalDivision[]> {
    return Array.from(this.rivalDivisionsMap.values())
      .filter(d => d.weekKey === weekKey)
      .sort((a, b) => a.podNumber - b.podNumber);
  }

  async createRivalDivision(division: InsertRivalDivision): Promise<RivalDivision> {
    const id = randomUUID();
    const created: RivalDivision = {
      id,
      weekKey: division.weekKey,
      tier: division.tier ?? "Bronze",
      podNumber: division.podNumber ?? 1,
      settled: division.settled ?? false,
      createdAt: new Date(),
    };
    this.rivalDivisionsMap.set(id, created);
    this.autoSave();
    return created;
  }

  async updateRivalDivision(id: string, updates: Partial<RivalDivision>): Promise<RivalDivision> {
    const existing = this.rivalDivisionsMap.get(id);
    if (!existing) throw new Error("Division not found");
    const updated = { ...existing, ...updates };
    this.rivalDivisionsMap.set(id, updated);
    this.autoSave();
    return updated;
  }

  async getRivalDivisionMembers(divisionId: string): Promise<RivalDivisionMember[]> {
    return Array.from(this.rivalDivisionMembersMap.values())
      .filter(m => m.divisionId === divisionId);
  }

  async getUserDivisionMembership(userId: string, weekKey: string): Promise<{ division: RivalDivision; member: RivalDivisionMember } | undefined> {
    for (const m of Array.from(this.rivalDivisionMembersMap.values())) {
      if (m.userId !== userId) continue;
      const div = this.rivalDivisionsMap.get(m.divisionId);
      if (div && div.weekKey === weekKey) {
        return { division: div, member: m };
      }
    }
    return undefined;
  }

  async addRivalDivisionMember(member: InsertRivalDivisionMember): Promise<RivalDivisionMember> {
    const id = randomUUID();
    const created: RivalDivisionMember = {
      id,
      divisionId: member.divisionId,
      userId: member.userId,
      userName: member.userName,
      userTier: member.userTier ?? "D",
      weeklyXp: member.weeklyXp ?? 0,
      finalRank: member.finalRank ?? null,
      outcome: member.outcome ?? "pending",
      rewardCoins: member.rewardCoins ?? 0,
      resultSeen: member.resultSeen ?? false,
      updatedAt: new Date(),
    };
    this.rivalDivisionMembersMap.set(id, created);
    this.autoSave();
    return created;
  }

  async updateRivalDivisionMember(id: string, updates: Partial<RivalDivisionMember>): Promise<RivalDivisionMember> {
    const existing = this.rivalDivisionMembersMap.get(id);
    if (!existing) throw new Error("Division member not found");
    const updated = { ...existing, ...updates };
    this.rivalDivisionMembersMap.set(id, updated);
    this.autoSave();
    return updated;
  }

  async getUnsettledPastDivisions(currentWeekKey: string): Promise<RivalDivision[]> {
    return Array.from(this.rivalDivisionsMap.values())
      .filter(d => !d.settled && d.weekKey !== currentWeekKey);
  }

  async getUnseenDivisionOutcome(userId: string): Promise<(RivalDivisionMember & { divisionTier: string; weekKey: string }) | undefined> {
    const matches = Array.from(this.rivalDivisionMembersMap.values())
      .filter(m => m.userId === userId && m.outcome !== "pending" && !m.resultSeen)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    const top = matches[0];
    if (!top) return undefined;
    const div = this.rivalDivisionsMap.get(top.divisionId);
    if (!div) return undefined;
    return { ...top, divisionTier: div.tier, weekKey: div.weekKey };
  }

  async markDivisionOutcomeSeen(memberId: string): Promise<void> {
    const existing = this.rivalDivisionMembersMap.get(memberId);
    if (existing) {
      this.rivalDivisionMembersMap.set(memberId, { ...existing, resultSeen: true });
      this.autoSave();
    }
  }

  // ─── User Feedback, Bug Reports & Feature Requests (MemStorage) ───
  async createFeedback(item: InsertFeedbackItem): Promise<FeedbackItem> {
    const id = randomUUID();
    const now = new Date();
    const created: FeedbackItem = {
      id,
      userId: item.userId,
      userName: item.userName,
      type: item.type,
      category: item.category ?? "other",
      title: item.title,
      description: item.description,
      diagnostics: item.diagnostics ?? null,
      status: item.status ?? "open",
      adminNotes: item.adminNotes ?? null,
      upvoteCount: item.upvoteCount ?? 0,
      createdAt: now,
      updatedAt: now,
    };
    this.feedbackMap.set(id, created);
    this.autoSave();
    return created;
  }

  async countUserFeedbackSince(userId: string, since: Date): Promise<number> {
    const sinceMs = since.getTime();
    let count = 0;
    for (const item of Array.from(this.feedbackMap.values())) {
      if (item.userId === userId && new Date(item.createdAt).getTime() >= sinceMs) {
        count++;
      }
    }
    return count;
  }

  async getUserFeedback(userId: string): Promise<FeedbackItem[]> {
    return Array.from(this.feedbackMap.values())
      .filter((item) => item.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getPublicFeatureRequests(
    userId: string,
    options?: { status?: string; sort?: "top" | "new" }
  ): Promise<Array<FeedbackItem & { hasVoted: boolean }>> {
    const votedIds = new Set(
      Array.from(this.feedbackUpvotesMap.values())
        .filter((v) => v.userId === userId)
        .map((v) => v.feedbackId)
    );
    return Array.from(this.feedbackMap.values())
      .filter((item) => item.type !== "bug")
      .filter((item) => !options?.status || item.status === options.status)
      .sort((a, b) => {
        if (options?.sort === "new") {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (b.upvoteCount !== a.upvoteCount) return b.upvoteCount - a.upvoteCount;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 50)
      .map((item) => ({ ...item, hasVoted: votedIds.has(item.id) }));
  }

  async toggleFeedbackUpvote(feedbackId: string, userId: string): Promise<{ voted: boolean; upvoteCount: number }> {
    const existing = this.feedbackMap.get(feedbackId);
    if (!existing) throw new Error("Feedback item not found");

    const voteKey = Array.from(this.feedbackUpvotesMap.entries()).find(
      ([, v]) => v.feedbackId === feedbackId && v.userId === userId
    )?.[0];

    let voted: boolean;
    let upvoteCount = existing.upvoteCount;
    if (voteKey) {
      this.feedbackUpvotesMap.delete(voteKey);
      upvoteCount = Math.max(0, upvoteCount - 1);
      voted = false;
    } else {
      const id = randomUUID();
      this.feedbackUpvotesMap.set(id, {
        id,
        feedbackId,
        userId,
        createdAt: new Date(),
      });
      upvoteCount += 1;
      voted = true;
    }

    this.feedbackMap.set(feedbackId, { ...existing, upvoteCount, updatedAt: new Date() });
    this.autoSave();
    return { voted, upvoteCount };
  }

  async getAllFeedbackAdmin(filters?: { type?: string; status?: string }): Promise<FeedbackItem[]> {
    return Array.from(this.feedbackMap.values())
      .filter((item) => !filters?.type || item.type === filters.type)
      .filter((item) => !filters?.status || item.status === filters.status)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateFeedbackAdmin(
    id: string,
    updates: { status?: string; adminNotes?: string | null }
  ): Promise<FeedbackItem> {
    const existing = this.feedbackMap.get(id);
    if (!existing) throw new Error("Feedback item not found");
    const updated: FeedbackItem = {
      ...existing,
      ...(updates.status !== undefined ? { status: updates.status } : {}),
      ...(updates.adminNotes !== undefined ? { adminNotes: updates.adminNotes } : {}),
      updatedAt: new Date(),
    };
    this.feedbackMap.set(id, updated);
    this.autoSave();
    return updated;
  }

  // ─── Master Admin Config, AI Usage Logs & Audit Logs (MemStorage) ───
  async getSystemConfig(): Promise<GlobalSystemConfigValue> {
    return this.systemConfigValue;
  }

  async updateSystemConfig(patch: Partial<GlobalSystemConfigValue>): Promise<GlobalSystemConfigValue> {
    this.systemConfigValue = {
      ...this.systemConfigValue,
      ...patch,
      featureFlags: {
        ...this.systemConfigValue.featureFlags,
        ...(patch.featureFlags || {}),
      },
      multipliers: {
        ...this.systemConfigValue.multipliers,
        ...(patch.multipliers || {}),
      },
      limits: {
        ...this.systemConfigValue.limits,
        ...(patch.limits || {}),
      },
    };
    this.autoSave();
    return this.systemConfigValue;
  }

  async logAiUsage(entry: InsertAiUsageLog): Promise<void> {
    this.aiUsageLogsList.push({
      id: randomUUID(),
      userId: entry.userId ?? null,
      feature: entry.feature,
      provider: entry.provider,
      model: entry.model ?? null,
      promptTokens: entry.promptTokens ?? 0,
      completionTokens: entry.completionTokens ?? 0,
      totalTokens: entry.totalTokens ?? 0,
      costEstimatedMicrocents: entry.costEstimatedMicrocents ?? 0,
      cacheHit: entry.cacheHit ?? false,
      success: entry.success ?? true,
      latencyMs: entry.latencyMs ?? 0,
      errorCode: entry.errorCode ?? null,
      createdAt: new Date(),
    });
    if (this.aiUsageLogsList.length > 5000) {
      this.aiUsageLogsList.splice(0, this.aiUsageLogsList.length - 5000);
    }
  }

  async getAiUsageLogsSince(since: Date): Promise<AiUsageLog[]> {
    const sinceMs = since.getTime();
    return this.aiUsageLogsList.filter((l) => new Date(l.createdAt).getTime() >= sinceMs);
  }

  async createAdminAuditLog(entry: InsertAdminAuditLog): Promise<AdminAuditLog> {
    const log: AdminAuditLog = {
      id: randomUUID(),
      action: entry.action,
      targetUserId: entry.targetUserId ?? null,
      beforeState: entry.beforeState ?? null,
      afterState: entry.afterState ?? null,
      note: entry.note ?? null,
      createdAt: new Date(),
    };
    this.adminAuditLogsList.unshift(log);
    if (this.adminAuditLogsList.length > 2000) {
      this.adminAuditLogsList.length = 2000;
    }
    this.autoSave();
    return log;
  }

  async getAdminAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
    return this.adminAuditLogsList.slice(0, limit);
  }

  async createSystemAnomaly(entry: InsertSystemAnomaly): Promise<SystemAnomaly> {
    const anomaly: SystemAnomaly = {
      id: randomUUID(),
      userId: entry.userId ?? null,
      userHandle: entry.userHandle ?? null,
      anomalyType: entry.anomalyType,
      severity: entry.severity ?? "WARNING",
      screen: entry.screen ?? null,
      message: entry.message,
      details: entry.details ?? null,
      createdAt: new Date(),
    };
    this.systemAnomaliesList.unshift(anomaly);
    if (this.systemAnomaliesList.length > 2000) {
      this.systemAnomaliesList.length = 2000;
    }
    this.autoSave();
    return anomaly;
  }

  async getSystemAnomalies(limit = 100): Promise<SystemAnomaly[]> {
    return this.systemAnomaliesList.slice(0, limit);
  }

  async recordUserDailyTime(userId: string, date: string, increments: { activeSeconds?: number; focusSeconds?: number; workoutSeconds?: number; screenSeconds?: Record<string, number> } | number, isPreAuth = false): Promise<void> {
    const key = `${userId}_${date}`;
    const activeInc = typeof increments === "number" ? increments : (increments.activeSeconds ?? 0);
    const focusInc = typeof increments === "number" ? 0 : (increments.focusSeconds ?? 0);
    const workoutInc = typeof increments === "number" ? 0 : (increments.workoutSeconds ?? 0);
    const screenInc = typeof increments === "number" ? {} : (increments.screenSeconds ?? {});

    const existing = this.userDailyTimeMap.get(key);
    if (existing) {
      existing.activeSeconds += activeInc;
      existing.focusSeconds += focusInc;
      existing.workoutSeconds += workoutInc;
      const mergedScreens: Record<string, number> = { ...(existing.screenSeconds || {}) };
      for (const [scr, secs] of Object.entries(screenInc)) {
        if (secs > 0) mergedScreens[scr] = (mergedScreens[scr] || 0) + secs;
      }
      existing.screenSeconds = mergedScreens;
      existing.isPreAuth = isPreAuth ? existing.isPreAuth : false;
      existing.updatedAt = new Date();
    } else {
      const initialScreens: Record<string, number> = {};
      for (const [scr, secs] of Object.entries(screenInc)) {
        if (secs > 0) initialScreens[scr] = secs;
      }
      this.userDailyTimeMap.set(key, {
        id: randomUUID(),
        userId,
        isPreAuth,
        date,
        activeSeconds: activeInc,
        focusSeconds: focusInc,
        workoutSeconds: workoutInc,
        screenSeconds: initialScreens,
        updatedAt: new Date(),
      });
    }
  }

  async claimPreAuthTime(anonDeviceId: string, targetUserId: string): Promise<number> {
    if (!anonDeviceId || !targetUserId || anonDeviceId === targetUserId) return 0;
    let totalClaimed = 0;
    const entriesToTransfer: UserDailyTime[] = [];

    for (const [key, entry] of Array.from(this.userDailyTimeMap.entries())) {
      if (entry.userId === anonDeviceId) {
        entriesToTransfer.push(entry);
        this.userDailyTimeMap.delete(key);
      }
    }

    for (const entry of entriesToTransfer) {
      totalClaimed += entry.activeSeconds;
      await this.recordUserDailyTime(targetUserId, entry.date, {
        activeSeconds: entry.activeSeconds,
        focusSeconds: entry.focusSeconds,
        workoutSeconds: entry.workoutSeconds,
        screenSeconds: entry.screenSeconds || {},
      }, false);
    }

    return totalClaimed;
  }

  async getUserDailyTime(userId: string, date: string): Promise<UserDailyTime | null> {
    return this.userDailyTimeMap.get(`${userId}_${date}`) ?? null;
  }

  async getAllUserDailyTimeForDate(date: string): Promise<UserDailyTime[]> {
    return Array.from(this.userDailyTimeMap.values()).filter(t => t.date === date);
  }

  async getAllUserDailyTime(): Promise<UserDailyTime[]> {
    return Array.from(this.userDailyTimeMap.values());
  }

  async getUserDailyTimeHistory(userId: string, limit = 30): Promise<UserDailyTime[]> {
    return Array.from(this.userDailyTimeMap.values())
      .filter(t => t.userId === userId)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
  }

  async getDailyTimeInvoice(userId: string, date: string): Promise<DailyTimeInvoice | null> {
    return this.dailyTimeInvoicesMap.get(`${userId}_${date}`) ?? null;
  }

  async upsertDailyTimeInvoice(invoice: InsertDailyTimeInvoice): Promise<DailyTimeInvoice> {
    const key = `${invoice.userId}_${invoice.date}`;
    const existing = this.dailyTimeInvoicesMap.get(key);
    const saved: DailyTimeInvoice = {
      id: existing?.id ?? randomUUID(),
      userId: invoice.userId,
      date: invoice.date,
      focusMinutes: invoice.focusMinutes ?? existing?.focusMinutes ?? 0,
      workoutMinutes: invoice.workoutMinutes ?? existing?.workoutMinutes ?? 0,
      breachMinutes: invoice.breachMinutes ?? existing?.breachMinutes ?? 0,
      distractionMinutes: invoice.distractionMinutes ?? existing?.distractionMinutes ?? 0,
      capitalEarned: invoice.capitalEarned ?? existing?.capitalEarned ?? 0,
      capitalLost: invoice.capitalLost ?? existing?.capitalLost ?? 0,
      netCapital: invoice.netCapital ?? existing?.netCapital ?? 0,
      dailyTarget: invoice.dailyTarget ?? existing?.dailyTarget ?? 0,
      targetCleared: invoice.targetCleared ?? existing?.targetCleared ?? false,
      multiplierApplied: invoice.multiplierApplied ?? existing?.multiplierApplied ?? "1.00",
      leisureMinutesEarned: invoice.leisureMinutesEarned ?? existing?.leisureMinutesEarned ?? 0,
      leisureMinutesSpent: invoice.leisureMinutesSpent ?? existing?.leisureMinutesSpent ?? 0,
      reclaimedViaSprint: invoice.reclaimedViaSprint ?? existing?.reclaimedViaSprint ?? false,
      distractionLogs: (invoice.distractionLogs as any) ?? existing?.distractionLogs ?? [],
      updatedAt: new Date(),
    };
    this.dailyTimeInvoicesMap.set(key, saved);
    return saved;
  }

  async getDailyTimeInvoiceHistory(userId: string, limit = 30): Promise<DailyTimeInvoice[]> {
    return Array.from(this.dailyTimeInvoicesMap.values())
      .filter(inv => inv.userId === userId)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
  }

  async getAllDailyTimeInvoicesAdmin(): Promise<DailyTimeInvoice[]> {
    return Array.from(this.dailyTimeInvoicesMap.values());
  }

  async getAllTelemetryEventsSince(since: Date): Promise<TelemetryEvent[]> {
    const sinceMs = since.getTime();
    return Array.from(this.telemetryEvents.values()).filter(
      (e) => new Date(e.timestamp).getTime() >= sinceMs
    );
  }

  async getAllTelemetryEventsAll(): Promise<TelemetryEvent[]> {
    return Array.from(this.telemetryEvents.values());
  }

  async getAllFocusSessionsAll(): Promise<FocusSession[]> {
    return Array.from(this.focusSessions.values());
  }

  async getAllFocusDensitySessionsAll(): Promise<FocusDensitySession[]> {
    return Array.from(this.focusDensitySessionsMap.values());
  }

  async getAllWorkoutSessionsAll(): Promise<WorkoutSession[]> {
    return Array.from(this.workoutSessions.values());
  }

  async getAllQuestsAll(): Promise<Quest[]> {
    return Array.from(this.quests.values());
  }

  async getAllNotificationsAdmin(limit = 200): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }
}

export class DatabaseStorage implements IStorage {
  private campaignsCache: Campaign[] | null = null;
  private guildPerksCache: GuildPerk[] | null = null;
  private deletedUids: Set<string> = new Set();

  constructor() {
    console.log("🗄️ DatabaseStorage initialized");
    this.seedShopItems();
    this.seedCampaigns();
    this.seedExercises();
  }

  private async seedExercises() {
    console.log("🌱 Seeding exercises...");
    for (const exercise of DEFAULT_EXERCISES) {
      const existing = await db!.query.exercises.findFirst({
        where: eq(exercises.name, exercise.name)
      });

      if (!existing) {
        await db!.insert(exercises).values(exercise);
      }
    }
  }

  private async seedCampaigns() {
    console.log("🌱 Seeding campaigns...");
    for (const campaign of CAMPAIGNS_DATA) {
      const existing = await db!.query.campaigns.findFirst({
        where: eq(campaigns.title, campaign.title)
      });

      if (!existing) {
        console.log(`Creating missing campaign: ${campaign.title}`);
        await db!.insert(campaigns).values({
          title: campaign.title,
          description: campaign.description,
          category: campaign.category,
          difficulty: campaign.difficulty,
          durationDays: campaign.durationDays,
          totalQuests: campaign.totalQuests,
          rewardXP: campaign.rewardXP,
          rewardCoins: campaign.rewardCoins,
          imageUrl: campaign.imageUrl || null,
          createdAt: new Date()
        });
      }
    }
  }

  private async seedShopItems() {
    console.log("🌱 Seeding shop items...");
    for (const item of DEFAULT_SHOP_ITEMS) {
      // Check if item exists by value (unique key for themes/badges) or name
      const existing = await db!.query.shopItems.findFirst({
        where: eq(shopItems.value, item.value)
      });

      if (!existing) {
        console.log(`Creating missing shop item: ${item.name}`);
        await this.createShopItem({
          name: item.name,
          description: item.description,
          type: item.type,
          rarity: item.rarity,
          value: item.value,
          cost: item.cost,
          isPremium: item.isPremium || false
        });
      }
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const user = await db!.query.users.findFirst({ where: eq(users.id, id) });
    // if (user && !user.referralCode) {
    //   // Lazy generation for existing users
    //   const code = generateReferralCode();
    //   try {
    //     await db!.update(users).set({ referralCode: code }).where(eq(users.id, id));
    //     (user as any).referralCode = code;
    //   } catch (e) {
    //     console.error("Failed to lazy generate referral code", e);
    //   }
    // }
    return user ? normalizeUser(user) : undefined;
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    if (!firebaseUid) return undefined;
    let user = await db!.query.users.findFirst({ where: eq(users.firebaseUid, firebaseUid) });
    if (!user) {
      user = await db!.query.users.findFirst({ where: eq(users.id, firebaseUid) });
    }
    return user ? normalizeUser(user) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!email) return undefined;
    const lowerEmail = email.toLowerCase().trim();
    const user = await db!.query.users.findFirst({ where: eq(users.email, lowerEmail) });
    return user ? normalizeUser(user) : undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    if (!phone) return undefined;
    const digits = phone.replace(/\D/g, "");
    const target = digits.length >= 10 ? digits.slice(-10) : digits;
    const all = await db!.select().from(users).where(isNotNull(users.phone));
    const matched = all.find(u => {
      if (!u.phone) return false;
      const uDigits = u.phone.replace(/\D/g, "");
      const uTarget = uDigits.length >= 10 ? uDigits.slice(-10) : uDigits;
      return uTarget === target;
    });
    return matched ? normalizeUser(matched) : undefined;
  }

  async phoneExists(phone: string): Promise<boolean> {
    const user = await this.getUserByPhone(phone);
    return !!user;
  }

  async isUserDeleted(firebaseUid: string): Promise<boolean> {
    return this.deletedUids.has(firebaseUid);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // const code = generateReferralCode();
    const [user] = await db!.insert(users).values({
      ...insertUser,
      coins: 5000,
      // referralCode: code
    } as any).returning();

    // Create referral record if referredBy exists
    // if (insertUser.referredBy) {
    //   // Check validity managed in frontend/route usually, but strictly:
    //   // referredBy in insertUser is the REFERRER ID (as per schema update)
    //   // Ensure referrer exists
    //   const referrer = await db!.query.users.findFirst({ where: eq(users.id, insertUser.referredBy) });
    //   if (referrer) {
    //     await db!.insert(referrals).values({
    //       referrerId: referrer.id,
    //       referredUserId: user.id,
    //       status: "completed"
    //     });
    //     // Grant bonus? Future task.
    //   }
    // }

    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db!.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    if (!db) return;
    const user = await this.getUser(id);
    if (user) {
      this.deletedUids.add(user.firebaseUid);
    }
    try {
      await db.delete(focusSessions).where(eq(focusSessions.userId, id));
      await db.delete(quests).where(eq(quests.userId, id));
      await db.delete(eveningDebriefs).where(eq(eveningDebriefs.userId, id));
      await db.delete(userItems).where(eq(userItems.userId, id));
      await db.delete(activityHistory).where(eq(activityHistory.userId, id));
      await db.delete(notifications).where(eq(notifications.userId, id));
    } catch (e) {
      console.warn("[deleteUser] Child table cleanup warning:", e);
    }
    await db.delete(users).where(eq(users.id, id));
  }



  async getAllUsers(): Promise<User[]> {
    return await db!.select().from(users);
  }

  async getReferrals(userId: string): Promise<(Referral & { referredUser: User })[]> {
    // Join not easy with query builder for partial return, doing two queries
    const refs = await db!.select().from(referrals).where(eq(referrals.referrerId, userId));

    // Enrich with referred user data
    const results = await Promise.all(refs.map(async (r) => {
      const referredUser = await this.getUser(r.referredUserId);
      return { ...r, referredUser: referredUser! };
    }));

    return results.filter(r => r.referredUser);
  }

  async getAllReferrals(adminPassword?: string): Promise<(Referral & { referrer: User, referredUser: User })[]> {
    const refs = await db!.select().from(referrals);
    const results = await Promise.all(refs.map(async (r) => {
      const referrer = await this.getUser(r.referrerId);
      const referredUser = await this.getUser(r.referredUserId);
      return { ...r, referrer: referrer!, referredUser: referredUser! };
    }));
    return results.filter(r => r.referrer && r.referredUser);
  }

  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [newReferral] = await db!.insert(referrals).values(referral).returning();
    return newReferral;
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    // const user = await db!.query.users.findFirst({ where: eq(users.referralCode, code) });
    // return user ? normalizeUser(user) : undefined;
    return undefined;
  }

  async backfillReferrals(): Promise<{ success: boolean; created: number }> {
    let createdCount = 0;
    const profiles = await db!.select().from(referralProfiles).where(isNotNull(referralProfiles.referredById));

    for (const profile of profiles) {
      try {
        // Check if both users exist in DatabaseStorage
        const referrerId = profile.referredById!;
        const referredUserId = profile.userId;

        const [referrer] = await db!.select().from(users).where(eq(users.id, referrerId)).limit(1);
        const [referredUser] = await db!.select().from(users).where(eq(users.id, referredUserId)).limit(1);

        if (!referrer || !referredUser) {
          console.warn(`[BACKFILL-DB] Skipping referral for missing users: referrer=${referrerId} (${!!referrer}), referred=${referredUserId} (${!!referredUser})`);
          continue;
        }

        const [exists] = await db!.select().from(referrals).where(
          and(
            eq(referrals.referrerId, referrerId),
            eq(referrals.referredUserId, referredUserId)
          )
        ).limit(1);

        if (!exists) {
          await this.createReferral({
            referrerId: referrerId,
            referredUserId: referredUserId,
            status: "completed"
          });
          createdCount++;
        }
      } catch (err) {
        console.error(`[BACKFILL-DB] Error processing profile ${profile.id}:`, err);
      }
    }

    return { success: true, created: createdCount };
  }

  async deleteOldMessages(retentionHours: number): Promise<void> {
    const cutoff = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    const deletedGlobal = await db!.delete(messages)
      .where(lt(messages.createdAt, cutoff))
      .returning();

    const deletedGuild = await db!.delete(guildMessages)
      .where(lt(guildMessages.createdAt, cutoff))
      .returning();

    console.log(`[DatabaseStorage] Cleaned up ${deletedGlobal.length} global and ${deletedGuild.length} guild messages older than ${retentionHours} hours`);
  }

  async getQuest(id: string): Promise<Quest | undefined> {
    return await db!.query.quests.findFirst({ where: eq(quests.id, id) });
  }

  async getUserQuests(userId: string): Promise<Quest[]> {
    return await db!.select().from(quests).where(eq(quests.userId, userId));
  }

  async createQuest(insertQuest: InsertQuest): Promise<Quest> {
    const [quest] = await db!.insert(quests).values(insertQuest).returning();
    return quest;
  }

  async updateQuest(id: string, updates: Partial<Quest>): Promise<Quest> {
    const [quest] = await db!.update(quests).set(updates).where(eq(quests.id, id)).returning();
    return quest;
  }

  async deleteQuest(id: string): Promise<void> {
    await db!.delete(quests).where(eq(quests.id, id));
  }

  async getActivity(id: string): Promise<Activity | undefined> {
    return await db!.query.activityHistory.findFirst({ where: eq(activities.id, id) });
  }

  async getUserActivities(userId: string): Promise<Activity[]> {
    return await db!
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.timestamp))
      .limit(10); // Tightened from 20 to 10 for ultra-aggressive optimization
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [newActivity] = await db!
      .insert(activities)
      .values(activity)
      .returning();

    // Update rivalry scores if XP was gained
    if ((activity.xpDelta || 0) > 0) {
      const activeRivalries = await db!
        .select()
        .from(rivalries)
        .where(
          and(
            or(eq(rivalries.challengerId, activity.userId), eq(rivalries.defenderId, activity.userId)),
            eq(rivalries.status, "active")
          )
        );

      for (const rivalry of activeRivalries) {
        const isChallenger = rivalry.challengerId === activity.userId;
        const updates: Partial<Rivalry> = isChallenger
          ? { challengerScore: rivalry.challengerScore + (activity.xpDelta || 0) }
          : { defenderScore: rivalry.defenderScore + (activity.xpDelta || 0) };

        await db!
          .update(rivalries)
          .set(updates)
          .where(eq(rivalries.id, rivalry.id));
      }
    }

    return newActivity;
  }

  async getRankTrial(id: string): Promise<RankTrial | undefined> {
    return await db!.query.rankTrials.findFirst({ where: eq(rankTrials.id, id) });
  }

  async getUserRankTrials(userId: string): Promise<RankTrial[]> {
    return await db!.select().from(rankTrials).where(eq(rankTrials.userId, userId));
  }

  async createRankTrial(trial: InsertRankTrial): Promise<RankTrial> {
    const [t] = await db!.insert(rankTrials).values(trial).returning();
    return t;
  }

  async updateRankTrial(id: string, updates: Partial<RankTrial>): Promise<RankTrial> {
    const [t] = await db!.update(rankTrials).set(updates).where(eq(rankTrials.id, id)).returning();
    return t;
  }

  async getShopItems(): Promise<ShopItem[]> {
    return await db!.select().from(shopItems);
  }

  async getShopItem(id: string): Promise<ShopItem | undefined> {
    return await db!.query.shopItems.findFirst({ where: eq(shopItems.id, id) });
  }

  async createShopItem(item: InsertShopItem): Promise<ShopItem> {
    const [i] = await db!.insert(shopItems).values(item).returning();
    return i;
  }

  async getUserItems(userId: string): Promise<UserItem[]> {
    return await db!.select().from(userItems).where(eq(userItems.userId, userId));
  }

  async createUserItem(item: InsertUserItem): Promise<UserItem> {
    const [ui] = await db!.insert(userItems).values(item).returning();
    return ui;
  }

  async updateUserItem(id: string, updates: Partial<UserItem>): Promise<UserItem> {
    const [ui] = await db!.update(userItems).set(updates).where(eq(userItems.id, id)).returning();
    return ui;
  }

  async deleteUserItem(id: string): Promise<boolean> {
    const res = await db!.delete(userItems).where(eq(userItems.id, id)).returning();
    return res.length > 0;
  }

  async getGuild(id: string): Promise<Guild | undefined> {
    return await db!.query.guilds.findFirst({ where: eq(guilds.id, id) });
  }

  async getAllGuilds(): Promise<Guild[]> {
    return await db!.select().from(guilds);
  }

  async getGuildMembers(guildId: string): Promise<User[]> {
    return await db!.select().from(users).where(eq(users.guildId, guildId));
  }

  async createGuild(guild: InsertGuild): Promise<Guild> {
    const [g] = await db!.insert(guilds).values(guild as any).returning();
    return g;
  }

  async updateGuild(id: string, updates: Partial<Guild>): Promise<Guild> {
    const [g] = await db!.update(guilds).set(updates).where(eq(guilds.id, id)).returning();
    return g;
  }

  async deleteGuild(id: string): Promise<void> {
    await db!.delete(guilds).where(eq(guilds.id, id));
  }

  async addGuildMessage(message: any): Promise<any> {
    const guildMsg: InsertGuildMessage = {
      guildId: message.guildId,
      userId: message.userId,
      content: message.content,
    };
    const [msg] = await db!.insert(guildMessages).values(guildMsg).returning();

    // Fetch user details to return complete object for frontend
    const user = await this.getUser(message.userId);
    return {
      ...msg,
      userName: user?.name || "Unknown",
      userAvatar: user?.avatarUrl,
      message: msg.content, // Frontend expects 'message' property
      type: "chat"
    };
  }

  async getGuildMessages(guildId: string): Promise<any[]> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const msgs = await db!
      .select({
        msg: guildMessages,
        userName: users.name,
        userAvatar: users.avatarUrl
      })
      .from(guildMessages)
      .innerJoin(users, eq(guildMessages.userId, users.id))
      .where(and(
        eq(guildMessages.guildId, guildId),
        gt(guildMessages.createdAt, oneDayAgo)
      ))
      .orderBy(desc(guildMessages.createdAt))
      .limit(15); // Tightened from 50 to 15 for payload reduction

    return msgs.map(r => ({
      ...r.msg,
      userName: r.userName || "Unknown",
      userAvatar: r.userAvatar,
      message: r.msg.content,
      type: "chat"
    })).reverse();
  }



  async getAllGuildMessages(): Promise<any[]> {
    return await db!.select().from(guildMessages);
  }

  async saveCredentials(username: string, passwordHash: string, password: string, userId: string): Promise<void> {
    await db!.insert(credentials).values({ username: username.toLowerCase(), passwordHash, userId });
  }

  async getCredentialsByUsername(username: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined> {
    const cred = await db!.query.credentials.findFirst({ where: eq(credentials.username, username.toLowerCase()) });
    return cred;
  }

  async getCredentialsByUserId(userId: string): Promise<{ username: string; passwordHash: string; userId: string } | undefined> {
    const cred = await db!.query.credentials.findFirst({ where: eq(credentials.userId, userId) });
    return cred;
  }

  async usernameExists(username: string): Promise<boolean> {
    const cred = await db!.query.credentials.findFirst({ where: eq(credentials.username, username.toLowerCase()) });
    return !!cred;
  }

  async getAllCredentials(): Promise<{ username: string; passwordHash: string; userId: string }[]> {
    const creds = await db!.select().from(credentials);
    return creds;
  }

  async createFocusSession(session: InsertFocusSession): Promise<FocusSession> {
    const [s] = await db!.insert(focusSessions).values(session).returning();
    return s;
  }

  async getUserFocusSessions(userId: string): Promise<FocusSession[]> {
    return await db!.select().from(focusSessions).where(eq(focusSessions.userId, userId));
  }

  async getAllFocusSessions(): Promise<(FocusSession & { user: User })[]> {
    const sessions = await db!.select().from(focusSessions).orderBy(desc(focusSessions.completedAt));
    return await Promise.all(sessions.map(async s => {
      const user = await this.getUser(s.userId);
      return { ...s, user: user! };
    }));
  }

  async getFocusSessionStats(userId: string): Promise<{ totalMinutes: number; totalXP: number; sessionCount: number }> {
    const sessions = await this.getUserFocusSessions(userId);
    return {
      totalMinutes: sessions.reduce((acc, s) => acc + s.duration, 0),
      totalXP: sessions.reduce((acc, s) => acc + s.xpEarned, 0),
      sessionCount: sessions.length
    };
  }

  async createNotification(n: InsertNotification): Promise<Notification> {
    const [notif] = await db!.insert(notifications).values(n).returning();
    return notif;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db!
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(15); // Tightened from 30 to 15
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await db!.update(notifications).set({ read: true }).where(eq(notifications.id, notificationId));
  }

  async getAdminNotificationHistory(): Promise<any[]> {
    return await db!.select().from(notifications).where(
      and(
        ne(notifications.type, 'quest')
      )
    );
  }

  async createMessage(m: InsertMessage): Promise<Message> {
    const [msg] = await db!.insert(messages).values(m).returning();
    return msg;
  }

  async getMessages(limit = 50): Promise<(Message & { user: User })[]> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const results = await db!
      .select({
        msg: messages,
        user: users
      })
      .from(messages)
      .innerJoin(users, eq(messages.userId, users.id))
      .where(gt(messages.createdAt, oneDayAgo))
      .limit(15) // Tightened from 50 to 15
      .orderBy(desc(messages.createdAt));

    return results.map(r => ({
      ...r.msg,
      user: normalizeUser(r.user)
    })).reverse();
  }

  // Rivalry operations
  async createRivalry(rivalry: InsertRivalry): Promise<Rivalry> {
    const [newRivalry] = await db!
      .insert(rivalries)
      .values(rivalry)
      .returning();
    return newRivalry;
  }

  async getRivalries(userId: string): Promise<Rivalry[]> {
    return await db!
      .select()
      .from(rivalries)
      .where(or(eq(rivalries.challengerId, userId), eq(rivalries.defenderId, userId)));
  }

  async getRivalry(id: string): Promise<Rivalry | undefined> {
    const [rivalry] = await db!
      .select()
      .from(rivalries)
      .where(eq(rivalries.id, id));
    return rivalry;
  }

  async updateRivalry(id: string, updates: Partial<Rivalry>): Promise<Rivalry> {
    const [updatedRivalry] = await db!
      .update(rivalries)
      .set(updates)
      .where(eq(rivalries.id, id))
      .returning();
    return updatedRivalry;
  }

  async purchaseItem(userId: string, itemId: string): Promise<UserItem> {
    return await db!.transaction(async (tx) => {
      // 1. Get user & item
      const userRes = await tx.select().from(users).where(eq(users.id, userId));
      const user = userRes[0];
      const itemRes = await tx.select().from(shopItems).where(eq(shopItems.id, itemId));
      const item = itemRes[0];

      if (!user) throw new Error("User not found");
      if (!item) throw new Error("Item not found");

      if (user.coins < item.cost) {
        throw new Error("Insufficient coins");
      }

      // 2. Deduct coins
      const [updatedUser] = await tx
        .update(users)
        .set({ coins: user.coins - item.cost })
        .where(eq(users.id, userId))
        .returning();

      // 3. Add item to inventory
      const [userItem] = await tx
        .insert(userItems)
        .values({
          userId,
          itemId,
          equipped: false,
        })
        .returning();

      return userItem;
    });
  }

  async createGuildQuest(quest: InsertGuildQuest): Promise<GuildQuest> {
    const [newQuest] = await db!.insert(guildQuests).values(quest).returning();
    return newQuest;
  }

  async getGuildQuests(guildId: string): Promise<GuildQuest[]> {
    return await db!
      .select()
      .from(guildQuests)
      .where(eq(guildQuests.guildId, guildId));
  }

  async equipItem(userId: string, itemId: string, type: 'title' | 'badge' | 'theme'): Promise<User> {
    return await db!.transaction(async (tx) => {
      const itemRes = await tx.select().from(shopItems).where(eq(shopItems.id, itemId));
      const item = itemRes[0];
      if (!item) throw new Error("Item not found");

      // Verify ownership
      const ownership = await tx.select().from(userItems).where(and(eq(userItems.userId, userId), eq(userItems.itemId, itemId)));
      if (ownership.length === 0) throw new Error("Item not owned");

      let updates: any = {};
      if (type === 'title') updates.activeTitle = item.name;
      if (type === 'badge') updates.activeBadgeId = item.value;
      if (type === 'theme') updates.theme = item.value;

      const [updatedUser] = await tx.update(users).set(updates).where(eq(users.id, userId)).returning();
      return updatedUser;
    });
  }

  async awardCoins(userId: string, amount: number): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    const [updated] = await db!.update(users).set({ coins: user.coins + amount }).where(eq(users.id, userId)).returning();
    return updated;
  }

  async createPartnership(user1Id: string, user2Id: string): Promise<Partnership> {
    const [p] = await db!.insert(partnerships).values({ user1Id, user2Id, status: "pending" }).returning();
    return p;
  }

  async getPartnerships(userId: string): Promise<Partnership[]> {
    const p1 = await db!.select().from(partnerships).where(eq(partnerships.user1Id, userId));
    const p2 = await db!.select().from(partnerships).where(eq(partnerships.user2Id, userId));
    return [...p1, ...p2];
  }

  async getAllPartnerships(): Promise<(Partnership & { user1: User; user2: User })[]> {
    const all = await db!.select().from(partnerships);
    return await Promise.all(all.map(async p => {
      const u1 = await this.getUser(p.user1Id);
      const u2 = await this.getUser(p.user2Id);
      return { ...p, user1: u1!, user2: u2! };
    }));
  }

  async updatePartnership(id: string, updates: Partial<Partnership>): Promise<Partnership> {
    const [p] = await db!.update(partnerships).set(updates).where(eq(partnerships.id, id)).returning();
    return p;
  }

  async updatePartnershipStatus(id: string, status: string): Promise<Partnership> {
    const updates: any = { status };
    if (status === 'accepted') updates.acceptedAt = new Date();
    const [p] = await db!.update(partnerships).set(updates).where(eq(partnerships.id, id)).returning();
    return p;
  }

  async findPotentialPartners(userId: string, subject?: string, availability?: string): Promise<User[]> {
    return await db!.select().from(users).where(ne(users.id, userId));
  }

  async createDirectMessage(m: InsertDirectMessage): Promise<DirectMessage> {
    const [dm] = await db!.insert(directMessages).values(m).returning();
    return dm;
  }

  async getDirectMessages(u1: string, u2: string): Promise<DirectMessage[]> {
    return await db!
      .select()
      .from(directMessages)
      .where(or(
        and(eq(directMessages.senderId, u1), eq(directMessages.receiverId, u2)),
        and(eq(directMessages.senderId, u2), eq(directMessages.receiverId, u1))
      ))
      .orderBy(asc(directMessages.createdAt))
      .limit(100);
  }


  async updateGuildQuest(id: string, updates: Partial<GuildQuest>): Promise<GuildQuest> {
    throw new Error("Method not implemented.");
  }

  async contributeToGuildQuest(questId: string, userId: string, amount: number): Promise<void> {
    throw new Error("Method not implemented.");
  }

  async getGuildQuestProgress(questId: string): Promise<GuildQuestProgress[]> {
    return [];
  }

  async getAllGuildPerks(): Promise<GuildPerk[]> {
    return [];
  }

  async purchaseGuildPerk(guildId: string, perkId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }

  async getGuildActivePerks(guildId: string): Promise<GuildPerk[]> {
    return [];
  }

  async donateToGuild(guildId: string, userId: string, amount: number): Promise<GuildDonation> {
    console.log(`[DB] Donate: guild=${guildId} user=${userId} amount=${amount}`);
    return await db!.transaction(async (tx) => {
      // 1. Check user balance
      const userRes = await tx.select().from(users).where(eq(users.id, userId));
      const user = userRes[0];
      if (!user) throw new Error("User not found");

      if (user.coins < amount) {
        throw new Error("Insufficient coins");
      }

      // 2. Check guild
      const guildRes = await tx.select().from(guilds).where(eq(guilds.id, guildId));
      const guild = guildRes[0];
      if (!guild) throw new Error("Guild not found");

      // 3. Deduct from user
      await tx.update(users)
        .set({ coins: user.coins - amount })
        .where(eq(users.id, userId));

      // 4. Calculate boost (if any) - reusing logic similar to MemStorage or simplifying
      // For DB, let's fetch active perks to check for donation boost
      // Note: activePerks is a JSON array of string IDs in the guilds table

      let multiplier = 1;
      if (guild.activePerks && Array.isArray(guild.activePerks)) {
        // We'd need to fetch perks to check effects. 
        // For simplicity in this fix, we'll assume 1x or fetch if critical.
        // Let's do a quick fetch of perks if we want to be 100% accurate, 
        // but performance-wise maybe just add base amount first.

        // To properly implement boost:
        /*
        const perks = await tx.select().from(guildPerks).where(inArray(guildPerks.id, guild.activePerks));
        const boostPerk = perks.find(p => p.effect.startsWith("donation_boost"));
        if (boostPerk) {
            const percent = parseInt(boostPerk.effect.split("_")[2]);
            multiplier = 1 + (percent / 100);
        }
        */
      }

      const finalAmount = Math.floor(amount * multiplier);

      // 5. Add to guild treasury
      const currentTreasury = Number(guild.treasury || 0);
      console.log(`[DB] Updating treasury. Old: ${currentTreasury}, Add: ${finalAmount}`);
      await tx.update(guilds)
        .set({ treasury: currentTreasury + finalAmount })
        .where(eq(guilds.id, guildId));

      // 6. Create donation record
      const [donation] = await tx.insert(guildDonations).values({
        guildId,
        userId,
        amount,
        createdAt: new Date(),
      }).returning();

      return donation;
    });
  }

  async getGuildDonations(guildId: string, limit?: number): Promise<GuildDonation[]> {
    return await db!.select().from(guildDonations)
      .where(eq(guildDonations.guildId, guildId))
      .orderBy(desc(guildDonations.createdAt))
      .limit(10); // Fixed limit of 10 for optimization
  }

  async getGuildTreasury(guildId: string): Promise<number> {
    const guild = await this.getGuild(guildId);
    return guild?.treasury || 0;
  }

  async persist(): Promise<void> {
    // DB handles persistence
  }

  async createBackup(): Promise<string> {
    if (process.env.VERCEL) return "vercel-unsupported";
    const now = new Date();
    const timestamp = now.toISOString().replace(/T/, '-').replace(/\..+/, '').replace(/:/g, '-');
    const filename = `backup-${timestamp}.json`;

    // Fetch ALL data tables
    const data = {
      users: await db!.select().from(users),
      quests: await db!.select().from(quests),
      activities: await db!.select().from(activities),
      rankTrials: await db!.select().from(rankTrials),
      shopItems: await db!.select().from(shopItems),
      userItems: await db!.select().from(userItems),
      guilds: await db!.select().from(guilds),
      deletedUids: [], // No table yet
      userCredentials: await db!.select().from(credentials),
      guildMessages: await db!.select().from(guildMessages),
      focusSessions: await db!.select().from(focusSessions),
      notifications: await db!.select().from(notifications),
      messages: await db!.select().from(messages),
      partnerships: await db!.select().from(partnerships),
      directMessages: await db!.select().from(directMessages),
      campaigns: await db!.select().from(campaigns),
      userCampaigns: await db!.select().from(userCampaigns),
      contentLibrary: await db!.select().from(contentLibrary),
      sleepLogs: await db!.select().from(sleepLogs),
      nutritionLogs: await db!.select().from(nutritionLogs),
      habitTracking: await db!.select().from(habitTracking),
    };

    try {
      const backupDir = path.resolve(process.cwd(), ".backup");
      await fs.mkdir(backupDir, { recursive: true });
      await fs.writeFile(path.join(backupDir, filename), JSON.stringify(data, null, 2));
      console.log(`💾 DB Backup created: ${filename}`);
      return filename;
    } catch (error) {
      console.error("Failed to create DB backup:", error);
      throw error;
    }
  }

  async hydrate(): Promise<void> {
    console.warn("Hydration from file to DB not fully supported yet. Use DB tools.");
  }

  // --- Campaign Methods (DB) ---
  async getCampaigns(): Promise<Campaign[]> {
    if (this.campaignsCache) return this.campaignsCache;
    const all = await db!.select().from(campaigns);
    this.campaignsCache = all;
    return all;
  }

  async getActiveCampaign(userId: string): Promise<UserCampaign | undefined> {
    // Join with campaign table if needed, but return the UserCampaign details with campaign info implicitly if queried
    // The current usage expects the campaign definition to display title/desc.
    // But strictly returning UserCampaign doesn't include title.
    // The route handler logic might need adjustment if we only return UserCampaign.
    // However, let's stick to returning UserCampaign but maybe we should join or separate.
    // MemStorage returns `this.userCampaigns...` which is UserCampaign.
    // MemStorage `getActiveCampaign` actually returns `campaign | undefined` in the interface?
    // Let's check Interface: `getActiveCampaign(userId: string): Promise<any | undefined>`
    // So we can return a mixed object.

    const result = await db!
      .select({
        id: campaigns.id,
        title: campaigns.title,
        description: campaigns.description,
        category: campaigns.category,
        difficulty: campaigns.difficulty,
        durationDays: campaigns.durationDays,
        rewardXP: campaigns.rewardXP,
        // User Campaign fields
        startedAt: userCampaigns.startedAt,
        questsCompleted: userCampaigns.questsCompleted,
        userId: userCampaigns.userId,
        campaignId: userCampaigns.campaignId,
        completed: userCampaigns.completed
      })
      .from(userCampaigns)
      .innerJoin(campaigns, eq(userCampaigns.campaignId, campaigns.id))
      .where(
        and(
          eq(userCampaigns.userId, userId),
          eq(userCampaigns.completed, false)
        )
      )
      .limit(1);

    return result[0] as any;
  }

  async joinCampaign(userId: string, campaignId: string): Promise<void> {
    const existing = await this.getActiveCampaign(userId);
    if (existing) {
      throw new Error("Already have an active campaign");
    }

    await db!.insert(userCampaigns).values({
      userId,
      campaignId
    });

    await this.checkDailyQuests(userId);
  }

  async checkDailyQuests(userId: string): Promise<void> {
    const activeUC = await db!.query.userCampaigns.findFirst({
      where: and(eq(userCampaigns.userId, userId), eq(userCampaigns.completed, false))
    });

    if (!activeUC) return;

    const campaign = await db!.query.campaigns.findFirst({
      where: eq(campaigns.id, activeUC.campaignId)
    });
    if (!campaign) return;

    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysSinceStart = Math.floor((now.getTime() - activeUC.startedAt.getTime()) / msPerDay) + 1;

    if (daysSinceStart > campaign.durationDays) return;

    const existing = await db!.query.quests.findMany({
      where: and(
        eq(quests.userId, userId),
        eq(quests.campaignId, campaign.id),
        eq(quests.dayNumber, daysSinceStart)
      )
    });

    if (existing.length === 0) {
      const dailyTemplates = getCampaignDailyQuests(campaign.title, daysSinceStart);
      const expiresAt = new Date(now);
      expiresAt.setHours(expiresAt.getHours() + 24);

      for (const template of dailyTemplates) {
        await this.createQuest({
          userId,
          title: template.title || "Daily Quest",
          description: template.description || "Quest",
          type: "daily",
          difficulty: template.difficulty || campaign.difficulty,
          rewardXP: template.rewardXP || 50,
          rewardCoins: 20, // Default coins if not specified
          rewardStats: template.rewardStats || null,
          campaignId: campaign.id,
          dayNumber: daysSinceStart,
          content: template.content || null,
          expiresAt: expiresAt,
          dueAt: expiresAt,
          parentQuestId: null,
          isBoss: false,
          bossHealth: null,
          bossMaxHealth: null
        });
      }
    }
  }

  // Task Methods (DB)
  async getTasks(userId: string): Promise<Task[]> {
    return await db!.select().from(tasks).where(eq(tasks.userId, userId));
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const newTask: Task = {
      id,
      ...insertTask,
      createdAt: new Date(),
      completed: insertTask.completed || false
    };
    await db!.insert(tasks).values(newTask);
    return newTask;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const [updated] = await db!
      .update(tasks)
      .set(updates)
      .where(eq(tasks.id, id))
      .returning();
    if (!updated) throw new Error("Task not found");
    return updated;
  }

  async deleteTask(id: string): Promise<void> {
    await db!.delete(tasks).where(eq(tasks.id, id));
  }

  // Guild War operations (DB)
  async getActiveGuildWar(guildId: string): Promise<GuildWar | undefined> {
    return await db!.query.guildWars.findFirst({
      where: and(
        or(eq(guildWars.guild1Id, guildId), eq(guildWars.guild2Id, guildId)),
        eq(guildWars.status, "active")
      )
    });
  }

  async getGuildWar(warId: string): Promise<GuildWar | undefined> {
    return await db!.query.guildWars.findFirst({
      where: eq(guildWars.id, warId)
    });
  }

  async getWarParticipants(warId: string): Promise<(GuildWarParticipant & { user: User })[]> {
    const participants = await db!
      .select()
      .from(guildWarParticipants)
      .where(eq(guildWarParticipants.warId, warId));

    return await Promise.all(participants.map(async p => {
      const user = await this.getUser(p.userId);
      return { ...p, user: user! };
    }));
  }

  async getWarEvents(warId: string): Promise<GuildWarEvent[]> {
    return await db!
      .select()
      .from(guildWarEvents)
      .where(eq(guildWarEvents.warId, warId))
      .orderBy(desc(guildWarEvents.timestamp));
  }

  async getGuildWarHistory(guildId: string): Promise<GuildWar[]> {
    return await db!
      .select()
      .from(guildWars)
      .where(and(
        or(eq(guildWars.guild1Id, guildId), eq(guildWars.guild2Id, guildId)),
        eq(guildWars.status, "completed")
      ))
      .orderBy(desc(guildWars.endDate));
  }

  async logWarContribution(contribution: { warId: string, userId: string, guildId: string, eventType: string, points: number, description: string }): Promise<void> {
    const war = await this.getGuildWar(contribution.warId);
    if (!war || war.status !== "active") return;

    await db!.transaction(async (tx) => {
      // 1. Create event
      await tx.insert(guildWarEvents).values({
        warId: contribution.warId,
        userId: contribution.userId,
        guildId: contribution.guildId,
        eventType: contribution.eventType,
        points: contribution.points,
        description: contribution.description,
      });

      // 2. Update war score
      const isGuild1 = war.guild1Id === contribution.guildId;
      await tx
        .update(guildWars)
        .set({
          [isGuild1 ? 'guild1Score' : 'guild2Score']: (isGuild1 ? war.guild1Score : war.guild2Score) + contribution.points
        })
        .where(eq(guildWars.id, war.id));

      // 3. Update participant stats
      const [participant] = await tx
        .select()
        .from(guildWarParticipants)
        .where(and(
          eq(guildWarParticipants.warId, contribution.warId),
          eq(guildWarParticipants.userId, contribution.userId)
        ));

      if (participant) {
        await tx
          .update(guildWarParticipants)
          .set({
            pointsContributed: participant.pointsContributed + contribution.points,
            questsCompleted: participant.questsCompleted + (contribution.eventType === "quest_complete" ? 1 : 0),
            focusMinutes: participant.focusMinutes + (contribution.eventType === "focus_session" ? contribution.points : 0),
            updatedAt: new Date()
          })
          .where(eq(guildWarParticipants.id, participant.id));
      } else {
        await tx.insert(guildWarParticipants).values({
          warId: contribution.warId,
          userId: contribution.userId,
          guildId: contribution.guildId,
          pointsContributed: contribution.points,
          questsCompleted: contribution.eventType === "quest_complete" ? 1 : 0,
          focusMinutes: contribution.eventType === "focus_session" ? contribution.points : 0,
        });
      }
    });
  }

  async findOrCreateGuildWarMatch(guildId: string): Promise<GuildWar> {
    // Basic matchmaking: find any other guild not in a war
    const allGuildsList = await this.getAllGuilds();
    const guild = allGuildsList.find(g => g.id === guildId);
    if (!guild) throw new Error("Guild not found");

    const wars = await db!.select().from(guildWars).where(eq(guildWars.status, "active"));
    const busyGuildIds = new Set(wars.flatMap(w => [w.guild1Id, w.guild2Id]));

    const opponent = allGuildsList.find(g =>
      g.id !== guildId &&
      !busyGuildIds.has(g.id) &&
      Math.abs(g.level - guild.level) <= 3
    );

    if (!opponent) {
      throw new Error("No suitable opponent found. Please try again later.");
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + 7);

    const [newWar] = await db!
      .insert(guildWars)
      .values({
        season: 1,
        status: "active",
        guild1Id: guildId,
        guild2Id: opponent.id,
        guild1Score: 0,
        guild2Score: 0,
        startDate,
        endDate,
        rewards: {
          winnerGuildXP: 5000,
          winnerGuildCoins: 2000,
          winnerMemberXP: 500,
          winnerMemberCoins: 200,
          loserGuildXP: 2000,
          loserGuildCoins: 500,
          loserMemberXP: 200,
          loserMemberCoins: 50
        }
      })
      .returning();

    return newWar;
  }

  async updateGuildWar(warId: string, updates: Partial<GuildWar>): Promise<GuildWar> {
    const [updated] = await db!
      .update(guildWars)
      .set(updates)
      .where(eq(guildWars.id, warId))
      .returning();
    if (!updated) throw new Error("Guild war not found");
    return updated;
  }

  // Premium Request operations
  async createPremiumRequest(request: InsertPremiumRequest): Promise<PremiumRequest> {
    const [req] = await db!.insert(premiumRequests).values({
      ...request,
      status: "pending",
      createdAt: new Date(),
    }).returning();
    return req;
  }

  async getPendingPremiumRequests(): Promise<(PremiumRequest & { user: User })[]> {
    const results = await db!
      .select({
        request: premiumRequests,
        user: users,
      })
      .from(premiumRequests)
      .innerJoin(users, eq(premiumRequests.userId, users.id))
      .where(eq(premiumRequests.status, "pending"));

    return results.map(r => ({
      ...r.request,
      user: r.user
    }));
  }

  async getAllPremiumRequests(): Promise<(PremiumRequest & { user: User })[]> {
    const results = await db!
      .select({
        request: premiumRequests,
        user: users,
      })
      .from(premiumRequests)
      .innerJoin(users, eq(premiumRequests.userId, users.id))
      .orderBy(desc(premiumRequests.createdAt));

    return results.map(r => ({
      ...r.request,
      user: r.user
    }));
  }

  async updatePremiumRequestStatus(id: string, status: "approved" | "rejected", adminNotes?: string): Promise<PremiumRequest> {
    const [updated] = await db!
      .update(premiumRequests)
      .set({
        status,
        adminNotes: adminNotes || null,
        resolvedAt: new Date(),
      })
      .where(eq(premiumRequests.id, id))
      .returning();

    if (!updated) throw new Error("Premium request not found");
    return updated;
  }

  async getUserPremiumRequests(userId: string): Promise<PremiumRequest[]> {
    return await db!.select().from(premiumRequests).where(eq(premiumRequests.userId, userId));
  }

  // Weekly Stats (DB)

  async getUserWeeklyStats(userId: string): Promise<{ date: string; xp: number }[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const logs = await db!
      .select()
      .from(activityHistory)
      .where(and(
        eq(activityHistory.userId, userId),
        gt(activityHistory.timestamp, sevenDaysAgo)
      ));

    const stats: { date: string; xp: number }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });

      const dailyXP = logs
        .filter(log => {
          const logDate = new Date(log.timestamp);
          return logDate.getDate() === d.getDate() &&
            logDate.getMonth() === d.getMonth() &&
            logDate.getFullYear() === d.getFullYear();
        })
        .reduce((sum, log) => sum + (log.xpDelta || 0), 0);

      stats.push({ date: dayStr, xp: dailyXP });
    }

    return stats;
  }

  // Roadmap operations (DB)
  async createRoadmap(roadmap: InsertRoadmap): Promise<Roadmap> {
    const [created] = await db!.insert(roadmaps).values(roadmap).returning();
    return created;
  }

  async getActiveRoadmap(userId: string): Promise<Roadmap | undefined> {
    const [roadmap] = await db!
      .select()
      .from(roadmaps)
      .where(and(eq(roadmaps.userId, userId), eq(roadmaps.status, "active")))
      .limit(1);
    return roadmap;
  }

  async getRoadmap(id: string): Promise<Roadmap | undefined> {
    const [roadmap] = await db!.select().from(roadmaps).where(eq(roadmaps.id, id)).limit(1);
    return roadmap;
  }

  async getRoadmapWeeks(roadmapId: string): Promise<RoadmapWeek[]> {
    return await db!
      .select()
      .from(roadmapWeeks)
      .where(eq(roadmapWeeks.roadmapId, roadmapId))
      .orderBy(asc(roadmapWeeks.weekNumber));
  }

  async getRoadmapWeek(id: string): Promise<RoadmapWeek | undefined> {
    const [week] = await db!.select().from(roadmapWeeks).where(eq(roadmapWeeks.id, id)).limit(1);
    return week;
  }

  async createRoadmapWeek(week: InsertRoadmapWeek): Promise<RoadmapWeek> {
    const [created] = await db!.insert(roadmapWeeks).values(week).returning();
    return created;
  }

  async getRoadmapTasks(weekId: string): Promise<RoadmapTask[]> {
    return await db!
      .select()
      .from(roadmapTasks)
      .where(eq(roadmapTasks.weekId, weekId))
      .orderBy(asc(roadmapTasks.dayNumber));
  }

  async createRoadmapTask(task: InsertRoadmapTask): Promise<RoadmapTask> {
    const [created] = await db!.insert(roadmapTasks).values(task).returning();
    return created;
  }

  async toggleRoadmapTask(taskId: string): Promise<RoadmapTask> {
    const task = await db!.select().from(roadmapTasks).where(eq(roadmapTasks.id, taskId)).limit(1);
    if (!task[0]) throw new Error("Task not found");

    const [updated] = await db!
      .update(roadmapTasks)
      .set({
        completed: !task[0].completed,
      })
      .where(eq(roadmapTasks.id, taskId))
      .returning();

    return updated;
  }

  async getAllRoadmaps(): Promise<(Roadmap & { user: User; progress?: { completed: number; total: number } })[]> {
    const results = await db!
      .select({
        roadmap: roadmaps,
        user: users,
      })
      .from(roadmaps)
      .innerJoin(users, eq(roadmaps.userId, users.id));

    const enriched = await Promise.all(results.map(async (r) => {
      const weeks = await db!.select().from(roadmapWeeks).where(eq(roadmapWeeks.roadmapId, r.roadmap.id));
      let total = 0;
      let completed = 0;

      for (const week of weeks) {
        const tasks = await db!.select().from(roadmapTasks).where(eq(roadmapTasks.weekId, week.id));
        total += tasks.length;
        completed += tasks.filter(t => t.completed).length;
      }

      return { ...r.roadmap, user: r.user, progress: { total, completed } };
    }));

    return enriched;
  }

  async updateRoadmap(id: string, updates: Partial<Roadmap>): Promise<Roadmap> {
    const [updated] = await db!
      .update(roadmaps)
      .set(updates)
      .where(eq(roadmaps.id, id))
      .returning();
    if (!updated) throw new Error("Roadmap not found");
    return updated;
  }

  async updateRoadmapWeek(id: string, updates: Partial<RoadmapWeek>): Promise<RoadmapWeek> {
    const [updated] = await db!
      .update(roadmapWeeks)
      .set(updates)
      .where(eq(roadmapWeeks.id, id))
      .returning();
    if (!updated) throw new Error("Week not found");
    return updated;
  }

  async updateRoadmapTask(id: string, updates: Partial<RoadmapTask>): Promise<RoadmapTask> {
    const [updated] = await db!
      .update(roadmapTasks)
      .set(updates)
      .where(eq(roadmapTasks.id, id))
      .returning();
    if (!updated) throw new Error("Task not found");
    return updated;
  }

  async bulkUpdateRoadmapTasks(params: { roadmapId?: string; weekId?: string; dayNumber?: number; updates: Partial<RoadmapTask> }): Promise<void> {
    if (params.weekId) {
      if (params.dayNumber) {
        await db!
          .update(roadmapTasks)
          .set(params.updates)
          .where(and(eq(roadmapTasks.weekId, params.weekId), eq(roadmapTasks.dayNumber, params.dayNumber)));
      } else {
        await db!
          .update(roadmapTasks)
          .set(params.updates)
          .where(eq(roadmapTasks.weekId, params.weekId));
      }
    } else if (params.roadmapId) {
      const weeksInRoadmap = db!
        .select({ id: roadmapWeeks.id })
        .from(roadmapWeeks)
        .where(eq(roadmapWeeks.roadmapId, params.roadmapId));

      await db!
        .update(roadmapTasks)
        .set(params.updates)
        .where(inArray(roadmapTasks.weekId, weeksInRoadmap));
    }
  }

  async deleteRoadmapTask(id: string): Promise<void> {
    const [deleted] = await db!
      .delete(roadmapTasks)
      .where(eq(roadmapTasks.id, id))
      .returning();
    if (!deleted) throw new Error("Task not found");
  }

  // Habit operations
  async getHabits(userId: string): Promise<HabitTracking[]> {
    return await db!.select().from(habitTracking).where(eq(habitTracking.userId, userId));
  }

  async createHabit(habit: InsertHabit): Promise<HabitTracking> {
    const [h] = await db!.insert(habitTracking).values(habit).returning();
    return h;
  }

  async updateHabit(id: string, updates: Partial<HabitTracking>): Promise<HabitTracking> {
    const [h] = await db!.update(habitTracking).set(updates).where(eq(habitTracking.id, id)).returning();
    return h;
  }

  async deleteHabit(id: string): Promise<void> {
    await db!.delete(habitTracking).where(eq(habitTracking.id, id));
  }

  async completeHabit(id: string): Promise<HabitTracking> {
    const habit = await db!.query.habitTracking.findFirst({ where: eq(habitTracking.id, id) });
    if (!habit) throw new Error("Habit not found");

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lastCompleted = habit.lastCompletedAt ? new Date(habit.lastCompletedAt) : null;
    const lastDate = lastCompleted ? new Date(lastCompleted.getFullYear(), lastCompleted.getMonth(), lastCompleted.getDate()) : null;

    if (lastDate && lastDate.getTime() === today.getTime()) {
      return habit;
    }

    let newStreak = habit.currentStreak + 1;
    if (lastDate) {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastDate.getTime() < yesterday.getTime()) {
        newStreak = 1;
      }
    }

    const [updated] = await db!.update(habitTracking)
      .set({
        currentStreak: newStreak,
        longestStreak: Math.max(habit.longestStreak, newStreak),
        totalCompletions: habit.totalCompletions + 1,
        lastCompletedAt: now,
      })
      .where(eq(habitTracking.id, id))
      .returning();

    // Reward XP
    const user = await this.getUser(habit.userId);
    if (user) {
      await this.updateUser(user.id, { xp: user.xp + 25 });
      await this.createActivity({
        userId: user.id,
        action: "completeHabit",
        xpDelta: 25,
        coinsDelta: 0,
        description: `Completed habit: ${habit.habitName}`
      } as any);
    }

    return updated;
  }

  // Decoupled Referral Profile operations
  async createReferralProfile(profile: InsertReferralProfile): Promise<ReferralProfile> {
    const [newProfile] = await db!.insert(referralProfiles).values(profile as any).returning();
    return newProfile;
  }

  async getReferralProfile(userId: string): Promise<ReferralProfile | undefined> {
    const profile = await db!.query.referralProfiles.findFirst({
      where: eq(referralProfiles.userId, userId)
    });
    return profile;
  }

  async getReferralProfileByCode(code: string): Promise<ReferralProfile | undefined> {
    const profile = await db!.query.referralProfiles.findFirst({
      where: eq(referralProfiles.referralCode, code.toUpperCase())
    });
    return profile;
  }

  async incrementReferralCount(userId: string): Promise<void> {
    let profile = await this.getReferralProfile(userId);

    if (!profile) {
      const user = await this.getUser(userId);
      if (user) {
        profile = await this.createReferralProfile({
          userId,
          referralCode: user.name.toUpperCase(),
          referredById: null,
          totalReferrals: 0,
        });
      }
    }

    if (profile) {
      const newCount = (profile.totalReferrals || 0) + 1;
      await db!
        .update(referralProfiles)
        .set({ totalReferrals: newCount })
        .where(eq(referralProfiles.id, profile.id));

      // Award bonuses at milestone tiers (System V6)
      if (newCount === 1) {
        await this.awardCoins(userId, 100);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 1",
          message: "First warrior inducted into protocol. Yield: +100 coins & Recruiter status.",
        });
      } else if (newCount === 3) {
        await this.awardCoins(userId, 250);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 2",
          message: "3 operatives inducted. Yield: +250 coins & Obsidian Frame clearance.",
        });
      } else if (newCount === 5) {
        await this.awardCoins(userId, 500);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT RECRUITER // LEVEL 3",
          message: "5 operatives inducted. Yield: +500 coins & Pro Telemetry unlocked.",
        });
      } else if (newCount === 10) {
        await this.awardCoins(userId, 1500);
        await this.createNotification({
          userId,
          type: "achievement",
          title: "COHORT PINNACLE // FOUNDING CIRCLE",
          message: "10 operatives inducted. Highest recruitment clearance. Yield: +1,500 coins.",
        });
      }
    }
  }

  // Telemetry Operations (DatabaseStorage)
  async createTelemetryEvent(event: InsertTelemetryEvent): Promise<TelemetryEvent> {
    const [newEvent] = await db!
      .insert(telemetryEvents)
      .values({
        userId: event.userId,
        eventType: event.eventType,
        eventName: event.eventName,
        duration: event.duration ?? 0,
        timestamp: new Date(),
      })
      .returning();
    return newEvent;
  }

  async getTelemetryStats(date?: Date): Promise<any> {
    // 1. Total Registered Users
    const allUsers = await db!.select().from(users);

    const targetDate = date ? new Date(date) : new Date();
    
    // Start of target day
    const startOfTargetDay = new Date(targetDate);
    startOfTargetDay.setHours(0, 0, 0, 0);

    // End of target day
    const endOfTargetDay = new Date(targetDate);
    endOfTargetDay.setHours(23, 59, 59, 999);

    // 3. Get all events for the target day
    const todayEvents = await db!
      .select()
      .from(telemetryEvents)
      .where(
        and(
          gte(telemetryEvents.timestamp, startOfTargetDay),
          lte(telemetryEvents.timestamp, endOfTargetDay)
        )
      );

    const activeTodayUserIds = Array.from(new Set(todayEvents.map(e => e.userId)));

    // 4. Enrich active users
    const activeTodayUsers = await Promise.all(
      activeTodayUserIds.map(async (userId) => {
        const user = allUsers.find(u => u.id === userId);
        if (!user) return null;

        const userTodayEvents = todayEvents.filter(e => e.userId === userId);
        const totalDurationToday = userTodayEvents
          .filter(e => e.eventType === "tab_usage")
          .reduce((sum, e) => sum + e.duration, 0);

        const activities = userTodayEvents.map(e => ({
          eventName: e.eventName,
          eventType: e.eventType,
          timestamp: e.timestamp.toISOString(),
          duration: e.duration,
        }));

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          lastActive: user.lastActive ? user.lastActive.toISOString() : new Date().toISOString(),
          totalDurationToday,
          activities,
        };
      })
    );

    const filteredActiveTodayUsers = activeTodayUsers.filter((u): u is NonNullable<typeof u> => u !== null);

    // 5. Get all events to calculate overall statistics
    const allEvents = await db!.select().from(telemetryEvents);

    const tabDurations: Record<string, number> = {};
    allEvents
      .filter(e => e.eventType === "tab_usage")
      .forEach(e => {
        tabDurations[e.eventName] = (tabDurations[e.eventName] || 0) + e.duration;
      });

    let mostUsedTab = { name: "None", count: 0 };
    Object.entries(tabDurations).forEach(([name, duration]) => {
      if (duration > mostUsedTab.count) {
        mostUsedTab = { name, count: duration };
      }
    });

    const featureCounts: Record<string, number> = {};
    allEvents
      .filter(e => e.eventType === "feature_usage")
      .forEach(e => {
        featureCounts[e.eventName] = (featureCounts[e.eventName] || 0) + 1;
      });

    let mostUsedFeature = { name: "None", count: 0 };
    Object.entries(featureCounts).forEach(([name, count]) => {
      if (count > mostUsedFeature.count) {
        mostUsedFeature = { name, count };
      }
    });

    const tabGroups: Record<string, { totalTime: number; uniqueUsers: Set<string>; useCount: number }> = {};
    allEvents
      .filter(e => e.eventType === "tab_usage")
      .forEach(e => {
        if (!tabGroups[e.eventName]) {
          tabGroups[e.eventName] = { totalTime: 0, uniqueUsers: new Set(), useCount: 0 };
        }
        tabGroups[e.eventName].totalTime += e.duration;
        tabGroups[e.eventName].uniqueUsers.add(e.userId);
        tabGroups[e.eventName].useCount += 1;
      });

    const tabUsageStats = Object.entries(tabGroups).map(([name, data]) => ({
      name,
      totalTime: data.totalTime,
      avgTime: data.useCount > 0 ? Math.round(data.totalTime / data.useCount) : 0,
      useCount: data.useCount,
    }));

    const featureGroups: Record<string, { totalTime: number; uniqueUsers: Set<string>; useCount: number }> = {};
    allEvents
      .filter(e => e.eventType === "feature_usage")
      .forEach(e => {
        if (!featureGroups[e.eventName]) {
          featureGroups[e.eventName] = { totalTime: 0, uniqueUsers: new Set(), useCount: 0 };
        }
        featureGroups[e.eventName].totalTime += e.duration;
        featureGroups[e.eventName].uniqueUsers.add(e.userId);
        featureGroups[e.eventName].useCount += 1;
      });

    const featureUsageStats = Object.entries(featureGroups).map(([name, data]) => ({
      name,
      totalTime: data.totalTime,
      avgTime: data.useCount > 0 ? Math.round(data.totalTime / data.useCount) : 0,
      useCount: data.useCount,
    }));

    return {
      totalUsers: allUsers.length,
      activeTodayCount: filteredActiveTodayUsers.length,
      activeTodayUsers: filteredActiveTodayUsers,
      mostUsedTab,
      mostUsedFeature,
      tabUsageStats,
      featureUsageStats,
    };
  }

  // ─── Workout Tracker DatabaseStorage Methods ───
  async getExercises(query?: string): Promise<Exercise[]> {
    if (query) {
      // Basic ilike-style search could be done using SQL, but for simplicity fetching all and filtering in memory if small
      const all = await db!.select().from(exercises);
      return all.filter(e => e.name.toLowerCase().includes(query.toLowerCase()));
    }
    return await db!.select().from(exercises);
  }

  async getExercise(id: string): Promise<Exercise | undefined> {
    const [exercise] = await db!.select().from(exercises).where(eq(exercises.id, id));
    return exercise;
  }

  async createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSession> {
    const [newSession] = await db!.insert(workoutSessions).values({
      ...session,
      totalVolume: 0,
      totalSets: 0,
      xpEarned: 0,
    }).returning();
    return newSession;
  }

  async finishWorkoutSession(id: string, sets: InsertWorkoutSet[], notes?: string): Promise<WorkoutSession> {
    const [session] = await db!.select().from(workoutSessions).where(eq(workoutSessions.id, id));
    if (!session) throw new Error("Session not found");

    let totalVolume = 0;
    const now = new Date();
    const durationSeconds = Math.floor((now.getTime() - session.startedAt.getTime()) / 1000);

    for (const set of sets) {
      const setId = randomUUID();
      let isPR = false;
      
      const weightNum = set.weight ? Number(set.weight) : 0;
      const repsNum = set.reps || 0;
      
      // Calculate PR if strength exercise
      if (weightNum > 0 && repsNum > 0) {
        const estimated1RM = calculateOneRepMax(weightNum, repsNum);
        const setVolume = weightNum * repsNum;
        
        // Get user PRs
        const existingPRs = await db!.select().from(personalRecords).where(
          and(eq(personalRecords.userId, session.userId), eq(personalRecords.exerciseId, set.exerciseId))
        );
        
        // Check 1RM PR
        const best1RM = existingPRs.find(pr => pr.recordType === "1rm");
        if (!best1RM || estimated1RM > Number(best1RM.value)) {
          isPR = true;
          if (best1RM) {
            await db!.update(personalRecords)
              .set({ value: estimated1RM.toString() as any, setId, achievedAt: now })
              .where(eq(personalRecords.id, best1RM.id));
          } else {
            await db!.insert(personalRecords).values({
              userId: session.userId,
              exerciseId: set.exerciseId,
              recordType: "1rm",
              value: estimated1RM.toString() as any,
              setId
            });
          }
        }
        
        // Check Best Volume PR
        const bestVolume = existingPRs.find(pr => pr.recordType === "best_set_volume");
        if (!bestVolume || setVolume > Number(bestVolume.value)) {
          isPR = true;
          if (bestVolume) {
            await db!.update(personalRecords)
              .set({ value: setVolume.toString() as any, setId, achievedAt: now })
              .where(eq(personalRecords.id, bestVolume.id));
          } else {
            await db!.insert(personalRecords).values({
              userId: session.userId,
              exerciseId: set.exerciseId,
              recordType: "best_set_volume",
              value: setVolume.toString() as any,
              setId
            });
          }
        }
      }

      await db!.insert(workoutSets).values({
        ...set,
        weight: set.weight != null ? set.weight.toString() : null,
        id: setId,
        isPersonalRecord: isPR,
      } as any);
      if (set.reps && set.weight) {
        totalVolume += set.reps * Number(set.weight);
      }
    }

    const user = await this.getUser(session.userId);
    const rewardSummary = user
      ? computeWorkoutCompletionRewards(user, sets.length, totalVolume)
      : { xpEarned: Math.min(200, Math.floor(totalVolume / 1000) * 10 + sets.length * 5) };

    const xpEarned = rewardSummary.xpEarned;

    const [updatedSession] = await db!.update(workoutSessions).set({
      finishedAt: now,
      durationSeconds,
      totalVolume,
      totalSets: sets.length,
      xpEarned,
      notes: notes || session.notes,
    }).where(eq(workoutSessions.id, id)).returning();

    if (user && "newXP" in rewardSummary) {
      await this.updateUser(user.id, {
        xp: rewardSummary.newXP,
        level: rewardSummary.newLevel,
        unspentStatPoints: rewardSummary.unspentStatPoints,
        strength: rewardSummary.strength,
        stamina: rewardSummary.stamina,
        lastActive: now,
      });
    }

    return updatedSession;
  }

  async getUserWorkoutSessions(userId: string, limit = 10): Promise<WorkoutSession[]> {
    return await db!.select().from(workoutSessions)
      .where(eq(workoutSessions.userId, userId))
      .orderBy(desc(workoutSessions.startedAt))
      .limit(limit);
  }

  async getLastSetsForExercise(userId: string, exerciseId: string): Promise<WorkoutSet[]> {
    // Find the most recent finished session for this user that has sets for this exercise
    const recentSessions = await db!.select().from(workoutSessions)
      .where(and(eq(workoutSessions.userId, userId), isNotNull(workoutSessions.finishedAt)))
      .orderBy(desc(workoutSessions.startedAt))
      .limit(20);

    for (const session of recentSessions) {
      const sets = await db!.select().from(workoutSets)
        .where(and(eq(workoutSets.sessionId, session.id), eq(workoutSets.exerciseId, exerciseId)))
        .orderBy(asc(workoutSets.setNumber));
      if (sets.length > 0) return sets;
    }
    return [];
  }

  async getWorkoutSession(id: string): Promise<WorkoutSessionWithSets | undefined> {
    const [session] = await db!.select().from(workoutSessions).where(eq(workoutSessions.id, id));
    if (!session) return undefined;

    const sets = await db!.select().from(workoutSets).where(eq(workoutSets.sessionId, id));
    
    // Fetch associated exercises
    const exerciseIds = Array.from(new Set(sets.map(s => s.exerciseId)));
    const relatedExercises = await db!.select().from(exercises).where(inArray(exercises.id, exerciseIds));
    const exerciseMap = new Map(relatedExercises.map(e => [e.id, e]));

    const setsWithExercise: WorkoutSetWithExercise[] = sets.map(set => ({
      ...set,
      exercise: exerciseMap.get(set.exerciseId)!
    }));

    return {
      ...session,
      sets: setsWithExercise.sort((a, b) => a.setNumber - b.setNumber)
    };
  }

  async getUserPersonalRecords(userId: string, exerciseId?: string): Promise<PersonalRecord[]> {
    if (exerciseId) {
      return await db!.select().from(personalRecords).where(
        and(eq(personalRecords.userId, userId), eq(personalRecords.exerciseId, exerciseId))
      );
    }
    return await db!.select().from(personalRecords).where(eq(personalRecords.userId, userId));
  }

  async getWorkoutTemplates(userId: string): Promise<WorkoutTemplate[]> {
    return await db!.select().from(workoutTemplates).where(
      or(eq(workoutTemplates.userId, userId), eq(workoutTemplates.isPublic, true))
    );
  }

  async createWorkoutTemplate(template: InsertWorkoutTemplate): Promise<WorkoutTemplate> {
    const [newTemplate] = await db!.insert(workoutTemplates).values(template).returning();
    return newTemplate;
  }

  // ─── Gang System (Database) ─────────────────────────────────────────

  async getGang(id: string): Promise<GangGroup | undefined> {
    const [gang] = await db!.select().from(gangGroups).where(eq(gangGroups.id, id));
    return gang;
  }

  async getGangByInviteCode(inviteCode: string): Promise<GangGroup | undefined> {
    const [gang] = await db!.select().from(gangGroups).where(eq(gangGroups.inviteCode, inviteCode));
    return gang;
  }

  async getUserGang(userId: string): Promise<GangGroup | undefined> {
    const [membership] = await db!.select().from(gangMembers).where(eq(gangMembers.userId, userId));
    if (!membership) return undefined;
    return this.getGang(membership.gangId);
  }

  async getGangMembers(gangId: string): Promise<(GangMember & { user: User })[]> {
    const members = await db!.select().from(gangMembers).where(eq(gangMembers.gangId, gangId));
    const enriched = await Promise.all(members.map(async (m) => {
      const [user] = await db!.select().from(users).where(eq(users.id, m.userId));
      return user ? { ...m, user: normalizeUser(user) } : null;
    }));
    return enriched.filter(Boolean) as (GangMember & { user: User })[];
  }

  async createGang(gang: InsertGangGroup): Promise<GangGroup> {
    const [newGang] = await db!.insert(gangGroups).values(gang).returning();
    return newGang;
  }

  async joinGang(gangId: string, userId: string, role: string = "member"): Promise<GangMember> {
    const [member] = await db!.insert(gangMembers).values({ gangId, userId, role }).returning();
    return member;
  }

  async updateGang(id: string, updates: Partial<GangGroup>): Promise<GangGroup> {
    const [updated] = await db!.update(gangGroups).set(updates).where(eq(gangGroups.id, id)).returning();
    return updated;
  }

  async createGangCoopQuest(quest: InsertGangCoopQuest): Promise<GangCoopQuest> {
    const [newQuest] = await db!.insert(gangCoopQuests).values(quest).returning();
    return newQuest;
  }

  async getGangCoopQuest(gangId: string): Promise<GangCoopQuest | undefined> {
    const now = new Date();
    const results = await db!.select().from(gangCoopQuests).where(
      and(eq(gangCoopQuests.gangId, gangId), gt(gangCoopQuests.expiresAt, now))
    ).orderBy(desc(gangCoopQuests.createdAt));
    return results[0];
  }

  async updateGangCoopQuest(id: string, updates: Partial<GangCoopQuest>): Promise<GangCoopQuest> {
    const [updated] = await db!.update(gangCoopQuests).set(updates).where(eq(gangCoopQuests.id, id)).returning();
    return updated;
  }

  async createGangDuel(duel: InsertGangDuel): Promise<GangDuel> {
    const [newDuel] = await db!.insert(gangDuels).values(duel).returning();
    return newDuel;
  }

  async getGangDuels(gangId: string): Promise<GangDuel[]> {
    return await db!.select().from(gangDuels).where(
      or(eq(gangDuels.challengerGangId, gangId), eq(gangDuels.defenderGangId, gangId))
    ).orderBy(desc(gangDuels.createdAt));
  }

  async updateGangDuel(id: string, updates: Partial<GangDuel>): Promise<GangDuel> {
    const [updated] = await db!.update(gangDuels).set(updates).where(eq(gangDuels.id, id)).returning();
    return updated;
  }

  async matchmakeGangDuel(gangId: string): Promise<GangGroup | undefined> {
    // Find a gang of similar size that isn't currently in an active duel with us
    const myMembers = await db!.select().from(gangMembers).where(eq(gangMembers.gangId, gangId));
    const mySize = myMembers.length;

    // Get all gangs except ours
    const allGangs = await db!.select().from(gangGroups).where(ne(gangGroups.id, gangId));
    if (allGangs.length === 0) return undefined;

    // Score them by member count similarity
    const scored = await Promise.all(allGangs.map(async (g) => {
      const members = await db!.select().from(gangMembers).where(eq(gangMembers.gangId, g.id));
      return { gang: g, sizeDiff: Math.abs(members.length - mySize) };
    }));

    scored.sort((a, b) => a.sizeDiff - b.sizeDiff);
    return scored[0]?.gang;
  }

  // ─── 4-Pillars Uncompromising Human Execution Engine (DatabaseStorage) ───
  async getExecutionProfile(userId: string): Promise<ExecutionProfile | undefined> {
    if (!db) return undefined;
    const [profile] = await db.select().from(executionProfiles).where(eq(executionProfiles.userId, userId));
    return profile;
  }

  async upsertExecutionProfile(profile: InsertExecutionProfile): Promise<ExecutionProfile> {
    if (!db) throw new Error("Database not connected");
    const existing = await this.getExecutionProfile(profile.userId);
    const targetDeadline = profile.targetDeadline instanceof Date ? profile.targetDeadline : new Date(profile.targetDeadline);
    if (existing) {
      const [updated] = await db.update(executionProfiles).set({
        targetOutcome: profile.targetOutcome,
        targetDeadline,
        failureStatement: profile.failureStatement,
        gapMatrix: profile.gapMatrix,
        failureAutopsy: profile.failureAutopsy,
        cognitiveFingerprint: profile.cognitiveFingerprint,
        commitmentCapacity: profile.commitmentCapacity,
        roadmapMilestones: profile.roadmapMilestones || existing.roadmapMilestones,
        currentMilestoneIndex: profile.currentMilestoneIndex ?? existing.currentMilestoneIndex,
        updatedAt: new Date(),
      }).where(eq(executionProfiles.id, existing.id)).returning();
      return updated;
    } else {
      const [created] = await db.insert(executionProfiles).values({
        userId: profile.userId,
        targetOutcome: profile.targetOutcome,
        targetDeadline,
        failureStatement: profile.failureStatement,
        gapMatrix: profile.gapMatrix,
        failureAutopsy: profile.failureAutopsy,
        cognitiveFingerprint: profile.cognitiveFingerprint,
        commitmentCapacity: profile.commitmentCapacity,
        roadmapMilestones: profile.roadmapMilestones || [],
        currentMilestoneIndex: profile.currentMilestoneIndex ?? 0,
      }).returning();
      return created;
    }
  }

  async getDailyMission(userId: string, date: string): Promise<DailyMission | undefined> {
    if (!db) return undefined;
    const [mission] = await db.select().from(dailyMissions).where(
      and(eq(dailyMissions.userId, userId), eq(dailyMissions.date, date))
    );
    return mission;
  }

  async getDailyMissions(userId: string, limit = 14): Promise<DailyMission[]> {
    if (!db) return [];
    return await db.select().from(dailyMissions)
      .where(eq(dailyMissions.userId, userId))
      .orderBy(desc(dailyMissions.createdAt))
      .limit(limit);
  }

  async createDailyMission(mission: InsertDailyMission): Promise<DailyMission> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(dailyMissions).values({
      userId: mission.userId,
      date: mission.date,
      title: mission.title,
      tacticalDeliverable: mission.tacticalDeliverable,
      focusTier: mission.focusTier || "L1",
      estimatedMinutes: mission.estimatedMinutes ?? 90,
      executionWindow: mission.executionWindow,
      primingRitual: mission.primingRitual,
      failureCondition: mission.failureCondition,
      proofTypeRequired: mission.proofTypeRequired || "structured_text",
      status: mission.status || "pending",
      abortReason: mission.abortReason || null,
      proofData: mission.proofData || null,
      proofQualityScore: mission.proofQualityScore ?? null,
      aiReviewFeedback: mission.aiReviewFeedback || null,
    }).returning();
    return created;
  }

  async updateDailyMission(id: string, updates: Partial<DailyMission>): Promise<DailyMission> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(dailyMissions).set(updates).where(eq(dailyMissions.id, id)).returning();
    return updated;
  }

  async getActiveFocusDensitySession(userId: string): Promise<FocusDensitySession | undefined> {
    if (!db) return undefined;
    const [session] = await db.select().from(focusDensitySessions).where(
      and(eq(focusDensitySessions.userId, userId), eq(focusDensitySessions.status, "active"))
    );
    return session;
  }

  async getFocusDensitySessions(userId: string, limit = 20): Promise<FocusDensitySession[]> {
    if (!db) return [];
    return await db.select().from(focusDensitySessions)
      .where(eq(focusDensitySessions.userId, userId))
      .orderBy(desc(focusDensitySessions.startedAt))
      .limit(limit);
  }

  async createFocusDensitySession(session: InsertFocusDensitySession): Promise<FocusDensitySession> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(focusDensitySessions).values({
      userId: session.userId,
      missionId: session.missionId || null,
      declarationOutput: session.declarationOutput,
      obstaclePreMortem: session.obstaclePreMortem,
      scheduledMinutes: session.scheduledMinutes,
      actualMinutes: session.actualMinutes ?? 0,
      status: session.status || "active",
      oathAcknowledged: session.oathAcknowledged ?? true,
      breachesCount: session.breachesCount ?? 0,
      breachEvents: session.breachEvents || [],
      attentionQualityScore: session.attentionQualityScore ?? 100,
      proofSubmitted: session.proofSubmitted ?? false,
    }).returning();
    return created;
  }

  async updateFocusDensitySession(id: string, updates: Partial<FocusDensitySession>): Promise<FocusDensitySession> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(focusDensitySessions).set(updates).where(eq(focusDensitySessions.id, id)).returning();
    return updated;
  }

  async createDisciplineBreach(breach: InsertDisciplineBreach): Promise<DisciplineBreach> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(disciplineBreaches).values({
      userId: breach.userId,
      sessionId: breach.sessionId || null,
      type: breach.type,
      severity: breach.severity || "minor",
      description: breach.description,
      penaltyScore: breach.penaltyScore ?? 15,
    }).returning();

    // Deduct penalty from discipline score
    const current = await this.getDisciplineScore(breach.userId);
    const scoreVal = Math.max(0, (current?.score ?? 700) - (breach.penaltyScore ?? 15));
    await this.upsertDisciplineScore({
      userId: breach.userId,
      score: scoreVal,
      totalBreaches: (current?.totalBreaches ?? 0) + 1,
    });

    return created;
  }

  async getDisciplineBreaches(userId: string, limit = 25): Promise<DisciplineBreach[]> {
    if (!db) return [];
    return await db.select().from(disciplineBreaches)
      .where(eq(disciplineBreaches.userId, userId))
      .orderBy(desc(disciplineBreaches.createdAt))
      .limit(limit);
  }

  async getDisciplineScore(userId: string): Promise<DisciplineScore | undefined> {
    if (!db) return undefined;
    let [score] = await db.select().from(disciplineScores).where(eq(disciplineScores.userId, userId));
    if (!score) {
      const [created] = await db.insert(disciplineScores).values({
        userId,
        score: 700,
        tier: "Practitioner",
        totalSessions: 0,
        completedMissions: 0,
        abortedMissions: 0,
        totalBreaches: 0,
        currentStreak: 0,
        highestScore: 700,
        focusDensityAverage: 0,
      }).returning();
      return created;
    }
    return score;
  }

  async upsertDisciplineScore(score: Partial<InsertDisciplineScore> & { userId: string }): Promise<DisciplineScore> {
    if (!db) throw new Error("Database not connected");
    const existing = await this.getDisciplineScore(score.userId);
    const sVal = score.score ?? existing?.score ?? 700;
    let tier = "Practitioner";
    if (sVal < 500) tier = "Novice";
    else if (sVal < 700) tier = "Apprentice";
    else if (sVal < 850) tier = "Practitioner";
    else if (sVal < 950) tier = "Ironclad";
    else tier = "Ascended";

    const [updated] = await db.update(disciplineScores).set({
      score: sVal,
      tier,
      totalSessions: score.totalSessions ?? existing?.totalSessions ?? 0,
      completedMissions: score.completedMissions ?? existing?.completedMissions ?? 0,
      abortedMissions: score.abortedMissions ?? existing?.abortedMissions ?? 0,
      totalBreaches: score.totalBreaches ?? existing?.totalBreaches ?? 0,
      currentStreak: score.currentStreak ?? existing?.currentStreak ?? 0,
      highestScore: Math.max(sVal, existing?.highestScore ?? 700),
      focusDensityAverage: score.focusDensityAverage ?? existing?.focusDensityAverage ?? 0,
      lastCalculatedAt: new Date(),
    }).where(eq(disciplineScores.userId, score.userId)).returning();

    return updated;
  }

  async getActiveCommitmentContract(userId: string): Promise<CommitmentContract | undefined> {
    if (!db) return undefined;
    const [contract] = await db.select().from(commitmentContracts).where(
      and(eq(commitmentContracts.userId, userId), eq(commitmentContracts.status, "active"))
    );
    return contract;
  }

  async createCommitmentContract(contract: InsertCommitmentContract): Promise<CommitmentContract> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(commitmentContracts).values({
      userId: contract.userId,
      weekStartDate: contract.weekStartDate,
      weekEndDate: contract.weekEndDate,
      targetMissionsCount: contract.targetMissionsCount ?? 5,
      targetFocusMinutes: contract.targetFocusMinutes ?? 600,
      stakeAmountCents: contract.stakeAmountCents ?? 0,
      antiCharityRecipient: contract.antiCharityRecipient || null,
      status: contract.status || "active",
      verifiedMissionsCount: 0,
      verifiedFocusMinutes: 0,
      outcomeVerdict: null,
    }).returning();
    return created;
  }

  async updateCommitmentContract(id: string, updates: Partial<CommitmentContract>): Promise<CommitmentContract> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(commitmentContracts).set(updates).where(eq(commitmentContracts.id, id)).returning();
    return updated;
  }

  async getEveningDebrief(userId: string, date: string): Promise<EveningDebrief | undefined> {
    if (!db) return undefined;
    const [debrief] = await db.select().from(eveningDebriefs).where(
      and(eq(eveningDebriefs.userId, userId), eq(eveningDebriefs.date, date))
    );
    return debrief;
  }

  async createEveningDebrief(debrief: InsertEveningDebrief): Promise<EveningDebrief> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(eveningDebriefs).values({
      userId: debrief.userId,
      date: debrief.date,
      missionId: debrief.missionId || null,
      reflectionText: debrief.reflectionText,
      aiFeedback: debrief.aiFeedback || null,
      selfHonestyRating: debrief.selfHonestyRating ?? 8,
      focusDensityScoreOfDay: debrief.focusDensityScoreOfDay ?? 0,
      sleepHours: debrief.sleepHours !== undefined && debrief.sleepHours !== null ? String(debrief.sleepHours) : null,
      blockerTag: debrief.blockerTag || null,
      tomorrowIfThenCue: debrief.tomorrowIfThenCue || null,
      coachActionType: debrief.coachActionType || null,
    }).returning();
    return created;
  }

  // ─── Phase 2: Squad Pacts, Public Commitments & Performance Court (DatabaseStorage) ───
  async getUserSquadPact(userId: string): Promise<{ pact: SquadPact; members: (SquadPactMember & { user: User })[] } | undefined> {
    if (!db) return undefined;
    const [membership] = await db.select().from(squadPactMembers).where(eq(squadPactMembers.userId, userId));
    if (!membership) return undefined;
    const [pact] = await db.select().from(squadPacts).where(eq(squadPacts.id, membership.pactId));
    if (!pact) return undefined;

    const members = await db.select().from(squadPactMembers).where(eq(squadPactMembers.pactId, pact.id));
    const membersWithUsers = await Promise.all(members.map(async (m) => {
      const [u] = await db!.select().from(users).where(eq(users.id, m.userId));
      return { ...m, user: u };
    }));

    return { pact, members: membersWithUsers.filter(m => !!m.user) };
  }

  async getSquadPactByInviteCode(code: string): Promise<SquadPact | undefined> {
    if (!db) return undefined;
    const [pact] = await db.select().from(squadPacts).where(eq(squadPacts.inviteCode, code));
    return pact;
  }

  async createSquadPact(pact: InsertSquadPact): Promise<SquadPact> {
    if (!db) throw new Error("Database not connected");
    const stake = pact.weeklyStakePoints ?? 50;
    const [createdPact] = await db.insert(squadPacts).values({
      name: pact.name,
      inviteCode: pact.inviteCode,
      creatorId: pact.creatorId,
      weeklyStakePoints: stake,
      totalPool: stake,
      weekNumber: pact.weekNumber ?? 1,
      status: pact.status || "active",
    }).returning();

    await db.insert(squadPactMembers).values({
      pactId: createdPact.id,
      userId: pact.creatorId,
      stakedPoints: stake,
      status: "active",
      bonusReceived: 0,
      currentLiveStatus: "idle",
      activeSessionMinutes: 0,
    });

    return createdPact;
  }

  async joinSquadPact(inviteCode: string, userId: string): Promise<SquadPactMember> {
    if (!db) throw new Error("Database not connected");
    const pact = await this.getSquadPactByInviteCode(inviteCode);
    if (!pact) throw new Error("Squad Pact not found");

    const [existing] = await db.select().from(squadPactMembers).where(
      and(eq(squadPactMembers.pactId, pact.id), eq(squadPactMembers.userId, userId))
    );
    if (existing) return existing;

    const [created] = await db.insert(squadPactMembers).values({
      pactId: pact.id,
      userId,
      stakedPoints: pact.weeklyStakePoints,
      status: "active",
      bonusReceived: 0,
      currentLiveStatus: "idle",
      activeSessionMinutes: 0,
    }).returning();

    await db.update(squadPacts).set({
      totalPool: pact.totalPool + pact.weeklyStakePoints,
    }).where(eq(squadPacts.id, pact.id));

    return created;
  }

  async updateSquadPactMemberLiveStatus(userId: string, status: string, sessionMinutes = 0): Promise<void> {
    if (!db) return;
    const [member] = await db.select().from(squadPactMembers).where(eq(squadPactMembers.userId, userId));
    if (member) {
      const newMinutes = sessionMinutes > 0 ? member.activeSessionMinutes + sessionMinutes : member.activeSessionMinutes;
      await db.update(squadPactMembers).set({
        currentLiveStatus: status,
        activeSessionMinutes: newMinutes,
      }).where(eq(squadPactMembers.id, member.id));
    }
  }

  async distributeSquadPactPool(pactId: string): Promise<any> {
    if (!db) throw new Error("Database not connected");
    const [pact] = await db.select().from(squadPacts).where(eq(squadPacts.id, pactId));
    if (!pact) throw new Error("Pact not found");

    const members = await db.select().from(squadPactMembers).where(eq(squadPactMembers.pactId, pactId));
    const failedMembers = members.filter(m => m.status === "forfeited");
    const passedMembers = members.filter(m => m.status === "passed" || m.status === "active");

    const forfeitedTotal = failedMembers.reduce((acc, m) => acc + m.stakedPoints, 0);

    if (passedMembers.length > 0 && forfeitedTotal > 0) {
      const share = Math.floor(forfeitedTotal / passedMembers.length);
      for (const p of passedMembers) {
        await db.update(squadPactMembers).set({
          bonusReceived: p.bonusReceived + share,
        }).where(eq(squadPactMembers.id, p.id));

        const score = await this.getDisciplineScore(p.userId);
        if (score) {
          await this.upsertDisciplineScore({
            userId: p.userId,
            score: Math.min(1000, score.score + share),
          });
        }
      }
    }

    await db.update(squadPacts).set({ status: "evaluated" }).where(eq(squadPacts.id, pact.id));
    return { forfeitedTotal, passedCount: passedMembers.length };
  }

  async getAllPublicCommitments(limit = 20): Promise<(PublicCommitment & { user: User })[]> {
    if (!db) return [];
    const commitments = await db.select().from(publicCommitments)
      .orderBy(desc(publicCommitments.createdAt))
      .limit(limit);

    const withUsers = await Promise.all(commitments.map(async (c) => {
      const [u] = await db!.select().from(users).where(eq(users.id, c.userId));
      return { ...c, user: u };
    }));

    return withUsers.filter(c => !!c.user);
  }

  async getUserPublicCommitment(userId: string): Promise<PublicCommitment | undefined> {
    if (!db) return undefined;
    const [c] = await db.select().from(publicCommitments).where(eq(publicCommitments.userId, userId));
    return c;
  }

  async createPublicCommitment(commitment: InsertPublicCommitment): Promise<PublicCommitment> {
    if (!db) throw new Error("Database not connected");
    const deadline = commitment.targetDeadline instanceof Date ? commitment.targetDeadline : new Date(commitment.targetDeadline);
    const userScore = (await this.getDisciplineScore(commitment.userId))?.score ?? 700;

    const [created] = await db.insert(publicCommitments).values({
      userId: commitment.userId,
      declaration: commitment.declaration,
      targetDeadline: deadline,
      currentDisciplineScore: userScore,
      velocityPercent: commitment.velocityPercent ?? 70,
      witnessesCount: 1,
      weeklyUpdates: [],
    }).returning();
    return created;
  }

  async addCommitmentWitness(commitmentId: string): Promise<PublicCommitment> {
    if (!db) throw new Error("Database not connected");
    const [c] = await db.select().from(publicCommitments).where(eq(publicCommitments.id, commitmentId));
    if (!c) throw new Error("Commitment not found");

    const [updated] = await db.update(publicCommitments).set({
      witnessesCount: c.witnessesCount + 1,
    }).where(eq(publicCommitments.id, commitmentId)).returning();
    return updated;
  }

  async getPerformanceCourtAudits(userId: string): Promise<PerformanceCourtAudit[]> {
    if (!db) return [];
    return await db.select().from(performanceCourtAudits)
      .where(eq(performanceCourtAudits.userId, userId))
      .orderBy(desc(performanceCourtAudits.createdAt));
  }

  async createPerformanceCourtAudit(audit: InsertPerformanceCourtAudit): Promise<PerformanceCourtAudit> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(performanceCourtAudits).values({
      userId: audit.userId,
      weekNumber: audit.weekNumber,
      year: audit.year,
      missionsAssigned: audit.missionsAssigned ?? 7,
      missionsCompleted: audit.missionsCompleted ?? 0,
      targetFocusMinutes: audit.targetFocusMinutes ?? 900,
      actualFocusMinutes: audit.actualFocusMinutes ?? 0,
      focusDensityScore: audit.focusDensityScore ?? 0,
      breachesCount: audit.breachesCount ?? 0,
      aiVerdict: audit.aiVerdict,
      roadmapImpact: audit.roadmapImpact,
      sharedWithSquad: audit.sharedWithSquad ?? true,
    }).returning();
    return created;
  }

  // ─── Apex Features (DatabaseStorage) ───
  async getMidDayPulse(userId: string, date: string): Promise<MidDayPulse | undefined> {
    if (!db) return undefined;
    const [pulse] = await db.select().from(midDayPulses)
      .where(and(eq(midDayPulses.userId, userId), eq(midDayPulses.date, date)));
    return pulse;
  }

  async createMidDayPulse(pulse: InsertMidDayPulse): Promise<MidDayPulse> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(midDayPulses).values({
      userId: pulse.userId,
      date: pulse.date,
      missionStatus: pulse.missionStatus,
      committedAction: pulse.committedAction,
      timeBlockMinutes: pulse.timeBlockMinutes ?? 30,
      executedSuccessfully: pulse.executedSuccessfully ?? null,
    }).returning();
    return created;
  }

  async getHallOfAscensionEntries(): Promise<HallOfAscensionEntry[]> {
    if (!db) return [];
    return await db.select().from(hallOfAscension).orderBy(desc(hallOfAscension.disciplineScore));
  }

  async createHallOfAscensionEntry(entry: InsertHallOfAscensionEntry): Promise<HallOfAscensionEntry> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(hallOfAscension).values({
      userId: entry.userId,
      userName: entry.userName,
      avatarUrl: entry.avatarUrl || null,
      goalTitle: entry.goalTitle,
      disciplineScore: entry.disciplineScore,
      verifiedDeepWorkMinutes: entry.verifiedDeepWorkMinutes,
      consecutiveDays: entry.consecutiveDays,
      status: entry.status || "active",
    }).returning();
    return created;
  }

  async getWallOfConsequenceEntries(): Promise<WallOfConsequenceEntry[]> {
    if (!db) return [];
    return await db.select().from(wallOfConsequence).orderBy(desc(wallOfConsequence.failedDate));
  }

  async createWallOfConsequenceEntry(entry: InsertWallOfConsequenceEntry): Promise<WallOfConsequenceEntry> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(wallOfConsequence).values({
      userId: entry.userId,
      userName: entry.userName,
      contractTarget: entry.contractTarget,
      stakeForfeited: entry.stakeForfeited,
      dishonorReason: entry.dishonorReason,
      breachType: entry.breachType || "contract_default",
      avatarUrl: entry.avatarUrl || null,
    }).returning();
    return created;
  }

  async getFocusDensityLeaderboard(limit = 50): Promise<Array<{ user: User; focusDensityScore: number; verifiedMinutes: number; disciplineScore: number }>> {
    if (!db) return [];
    const allUsers = await db.select().from(users).limit(limit * 2);
    const results = await Promise.all(allUsers.map(async (u) => {
      const score = await this.getDisciplineScore(u.id);
      const sessions = await this.getFocusDensitySessions(u.id, 30);
      const totalMinutes = sessions.reduce((acc, s) => acc + (s.actualMinutes || 0), 0);
      const densityScore = score?.focusDensityAverage ?? (sessions.length > 0 ? Math.min(100, Math.round((totalMinutes / 600) * 100)) : 45);
      return {
        user: u,
        focusDensityScore: densityScore,
        verifiedMinutes: totalMinutes,
        disciplineScore: score?.score ?? 700,
      };
    }));

    return results.sort((a, b) => b.disciplineScore - a.disciplineScore).slice(0, limit);
  }

  async getCovenantByCode(code: string): Promise<PeerCovenant | undefined> {
    if (!db) return undefined;
    const [found] = await db.select().from(peerCovenants).where(eq(peerCovenants.covenantCode, code.toUpperCase()));
    return found;
  }

  async createCovenant(covenant: InsertPeerCovenant): Promise<PeerCovenant> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(peerCovenants).values({
      ...covenant,
      covenantCode: covenant.covenantCode.toUpperCase(),
    }).returning();
    return created;
  }

  async updateCovenant(code: string, updates: Partial<PeerCovenant>): Promise<PeerCovenant> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(peerCovenants)
      .set(updates)
      .where(eq(peerCovenants.covenantCode, code.toUpperCase()))
      .returning();
    if (!updated) throw new Error("Covenant not found");
    return updated;
  }

  async getUserCovenants(userId: string): Promise<PeerCovenant[]> {
    if (!db) return [];
    return await db.select().from(peerCovenants)
      .where(or(eq(peerCovenants.initiatorId, userId), eq(peerCovenants.counterpartyId, userId)))
      .orderBy(desc(peerCovenants.createdAt));
  }

  async getRivalDivisionsByWeek(weekKey: string): Promise<RivalDivision[]> {
    if (!db) return [];
    return await db.select().from(rivalDivisions)
      .where(eq(rivalDivisions.weekKey, weekKey))
      .orderBy(asc(rivalDivisions.podNumber));
  }

  async createRivalDivision(division: InsertRivalDivision): Promise<RivalDivision> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(rivalDivisions).values(division).returning();
    return created;
  }

  async updateRivalDivision(id: string, updates: Partial<RivalDivision>): Promise<RivalDivision> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(rivalDivisions).set(updates).where(eq(rivalDivisions.id, id)).returning();
    if (!updated) throw new Error("Division not found");
    return updated;
  }

  async getRivalDivisionMembers(divisionId: string): Promise<RivalDivisionMember[]> {
    if (!db) return [];
    return await db.select().from(rivalDivisionMembers)
      .where(eq(rivalDivisionMembers.divisionId, divisionId));
  }

  async getUserDivisionMembership(userId: string, weekKey: string): Promise<{ division: RivalDivision; member: RivalDivisionMember } | undefined> {
    if (!db) return undefined;
    const rows = await db.select({
      division: rivalDivisions,
      member: rivalDivisionMembers,
    })
      .from(rivalDivisionMembers)
      .innerJoin(rivalDivisions, eq(rivalDivisionMembers.divisionId, rivalDivisions.id))
      .where(and(eq(rivalDivisionMembers.userId, userId), eq(rivalDivisions.weekKey, weekKey)));
    return rows[0];
  }

  async addRivalDivisionMember(member: InsertRivalDivisionMember): Promise<RivalDivisionMember> {
    if (!db) throw new Error("Database not connected");
    const [created] = await db.insert(rivalDivisionMembers).values(member).returning();
    return created;
  }

  async updateRivalDivisionMember(id: string, updates: Partial<RivalDivisionMember>): Promise<RivalDivisionMember> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(rivalDivisionMembers).set(updates).where(eq(rivalDivisionMembers.id, id)).returning();
    if (!updated) throw new Error("Division member not found");
    return updated;
  }

  async getUnsettledPastDivisions(currentWeekKey: string): Promise<RivalDivision[]> {
    if (!db) return [];
    return await db.select().from(rivalDivisions)
      .where(and(eq(rivalDivisions.settled, false), ne(rivalDivisions.weekKey, currentWeekKey)));
  }

  async getUnseenDivisionOutcome(userId: string): Promise<(RivalDivisionMember & { divisionTier: string; weekKey: string }) | undefined> {
    if (!db) return undefined;
    const rows = await db.select({
      member: rivalDivisionMembers,
      division: rivalDivisions,
    })
      .from(rivalDivisionMembers)
      .innerJoin(rivalDivisions, eq(rivalDivisionMembers.divisionId, rivalDivisions.id))
      .where(and(
        eq(rivalDivisionMembers.userId, userId),
        ne(rivalDivisionMembers.outcome, "pending"),
        eq(rivalDivisionMembers.resultSeen, false)
      ))
      .orderBy(desc(rivalDivisionMembers.updatedAt))
      .limit(1);
    if (!rows[0]) return undefined;
    return {
      ...rows[0].member,
      divisionTier: rows[0].division.tier,
      weekKey: rows[0].division.weekKey,
    };
  }

  async markDivisionOutcomeSeen(memberId: string): Promise<void> {
    if (!db) return;
    await db.update(rivalDivisionMembers)
      .set({ resultSeen: true })
      .where(eq(rivalDivisionMembers.id, memberId));
  }

  // ─── User Feedback, Bug Reports & Feature Requests (DatabaseStorage) ───
  async createFeedback(item: InsertFeedbackItem): Promise<FeedbackItem> {
    if (!db) throw new Error("Database not initialized");
    const [created] = await db.insert(feedback).values(item).returning();
    return created;
  }

  async countUserFeedbackSince(userId: string, since: Date): Promise<number> {
    if (!db) return 0;
    const rows = await db
      .select({ id: feedback.id })
      .from(feedback)
      .where(and(eq(feedback.userId, userId), gte(feedback.createdAt, since)));
    return rows.length;
  }

  async getUserFeedback(userId: string): Promise<FeedbackItem[]> {
    if (!db) return [];
    return await db
      .select()
      .from(feedback)
      .where(eq(feedback.userId, userId))
      .orderBy(desc(feedback.createdAt));
  }

  async getPublicFeatureRequests(
    userId: string,
    options?: { status?: string; sort?: "top" | "new" }
  ): Promise<Array<FeedbackItem & { hasVoted: boolean }>> {
    if (!db) return [];
    const conditions = [ne(feedback.type, "bug")];
    if (options?.status) conditions.push(eq(feedback.status, options.status));

    const items = await db
      .select()
      .from(feedback)
      .where(and(...conditions))
      .orderBy(
        options?.sort === "new" ? desc(feedback.createdAt) : desc(feedback.upvoteCount),
        desc(feedback.createdAt)
      )
      .limit(50);

    if (items.length === 0) return [];
    const itemIds = items.map((i) => i.id);
    const votes = await db
      .select({ feedbackId: feedbackUpvotes.feedbackId })
      .from(feedbackUpvotes)
      .where(and(eq(feedbackUpvotes.userId, userId), inArray(feedbackUpvotes.feedbackId, itemIds)));

    const votedSet = new Set(votes.map((v) => v.feedbackId));
    return items.map((item) => ({ ...item, hasVoted: votedSet.has(item.id) }));
  }

  async toggleFeedbackUpvote(feedbackId: string, userId: string): Promise<{ voted: boolean; upvoteCount: number }> {
    if (!db) throw new Error("Database not initialized");
    const [existing] = await db.select().from(feedback).where(eq(feedback.id, feedbackId));
    if (!existing) throw new Error("Feedback item not found");

    const [existingVote] = await db
      .select()
      .from(feedbackUpvotes)
      .where(and(eq(feedbackUpvotes.feedbackId, feedbackId), eq(feedbackUpvotes.userId, userId)));

    let voted: boolean;
    let upvoteCount = existing.upvoteCount;
    if (existingVote) {
      await db.delete(feedbackUpvotes).where(eq(feedbackUpvotes.id, existingVote.id));
      upvoteCount = Math.max(0, upvoteCount - 1);
      voted = false;
    } else {
      await db.insert(feedbackUpvotes).values({ feedbackId, userId });
      upvoteCount += 1;
      voted = true;
    }

    await db
      .update(feedback)
      .set({ upvoteCount, updatedAt: new Date() })
      .where(eq(feedback.id, feedbackId));

    return { voted, upvoteCount };
  }

  async getAllFeedbackAdmin(filters?: { type?: string; status?: string }): Promise<FeedbackItem[]> {
    if (!db) return [];
    const conditions = [];
    if (filters?.type) conditions.push(eq(feedback.type, filters.type));
    if (filters?.status) conditions.push(eq(feedback.status, filters.status));

    const query = db.select().from(feedback);
    return conditions.length > 0
      ? await query.where(and(...conditions)).orderBy(desc(feedback.createdAt))
      : await query.orderBy(desc(feedback.createdAt));
  }

  async updateFeedbackAdmin(
    id: string,
    updates: { status?: string; adminNotes?: string | null }
  ): Promise<FeedbackItem> {
    if (!db) throw new Error("Database not initialized");
    const [updated] = await db
      .update(feedback)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(feedback.id, id))
      .returning();
    if (!updated) throw new Error("Feedback item not found");
    return updated;
  }

  // ─── Master Admin Config, AI Usage Logs & Audit Logs (DatabaseStorage) ───
  async getSystemConfig(): Promise<GlobalSystemConfigValue> {
    if (!db) return structuredClone(DEFAULT_SYSTEM_CONFIG);
    const [row] = await db.select().from(systemConfig).where(eq(systemConfig.key, "global_controls"));
    if (!row?.value) return structuredClone(DEFAULT_SYSTEM_CONFIG);
    return {
      ...DEFAULT_SYSTEM_CONFIG,
      ...row.value,
      featureFlags: { ...DEFAULT_SYSTEM_CONFIG.featureFlags, ...(row.value.featureFlags || {}) },
      multipliers: { ...DEFAULT_SYSTEM_CONFIG.multipliers, ...(row.value.multipliers || {}) },
      limits: { ...DEFAULT_SYSTEM_CONFIG.limits, ...(row.value.limits || {}) },
    };
  }

  async updateSystemConfig(patch: Partial<GlobalSystemConfigValue>): Promise<GlobalSystemConfigValue> {
    const current = await this.getSystemConfig();
    const merged: GlobalSystemConfigValue = {
      ...current,
      ...patch,
      featureFlags: { ...current.featureFlags, ...(patch.featureFlags || {}) },
      multipliers: { ...current.multipliers, ...(patch.multipliers || {}) },
      limits: { ...current.limits, ...(patch.limits || {}) },
    };
    if (db) {
      await db
        .insert(systemConfig)
        .values({ key: "global_controls", value: merged, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: systemConfig.key,
          set: { value: merged, updatedAt: new Date() },
        });
    }
    return merged;
  }

  async logAiUsage(entry: InsertAiUsageLog): Promise<void> {
    if (!db) return;
    try {
      await db.insert(aiUsageLogs).values(entry);
    } catch (e) {
      console.error("[AI USAGE] Log insert failed:", e);
    }
  }

  async getAiUsageLogsSince(since: Date): Promise<AiUsageLog[]> {
    if (!db) return [];
    return await db.select().from(aiUsageLogs).where(gte(aiUsageLogs.createdAt, since)).orderBy(desc(aiUsageLogs.createdAt));
  }

  async createAdminAuditLog(entry: InsertAdminAuditLog): Promise<AdminAuditLog> {
    if (!db) {
      return {
        id: randomUUID(),
        action: entry.action,
        targetUserId: entry.targetUserId ?? null,
        beforeState: entry.beforeState ?? null,
        afterState: entry.afterState ?? null,
        note: entry.note ?? null,
        createdAt: new Date(),
      };
    }
    const [created] = await db.insert(adminAuditLogs).values(entry).returning();
    return created;
  }

  async getAdminAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
    if (!db) return [];
    return await db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(limit);
  }

  async createSystemAnomaly(entry: InsertSystemAnomaly): Promise<SystemAnomaly> {
    if (!db) {
      return {
        id: randomUUID(),
        userId: entry.userId ?? null,
        userHandle: entry.userHandle ?? null,
        anomalyType: entry.anomalyType,
        severity: entry.severity ?? "WARNING",
        screen: entry.screen ?? null,
        message: entry.message,
        details: entry.details ?? null,
        createdAt: new Date(),
      };
    }
    const [created] = await db.insert(systemAnomalies).values(entry).returning();
    return created;
  }

  async getSystemAnomalies(limit = 100): Promise<SystemAnomaly[]> {
    if (!db) return [];
    return await db.select().from(systemAnomalies).orderBy(desc(systemAnomalies.createdAt)).limit(limit);
  }

  async recordUserDailyTime(userId: string, date: string, increments: { activeSeconds?: number; focusSeconds?: number; workoutSeconds?: number; screenSeconds?: Record<string, number> } | number, isPreAuth = false): Promise<void> {
    if (!db) return;
    const activeInc = typeof increments === "number" ? increments : (increments.activeSeconds ?? 0);
    const focusInc = typeof increments === "number" ? 0 : (increments.focusSeconds ?? 0);
    const workoutInc = typeof increments === "number" ? 0 : (increments.workoutSeconds ?? 0);
    const screenInc = typeof increments === "number" ? {} : (increments.screenSeconds ?? {});

    const screenKeys = Object.keys(screenInc);
    let mergedScreens: Record<string, number> | undefined;
    if (screenKeys.length > 0) {
      const existing = await this.getUserDailyTime(userId, date);
      mergedScreens = { ...(existing?.screenSeconds || {}) };
      for (const [scr, secs] of Object.entries(screenInc)) {
        if (secs > 0) mergedScreens[scr] = (mergedScreens[scr] || 0) + secs;
      }
    }

    await db.insert(userDailyTime).values({
      userId,
      isPreAuth,
      date,
      activeSeconds: activeInc,
      focusSeconds: focusInc,
      workoutSeconds: workoutInc,
      screenSeconds: mergedScreens || {},
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: [userDailyTime.userId, userDailyTime.date],
      set: {
        activeSeconds: sql`${userDailyTime.activeSeconds} + ${activeInc}`,
        focusSeconds: sql`${userDailyTime.focusSeconds} + ${focusInc}`,
        workoutSeconds: sql`${userDailyTime.workoutSeconds} + ${workoutInc}`,
        ...(mergedScreens ? { screenSeconds: mergedScreens } : {}),
        isPreAuth: isPreAuth ? userDailyTime.isPreAuth : false,
        updatedAt: new Date(),
      },
    });
  }

  async claimPreAuthTime(anonDeviceId: string, targetUserId: string): Promise<number> {
    if (!db || !anonDeviceId || !targetUserId || anonDeviceId === targetUserId) return 0;
    const preAuthRows = await db.select().from(userDailyTime).where(eq(userDailyTime.userId, anonDeviceId));
    if (preAuthRows.length === 0) return 0;

    let totalClaimed = 0;
    for (const row of preAuthRows) {
      totalClaimed += row.activeSeconds;
      await this.recordUserDailyTime(targetUserId, row.date, {
        activeSeconds: row.activeSeconds,
        focusSeconds: row.focusSeconds,
        workoutSeconds: row.workoutSeconds,
        screenSeconds: row.screenSeconds || {},
      }, false);
    }

    await db.delete(userDailyTime).where(eq(userDailyTime.userId, anonDeviceId));
    return totalClaimed;
  }

  async getUserDailyTime(userId: string, date: string): Promise<UserDailyTime | null> {
    if (!db) return null;
    const [row] = await db.select().from(userDailyTime).where(and(eq(userDailyTime.userId, userId), eq(userDailyTime.date, date))).limit(1);
    return row ?? null;
  }

  async getAllUserDailyTimeForDate(date: string): Promise<UserDailyTime[]> {
    if (!db) return [];
    return await db.select().from(userDailyTime).where(eq(userDailyTime.date, date));
  }

  async getAllUserDailyTime(): Promise<UserDailyTime[]> {
    if (!db) return [];
    return await db.select().from(userDailyTime);
  }

  async getUserDailyTimeHistory(userId: string, limit = 30): Promise<UserDailyTime[]> {
    if (!db) return [];
    return await db.select().from(userDailyTime).where(eq(userDailyTime.userId, userId)).orderBy(desc(userDailyTime.date)).limit(limit);
  }

  async getDailyTimeInvoice(userId: string, date: string): Promise<DailyTimeInvoice | null> {
    if (!db) return null;
    const [row] = await db.select().from(dailyTimeInvoices).where(and(eq(dailyTimeInvoices.userId, userId), eq(dailyTimeInvoices.date, date))).limit(1);
    return row ?? null;
  }

  async upsertDailyTimeInvoice(invoice: InsertDailyTimeInvoice): Promise<DailyTimeInvoice> {
    if (!db) throw new Error("Database not initialized");
    const [row] = await db
      .insert(dailyTimeInvoices)
      .values({
        ...invoice,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [dailyTimeInvoices.userId, dailyTimeInvoices.date],
        set: {
          focusMinutes: invoice.focusMinutes ?? 0,
          workoutMinutes: invoice.workoutMinutes ?? 0,
          breachMinutes: invoice.breachMinutes ?? 0,
          distractionMinutes: invoice.distractionMinutes ?? 0,
          capitalEarned: invoice.capitalEarned ?? 0,
          capitalLost: invoice.capitalLost ?? 0,
          netCapital: invoice.netCapital ?? 0,
          dailyTarget: invoice.dailyTarget ?? 0,
          targetCleared: invoice.targetCleared ?? false,
          multiplierApplied: invoice.multiplierApplied ?? "1.00",
          leisureMinutesEarned: invoice.leisureMinutesEarned ?? 0,
          leisureMinutesSpent: invoice.leisureMinutesSpent ?? 0,
          reclaimedViaSprint: invoice.reclaimedViaSprint ?? false,
          distractionLogs: (invoice.distractionLogs as any) ?? [],
          updatedAt: new Date(),
        },
      })
      .returning();
    return row;
  }

  async getDailyTimeInvoiceHistory(userId: string, limit = 30): Promise<DailyTimeInvoice[]> {
    if (!db) return [];
    return await db
      .select()
      .from(dailyTimeInvoices)
      .where(eq(dailyTimeInvoices.userId, userId))
      .orderBy(desc(dailyTimeInvoices.date))
      .limit(limit);
  }

  async getAllDailyTimeInvoicesAdmin(): Promise<DailyTimeInvoice[]> {
    if (!db) return [];
    return await db.select().from(dailyTimeInvoices);
  }

  async getAllTelemetryEventsSince(since: Date): Promise<TelemetryEvent[]> {
    if (!db) return [];
    return await db.select().from(telemetryEvents).where(gte(telemetryEvents.timestamp, since));
  }

  async getAllTelemetryEventsAll(): Promise<TelemetryEvent[]> {
    if (!db) return [];
    return await db.select().from(telemetryEvents);
  }

  async getAllFocusSessionsAll(): Promise<FocusSession[]> {
    if (!db) return [];
    return await db.select().from(focusSessions);
  }

  async getAllFocusDensitySessionsAll(): Promise<FocusDensitySession[]> {
    if (!db) return [];
    return await db.select().from(focusDensitySessions);
  }

  async getAllWorkoutSessionsAll(): Promise<WorkoutSession[]> {
    if (!db) return [];
    return await db.select().from(workoutSessions);
  }

  async getAllQuestsAll(): Promise<Quest[]> {
    if (!db) return [];
    return await db.select().from(quests);
  }

  async getAllNotificationsAdmin(limit = 200): Promise<Notification[]> {
    if (!db) return [];
    return await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(limit);
  }
}


let _storage: IStorage | null = null;
export const getStorage = (): IStorage => {
  if (!_storage) {
    if (process.env.DATABASE_URL) {
      _storage = new DatabaseStorage();
      console.log("🗄️ Initialized Database Storage");
    } else {
      _storage = new MemStorage();
      console.log("🗄️ Initialized Memory Storage");
    }
  }
  return _storage!;
};
