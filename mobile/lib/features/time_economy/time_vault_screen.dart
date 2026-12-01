import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../focus/focus_screen.dart';
import '../shop/shadow_monarch_pack_modal.dart';
import 'life_capital_audit_sheet.dart';

/// Time Vault Hub: 9 PM Wasted Life Invoice, Sovereign Leisure Timer,
/// Memento Mori 4,000-Week Grid, Top 3 Non-Negotiables, 60s Urge Reset,
/// Brain-Dump Execution Queue, 4 Tactical Playbooks, & 30-Day Shareable Scorecard.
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
  final TextEditingController _top3Ctrl = TextEditingController();
  final List<Map<String, dynamic>> _actionQueue = [];
  List<Map<String, dynamic>> _top3Priorities = [];

  Timer? _leisureTimer;
  int _leisureRemainingSeconds = 0;
  double _reclaimMinsPerDay = 60;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 5, vsync: this);
    _loadTop3();
  }

  @override
  void dispose() {
    _leisureTimer?.cancel();
    _tabController.dispose();
    _brainDumpCtrl.dispose();
    _top3Ctrl.dispose();
    super.dispose();
  }

  String _todayKey() {
    final now = DateTime.now();
    return 'ascension_top3_${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> _loadTop3() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_todayKey());
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw);
        if (decoded is List && mounted) {
          setState(() {
            _top3Priorities = decoded.map((e) => Map<String, dynamic>.from(e as Map)).toList();
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _saveTop3() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_todayKey(), jsonEncode(_top3Priorities));
    } catch (_) {}
  }

  void _launchFocusTask(String taskTitle, int minutes) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => FocusScreen(
          initialTask: taskTitle,
          initialDurationMinutes: minutes,
        ),
      ),
    );
  }

  Future<void> _startSovereignRest(int minutes, bool isPremium) async {
    if (!isPremium) {
      await ShadowMonarchPackModal.show(context);
      return;
    }
    final ok = await ref.read(timeEconomyProvider.notifier).spendLeisure(minutes);
    if (!ok) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.surface,
          content: Text(
            'Earn Focus or Workout time first to unlock Leisure!',
            style: TextStyle(color: HunterTheme.crimson),
          ),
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
        final isGym = RegExp(
          r'\b(gym|workout|run|leg|chest|push|pull|cardio)\b',
          caseSensitive: false,
        ).hasMatch(p);
        _actionQueue.add({
          'title': p,
          'minutes': isGym ? 40 : 25,
          'done': false,
        });
      }
      _brainDumpCtrl.clear();
    });
  }

  void _openUrgeResetDialog(TimeEconomyConfig cfg) {
    int secondsLeft = 60;
    Timer? urgeTimer;
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) {
          urgeTimer ??= Timer.periodic(const Duration(seconds: 1), (t) {
            if (secondsLeft <= 1) {
              t.cancel();
              HapticFeedback.mediumImpact();
              if (ctx.mounted) setModalState(() => secondsLeft = 0);
            } else {
              if (ctx.mounted) setModalState(() => secondsLeft--);
            }
          });
          final savedAmt = cfg.formatMoney((30 * cfg.perMinuteRate).round());
          return AlertDialog(
            backgroundColor: HunterTheme.surface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: BorderSide(color: HunterTheme.cyan.withValues(alpha: 0.6)),
            ),
            title: Text(
              secondsLeft == 0 ? 'URGE DEFEATED!' : 'BEAT THE URGE (60s RESET)',
              style: TextStyle(
                color: secondsLeft == 0 ? HunterTheme.emeraldLight : HunterTheme.cyanLight,
                fontWeight: FontWeight.w900,
                fontSize: 16,
              ),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  secondsLeft == 0
                      ? 'Dopamine spike cleared. You just saved $savedAmt from being burned on mindless scrolling.'
                      : 'Breathe slowly. Do not open Reels or YouTube for 60 seconds—let the craving pass.',
                  style: TextStyle(color: HunterTheme.textMuted, fontSize: 13, height: 1.4),
                ),
                const SizedBox(height: 18),
                Text(
                  '${secondsLeft}s',
                  style: TextStyle(
                    color: secondsLeft == 0 ? HunterTheme.emeraldLight : HunterTheme.gold,
                    fontWeight: FontWeight.w900,
                    fontSize: 40,
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () {
                  urgeTimer?.cancel();
                  Navigator.of(ctx).pop();
                },
                child: Text('CLOSE', style: TextStyle(color: HunterTheme.textMuted)),
              ),
              ElevatedButton(
                onPressed: () {
                  urgeTimer?.cancel();
                  Navigator.of(ctx).pop();
                  _launchFocusTask('Anti-Scroll Counter-Sprint', 25);
                },
                style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.gold, foregroundColor: Colors.black),
                child: const Text('START 25M SPRINT', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          );
        },
      ),
    ).then((_) => urgeTimer?.cancel());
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
          labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11.5),
          tabs: const [
            Tab(text: '9 PM INVOICE'),
            Tab(text: 'TOP 3 & QUEUE'),
            Tab(text: 'LEISURE VAULT'),
            Tab(text: 'PLAYBOOKS'),
            Tab(text: 'SCORECARD & GRID'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildInvoiceTab(summary, cfg, inv, isPremium),
          _buildPrioritiesAndQueueTab(cfg, isPremium),
          _buildLeisureTab(summary, isPremium),
          _buildPlaybooksTab(isPremium),
          _buildScorecardAndGridTab(summary, cfg, isPremium),
        ],
      ),
    );
  }

  Widget _buildInvoiceTab(
    TimeEconomySummary summary,
    TimeEconomyConfig cfg,
    DailyTimeInvoice inv,
    bool isPremium,
  ) {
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
              _invoiceRow(
                'Focus Sanctum (${inv.focusMinutes}m)',
                '+${cfg.formatMoney((inv.focusMinutes * cfg.perMinuteRate).round())}',
                HunterTheme.emeraldLight,
              ),
              const SizedBox(height: 8),
              _invoiceRow(
                'Physical Training (${inv.workoutMinutes}m)',
                '+${cfg.formatMoney((inv.workoutMinutes * cfg.perMinuteRate).round())}',
                HunterTheme.emeraldLight,
              ),
              const SizedBox(height: 8),
              _invoiceRow(
                'Breaches & Distractions (${inv.breachMinutes + inv.distractionMinutes}m)',
                '-${cfg.formatMoney(inv.capitalLost)}',
                HunterTheme.crimson,
              ),
              const Divider(height: 22),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'NET DAILY CAPITAL',
                    style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w900, fontSize: 13),
                  ),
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
                      _launchFocusTask(
                        'Emergency Reclamation Sprint',
                        summary.saveTheDaySuggestedMinutes.clamp(15, 60),
                      );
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
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            onPressed: isPremium
                ? () => _openUrgeResetDialog(cfg)
                : () => ShadowMonarchPackModal.show(context),
            style: OutlinedButton.styleFrom(
              foregroundColor: HunterTheme.cyanLight,
              side: BorderSide(color: HunterTheme.cyan.withValues(alpha: 0.6)),
              padding: const EdgeInsets.symmetric(vertical: 13),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            icon: const Icon(Icons.self_improvement_rounded),
            label: Text(
              isPremium ? 'TEMPTED TO SCROLL? 60s BEAT THE URGE RESET' : '60s BEAT THE URGE RESET (MONARCH PACK)',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
            ),
          ),
        ),
        const SizedBox(height: 20),
        Text(
          'LOG DISTRACTION TAX (REALITY CHECK)',
          style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.2),
        ),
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

  Widget _buildPrioritiesAndQueueTab(TimeEconomyConfig cfg, bool isPremium) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        // Top 3 Non-Negotiables
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.45)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'TODAY\'S TOP 3 NON-NEGOTIABLES',
                    style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 1.1),
                  ),
                  Text('${_top3Priorities.length}/3', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                'Ignore the noise. Lock only the 3 tasks that actually move your life forward today.',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
              ),
              const SizedBox(height: 10),
              if (_top3Priorities.length < 3)
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _top3Ctrl,
                        style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13),
                        decoration: InputDecoration(
                          hintText: 'Add a non-negotiable priority...',
                          hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
                          filled: true,
                          fillColor: HunterTheme.abyss,
                          contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: () {
                        if (!isPremium) {
                          ShadowMonarchPackModal.show(context);
                          return;
                        }
                        final txt = _top3Ctrl.text.trim();
                        if (txt.isEmpty) return;
                        setState(() {
                          _top3Priorities.add({'title': txt, 'done': false});
                          _top3Ctrl.clear();
                        });
                        _saveTop3();
                      },
                      style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.gold, foregroundColor: Colors.black),
                      child: const Text('LOCK', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              const SizedBox(height: 8),
              ..._top3Priorities.asMap().entries.map((entry) {
                final item = entry.value;
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Checkbox(
                    value: item['done'] == true,
                    activeColor: HunterTheme.emerald,
                    onChanged: (v) {
                      setState(() => _top3Priorities[entry.key]['done'] = v ?? false);
                      _saveTop3();
                    },
                  ),
                  title: Text(
                    item['title'].toString(),
                    style: TextStyle(
                      color: HunterTheme.textPrimary,
                      fontSize: 13.5,
                      decoration: item['done'] == true ? TextDecoration.lineThrough : null,
                    ),
                  ),
                  trailing: IconButton(
                    icon: Icon(Icons.play_circle_fill_rounded, color: HunterTheme.cyan),
                    tooltip: 'Focus on this priority',
                    onPressed: () => _launchFocusTask(item['title'].toString(), 25),
                  ),
                );
              }),
            ],
          ),
        ),
        const SizedBox(height: 18),
        // Brain-Dump Queue with 1-tap PLAY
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
              Text(
                'QUICK BRAIN-DUMP -> EXECUTION QUEUE',
                style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 1.1),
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
                  onPressed: isPremium ? _parseBrainDump : () => ShadowMonarchPackModal.show(context),
                  style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: Colors.black),
                  child: Text(isPremium ? 'CONVERT TO TIMED QUEUE' : 'UNLOCK WITH SHADOW MONARCH PACK (₹100)'),
                ),
              ),
              ..._actionQueue.asMap().entries.map((e) {
                final item = e.value;
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Checkbox(
                    value: item['done'] == true,
                    activeColor: HunterTheme.emerald,
                    onChanged: (v) => setState(() => _actionQueue[e.key]['done'] = v ?? false),
                  ),
                  title: Text(item['title'].toString(), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
                  subtitle: Text(
                    '${item['minutes']}m • +${cfg.formatMoney((item['minutes'] * cfg.perMinuteRate).round())}',
                    style: TextStyle(color: HunterTheme.gold, fontSize: 11),
                  ),
                  trailing: ElevatedButton.icon(
                    onPressed: () {
                      setState(() => _actionQueue[e.key]['done'] = true);
                      _launchFocusTask(item['title'].toString(), (item['minutes'] as int).clamp(5, 90));
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HunterTheme.cyan,
                      foregroundColor: Colors.black,
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    ),
                    icon: const Icon(Icons.play_arrow_rounded, size: 16),
                    label: const Text('PLAY', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                  ),
                );
              }),
            ],
          ),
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
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPlaybooksTab(bool isPremium) {
    const playbooks = [
      {
        'title': '1. Deep Work & Flow Protocol (50/10)',
        'summary': 'How to enter uninterrupted flow in under 4 minutes.',
        'body':
            '1) Close every browser tab & put your phone face-down in another room.\n2) Write ONE single deliverable in Focus Sanctum (not "work on project", write "ship login endpoint").\n3) Commit to surviving the first 8 minutes of boredom—flow starts at minute 10.',
      },
      {
        'title': '2. Breaking Phone & Reels Addiction',
        'summary': 'Rewire cheap dopamine loops using friction + replacement.',
        'body':
            '1) Whenever you feel the urge to open Instagram/YouTube, run the 60s Beat the Urge Reset.\n2) Never keep social apps on your home screen.\n3) Use Sovereign Leisure credits so entertainment becomes an earned reward instead of an unconscious escape.',
      },
      {
        'title': '3. Exam & Skill Cramming Sprint',
        'summary': 'Active recall beats passive reading 3-to-1.',
        'body':
            '1) Split syllabus into 25m sprints.\n2) For the last 5 minutes of every sprint, close notes and write everything you remember from memory.\n3) Log what you missed in the Focus Output Note.',
      },
      {
        'title': '4. Anti-Burnout Recovery Protocol',
        'summary': 'How to protect your streak on exhausted days.',
        'body':
            '1) Never break the chain—shrink the target instead of quitting.\n2) On low-sleep or heavy workout days, use a single 25m sprint + 10m walk to keep momentum alive without CNS burnout.',
      },
    ];

    if (!isPremium) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.menu_book_rounded, color: HunterTheme.gold, size: 48),
              const SizedBox(height: 14),
              Text('EXECUTION PLAYBOOKS LOCKED', style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 16)),
              const SizedBox(height: 8),
              Text(
                'Unlock 4 practical 2-minute playbooks for Deep Work, Dopamine Detox, Exam Cramming, and Anti-Burnout.',
                textAlign: TextAlign.center,
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
              ),
              const SizedBox(height: 18),
              ElevatedButton(
                onPressed: () => ShadowMonarchPackModal.show(context),
                style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.gold, foregroundColor: Colors.black),
                child: const Text('UNLOCK WITH SHADOW MONARCH PACK (₹100)', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(20),
      children: playbooks.map((pb) {
        return Container(
          margin: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: HunterTheme.surfaceLight),
          ),
          child: ExpansionTile(
            iconColor: HunterTheme.cyanLight,
            collapsedIconColor: HunterTheme.textMuted,
            title: Text(pb['title']!, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.bold, fontSize: 13.5)),
            subtitle: Text(pb['summary']!, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                child: Text(pb['body']!, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.5, height: 1.5)),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _buildScorecardAndGridTab(TimeEconomySummary summary, TimeEconomyConfig cfg, bool isPremium) {
    final lived = summary.livedWeeks;
    final remaining = summary.remainingWeeks;
    final total = summary.totalWeeks;
    final yearlyReclaimed = (_reclaimMinsPerDay / 60.0) * cfg.hourlyRate * 365;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        // 30-Day Scorecard + Share
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: HunterTheme.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.45)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('30-DAY TIME CAPITAL SCORECARD', style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 1.1)),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _scoreStat('Minted (30d)', cfg.formatMoney(summary.totalCapitalMinted30d), HunterTheme.gold),
                  _scoreStat('Asset Ratio', '${summary.assetRatioPct30d}%', HunterTheme.emeraldLight),
                  _scoreStat('Profit Streak', '${cfg.profitableDayStreak}d', HunterTheme.cyanLight),
                ],
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () {
                    final msg = 'Ascension Protocol — 30-Day Time Capital Report:\n'
                        '• Capital Minted: ${cfg.formatMoney(summary.totalCapitalMinted30d)}\n'
                        '• Asset Ratio: ${summary.assetRatioPct30d}%\n'
                        '• Profitable-Day Streak: ${cfg.profitableDayStreak} days\n'
                        'Hourly Value: ${cfg.formatMoney(cfg.hourlyRate)}/hr';
                    SharePlus.instance.share(ShareParams(text: msg));
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: HunterTheme.gold,
                    side: BorderSide(color: HunterTheme.gold.withValues(alpha: 0.6)),
                  ),
                  icon: const Icon(Icons.share_rounded, size: 17),
                  label: const Text('SHARE PROGRESS SCORECARD', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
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
                'Convert ${_reclaimMinsPerDay.round()}m/day of scrolling into Focus:',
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
        const SizedBox(height: 16),
        // Memento Mori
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
                'Each dot = 20 weeks (${((lived / total) * 100).toStringAsFixed(1)}% lived).',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _scoreStat(String label, String val, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
        const SizedBox(height: 2),
        Text(val, style: TextStyle(color: color, fontWeight: FontWeight.w900, fontSize: 17)),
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
