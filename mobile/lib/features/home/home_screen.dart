import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/quests_provider.dart';
import '../../core/providers/roadmap_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/widgets/daily_checkin_card.dart';
import '../../core/widgets/solo_leveling_fitness_widgets.dart';
import '../../core/widgets/system_panel.dart';
import '../../core/widgets/time_capital_hero_card.dart';
import '../../models/user_model.dart';
import '../debrief/debrief_screen.dart';
import '../referrals/referral_hub_screen.dart';
import '../roadmap/roadmap_screen.dart';
import '../time_economy/time_vault_screen.dart';

/// Dedicated Hunter Command Home Screen (Landing Tab 0).
/// Balances 60-70% clean modern overview with 30-40% Solo Leveling System HUD.
class HomeScreen extends ConsumerWidget {
  final UserModel user;
  final void Function(int tabIndex) onNavigateTab;
  final VoidCallback onOpenSystemCommand;

  const HomeScreen({
    super.key,
    required this.user,
    required this.onNavigateTab,
    required this.onOpenSystemCommand,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.watch(appearanceProvider);
    final liveUser = ref.watch(authProvider).value ?? user;
    final quests = ref.watch(questsProvider);
    final activeWeek = ref.watch(roadmapProvider).roadmap?.activeWeek;
    final remainingQuests = quests.where((q) => !q.completed).length;

    final xpInLevel = liveUser.xp % 100;
    final accent = liveUser.inPenaltyZone ? HunterTheme.crimson : HunterTheme.cyan;
    final completedQuests = quests.where((q) => q.completed).length;
    final totalQuests = quests.length;
    final bossHpPct = activeWeek == null || activeWeek.bossMaxHp <= 0
        ? 100
        : ((activeWeek.bossCurrentHp / activeWeek.bossMaxHp) * 100).round().clamp(0, 100);
    final goalText = (liveUser.currentGoal ?? 'Set your primary 30-day objective').trim();

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        titleSpacing: 16,
        title: Row(
          children: [
            RankDiamondBadge(tier: liveUser.tier, size: 34),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    liveUser.name.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: HunterTheme.textPrimary,
                      fontWeight: FontWeight.w900,
                      fontSize: 15,
                      letterSpacing: 1.1,
                    ),
                  ),
                  Text(
                    'LV.${liveUser.level} ${(liveUser.evolvedClass ?? liveUser.hunterClass).toUpperCase()}',
                    style: TextStyle(
                      color: HunterTheme.cyanLight,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.0,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          Semantics(
            label: 'Open System Command Quick Menu',
            button: true,
            child: IconButton(
              icon: Icon(Icons.grid_view_rounded, color: HunterTheme.cyanLight),
              tooltip: 'System Command Menu',
              onPressed: () {
                HapticFeedback.selectionClick();
                onOpenSystemCommand();
              },
            ),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: HunterTheme.cyan,
        onRefresh: () async {
          await Future.wait([
            ref.read(questsProvider.notifier).loadQuests(),
            ref.read(roadmapProvider.notifier).loadRoadmap(forceRefresh: true),
          ]);
        },
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
          children: [
            // 1. Unified Hero Cockpit Card
            SystemPanel(
              tag: liveUser.inPenaltyZone ? 'PENALTY ZONE' : 'COMMAND COCKPIT',
              accentColor: accent,
              isHero: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _statPill(Icons.local_fire_department_rounded, '${liveUser.streak}d Streak', HunterTheme.gold),
                      _statPill(Icons.shield_rounded, '${liveUser.streakShields} Shields', HunterTheme.cyanLight),
                      _statPill(Icons.monetization_on_rounded, '${liveUser.coins} Coins', HunterTheme.gold),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'LEVEL ${liveUser.level} PROGRESS',
                        style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        '$xpInLevel / 100 XP',
                        style: TextStyle(
                          color: accent,
                          fontSize: 11.5,
                          fontWeight: FontWeight.w900,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(6),
                    child: LinearProgressIndicator(
                      value: xpInLevel / 100.0,
                      minHeight: 7,
                      backgroundColor: HunterTheme.surfaceLight,
                      valueColor: AlwaysStoppedAnimation<Color>(accent),
                    ),
                  ),
                  const SizedBox(height: 14),
                  InkWell(
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(
                        settings: const RouteSettings(name: 'Roadmap'),
                        builder: (_) => const RoadmapScreen(),
                      ),
                    ),
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      decoration: BoxDecoration(
                        color: HunterTheme.abyss.withValues(alpha: 0.55),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: HunterTheme.surfaceLight),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.flag_rounded, color: accent, size: 16),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              goalText,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: HunterTheme.textPrimary,
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          Icon(Icons.chevron_right_rounded, color: HunterTheme.textMuted, size: 18),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // Dual-Core Hero Actions: Complete Fitness + Focus Sanctum
            Row(
              children: [
                Expanded(
                  child: SizedBox(
                    height: 48,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        HapticFeedback.lightImpact();
                        onNavigateTab(2);
                      },
                      icon: const Icon(Icons.fitness_center_rounded, size: 18),
                      label: const Text(
                        'Start Workout',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: const Color(0xFF050B14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(999),
                        ),
                        elevation: 0,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: SizedBox(
                    height: 48,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        HapticFeedback.lightImpact();
                        onNavigateTab(3);
                      },
                      icon: Icon(Icons.timer_outlined, size: 18, color: HunterTheme.cyanLight),
                      label: Text(
                        'Focus Sanctum',
                        style: TextStyle(
                          color: HunterTheme.cyanLight,
                          fontWeight: FontWeight.w700,
                          fontSize: 13.5,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        backgroundColor: HunterTheme.surface,
                        side: BorderSide(color: HunterTheme.cyan.withValues(alpha: 0.55)),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),

            // Pillar 2: Visible 7-Day Awakening Path + Rank Forecast
            SevenDayAwakeningStrip(streak: liveUser.streak, tier: liveUser.tier),
            const SizedBox(height: 14),

            // Pillar 1: Locked Day-2 Gate showing exact return time tomorrow
            if (liveUser.streak <= 1) ...[
              Day2GateCountdownCard(user: liveUser),
              const SizedBox(height: 14),
            ],

            // Engine 2 & 3: Summon Raid Partner -> 10 Referrals = Premium Hunter Pass
            InkWell(
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(
                  settings: const RouteSettings(name: 'ReferralHub'),
                  builder: (_) => const ReferralHubScreen(),
                ),
              ),
              borderRadius: BorderRadius.circular(16),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: HunterTheme.surface,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: HunterTheme.cardBorder),
                ),
                child: Row(
                  children: [
                    Icon(Icons.group_add_rounded, color: HunterTheme.cyanLight, size: 22),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'SUMMON RAID PARTNER',
                            style: TextStyle(
                              color: HunterTheme.cyanLight,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.2,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Invite friends for +2 Mana Shields • 10 referrals = Premium Hunter Pass',
                            style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: HunterTheme.textMuted),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),

            // 7-Day Escalating Daily Check-In Ladder (collapses to 1-line once claimed)
            const DailyCheckInCard(),
            const SizedBox(height: 14),

            // 7 PM Nightly Debrief Rescue CTA (shown from Day 3+ to keep Day 1-2 clutter-free)
            if (!(liveUser.streak < 3 && liveUser.level < 3) && DateTime.now().hour >= 19) ...[
              InkWell(
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'Debrief'),
                    builder: (_) => DebriefScreen(user: liveUser),
                  ),
                ),
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: HunterTheme.purple.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: HunterTheme.purple.withValues(alpha: 0.5)),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.nightlight_round, color: HunterTheme.purple, size: 22),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '2-MIN NIGHTLY DEBRIEF',
                              style: TextStyle(
                                color: HunterTheme.textPrimary,
                                fontWeight: FontWeight.w900,
                                fontSize: 12.5,
                              ),
                            ),
                            Text(
                              'Lock your streak before midnight & earn +50 XP',
                              style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
                            ),
                          ],
                        ),
                      ),
                      Icon(Icons.arrow_forward_ios_rounded, color: HunterTheme.purple, size: 14),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
            ] else if (liveUser.streak <= 3) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: HunterTheme.cyan.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.3)),
                ),
                child: Row(
                  children: [
                    Icon(Icons.bolt_rounded, color: HunterTheme.cyanLight, size: 18),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Day ${liveUser.streak}/3 Ignition: Clear 1 Quest + 5m Focus to reach Day 3 Shield Bonus (+25c & Shield)',
                        style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11.5, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
            ],

            // 2. Time Monetization Summary Card (taps into dedicated Focus or Time Vault)
            TimeCapitalHeroCard(
              onStartFocus: () => onNavigateTab(3),
            ),
            const SizedBox(height: 16),

            // 3. 2-Column Bento Status Strip (Dedicated Pages: Quests & Boss Raid/Roadmap)
            Row(
              children: [
                Expanded(
                  child: _bentoMetricCard(
                    title: 'DAILY QUESTS',
                    value: '$completedQuests/$totalQuests',
                    subtitle: '$remainingQuests remaining today',
                    color: liveUser.inPenaltyZone ? HunterTheme.crimson : HunterTheme.cyan,
                    progress: totalQuests > 0 ? completedQuests / totalQuests : 0.0,
                    icon: Icons.assignment_turned_in_rounded,
                    onTap: () => onNavigateTab(1),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _bentoMetricCard(
                    title: 'WEEKLY BOSS',
                    value: '$bossHpPct%',
                    subtitle: activeWeek?.bossName ?? 'View 30-Day Roadmap',
                    color: HunterTheme.purple,
                    progress: bossHpPct / 100.0,
                    icon: Icons.whatshot_rounded,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(
                        settings: const RouteSettings(name: 'Roadmap'),
                        builder: (_) => const RoadmapScreen(),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // 4. Dedicated Pages Quick-Launch Grid (hidden on Day 1-2 to keep focus)
            if (!(liveUser.streak < 3 && liveUser.level < 3)) ...[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'DEDICATED MODULES',
                  style: TextStyle(
                    color: HunterTheme.textMuted,
                    fontWeight: FontWeight.bold,
                    fontSize: 11,
                    letterSpacing: 1.2,
                  ),
                ),
                TextButton(
                  onPressed: onOpenSystemCommand,
                  child: Text('ALL PAGES >', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11)),
                ),
              ],
            ),
            const SizedBox(height: 6),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 2.15,
              children: [
                _quickTile(
                  context: context,
                  icon: Icons.timer_rounded,
                  color: HunterTheme.cyan,
                  label: 'Focus Sanctum',
                  sub: 'Deep Work Timer',
                  onTap: () => onNavigateTab(3),
                ),
                _quickTile(
                  context: context,
                  icon: Icons.fitness_center_rounded,
                  color: HunterTheme.gold,
                  label: 'Workout',
                  sub: 'Splits & Sets',
                  onTap: () => onNavigateTab(2),
                ),
                _quickTile(
                  context: context,
                  icon: Icons.account_balance_wallet_rounded,
                  color: HunterTheme.emeraldLight,
                  label: 'Time Vault',
                  sub: 'Invoice & Top 3',
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      settings: const RouteSettings(name: 'TimeVault'),
                      builder: (_) => const TimeVaultScreen(),
                    ),
                  ),
                ),
                _quickTile(
                  context: context,
                  icon: Icons.nightlight_round,
                  color: HunterTheme.purple,
                  label: 'Evening Debrief',
                  sub: 'Daily Reflection',
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      settings: const RouteSettings(name: 'Debrief'),
                      builder: (_) => DebriefScreen(user: liveUser),
                    ),
                  ),
                ),
              ],
            ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _bentoMetricCard({
    required String title,
    required String value,
    required String subtitle,
    required Color color,
    required double progress,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return Material(
      color: HunterTheme.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: color.withValues(alpha: 0.32)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      color: HunterTheme.textMuted,
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.0,
                    ),
                  ),
                  Icon(icon, color: color, size: 16),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                value,
                style: TextStyle(
                  color: HunterTheme.textPrimary,
                  fontSize: 24,
                  fontWeight: FontWeight.w900,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 11),
              ),
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: progress.clamp(0.0, 1.0),
                  minHeight: 4,
                  backgroundColor: HunterTheme.surfaceLight,
                  valueColor: AlwaysStoppedAnimation<Color>(color),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _statPill(IconData icon, String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 14),
          const SizedBox(width: 5),
          Text(
            text,
            style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: 11.5),
          ),
        ],
      ),
    );
  }

  Widget _quickTile({
    required BuildContext context,
    required IconData icon,
    required Color color,
    required String label,
    required String sub,
    required VoidCallback onTap,
  }) {
    return Semantics(
      button: true,
      label: '$label - $sub',
      child: Material(
        color: HunterTheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: color.withValues(alpha: 0.3)),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(icon, color: color, size: 19),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: HunterTheme.textPrimary,
                          fontWeight: FontWeight.w800,
                          fontSize: 12.5,
                        ),
                      ),
                      Text(
                        sub,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
