import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/theme/hunter_theme.dart';

/// 60-Second "Shock Value" Life Capital Audit & Income Calibration Sheet.
class LifeCapitalAuditSheet extends ConsumerStatefulWidget {
  const LifeCapitalAuditSheet({super.key});

  static Future<void> show(BuildContext context) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const LifeCapitalAuditSheet(),
    );
  }

  @override
  ConsumerState<LifeCapitalAuditSheet> createState() => _LifeCapitalAuditSheetState();
}

class _LifeCapitalAuditSheetState extends ConsumerState<LifeCapitalAuditSheet> {
  String _currency = 'INR';
  int _income = 1200000;
  double _dailyHours = 2.0;
  int _birthYear = 2002;
  bool _saving = false;
  bool _showAuditReveal = false;

  @override
  void initState() {
    super.initState();
    final current = ref.read(timeEconomyProvider).valueOrNull?.config;
    if (current != null) {
      _currency = current.currency;
      _income = current.targetAnnualIncome;
      _dailyHours = current.dailyTargetHours;
      if (current.birthDate != null && current.birthDate!.length >= 4) {
        _birthYear = int.tryParse(current.birthDate!.substring(0, 4)) ?? 2002;
      }
    }
  }

  int get _hourlyRate => (_income / 1920).round().clamp(1, 9999999);
  int get _dailyTarget => (_hourlyRate * _dailyHours).round();
  int get _annualScrollLoss => _hourlyRate * 2 * 365; // 2 hrs/day wasted
  int get _age => (DateTime.now().year - _birthYear).clamp(13, 79);
  int get _remainingWeeks => ((80 - _age) * 52).clamp(0, 4160);
  int get _peakYouthWeeks => ((35 - _age) * 52).clamp(0, 1820);
  String get _sym => _currency == 'USD' ? '\$' : '₹';

  Future<void> _saveAndClose() async {
    setState(() => _saving = true);
    HapticFeedback.mediumImpact();
    final ok = await ref.read(timeEconomyProvider.notifier).updateConfig(
          currency: _currency,
          targetAnnualIncome: _income,
          dailyTargetHours: _dailyHours,
          birthDate: '$_birthYear-01-01',
        );
    if (!mounted) return;
    setState(() => _saving = false);
    if (ok) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final presets = _currency == 'INR'
        ? [600000, 1200000, 2400000, 5000000]
        : [50000, 100000, 200000, 500000];

    return Container(
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.4)),
      ),
      padding: EdgeInsets.fromLTRB(
        20,
        18,
        20,
        24 + MediaQuery.of(context).viewInsets.bottom,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: HunterTheme.textMuted.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              _showAuditReveal ? 'YOUR LIFE CAPITAL AUDIT' : 'CALIBRATE YOUR TIME VALUE',
              style: TextStyle(
                color: HunterTheme.gold,
                fontWeight: FontWeight.w900,
                fontSize: 16,
                letterSpacing: 1.5,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              _showAuditReveal
                  ? 'Every hour you waste costs real future wealth.'
                  : 'Set your 3-year target income so every minute in Focus & Workout counts as real money.',
              style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
            ),
            const SizedBox(height: 18),
            if (!_showAuditReveal) ...[
              Row(
                children: ['INR', 'USD'].map((cur) {
                  final active = _currency == cur;
                  return Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(right: cur == 'INR' ? 8 : 0),
                      child: ChoiceChip(
                        label: Center(
                          child: Text(
                            cur == 'INR' ? '₹ INR (Rupees)' : '\$ USD (Dollars)',
                            style: TextStyle(
                              color: active ? Colors.black : HunterTheme.textPrimary,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        selected: active,
                        selectedColor: HunterTheme.gold,
                        backgroundColor: HunterTheme.abyss,
                        onSelected: (_) {
                          setState(() {
                            _currency = cur;
                            _income = cur == 'INR' ? 1200000 : 100000;
                          });
                        },
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 14),
              Text(
                'TARGET ANNUAL INCOME',
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.1,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: presets.map((val) {
                  final selected = _income == val;
                  final label = _currency == 'INR'
                      ? '₹${(val / 100000).toStringAsFixed(0)}L/yr'
                      : '\$${(val / 1000).toStringAsFixed(0)}k/yr';
                  return GestureDetector(
                    onTap: () => setState(() => _income = val),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                      decoration: BoxDecoration(
                        color: selected ? HunterTheme.cyan.withValues(alpha: 0.2) : HunterTheme.abyss,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: selected ? HunterTheme.cyan : HunterTheme.surfaceLight,
                        ),
                      ),
                      child: Text(
                        label,
                        style: TextStyle(
                          color: selected ? HunterTheme.cyanLight : HunterTheme.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              Text(
                'DAILY PROFIT TARGET (${_dailyHours.toStringAsFixed(1)}h / day = $_sym$_dailyTarget/day)',
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.0,
                ),
              ),
              Slider(
                value: _dailyHours,
                min: 1.0,
                max: 6.0,
                divisions: 10,
                activeColor: HunterTheme.gold,
                label: '${_dailyHours.toStringAsFixed(1)} hrs',
                onChanged: (v) => setState(() => _dailyHours = v),
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'BIRTH YEAR (For 4,000-Week Ledger)',
                    style: TextStyle(
                      color: HunterTheme.textMuted,
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    '$_birthYear (Age $_age)',
                    style: TextStyle(
                      color: HunterTheme.cyanLight,
                      fontWeight: FontWeight.bold,
                      fontSize: 13,
                    ),
                  ),
                ],
              ),
              Slider(
                value: _birthYear.toDouble(),
                min: 1970,
                max: 2012,
                divisions: 42,
                activeColor: HunterTheme.cyan,
                onChanged: (v) => setState(() => _birthYear = v.round()),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    HapticFeedback.mediumImpact();
                    setState(() => _showAuditReveal = true);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HunterTheme.cyan,
                    foregroundColor: Colors.black,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text(
                    'CALCULATE MY TIME VALUE',
                    style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1.1),
                  ),
                ),
              ),
            ] else ...[
              _auditMetricCard(
                'YOUR TRUE HOURLY VALUE',
                '$_sym$_hourlyRate / hour',
                '$_sym${(_hourlyRate / 60).toStringAsFixed(2)} per focused minute',
                HunterTheme.gold,
              ),
              const SizedBox(height: 10),
              _auditMetricCard(
                'COST OF 2 HRS/DAY SCROLLING',
                '-$_sym$_annualScrollLoss / year',
                'Burned into social media algorithms if unchecked',
                HunterTheme.crimson,
              ),
              const SizedBox(height: 10),
              _auditMetricCard(
                'REMAINING LIFE CAPITAL',
                '$_remainingWeeks weeks left',
                _peakYouthWeeks > 0
                    ? '$_peakYouthWeeks weeks remaining in peak youth (to age 35)'
                    : 'Every focused week compounds your legacy',
                HunterTheme.cyan,
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  TextButton(
                    onPressed: () => setState(() => _showAuditReveal = false),
                    child: Text('EDIT', style: TextStyle(color: HunterTheme.textMuted)),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _saving ? null : _saveAndClose,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HunterTheme.gold,
                        foregroundColor: Colors.black,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: Text(
                        _saving ? 'ACTIVATING...' : 'LOCK IN MY DAILY TARGET',
                        style: const TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1),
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

  Widget _auditMetricCard(String label, String value, String sub, Color accent) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: HunterTheme.abyss,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: accent.withValues(alpha: 0.5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 10.5,
              fontWeight: FontWeight.bold,
              letterSpacing: 1.1,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              color: accent,
              fontSize: 22,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(height: 2),
          Text(sub, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
        ],
      ),
    );
  }
}
