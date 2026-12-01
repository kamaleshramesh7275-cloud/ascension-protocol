import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/services/razorpay_service.dart';
import '../../core/theme/hunter_theme.dart';
import '../../models/user_model.dart';

/// Emotional, full-value Shadow Monarch Pack (₹100) popup.
/// Shows personalized hourly value, yearly scroll loss, everything included,
/// and triggers Live Razorpay Checkout.
class ShadowMonarchPackModal extends ConsumerStatefulWidget {
  final VoidCallback? onUnlocked;
  const ShadowMonarchPackModal({super.key, this.onUnlocked});

  static Future<bool> show(BuildContext context, {VoidCallback? onUnlocked}) async {
    final res = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ShadowMonarchPackModal(onUnlocked: onUnlocked),
    );
    return res == true;
  }

  @override
  ConsumerState<ShadowMonarchPackModal> createState() => _ShadowMonarchPackModalState();
}

class _ShadowMonarchPackModalState extends ConsumerState<ShadowMonarchPackModal> {
  final RazorpayService _razorpayService = RazorpayService();
  bool _isPaying = false;

  @override
  void dispose() {
    _razorpayService.dispose();
    super.dispose();
  }

  Future<void> _buyNow(UserModel? user) async {
    if (_isPaying) return;
    HapticFeedback.mediumImpact();
    setState(() => _isPaying = true);

    await _razorpayService.startMonarchCheckout(
      user: user,
      onSuccess: (paymentId) async {
        if (!mounted) return;
        setState(() => _isPaying = false);
        final current = ref.read(authProvider).value;
        if (current != null) {
          ref.read(authProvider.notifier).updateUser(current.copyWith(isPremium: true));
        }
        await ref.read(authProvider.notifier).checkSession();
        if (!mounted) return;
        await ref.read(timeEconomyProvider.notifier).refresh();
        if (!mounted) return;
        widget.onUnlocked?.call();
        Navigator.of(context).pop(true);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(
              'Shadow Monarch Pack unlocked forever! ($paymentId)',
              style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.bold),
            ),
          ),
        );
      },
      onError: (msg) {
        if (!mounted) return;
        setState(() => _isPaying = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: HunterTheme.surface,
            content: Text(msg, style: TextStyle(color: HunterTheme.crimson)),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).value;
    final summary = ref.watch(timeEconomyProvider).valueOrNull ?? const TimeEconomySummary();
    final cfg = summary.config;
    final annualLoss = cfg.hourlyRate * 2 * 365;

    return Container(
      constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.92),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.65), width: 1.5),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const SizedBox(height: 10),
          Container(
            width: 44,
            height: 4,
            decoration: BoxDecoration(
              color: HunterTheme.textMuted.withValues(alpha: 0.4),
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: HunterTheme.gold.withValues(alpha: 0.14),
                          border: Border.all(color: HunterTheme.gold),
                        ),
                        child: Icon(Icons.workspace_premium_rounded, color: HunterTheme.gold, size: 26),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'SHADOW MONARCH PACK',
                              style: TextStyle(
                                color: HunterTheme.gold,
                                fontWeight: FontWeight.w900,
                                fontSize: 16,
                                letterSpacing: 1.6,
                              ),
                            ),
                            Text(
                              'LIFETIME ACCESS • ONE-TIME ₹100',
                              style: TextStyle(
                                color: HunterTheme.cyanLight,
                                fontWeight: FontWeight.bold,
                                fontSize: 11,
                                letterSpacing: 1.1,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        icon: Icon(Icons.close, color: HunterTheme.textMuted),
                        onPressed: () => Navigator.of(context).pop(false),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'STOP LETTING ANOTHER YEAR SLIP AWAY.',
                    style: TextStyle(
                      color: HunterTheme.textPrimary,
                      fontWeight: FontWeight.w900,
                      fontSize: 18,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Take full control of your time, beat phone addiction, and build an uncompromising daily system to achieve the goal you promised yourself.',
                    style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5, height: 1.45),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: HunterTheme.abyss,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: HunterTheme.crimson.withValues(alpha: 0.45)),
                    ),
                    child: Text(
                      'Your time is worth ${cfg.formatMoney(cfg.hourlyRate)}/hr. Wasting 2h/day scrolling burns ${cfg.formatMoney(annualLoss)}/year. Lock in full life control forever for just ₹100.',
                      style: TextStyle(
                        color: HunterTheme.textPrimary,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        height: 1.4,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'EVERYTHING YOU UNLOCK FOREVER:',
                    style: TextStyle(
                      color: HunterTheme.gold,
                      fontWeight: FontWeight.w900,
                      fontSize: 11,
                      letterSpacing: 1.2,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _featureRow(
                    Icons.timer_rounded,
                    'Sovereign Time Engine Pro',
                    '9 PM Wasted Life Invoice, 1-tap Emergency Sprints, Guilt-Free Leisure Vault, Memento Mori 4,160-Week Grid & 1-Year Fork.',
                    'Value: Rs. 499',
                  ),
                  _featureRow(
                    Icons.headphones_rounded,
                    'Focus Sanctum Pro Tools',
                    'Built-in Focus Ambient Audio Loop + Flow Presets (25/5 Pomodoro, 50/10 Deep Work, 90m Ultradian).',
                    'Value: Rs. 299',
                  ),
                  _featureRow(
                    Icons.checklist_rounded,
                    'Top 3 Priorities & Brain-Dump Queue',
                    'Lock your 3 daily non-negotiables & turn messy thoughts into 1-tap timed Focus sessions.',
                    'Value: Rs. 299',
                  ),
                  _featureRow(
                    Icons.self_improvement_rounded,
                    '60s "Beat the Urge" Reset + 4 Playbooks',
                    'Instant dopamine urge-surfing timer + practical guides for Deep Work, Phone Detox, Exams & Anti-Burnout.',
                    'Value: Rs. 299',
                  ),
                  _featureRow(
                    Icons.bar_chart_rounded,
                    '30-Day Capital Scorecard & Share Card',
                    'Track Capital Minted vs. Burned, Asset Ratio %, and share your discipline milestones.',
                    'Value: Rs. 199',
                  ),
                  _featureRow(
                    Icons.palette_rounded,
                    '8 Exclusive Monarch Themes Forever',
                    'Shadow Monarch, Solar Sovereign, Frost Monarch, Cyberpunk Neon, Void Emperor, Bloodmoon Eclipse, Aether Emerald, Phantom Gold.',
                    'Value: Rs. 399',
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: HunterTheme.storeThemes.map((id) {
                      final p = HunterTheme.paletteFor(id);
                      return Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: p.abyss,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: p.cyan.withValues(alpha: 0.6)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(width: 8, height: 8, decoration: BoxDecoration(color: p.cyan, shape: BoxShape.circle)),
                            const SizedBox(width: 5),
                            Text(p.name, style: TextStyle(color: p.textPrimary, fontSize: 10.5, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    decoration: BoxDecoration(
                      color: HunterTheme.gold.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.55)),
                    ),
                    child: Text(
                      'TOTAL VALUE: Rs. 1,994+  ->  YOURS FOREVER FOR Rs. 100 (95% OFF)',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: HunterTheme.gold,
                        fontWeight: FontWeight.w900,
                        fontSize: 11,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [
                        BoxShadow(
                          color: HunterTheme.gold.withValues(alpha: 0.35),
                          blurRadius: 16,
                          spreadRadius: 1,
                        ),
                      ],
                    ),
                    child: ElevatedButton.icon(
                      onPressed: _isPaying ? null : () => _buyNow(user),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HunterTheme.gold,
                        foregroundColor: Colors.black,
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      icon: _isPaying
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.black),
                            )
                          : const Icon(Icons.lock_open_rounded, size: 20),
                      label: Text(
                        _isPaying ? 'OPENING RAZORPAY...' : 'UNLOCK FULL LIFE CONTROL — Rs. 100',
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5, letterSpacing: 0.8),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Center(
                    child: Text(
                      'Secured by Razorpay • One-time payment • No monthly fees',
                      style: TextStyle(color: HunterTheme.textMuted, fontSize: 11),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _featureRow(IconData icon, String title, String desc, String valueLabel) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: HunterTheme.cyanLight, size: 18),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: TextStyle(
                          color: HunterTheme.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 12.5,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: HunterTheme.cyan.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.35)),
                      ),
                      child: Text(
                        valueLabel,
                        style: TextStyle(
                          color: HunterTheme.cyanLight,
                          fontWeight: FontWeight.bold,
                          fontSize: 9.5,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  desc,
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5, height: 1.35),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
