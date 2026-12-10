import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/api/api_client.dart';
import '../../core/api/api_endpoints.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/widgets/arise_ui_components.dart';
import 'story_share_card_sheet.dart';

class ReferralHubScreen extends ConsumerStatefulWidget {
  const ReferralHubScreen({super.key});

  @override
  ConsumerState<ReferralHubScreen> createState() => _ReferralHubScreenState();
}

class _ReferralHubScreenState extends ConsumerState<ReferralHubScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _data = const {};

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  Future<void> _loadStats() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.get(ApiEndpoints.referralStats);
      if (!mounted) return;
      setState(() {
        _data = Map<String, dynamic>.from(res.data as Map);
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Could not load referral stats. Pull to retry.';
        _loading = false;
      });
    }
  }

  Future<void> _sendWhatsAppInvite(String code) async {
    try {
      final dio = await ApiClient.getInstance();
      await dio.post(
        ApiEndpoints.referralTrackShare,
        data: {'channel': 'whatsapp'},
      );
    } catch (_) {}
    final text = Uri.encodeComponent(
      'I started the Solo Leveling 7-Day Awakening on Ascension Protocol! Join as my Raid Partner with code $code to get +2 Mana Shields & +100 Bonus XP: https://ascensions.in/join/$code',
    );
    await launchUrl(
      Uri.parse('https://wa.me/?text=$text'),
      mode: LaunchMode.externalApplication,
    );
    _loadStats();
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).value;
    final code = _data['referralCode']?.toString() ?? 'ASCEND';
    final inviteUrl = _data['inviteUrl']?.toString() ?? 'https://ascensions.in/join/$code';
    final totalRefs = (_data['totalReferrals'] as num?)?.toInt() ?? 0;
    final shareStats = _data['shareStats'] is Map
        ? Map<String, dynamic>.from(_data['shareStats'] as Map)
        : const <String, dynamic>{};
    final tiers = (_data['tiers'] is List)
        ? (_data['tiers'] as List).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
        : const <Map<String, dynamic>>[];
    final latestClaim = _data['latestStoryClaim'] is Map
        ? Map<String, dynamic>.from(_data['latestStoryClaim'] as Map)
        : null;

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        title: Text(
          'SQUAD & REFERRAL PASS',
          style: HunterTheme.monarchWordmarkStyle(fontSize: 16, letterSpacing: 1.5),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _loadStats,
        color: HunterTheme.cyan,
        child: _loading
            ? Center(child: CircularProgressIndicator(color: HunterTheme.cyan))
            : _error != null
                ? ListView(
                    padding: const EdgeInsets.all(24),
                    children: [
                      Text(_error!, style: TextStyle(color: HunterTheme.crimson)),
                    ],
                  )
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Hero Progress toward 10 Referrals = Premium Hunter Pass
                      Container(
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          color: const Color(0xFF08101C),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.6)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'PREMIUM HUNTER PASS PROGRESS',
                              style: TextStyle(
                                color: HunterTheme.cyanLight,
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.4,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '$totalRefs / 10 Verified Referrals',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                if (totalRefs >= 10)
                                  Text(
                                    'UNLOCKED',
                                    style: TextStyle(
                                      color: HunterTheme.emeraldLight,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(999),
                              child: LinearProgressIndicator(
                                value: (totalRefs / 10.0).clamp(0.0, 1.0),
                                minHeight: 8,
                                backgroundColor: HunterTheme.surfaceLight,
                                valueColor: AlwaysStoppedAnimation<Color>(HunterTheme.cyan),
                              ),
                            ),
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                              decoration: BoxDecoration(
                                color: HunterTheme.surface,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: HunterTheme.cardBorder),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      inviteUrl,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: HunterTheme.cyanLight,
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                  IconButton(
                                    icon: const Icon(Icons.copy, size: 18, color: Colors.white),
                                    onPressed: () {
                                      Clipboard.setData(ClipboardData(text: inviteUrl));
                                      ScaffoldMessenger.of(context).showSnackBar(
                                        const SnackBar(content: Text('Invite link copied!')),
                                      );
                                    },
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                            HunterPillButton(
                              label: 'Invite Raid Partner on WhatsApp',
                              isCyanGradient: true,
                              height: 48,
                              onPressed: () => _sendWhatsAppInvite(code),
                            ),
                            const SizedBox(height: 10),
                            HunterPillButton(
                              label: 'Create & Download Story Card',
                              height: 48,
                              onPressed: () {
                                StoryShareCardSheet.show(
                                  context,
                                  hunterName: user?.name ?? 'Hunter',
                                  level: user?.level ?? 1,
                                  tier: user?.tier ?? 'D',
                                  streak: user?.streak ?? 1,
                                  headline: 'SUNG JIN-WOO RAID INVITE',
                                  metricLabel: 'REFERRAL CODE: $code',
                                  metricValue: '+2 MANA SHIELDS',
                                  referralCode: code,
                                  cardType: 'invite',
                                ).then((_) => _loadStats());
                              },
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),

                      // Share & Invite Analytics (Tracked in Supabase)
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: HunterTheme.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: HunterTheme.cardBorder),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'SHARE & INVITE ANALYTICS',
                              style: TextStyle(
                                color: HunterTheme.cyanLight,
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.3,
                              ),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceAround,
                              children: [
                                _StatMetric('SHARES', '${shareStats['totalShares'] ?? 0}'),
                                _StatMetric('LINK OPENS', '${shareStats['inviteLinkOpens'] ?? 0}'),
                                _StatMetric('DOWNLOADS', '${shareStats['cardDownloads'] ?? 0}'),
                                _StatMetric('VERIFIED', '$totalRefs'),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),

                      // Active 24h IG Story Verification Status (only shown if claim exists!)
                      if (latestClaim != null) ...[
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: HunterTheme.surface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: latestClaim['status'] == 'approved'
                                  ? HunterTheme.emerald
                                  : HunterTheme.gold,
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                latestClaim['status'] == 'approved'
                                    ? Icons.verified_rounded
                                    : Icons.hourglass_bottom_rounded,
                                color: latestClaim['status'] == 'approved'
                                    ? HunterTheme.emeraldLight
                                    : HunterTheme.gold,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  latestClaim['status'] == 'approved'
                                      ? 'IG Story Verified! +500 XP, +3 Shields, +200 Coins & Premium credit granted.'
                                      : 'IG Story 24h Verification Pending (verifies after ${latestClaim['verifyAfter']?.toString().substring(0, 16) ?? ''}).',
                                  style: const TextStyle(color: Colors.white, fontSize: 12.5),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                      ],

                      // Milestone Ladder
                      Text(
                        'MILESTONE LADDER',
                        style: TextStyle(
                          color: HunterTheme.textMuted,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1.3,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ...tiers.map((t) {
                        final achieved = t['achieved'] == true;
                        return Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: HunterTheme.surface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: achieved ? HunterTheme.emerald : HunterTheme.cardBorder,
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                achieved ? Icons.check_circle : Icons.lock_outline,
                                color: achieved ? HunterTheme.emeraldLight : HunterTheme.textMuted,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${t['threshold']} Referrals',
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    Text(
                                      t['reward']?.toString() ?? '',
                                      style: TextStyle(
                                        color: achieved
                                            ? HunterTheme.emeraldLight
                                            : HunterTheme.textMuted,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      }),
                    ],
                  ),
      ),
    );
  }
}

class _StatMetric extends StatelessWidget {
  final String label;
  final String value;
  const _StatMetric(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          value,
          style: TextStyle(
            color: HunterTheme.cyanLight,
            fontSize: 20,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: TextStyle(
            color: HunterTheme.textMuted,
            fontSize: 10,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    );
  }
}
