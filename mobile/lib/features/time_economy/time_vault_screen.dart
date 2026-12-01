import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../shop/shop_screen.dart';
import 'life_capital_audit_sheet.dart';

/// Time Vault Hub: 9 PM Wasted Life Invoice, Sovereign Leisure Timer,
/// Memento Mori 4,000-Week Grid, 1-Year Trajectory Fork, Brain-Dump Queue, & Distraction Tax.
class TimeVaultScreen extends ConsumerStatefulWidget {
  final VoidCallback? onStartEmergencySprint;
  const TimeVaultScreen({super.key, this.onStartEmergencySprint});

  @override
  ConsumerState<TimeVaultScreen> createState() => _TimeVaultScreenState();
}

class _TimeVaultScreenState extends ConsumerState<TimeVaultScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final TextEditingController _brainDumpCtrl = TextEditingController();
  final List<Map<String, dynamic>> _actionQueue = [];

  // Sovereign Leisure Rest Timer state
  Timer? _leisureTimer;
  int _leisureRemainingSeconds = 0;

  // 1-Year Fork slider (extra minutes reclaimed per day)
  double _reclaimMinsPerDay = 60;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _leisureTimer?.cancel();
    _tabController.dispose();
    _brainDumpCtrl.dispose();
    super.dispose();
  }

  Future<void> _startSovereignRest(int minutes, bool isPremium) async {
    if (!isPremium) {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ShopScreen()));
      return;
    }
    final ok = await ref.read(timeEconomyProvider.notifier).spendLeisure(minutes);
    if (!ok) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.surface,
          content: Text('Earn Focus or Workout time first to unlock Leisure!', style: TextStyle(color: HunterTheme.crimson)),
        ),
      );
      return;
    }

    _leisureTimer?.cancel();
    setState(() => _leisureRemainingSeconds = minutes * 60);
    _leisureTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_leisureRemainingSeconds <= 1) {
        t.cancel();
        HapticFeedback.heavyImpact();
        setState(() => _leisureRemainingSeconds = 0);
      } else {
        setState(() => _leisureRemainingSeconds--);
      }
    });
  }

  void _parseBrainDump() {
    final text = _brainDumpCtrl.text.trim();
    if (text.isEmpty) return;
    final parts = text
        .split(RegExp(r'[,;\n]+|\band\b'))
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .take(5)
        .toList();
    setState(() {
      _actionQueue.clear();
      for (final p in parts) {
        final isGym = RegExp(r'\b(gym|workout|run|leg|chest|push|pull|cardio)\b', caseSensitive: false).hasMatch(p);
        _actionQueue.add({
          'title': p,
          'minutes': isGym ? 40 : 25,
          'done': false,
        });
      }
      _brainDumpCtrl.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final summary = ref.watch(timeEconomyProvider).valueOrNull ?? const TimeEconomySummary();
    final isPremium = ref.watch(authProvider).value?.isPremium ?? false;
    final cfg = summary.config;
    final inv = summary.todayInvoice;

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        title: Text(
          'SOVEREIGN TIME VAULT',
          style: TextStyle(
            color: HunterTheme.gold,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.4,
            fontSize: 16,
          ),
        ),
        actions: [
          IconButton(
            icon: Icon(Icons.tune_rounded, color: HunterTheme.cyanLight),
            onPressed: () => LifeCapitalAuditSheet.show(context),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          indicatorColor: HunterTheme.gold,
          labelColor: HunterTheme.gold,
          unselectedLabelColor: HunterTheme.textMuted,
          labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
          tabs: const [
            Tab(text: '9 PM INVOICE'),
            Tab(text: 'LEISURE VAULT'),
            Tab(text: 'MEMENTO MORI'),
            Tab(text: '1-YR FORK & TOOLS'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildInvoiceTab(summary, cfg, inv),
          _buildLeisureTab(summary, isPremium),
          _buildMementoMoriTab(summary, isPremium),
          _buildToolsTab(summary, cfg, isPremium),
        ],
      ),
    );
  }

  Widget _buildInvoiceTab(TimeEconomySummary summary, TimeEconomyConfig cfg, DailyTimeInvoice inv) {
    final isProfit = inv.netCapital >= 0;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: (isProfit ? HunterTheme.emerald : HunterTheme.crimson).withValues(alpha: 0.6),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'DAILY TIME CAPITAL INVOICE',
                    style: TextStyle(
                      color: HunterTheme.textMuted,
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1.2,
                    ),
                  ),
                  Text(
                    inv.date.isEmpty ? 'TODAY' : inv.date,
                    style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
              const Divider(height: 22),
              _invoiceRow('Focus Sanctum (${inv.focusMinutes}m)', '+${cfg.formatMoney((inv.focusMinutes * cfg.perMinuteRate).round())}', HunterTheme.emeraldLight),
              const SizedBox(height: 8),
              _invoiceRow('Physical Training (${inv.workoutMinutes}m)', '+${cfg.formatMoney((inv.workoutMinutes * cfg.perMinuteRate).round())}', HunterTheme.emeraldLight),
              const SizedBox(height: 8),
              _invoiceRow('Breaches & Distractions (${inv.breachMinutes + inv.distractionMinutes}m)', '-${cfg.formatMoney(inv.capitalLost)}', HunterTheme.crimson),
              const Divider(height: 22),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('NET DAILY CAPITAL', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w900, fontSize: 13)),
                  Text(
                    cfg.formatMoney(inv.netCapital),
                    style: TextStyle(
                      color: isProfit ? HunterTheme.gold : HunterTheme.crimson,
                      fontWeight: FontWeight.w900,
                      fontSize: 22,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                isProfit
                    ? 'Status: PROFITABLE DAY (${inv.multiplierApplied}x Multiplier)'
                    : 'Primary Beneficiary: Social Media Algorithms. Reclaim your day before midnight.',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
              ),
              if (summary.saveTheDayNeeded) ...[
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.of(context).pop();
                      widget.onStartEmergencySprint?.call();
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HunterTheme.crimson,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.bolt_rounded),
                    label: Text(
                      'RECLAIM ${cfg.formatMoney(summary.saveTheDayRemainingCapital)}: ${summary.saveTheDaySuggestedMinutes}M EMERGENCY SPRINT',
                      style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 20),
        Text('LOG DISTRACTION TAX (REALITY CHECK)', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.2)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: cfg.distractionApps.map((app) {
            return ActionChip(
              backgroundColor: HunterTheme.surface,
              side: BorderSide(color: HunterTheme.crimson.withValues(alpha: 0.4)),
              label: Text(
                'Scrolled $app (15m)',
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12),
              ),
              onPressed: () async {
                await ref.read(timeEconomyProvider.notifier).recordActivity(
                      distractionMinutes: 15,
                      distractionApp: app,
                    );
                if (!mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    backgroundColor: HunterTheme.surface,
                    content: Text(
                      'Logged 15m $app Tax (-${cfg.formatMoney((15 * cfg.perMinuteRate).round())})',
                      style: TextStyle(color: HunterTheme.crimson, fontWeight: FontWeight.bold),
                    ),
                  ),
                );
              },
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildLeisureTab(TimeEconomySummary summary, bool isPremium) {
    final mins = summary.leisureBalanceMinutes;
    final activeSecs = _leisureRemainingSeconds;
    final mm = (activeSecs ~/ 60).toString().padLeft(2, '0');
    final ss = (activeSecs % 60).toString().padLeft(2, '0');

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: activeSecs > 0 ? HunterTheme.gold.withValues(alpha: 0.12) : HunterTheme.surface,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.55)),
          ),
          child: Column(
            children: [
              Icon(Icons.verified_user_rounded, color: HunterTheme.gold, size: 42),
              const SizedBox(height: 12),
              Text(
                activeSecs > 0 ? 'SOVEREIGN REST ACTIVE' : 'BUY YOUR FREEDOM',
                style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 16, letterSpacing: 1.5),
              ),
              const SizedBox(height: 6),
              Text(
                activeSecs > 0
                    ? '$mm:$ss remaining — This time is paid for in full. Zero guilt.'
                    : '$mins minutes of Guilt-Free Leisure earned today.',
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14),
              ),
              const SizedBox(height: 16),
              if (activeSecs == 0)
                Wrap(
                  spacing: 10,
                  children: [15, 30, 60].map((m) {
                    return ElevatedButton(
                      onPressed: mins >= m || !isPremium ? () => _startSovereignRest(m, isPremium) : null,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HunterTheme.gold,
                        foregroundColor: Colors.black,
                      ),
                      child: Text(isPremium ? 'SPEND ${m}M' : 'UNLOCK (${m}M)'),
                    );
                  }).toList(),
                ),
              if (!isPremium) ...[
                const SizedBox(height: 10),
                Text(
                  'Included in the ₹100 Shadow Monarch Pack',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildMementoMoriTab(TimeEconomySummary summary, bool isPremium) {
    final lived = summary.livedWeeks;
    final remaining = summary.remainingWeeks;
    final total = summary.totalWeeks;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.4)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('MEMENTO MORI — 4,160 WEEKS', style: TextStyle(color: HunterTheme.cyanLight, fontWeight: FontWeight.w900, fontSize: 14, letterSpacing: 1.2)),
              const SizedBox(height: 8),
              Text(
                '$lived weeks lived • $remaining weeks remaining (${summary.peakYouthRemainingWeeks} peak youth weeks left)',
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13),
              ),
              const SizedBox(height: 14),
              // Compact 40-year-pair / 200-dot visual representation (1 dot = ~20 weeks)
              Wrap(
                spacing: 4,
                runSpacing: 4,
                children: List.generate(208, (idx) {
                  final weekMark = idx * 20;
                  final isPast = weekMark < lived;
                  final isCurrent = weekMark <= lived && (weekMark + 20) > lived;
                  return Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: isCurrent
                          ? HunterTheme.cyan
                          : isPast
                              ? HunterTheme.textPrimary.withValues(alpha: 0.7)
                              : HunterTheme.surfaceLight,
                    ),
                  );
                }),
              ),
              const SizedBox(height: 12),
              Text(
                'Each dot = 20 weeks (${((lived / total) * 100).toStringAsFixed(1)}% lived). Make this week count.',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildToolsTab(TimeEconomySummary summary, TimeEconomyConfig cfg, bool isPremium) {
    final yearlyReclaimed = (_reclaimMinsPerDay / 60.0) * cfg.hourlyRate * 365;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        // 1-Year Trajectory Fork
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.purple.withValues(alpha: 0.5)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('1-YEAR TRAJECTORY FORK', style: TextStyle(color: HunterTheme.cyanLight, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 1.2)),
              const SizedBox(height: 6),
              Text(
                'If you convert ${_reclaimMinsPerDay.round()}m/day of scrolling into Focus:',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
              ),
              Slider(
                value: _reclaimMinsPerDay,
                min: 15,
                max: 180,
                divisions: 11,
                activeColor: HunterTheme.gold,
                onChanged: (v) => setState(() => _reclaimMinsPerDay = v),
              ),
              Text(
                '+${cfg.formatMoney(yearlyReclaimed.round())} / year in compounded skill equity',
                style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 18),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        // Quick Brain-Dump -> Timed Execution Queue
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.surfaceLight),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('QUICK BRAIN-DUMP QUEUE', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 1.1)),
                  if (!isPremium)
                    Text('MONARCH PACK', style: TextStyle(color: HunterTheme.gold, fontSize: 10, fontWeight: FontWeight.bold)),
                ],
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _brainDumpCtrl,
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13),
                decoration: InputDecoration(
                  hintText: 'e.g. fix API bug, hit leg day, revise 2 chapters',
                  hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
                  filled: true,
                  fillColor: HunterTheme.abyss,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: isPremium
                      ? _parseBrainDump
                      : () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ShopScreen())),
                  style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: Colors.black),
                  child: Text(isPremium ? 'CONVERT TO TIMED QUEUE' : 'UNLOCK WITH SHADOW MONARCH PACK (₹100)'),
                ),
              ),
              ..._actionQueue.asMap().entries.map((e) {
                final item = e.value;
                return CheckboxListTile(
                  value: item['done'] == true,
                  activeColor: HunterTheme.emerald,
                  title: Text(item['title'].toString(), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
                  subtitle: Text('${item['minutes']}m • +${cfg.formatMoney((item['minutes'] * cfg.perMinuteRate).round())}', style: TextStyle(color: HunterTheme.gold, fontSize: 11)),
                  onChanged: (v) => setState(() => _actionQueue[e.key]['done'] = v ?? false),
                );
              }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _invoiceRow(String label, String val, Color color) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(color: HunterTheme.textMuted, fontSize: 13)),
        Text(val, style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 14)),
      ],
    );
  }
}
