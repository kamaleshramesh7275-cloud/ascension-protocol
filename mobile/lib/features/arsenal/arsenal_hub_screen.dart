import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/widgets/home_widget_bridge.dart';
import '../../core/widgets/system_command_sheet.dart';
import '../../core/widgets/system_panel.dart';
import '../../models/user_model.dart';
import '../accountability/contracts_arena_screen.dart';
import '../divisions/rival_divisions_screen.dart';
import '../focus/monarch_domain_screen.dart';
import '../feedback/feedback_screen.dart';
import '../guilds/guilds_screen.dart';
import '../journal/journal_screen.dart';
import '../referrals/referral_hub_screen.dart';
import '../roadmap/roadmap_screen.dart';
import '../settings/settings_screen.dart';
import '../shadows/shadow_army_screen.dart';
import '../shop/shop_screen.dart';
import '../shop/shadow_monarch_pack_modal.dart';
import '../stats/stats_screen.dart';
import '../stats/weekly_recap_sheet.dart';
import '../time_economy/time_vault_screen.dart';

/// Unified 5th-Tab Arsenal Hub connecting Stats/License, Shadow Army, Supply Depot Shop,
/// Accountability Arena, 30-Day Roadmap, Knowledge Library, & Settings.
class ArsenalHubScreen extends ConsumerWidget {
  final UserModel user;
  const ArsenalHubScreen({super.key, required this.user});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.watch(appearanceProvider);
    final liveUser = ref.watch(authProvider).value ?? user;

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        title: Text(
          'HUNTER ARSENAL',
          style: TextStyle(
            color: HunterTheme.textPrimary,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.8,
            fontSize: 17,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'System Command Grid',
            icon: Icon(Icons.grid_view_rounded, color: HunterTheme.cyanLight),
            onPressed: () => SystemCommandSheet.show(context, liveUser),
          ),
          InkWell(
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  settings: const RouteSettings(name: 'Shop'),
                  builder: (_) => const ShopScreen(),
                ),
              );
            },
            borderRadius: BorderRadius.circular(18),
            child: Container(
              margin: const EdgeInsets.only(right: 14, top: 8, bottom: 8),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: HunterTheme.gold.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.55)),
              ),
              child: Row(
                children: [
                  Icon(Icons.monetization_on, color: HunterTheme.gold, size: 15),
                  const SizedBox(width: 5),
                  Text(
                    '${liveUser.coins}',
                    style: TextStyle(
                      color: HunterTheme.gold,
                      fontWeight: FontWeight.w900,
                      fontSize: 12.5,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Quick Identity Header (SystemPanel)
          SystemPanel(
            tag: liveUser.inPenaltyZone ? 'PENALTY' : 'HUNTER PROFILE',
            accentColor: liveUser.inPenaltyZone ? HunterTheme.crimson : HunterTheme.cyan,
            child: Row(
              children: [
                RankDiamondBadge(tier: liveUser.tier, size: 46),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        liveUser.name.toUpperCase(),
                        style: TextStyle(
                          color: HunterTheme.textPrimary,
                          fontWeight: FontWeight.w900,
                          fontSize: 15,
                        ),
                      ),
                      Text(
                        'Lv.${liveUser.level} ${(liveUser.evolvedClass ?? liveUser.hunterClass).toUpperCase()} • ${liveUser.unspentStatPoints} Unspent Pts',
                        style: TextStyle(
                          color: HunterTheme.cyanLight,
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Eye-catching, theme-reactive glowing Shadow Monarch Pack banner above Store & Progression
          _ShadowMonarchGlowBanner(
            isPremium: liveUser.isPremium,
            onTap: () {
              if (!liveUser.isPremium) {
                ShadowMonarchPackModal.show(context);
              } else {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'Shop'),
                    builder: (_) => const ShopScreen(),
                  ),
                );
              }
            },
          ),
          const SizedBox(height: 18),

          Text(
            'CORE PAGES',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontWeight: FontWeight.bold,
              fontSize: 11,
              letterSpacing: 1.3,
            ),
          ),
          const SizedBox(height: 10),

          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 1.55,
            children: [
              _bentoPageTile(
                icon: Icons.radar,
                color: HunterTheme.cyan,
                title: 'Attributes',
                subtitle: liveUser.unspentStatPoints > 0
                    ? '+${liveUser.unspentStatPoints} pts ready'
                    : 'Stats & License',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'Stats'),
                    builder: (_) => StatsScreen(user: liveUser),
                  ),
                ),
              ),
              _bentoPageTile(
                icon: Icons.shield_moon_rounded,
                color: HunterTheme.purple,
                title: 'Shadow Army',
                subtitle: '${liveUser.equippedShadows.length}/3 Deployed',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'ShadowArmy'),
                    builder: (_) => const ShadowArmyScreen(),
                  ),
                ),
              ),
              _bentoPageTile(
                icon: Icons.account_balance_wallet_rounded,
                color: HunterTheme.emeraldLight,
                title: 'Time Vault',
                subtitle: 'Invoice & Top 3',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'TimeVault'),
                    builder: (_) => const TimeVaultScreen(),
                  ),
                ),
              ),
              _bentoPageTile(
                icon: Icons.map_rounded,
                color: HunterTheme.gold,
                title: '30-Day Roadmap',
                subtitle: 'Boss & Phases',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    settings: const RouteSettings(name: 'Roadmap'),
                    builder: (_) => const RoadmapScreen(),
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 18),
          Text(
            'COMPETITION, GUILDS & TOOLS',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontWeight: FontWeight.bold,
              fontSize: 11,
              letterSpacing: 1.3,
            ),
          ),
          const SizedBox(height: 10),

          _hubTile(
            context: context,
            icon: Icons.auto_graph_rounded,
            color: HunterTheme.emeraldLight,
            title: 'WEEKLY EVOLUTION DOSSIER',
            subtitle: 'Archetype Classification, Tonnage & Share Card',
            onTap: () => WeeklyRecapSheet.show(context),
          ),

          _hubTile(
            context: context,
            icon: Icons.leaderboard_rounded,
            color: HunterTheme.cyan,
            title: 'RIVAL DIVISIONS (${liveUser.divisionTier.toUpperCase()})',
            subtitle: 'Weekly 10-Hunter Pod • Top 2 Promote, Bottom 2 Demote',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'RivalDivisions'),
                builder: (_) => const RivalDivisionsScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.groups_rounded,
            color: HunterTheme.purple,
            title: 'HUNTER GUILD & RAIDS',
            subtitle: 'Shared Weekly Guild Boss HP • Roster Output & Invites',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'Guilds'),
                builder: (_) => const GuildsScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.dark_mode_rounded,
            color: HunterTheme.purple,
            title: 'MONARCH\'S DOMAIN (4H LOCK)',
            subtitle: 'Weekly 4-Hour Sovereign Sprint + Workout (2x XP up to +600)',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'MonarchDomain'),
                builder: (_) => const MonarchDomainScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.group_add_rounded,
            color: HunterTheme.cyanLight,
            title: 'SQUAD & REFERRAL PASS',
            subtitle: 'Invite Friends (+2 Shields) • 10 Referrals = Premium Hunter Pass',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'ReferralHub'),
                builder: (_) => const ReferralHubScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.gavel_rounded,
            color: HunterTheme.gold,
            title: 'ACCOUNTABILITY ARENA',
            subtitle: 'Weekly Blood Contracts, 1v1 Buddy Covenants & Witness Wall',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'ContractsArena'),
                builder: (_) => const ContractsArenaScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.map_rounded,
            color: HunterTheme.cyanLight,
            title: '30-DAY PROTOCOL ROADMAP',
            subtitle: '4 Sequential Execution Phases & Trajectory Forecast',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'Roadmap'),
                builder: (_) => const RoadmapScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.auto_stories_rounded,
            color: HunterTheme.purple,
            title: 'HUNTER\'S CHRONICLE (JOURNAL)',
            subtitle: 'Private On-Device Journal, Prompts & Markdown Export',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'Journal'),
                builder: (_) => const JournalScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.feedback_outlined,
            color: HunterTheme.cyan,
            title: 'SYSTEM FEEDBACK & BUGS',
            subtitle: 'Report Bugs, Request New Features & Upvote Community Ideas',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                settings: const RouteSettings(name: 'Feedback'),
                builder: (_) => const FeedbackScreen(),
              ),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.settings_outlined,
            color: HunterTheme.textMuted,
            title: 'SETTINGS & SYSTEM PROTOCOLS',
            subtitle: 'Hardcore Penalty Mode, Push Alerts & Account Controls',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const SettingsScreen()),
            ),
          ),
          _hubTile(
            context: context,
            icon: Icons.widgets_outlined,
            color: HunterTheme.gold,
            title: 'PIN HOME-SCREEN QUEST HUD',
            subtitle: '1-Tap Android Widget with Live Quests & Focus Shortcut',
            onTap: () async {
              final ok = await HomeWidgetBridge.requestPinWidget();
              if (!context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  backgroundColor: HunterTheme.surfaceLight,
                  content: Text(
                    ok
                        ? 'System Widget pin prompt dispatched.'
                        : 'Add via Android Home Screen -> Widgets -> Ascension Quest HUD.',
                    style: TextStyle(color: HunterTheme.cyanLight),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _hubTile({
    required BuildContext context,
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    String? badge,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: HunterTheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: color.withValues(alpha: 0.3)),
        ),
        clipBehavior: Clip.antiAlias,
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          leading: Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: color, size: 22),
          ),
          title: Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: TextStyle(
                    color: HunterTheme.textPrimary,
                    fontWeight: FontWeight.w900,
                    fontSize: 13.5,
                  ),
                ),
              ),
              if (badge != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                  decoration: BoxDecoration(
                    color: HunterTheme.gold.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: HunterTheme.gold),
                  ),
                  child: Text(
                    badge,
                    style: TextStyle(
                      color: HunterTheme.gold,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
            ],
          ),
          subtitle: Text(
            subtitle,
            style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
          ),
          trailing: Icon(Icons.chevron_right, color: HunterTheme.textMuted),
          onTap: onTap,
        ),
      ),
    );
  }

  Widget _bentoPageTile({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return Material(
      color: HunterTheme.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: color.withValues(alpha: 0.3)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: color.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(icon, color: color, size: 20),
                  ),
                  Icon(Icons.arrow_forward_ios_rounded, color: HunterTheme.textMuted, size: 13),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: HunterTheme.textPrimary,
                      fontWeight: FontWeight.w800,
                      fontSize: 13.5,
                    ),
                  ),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: HunterTheme.textMuted, fontSize: 11),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ShadowMonarchGlowBanner extends StatefulWidget {
  final bool isPremium;
  final VoidCallback onTap;

  const _ShadowMonarchGlowBanner({
    required this.isPremium,
    required this.onTap,
  });

  @override
  State<_ShadowMonarchGlowBanner> createState() => _ShadowMonarchGlowBannerState();
}

class _ShadowMonarchGlowBannerState extends State<_ShadowMonarchGlowBanner>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final primaryGlow = widget.isPremium ? HunterTheme.emeraldLight : HunterTheme.gold;
    final secondaryGlow = HunterTheme.cyan;

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final t = Curves.easeInOut.transform(_controller.value);
        final outerAlpha = 0.24 + (0.28 * t);
        final blur = 14.0 + (12.0 * t);

        return Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                primaryGlow.withValues(alpha: 0.22),
                HunterTheme.surface,
                secondaryGlow.withValues(alpha: 0.16),
              ],
            ),
            border: Border.all(
              color: primaryGlow.withValues(alpha: 0.65 + (0.3 * t)),
              width: 1.5,
            ),
            boxShadow: [
              BoxShadow(
                color: primaryGlow.withValues(alpha: outerAlpha),
                blurRadius: blur,
                spreadRadius: 1.5 * t,
              ),
              BoxShadow(
                color: secondaryGlow.withValues(alpha: outerAlpha * 0.65),
                blurRadius: blur * 0.8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: child,
        );
      },
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: widget.onTap,
          borderRadius: BorderRadius.circular(18),
          child: Padding(
            padding: const EdgeInsets.all(15),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: [
                        primaryGlow.withValues(alpha: 0.35),
                        secondaryGlow.withValues(alpha: 0.2),
                      ],
                    ),
                    border: Border.all(color: primaryGlow, width: 1.4),
                  ),
                  child: Icon(
                    widget.isPremium ? Icons.workspace_premium_rounded : Icons.lock_rounded,
                    color: primaryGlow,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 13),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              'SHADOW MONARCH PACK',
                              style: TextStyle(
                                color: primaryGlow,
                                fontWeight: FontWeight.w900,
                                fontSize: 13.5,
                                letterSpacing: 1.1,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: primaryGlow,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              widget.isPremium ? 'UNLOCKED' : 'Rs. 100',
                              style: const TextStyle(
                                color: Colors.black,
                                fontWeight: FontWeight.w900,
                                fontSize: 10.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        widget.isPremium
                            ? 'Active Forever • 8 Monarch Themes, Time Vault & Pro Focus Audio'
                            : 'Full Life Control, Sovereign Time Vault, 8 Themes & Focus Audio — Tap to Unlock',
                        style: TextStyle(
                          color: HunterTheme.textPrimary.withValues(alpha: 0.9),
                          fontSize: 11.5,
                          height: 1.3,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 6),
                Icon(Icons.chevron_right_rounded, color: primaryGlow, size: 22),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
