import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/time_economy_provider.dart';
import '../theme/hunter_theme.dart';
import '../../features/time_economy/life_capital_audit_sheet.dart';
import '../../features/time_economy/time_vault_screen.dart';

/// Top Home Screen Hero Card: Daily Profit Target Ring, Compounding Multiplier,
/// Visible System Reasoning, and 1-tap Focus / Time Vault actions.
class TimeCapitalHeroCard extends ConsumerWidget {
  final VoidCallback onStartFocus;
  const TimeCapitalHeroCard({super.key, required this.onStartFocus});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final summary = ref.watch(timeEconomyProvider).valueOrNull ?? const TimeEconomySummary();
    final cfg = summary.config;
    final inv = summary.todayInvoice;

    final target = summary.effectiveDailyTarget > 0 ? summary.effectiveDailyTarget : 1250;
    final net = inv.netCapital;
    final pct = (net / target).clamp(0.0, 1.0);
    final cleared = inv.targetCleared || net >= target;
    final accent = cleared
        ? HunterTheme.gold
        : net < 0
            ? HunterTheme.crimson
            : HunterTheme.cyan;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: accent.withValues(alpha: 0.65), width: 1.4),
        boxShadow: [
          BoxShadow(
            color: accent.withValues(alpha: 0.14),
            blurRadius: 18,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Icon(
                    cleared ? Icons.workspace_premium_rounded : Icons.bolt_rounded,
                    color: accent,
                    size: 18,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    cleared ? 'DAILY PROFIT TARGET CLEARED' : 'TODAY\'S TIME CAPITAL',
                    style: TextStyle(
                      color: accent,
                      fontWeight: FontWeight.w900,
                      fontSize: 11.5,
                      letterSpacing: 1.2,
                    ),
                  ),
                ],
              ),
              GestureDetector(
                onTap: () => LifeCapitalAuditSheet.show(context),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: HunterTheme.abyss,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: HunterTheme.surfaceLight),
                  ),
                  child: Text(
                    '${cfg.symbol}${cfg.hourlyRate}/hr • ${summary.multiplier}x',
                    style: TextStyle(
                      color: HunterTheme.gold,
                      fontWeight: FontWeight.w800,
                      fontSize: 11,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(
                cfg.formatMoney(net),
                style: TextStyle(
                  color: accent,
                  fontSize: 28,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '/ ${cfg.formatMoney(target)} target',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
              ),
              const Spacer(),
              Text(
                '${cfg.profitableDayStreak}d Profit Streak',
                style: TextStyle(
                  color: HunterTheme.gold,
                  fontWeight: FontWeight.bold,
                  fontSize: 11.5,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: LinearProgressIndicator(
              value: pct,
              minHeight: 7,
              backgroundColor: HunterTheme.abyss,
              valueColor: AlwaysStoppedAnimation<Color>(accent),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Text(
                '+${cfg.formatMoney(inv.capitalEarned)} Earned',
                style: TextStyle(
                  color: HunterTheme.emeraldLight,
                  fontWeight: FontWeight.w800,
                  fontSize: 11.5,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              if (inv.capitalLost > 0) ...[
                const SizedBox(width: 10),
                Text(
                  '-${cfg.formatMoney(inv.capitalLost)} Burned',
                  style: TextStyle(
                    color: HunterTheme.crimson,
                    fontWeight: FontWeight.w800,
                    fontSize: 11.5,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
              const Spacer(),
              Text(
                '${inv.focusMinutes}m Focus • ${inv.workoutMinutes}m Workout',
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          // Visible "System Reasoning" badge
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: HunterTheme.abyss,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: HunterTheme.surfaceLight),
            ),
            child: Text(
              summary.systemReasoning.isNotEmpty
                  ? summary.systemReasoning
                  : '${summary.leisureBalanceMinutes}m Sovereign Leisure earned today.',
              style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: onStartFocus,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: accent,
                    foregroundColor: Colors.black,
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(Icons.timer_rounded, size: 16),
                  label: const Text(
                    'MINE CAPITAL',
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11.5),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => TimeVaultScreen(onStartEmergencySprint: onStartFocus),
                      ),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: HunterTheme.gold,
                    side: BorderSide(color: HunterTheme.gold.withValues(alpha: 0.6)),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(Icons.receipt_long_rounded, size: 16),
                  label: Text(
                    'VAULT (${summary.leisureBalanceMinutes}m)',
                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11.5),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
