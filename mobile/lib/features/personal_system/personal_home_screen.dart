import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/services/system_audio_service.dart';
import 'personal_system_models.dart';
import 'personal_system_provider.dart';

class PersonalHomeScreen extends ConsumerStatefulWidget {
  const PersonalHomeScreen({super.key});

  @override
  ConsumerState<PersonalHomeScreen> createState() => _PersonalHomeScreenState();
}

class _PersonalHomeScreenState extends ConsumerState<PersonalHomeScreen> {
  int _tab = 0;
  bool _comebackMode = false;
  int _timerSec = 30 * 60;
  Timer? _timer;
  bool _running = false;
  String _selectedMuscle = 'All';

  // Coach form fields
  String _cWorkout = 'Full';
  int _cMeals = 4;
  double _cWater = 2.5;
  double _cSleep = 8.0;
  int _cEnergy = 7;
  final _cStruggleCtrl = TextEditingController();
  final _askCtrl = TextEditingController();
  final _journalCtrl = TextEditingController();
  CoachLogEntry? _latestAdvice;

  @override
  void dispose() {
    _timer?.cancel();
    _cStruggleCtrl.dispose();
    _askCtrl.dispose();
    _journalCtrl.dispose();
    super.dispose();
  }

  void _startTimer(int seconds) {
    _timer?.cancel();
    setState(() {
      _timerSec = seconds;
      _running = true;
    });
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_timerSec <= 1) {
        t.cancel();
        SystemAudioService.playCue(SystemSfxCue.ping, haptic: SystemHapticPattern.victoryBurst);
        setState(() {
          _timerSec = 0;
          _running = false;
        });
        _showSystemWindow('TIMER COMPLETE', 'Set finished! Reset your breath and lock in the next set.');
      } else {
        setState(() => _timerSec--);
      }
    });
  }

  void _pauseTimer() {
    _timer?.cancel();
    setState(() => _running = false);
  }

  String _fmt(int s) => '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';

  void _showSystemWindow(String title, String message) {
    if (!mounted) return;
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: HunterTheme.cyan, width: 1.8),
        ),
        title: Row(
          children: [
            Icon(Icons.auto_awesome, color: HunterTheme.cyanLight, size: 20),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                '[SYSTEM] $title',
                style: TextStyle(color: HunterTheme.cyanLight, fontWeight: FontWeight.w900, fontSize: 15, letterSpacing: 0.6),
              ),
            ),
          ],
        ),
        content: Text(message, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14, height: 1.45)),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CONFIRM', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  void _openThemePicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: HunterTheme.surface,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
      builder: (ctx) => Consumer(
        builder: (ctx, ref, _) {
          final app = ref.watch(appearanceProvider);
          return DraggableScrollableSheet(
            expand: false,
            initialChildSize: 0.72,
            maxChildSize: 0.92,
            builder: (_, scrollCtrl) => ListView(
              controller: scrollCtrl,
              padding: const EdgeInsets.all(20),
              children: [
                Text('VIP ALL THEMES UNLOCKED (${HunterThemeId.values.length})', style: TextStyle(color: HunterTheme.gold, fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
                const SizedBox(height: 6),
                Text('Choose Any Theme & Font', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w800)),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: HunterThemeId.values.map((id) {
                    final pal = HunterTheme.paletteFor(id);
                    final active = app.themeId == id;
                    return InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () {
                        HapticFeedback.selectionClick();
                        ref.read(appearanceProvider.notifier).setTheme(id);
                      },
                      child: Container(
                        width: (MediaQuery.of(ctx).size.width - 52) / 2,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: pal.abyss,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: active ? pal.cyan : pal.surfaceLight, width: active ? 2.2 : 1),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(width: 14, height: 14, decoration: BoxDecoration(color: pal.cyan, shape: BoxShape.circle)),
                                const SizedBox(width: 5),
                                Container(width: 14, height: 14, decoration: BoxDecoration(color: pal.purple, shape: BoxShape.circle)),
                                const SizedBox(width: 5),
                                Container(width: 14, height: 14, decoration: BoxDecoration(color: pal.emerald, shape: BoxShape.circle)),
                                const Spacer(),
                                if (active) Icon(Icons.check_circle, color: pal.cyan, size: 16),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(pal.name, style: TextStyle(color: pal.textPrimary, fontWeight: FontWeight.w800, fontSize: 13)),
                            Text(pal.subtitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: pal.textMuted, fontSize: 10.5)),
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 20),
                Text('TYPOGRAPHY (${HunterFontId.values.length} FONTS)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: HunterFontId.values.map((fid) {
                    final active = app.fontId == fid;
                    final label = fid.name.replaceAll('monarch', 'Monarch ').replaceAll('cyber', 'Cyber ').replaceAll('tactical', 'Tactical ').replaceAll('terminal', 'Terminal ');
                    return ChoiceChip(
                      label: Text(label),
                      selected: active,
                      selectedColor: HunterTheme.cyan,
                      backgroundColor: HunterTheme.abyss,
                      labelStyle: TextStyle(color: active ? HunterTheme.abyss : HunterTheme.textPrimary, fontWeight: FontWeight.w700),
                      onSelected: (_) => ref.read(appearanceProvider.notifier).setFont(fid),
                    );
                  }).toList(),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(appearanceProvider);
    final ps = ref.watch(personalSystemProvider);
    final bundle = ps.bundle;
    if (bundle == null) {
      return Scaffold(
        backgroundColor: HunterTheme.abyss,
        body: Center(
          child: ElevatedButton(
            onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode(),
            child: const Text('Return to Normal System'),
          ),
        ),
      );
    }

    final pages = [
      _buildTodayTab(ps, bundle),
      _buildCoachTab(ps, bundle),
      _buildLibraryTab(bundle),
      _buildNutritionTab(ps, bundle),
      _buildProgressTab(ps, bundle),
    ];

    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      appBar: AppBar(
        backgroundColor: HunterTheme.abyss,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('WELCOME, ${bundle.profile.clientName.toUpperCase()}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 0.4)),
            Text('Lv ${ps.level} · Day ${ps.currentDay}/${ps.maxUnlockedDay} unlocked · ${ps.rankTitle}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.2, fontWeight: FontWeight.w700)),
          ],
        ),
        actions: [
          IconButton(tooltip: 'VIP All Themes & Fonts', icon: Icon(Icons.palette_outlined, color: HunterTheme.gold), onPressed: _openThemePicker),
          IconButton(tooltip: 'Switch to Normal System', icon: Icon(Icons.swap_horiz, color: HunterTheme.cyanLight), onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode()),
        ],
      ),
      body: SafeArea(child: pages[_tab]),
      bottomNavigationBar: NavigationBar(
        backgroundColor: HunterTheme.surface,
        indicatorColor: HunterTheme.cyan.withValues(alpha: 0.22),
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          NavigationDestination(icon: Icon(Icons.fitness_center_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.fitness_center, color: HunterTheme.cyanLight), label: 'Today'),
          NavigationDestination(icon: Icon(Icons.psychology_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.psychology, color: HunterTheme.cyanLight), label: 'Coach'),
          NavigationDestination(icon: Icon(Icons.menu_book_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.menu_book, color: HunterTheme.cyanLight), label: 'Library'),
          NavigationDestination(icon: Icon(Icons.restaurant_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.restaurant, color: HunterTheme.cyanLight), label: 'Fuel'),
          NavigationDestination(icon: Icon(Icons.military_tech_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.military_tech, color: HunterTheme.cyanLight), label: 'Hub'),
        ],
      ),
    );
  }

  Widget _box({required Widget child, Color? border}) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: HunterTheme.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: border ?? HunterTheme.surfaceLight),
        ),
        child: child,
      );

  // ==================== TAB 1: TODAY v2 (STRICT DAY LOCK + SETS + WARMUP/COOLDOWN) ====================
  Widget _buildTodayTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final phaseIdx = ((ps.currentDay - 1) ~/ 30).clamp(0, bundle.phases.length - 1);
    final phase = bundle.phases[phaseIdx];
    final split = bundle.weeklySplit[(ps.currentDay - 1) % bundle.weeklySplit.length];
    final exList = _comebackMode ? split.comebackExercises : split.exercises;
    final done = ps.completedDays.contains(ps.currentDay);
    final canGoNext = ps.currentDay < ps.maxUnlockedDay;
    final diff = ps.dayDifficulty[ps.currentDay];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // 4 Daily Mini-Goals Strip
        Row(
          children: [
            _miniGoal('Workout', done),
            const SizedBox(width: 6),
            _miniGoal('Water', ps.waterMlToday >= ps.waterTargetMl),
            const SizedBox(width: 6),
            _miniGoal('Fuel', ps.consumedKcal >= (ps.dynamicKcalTarget * 0.85)),
            const SizedBox(width: 6),
            _miniGoal('Coach', ps.coachLogs.isNotEmpty),
          ],
        ),
        const SizedBox(height: 12),
        // VIP XP Bar
        _box(
          border: HunterTheme.gold.withValues(alpha: 0.65),
          child: Row(
            children: [
              Text('Lv ${ps.level}', style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w900, fontSize: 15)),
              const SizedBox(width: 10),
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(999),
                  child: LinearProgressIndicator(value: ps.levelProgress, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.gold),
                ),
              ),
              const SizedBox(width: 10),
              Text('${ps.totalXp} XP', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w800)),
            ],
          ),
        ),
        // Day Lock Card
        _box(
          border: HunterTheme.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(phase.name.toUpperCase(), style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
                  Text('${ps.completedDays.length}/120 Done', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 6),
              Text('Day ${ps.currentDay} · ${split.dayKey} — ${split.title}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 17.5, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(split.focus, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.8)),
              const SizedBox(height: 10),
              Row(
                children: [
                  IconButton(
                    onPressed: ps.currentDay > 1 ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay - 1) : null,
                    icon: Icon(Icons.chevron_left, color: ps.currentDay > 1 ? HunterTheme.textPrimary : HunterTheme.textMuted.withValues(alpha: 0.3)),
                  ),
                  Expanded(
                    child: Column(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(999),
                          child: LinearProgressIndicator(value: ps.maxUnlockedDay / 120.0, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.cyan),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          ps.maxUnlockedDay < 120
                              ? '🔒 Day ${ps.maxUnlockedDay + 1} unlocks tomorrow (1 day/day real time)'
                              : 'All 120 days unlocked!',
                          style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: canGoNext ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay + 1) : null,
                    icon: Icon(canGoNext ? Icons.chevron_right : Icons.lock_outline, size: 20, color: canGoNext ? HunterTheme.textPrimary : HunterTheme.textMuted.withValues(alpha: 0.4)),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilterChip(
                    selected: _comebackMode,
                    selectedColor: HunterTheme.gold.withValues(alpha: 0.25),
                    backgroundColor: HunterTheme.abyss,
                    label: Text(_comebackMode ? '10m Comeback ON' : '10m Exam/Bad-Day Mode', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11.5)),
                    onSelected: (v) => setState(() => _comebackMode = v),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(backgroundColor: done ? HunterTheme.emerald : HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                    onPressed: () async {
                      final nowDone = await ref.read(personalSystemProvider.notifier).toggleDayComplete(ps.currentDay);
                      if (nowDone) {
                        await SystemAudioService.playCue(SystemSfxCue.levelUp, haptic: SystemHapticPattern.victoryBurst);
                        _showSystemWindow('DAY ${ps.currentDay} CLEARED', '+120 XP earned! Next day unlocks strictly tomorrow so your body recovers & grows.');
                      }
                    },
                    icon: Icon(done ? Icons.check_circle : Icons.radio_button_unchecked, size: 18),
                    label: Text(done ? 'Completed' : 'Mark Done (+120 XP)', style: const TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
            ],
          ),
        ),
        // Live Timer
        _box(
          child: Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('SESSION / AUTO-REST TIMER', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.2, fontWeight: FontWeight.w800)),
                  Text(_fmt(_timerSec), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 30, fontWeight: FontWeight.w900)),
                ],
              ),
              const Spacer(),
              if (_running)
                ElevatedButton(onPressed: _pauseTimer, style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.crimson, foregroundColor: Colors.white), child: const Text('Pause'))
              else ...[
                OutlinedButton(onPressed: () => _startTimer(45), child: const Text('45s')),
                const SizedBox(width: 6),
                OutlinedButton(onPressed: () => _startTimer(60), child: const Text('60s')),
                const SizedBox(width: 6),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                  onPressed: () => _startTimer((_comebackMode ? 10 : 30) * 60),
                  child: Text(_comebackMode ? '10m' : '30m', style: const TextStyle(fontWeight: FontWeight.w800)),
                ),
              ],
            ],
          ),
        ),
        // Warm-Up
        if (!split.isRest) ...[
          _box(
            child: ExpansionTile(
              tilePadding: EdgeInsets.zero,
              title: Text('WARM-UP (4 MIN) · Tap to expand', style: TextStyle(color: HunterTheme.gold, fontSize: 11.5, fontWeight: FontWeight.w800)),
              children: split.warmup.asMap().entries.map((entry) {
                final k = '${ps.currentDay}:${entry.key}';
                return CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  activeColor: HunterTheme.gold,
                  value: ps.tickedWarmups.contains(k),
                  onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleWarmup(k),
                  title: Text(entry.value, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
                );
              }).toList(),
            ),
          ),
          // Per-Set Interactive Exercises
          _box(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_comebackMode ? '10-MIN COMEBACK SET' : 'MAIN WORKOUT · TAP EACH SET TO START REST', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.8, fontWeight: FontWeight.w800, letterSpacing: 0.6)),
                const SizedBox(height: 12),
                ...exList.map((e) {
                  final nSets = int.tryParse(e.sets) ?? 3;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(child: Text(e.name, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 14.5))),
                            Text('${e.sets}×${e.reps}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12, fontWeight: FontWeight.w800)),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text('${e.muscle} — ${e.cue}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          children: List.generate(nSets, (si) {
                            final sk = '${ps.currentDay}:${e.name}:$si';
                            final sDone = ps.completedSets.contains(sk);
                            return FilterChip(
                              selected: sDone,
                              selectedColor: HunterTheme.emerald.withValues(alpha: 0.35),
                              backgroundColor: HunterTheme.abyss,
                              label: Text('S${si + 1}${sDone ? ' ✓' : ''}', style: TextStyle(color: sDone ? HunterTheme.emeraldLight : HunterTheme.textPrimary, fontSize: 11.5, fontWeight: FontWeight.w700)),
                              onSelected: (_) {
                                ref.read(personalSystemProvider.notifier).toggleSet(sk);
                                if (!sDone) _startTimer(e.restSec);
                              },
                            );
                          }),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
          // Cool-Down / Posture
          _box(
            child: ExpansionTile(
              tilePadding: EdgeInsets.zero,
              title: Text('COOL-DOWN & HEIGHT POSTURE (4 MIN)', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11.5, fontWeight: FontWeight.w800)),
              children: split.cooldown.asMap().entries.map((entry) {
                final k = '${ps.currentDay}:${entry.key}';
                return CheckboxListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  activeColor: HunterTheme.emerald,
                  value: ps.tickedCooldowns.contains(k),
                  onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleCooldown(k),
                  title: Text(entry.value, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
                );
              }).toList(),
            ),
          ),
          // Difficulty Auto-Progression
          _box(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('HOW DID TODAY FEEL? (AUTO-PROGRESSION)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.8, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: [('easy', 'Too Easy'), ('right', 'Just Right'), ('hard', 'Hard')].map((o) => ChoiceChip(
                        label: Text(o.$2),
                        selected: diff == o.$1,
                        selectedColor: HunterTheme.cyan,
                        backgroundColor: HunterTheme.abyss,
                        labelStyle: TextStyle(color: diff == o.$1 ? HunterTheme.abyss : HunterTheme.textPrimary, fontWeight: FontWeight.w700),
                        onSelected: (_) => ref.read(personalSystemProvider.notifier).setDayDifficulty(ps.currentDay, o.$1),
                      )).toList(),
                ),
                if (diff == 'easy')
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text('Progression tip: Next session, move up 1 level in the Library tab!', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12)),
                  ),
              ],
            ),
          ),
        ] else
          _box(child: Text(split.warmup.join('\n'), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14))),
        _box(
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('STREAK SHIELD (${ps.freezeShieldsLeft} LEFT)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                    Text('Sick or exam crunch? Protect today\'s streak.', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
                  ],
                ),
              ),
              OutlinedButton(
                onPressed: (ps.freezeShieldsLeft > 0 && !done) ? () => ref.read(personalSystemProvider.notifier).useFreezeShield(ps.currentDay) : null,
                child: const Text('Use Shield'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _miniGoal(String label, bool ok) => Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: ok ? HunterTheme.emerald.withValues(alpha: 0.2) : HunterTheme.surface,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: ok ? HunterTheme.emerald : HunterTheme.surfaceLight),
          ),
          child: Column(
            children: [
              Icon(ok ? Icons.check_circle : Icons.radio_button_unchecked, size: 15, color: ok ? HunterTheme.emeraldLight : HunterTheme.textMuted),
              const SizedBox(height: 2),
              Text(label, style: TextStyle(color: ok ? HunterTheme.emeraldLight : HunterTheme.textMuted, fontSize: 10.5, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      );

  // ==================== TAB 2: COACH v2 (ASK COACH Q&A + 0-100 DAY SCORE) ====================
  Widget _buildCoachTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final last7 = ps.coachLogs.take(7).toList();
    final avgSleep = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.sleepH) / last7.length;
    final avgWater = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.waterL) / last7.length;
    final quickPrompts = [
      'What should I eat now?',
      'I missed yesterday',
      'How to gain weight faster?',
      'I feel sore / tired',
      'Exam week tips',
      'Height & posture advice',
      'Best sleep routine',
      'Stop phone scrolling',
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Ask Coach Q&A Chat
        _box(
          border: HunterTheme.purple,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('ASK YOUR COACH ANYTHING (OFFLINE · +5 XP)', style: TextStyle(color: HunterTheme.purple, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: quickPrompts
                    .map((q) => ActionChip(
                          backgroundColor: HunterTheme.abyss,
                          side: BorderSide(color: HunterTheme.surfaceLight),
                          label: Text(q, style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.2)),
                          onPressed: () => ref.read(personalSystemProvider.notifier).askCoach(q),
                        ))
                    .toList(),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _askCtrl,
                      style: TextStyle(color: HunterTheme.textPrimary),
                      decoration: InputDecoration(
                        hintText: 'Ask about diet, sleep, height, soreness...',
                        hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
                        filled: true,
                        fillColor: HunterTheme.abyss,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.purple, foregroundColor: Colors.white),
                    onPressed: () async {
                      await ref.read(personalSystemProvider.notifier).askCoach(_askCtrl.text);
                      _askCtrl.clear();
                    },
                    child: const Text('Ask'),
                  ),
                ],
              ),
              if (ps.coachChat.isNotEmpty) ...[
                const SizedBox(height: 12),
                ...ps.coachChat.take(6).map((m) {
                  final isCoach = m['role'] == 'coach';
                  return Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: isCoach ? HunterTheme.abyss : HunterTheme.cyan.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: isCoach ? HunterTheme.purple.withValues(alpha: 0.45) : HunterTheme.cyan.withValues(alpha: 0.45)),
                    ),
                    child: Text(
                      '${isCoach ? 'COACH: ' : 'YOU: '}${m['text'] ?? ''}',
                      style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.8, height: 1.4),
                    ),
                  );
                }),
              ],
            ],
          ),
        ),
        // Nightly Check-In → 0-100 Day Score
        _box(
          border: HunterTheme.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('NIGHTLY CHECK-IN · 0-100 DAY SCORE (+40 XP)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: ['Full', 'Comeback', 'Rest', 'Skipped'].map((w) => ChoiceChip(
                      label: Text(w),
                      selected: _cWorkout == w,
                      selectedColor: HunterTheme.cyan,
                      labelStyle: TextStyle(color: _cWorkout == w ? HunterTheme.abyss : HunterTheme.textMuted, fontWeight: FontWeight.w700),
                      backgroundColor: HunterTheme.abyss,
                      onSelected: (_) => setState(() => _cWorkout = w),
                    )).toList(),
              ),
              const SizedBox(height: 8),
              Text('Meals & snacks eaten: $_cMeals / 6', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
              Slider(value: _cMeals.toDouble(), min: 1, max: 6, divisions: 5, activeColor: HunterTheme.cyan, onChanged: (v) => setState(() => _cMeals = v.round())),
              Text('Sleep last night: ${_cSleep.toStringAsFixed(1)} hrs (Target: 8.5h)', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
              Slider(value: _cSleep, min: 4, max: 11, divisions: 14, activeColor: HunterTheme.cyan, onChanged: (v) => setState(() => _cSleep = v)),
              Text('Water drunk: ${_cWater.toStringAsFixed(1)} L (Target: 2.8L)', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
              Slider(value: _cWater, min: 0.5, max: 4.5, divisions: 16, activeColor: HunterTheme.cyan, onChanged: (v) => setState(() => _cWater = v)),
              Text('Energy level: $_cEnergy / 10', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
              Slider(value: _cEnergy.toDouble(), min: 1, max: 10, divisions: 9, activeColor: HunterTheme.cyan, onChanged: (v) => setState(() => _cEnergy = v.round())),
              TextField(
                controller: _cStruggleCtrl,
                style: TextStyle(color: HunterTheme.textPrimary),
                decoration: InputDecoration(
                  hintText: 'Biggest struggle today?',
                  hintStyle: TextStyle(color: HunterTheme.textMuted),
                  filled: true,
                  fillColor: HunterTheme.abyss,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss, padding: const EdgeInsets.symmetric(vertical: 13)),
                  onPressed: () async {
                    final e = await ref.read(personalSystemProvider.notifier).submitDailyCoach(
                          workoutStatus: _cWorkout,
                          meals: _cMeals,
                          waterL: _cWater,
                          sleepH: _cSleep,
                          energy: _cEnergy,
                          struggle: _cStruggleCtrl.text,
                        );
                    _cStruggleCtrl.clear();
                    await SystemAudioService.playCue(SystemSfxCue.ping, haptic: SystemHapticPattern.lightPulse);
                    setState(() => _latestAdvice = e);
                  },
                  child: const Text('Calculate Day Score & Advice (+40 XP)', style: TextStyle(fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
        if (_latestAdvice != null)
          _box(
            border: HunterTheme.emerald,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('COACH 3-POINT TOMORROW PLAN', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Text(_latestAdvice!.advice, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13.5, height: 1.5)),
              ],
            ),
          ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('WEEKLY SUNDAY AUDIT (LAST 7 CHECK-INS)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(
                last7.isEmpty
                    ? 'Submit your first check-in above to unlock weekly trend analytics.'
                    : 'Avg Sleep: ${avgSleep.toStringAsFixed(1)}h · Avg Water: ${avgWater.toStringAsFixed(1)}L · Logs: ${last7.length}',
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13.5),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 3: LIBRARY ====================
  Widget _buildLibraryTab(PersonalSystemBundle bundle) {
    final groups = ['All', ...bundle.muscleLadders.map((m) => m.group)];
    final filtered = _selectedMuscle == 'All' ? bundle.muscleLadders : bundle.muscleLadders.where((m) => m.group == _selectedMuscle).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: groups
                .map((g) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(g),
                        selected: _selectedMuscle == g,
                        selectedColor: HunterTheme.cyan,
                        backgroundColor: HunterTheme.surface,
                        labelStyle: TextStyle(color: _selectedMuscle == g ? HunterTheme.abyss : HunterTheme.textMuted, fontSize: 12, fontWeight: FontWeight.w700),
                        onSelected: (_) => setState(() => _selectedMuscle = g),
                      ),
                    ))
                .toList(),
          ),
        ),
        const SizedBox(height: 14),
        ...filtered.map((m) => _box(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(m.group, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 17, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  ...m.levels.map((l) => Padding(
                        padding: const EdgeInsets.only(bottom: 7),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(color: HunterTheme.cyan.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(5)),
                              child: Text('L${l.level}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${l.name} (${l.target})', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5)),
                                  Text(l.cue, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      )),
                  Divider(color: HunterTheme.surfaceLight, height: 18),
                  Text('Avoid: ${m.mistake}', style: TextStyle(color: HunterTheme.crimson, fontSize: 12)),
                  Text('Fix: ${m.fix}', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12)),
                ],
              ),
            )),
      ],
    );
  }

  // ==================== TAB 4: FUEL v2 (DYNAMIC MACROS + WATER + QUICK-ADD SNACKS) ====================
  Widget _buildNutritionTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final kTarget = ps.dynamicKcalTarget;
    final pTarget = ps.dynamicProteinTarget;
    final kCons = ps.consumedKcal;
    final pCons = ps.consumedProtein;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Live Dynamic Macro Bars
        _box(
          border: HunterTheme.emerald,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('LIVE WEIGHT-SCALED TARGETS (${ps.latestWeightKg.toStringAsFixed(1)} KG)', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Calories: $kCons / $kTarget kcal', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13)),
                  Text('${(kTarget - kCons).clamp(0, kTarget)} left', style: TextStyle(color: HunterTheme.gold, fontSize: 12, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 5),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: (kCons / kTarget).clamp(0.0, 1.0), minHeight: 9, backgroundColor: HunterTheme.abyss, color: HunterTheme.gold)),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Protein: $pCons / ${pTarget}g', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13)),
                  Text('${(pTarget - pCons).clamp(0, pTarget)}g left', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 5),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: (pCons / pTarget).clamp(0.0, 1.0), minHeight: 9, backgroundColor: HunterTheme.abyss, color: HunterTheme.emerald)),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                children: [('veg', 'Pure Veg'), ('egg', 'Eggetarian'), ('nonVeg', 'Non-Veg')].map((opt) => ChoiceChip(
                      label: Text(opt.$2),
                      selected: ps.dietPref == opt.$1,
                      selectedColor: HunterTheme.cyan,
                      backgroundColor: HunterTheme.abyss,
                      labelStyle: TextStyle(color: ps.dietPref == opt.$1 ? HunterTheme.abyss : HunterTheme.textMuted, fontWeight: FontWeight.w700),
                      onSelected: (_) => ref.read(personalSystemProvider.notifier).setDietPref(opt.$1),
                    )).toList(),
              ),
            ],
          ),
        ),
        // Live Water Glass Tracker
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('WATER TRACKER (+15 XP AT GOAL)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                  Text('${(ps.waterMlToday / 1000).toStringAsFixed(2)} / ${(ps.waterTargetMl / 1000).toStringAsFixed(1)} L', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w800, fontSize: 12.5)),
                ],
              ),
              const SizedBox(height: 8),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: (ps.waterMlToday / ps.waterTargetMl).clamp(0.0, 1.0), minHeight: 10, backgroundColor: HunterTheme.abyss, color: HunterTheme.cyan)),
              const SizedBox(height: 10),
              Row(
                children: [
                  OutlinedButton(onPressed: () => ref.read(personalSystemProvider.notifier).addWater(-250), child: const Text('-250 ml')),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                      onPressed: () => ref.read(personalSystemProvider.notifier).addWater(250),
                      icon: const Icon(Icons.water_drop, size: 17),
                      label: const Text('+1 Glass (250 ml)', style: TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        // Quick-Add Extra Foods
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('QUICK-ADD EXTRA SNACK (+5 XP)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                  if (ps.extraFoodsToday.isNotEmpty)
                    TextButton(onPressed: () => ref.read(personalSystemProvider.notifier).clearExtraFoods(), child: const Text('Clear', style: TextStyle(fontSize: 11.5))),
                ],
              ),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: kQuickFoods.map((f) => ActionChip(
                      backgroundColor: HunterTheme.abyss,
                      side: BorderSide(color: HunterTheme.surfaceLight),
                      label: Text('+${f.name} (${f.kcal}k/${f.protein}P)', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11)),
                      onPressed: () => ref.read(personalSystemProvider.notifier).addQuickFood(f),
                    )).toList(),
              ),
            ],
          ),
        ),
        // Meal Plan
        ...bundle.mealPlan.map((m) {
          final text = ps.dietPref == 'veg' ? m.veg : (ps.dietPref == 'nonVeg' ? m.nonVeg : m.egg);
          final ticked = ps.tickedMealsToday.contains(m.time);
          return _box(
            child: CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              activeColor: HunterTheme.emerald,
              value: ticked,
              onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleMeal(m.time),
              title: Text('${m.time} · ${m.label} (${m.kcal}k / ${m.protein}g P)', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5)),
              subtitle: Text(text, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
            ),
          );
        }),
        // Affordable Indian Protein Swaps Table
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('AFFORDABLE INDIAN PROTEIN SWAPS', style: TextStyle(color: HunterTheme.gold, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              ...kProteinSwaps.map((s) => Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(child: Text('${s['food']} (${s['type']})', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.5))),
                        Text('${s['protein']} · ${s['cost']}', style: TextStyle(color: HunterTheme.emeraldLight, fontWeight: FontWeight.w700, fontSize: 12)),
                      ],
                    ),
                  )),
            ],
          ),
        ),
        // Shakes, Growth & Grocery
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('HOMEMADE WEIGHT-GAIN SHAKES', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              ...bundle.shakeRecipes.map((s) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${s['name']} (${s['cost']} · ${s['macros']})', style: TextStyle(color: HunterTheme.emeraldLight, fontWeight: FontWeight.w700, fontSize: 13)),
                        Text(s['ingredients'] ?? '', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.5)),
                      ],
                    ),
                  )),
            ],
          ),
        ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('HEIGHT-SUPPORT, SLEEP & POSTURE CHECKLIST', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(bundle.profile.heightNote, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.8, height: 1.4)),
              ...bundle.growthChecklist.map((g) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: HunterTheme.emerald,
                    value: ps.tickedGrowthToday.contains(g),
                    onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleGrowth(g),
                    title: Text(g, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.8)),
                  )),
            ],
          ),
        ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('WEEKLY GROCERY LIST', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              ...bundle.groceryList.map((g) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: HunterTheme.cyan,
                    value: ps.tickedGroceries.contains(g),
                    onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleGrocery(g),
                    title: Text(g, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.8)),
                  )),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 5: HUB v2 (HEATMAP + WEIGHT CHART + 9 BADGES + MEASUREMENTS) ====================
  Widget _buildProgressTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final startW = bundle.profile.currentWeightKg;
    final goalW = bundle.profile.targetWeightKg;
    final curW = ps.latestWeightKg;
    final pct = ((curW - startW) / (goalW - startW)).clamp(0.0, 1.0);
    final stats = ps.stats7;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // License Card
        _box(
          border: HunterTheme.gold,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('PERSONAL HUNTER LICENSE', style: TextStyle(color: HunterTheme.gold, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1)),
                  Text('ALL 13 THEMES VIP', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 10, fontWeight: FontWeight.w800)),
                ],
              ),
              const SizedBox(height: 8),
              Text('${bundle.profile.clientName} · Age ${bundle.profile.age}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 22, fontWeight: FontWeight.w900)),
              Text('Home Calisthenics Striker · Code ${bundle.code}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 10),
              Text('${curW.toStringAsFixed(1)} kg → ${goalW.toStringAsFixed(0)} kg · ${ps.measuredHeightCm ?? bundle.profile.currentHeightCm} → ${bundle.profile.targetHeightCm} cm goal', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14, fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: pct, minHeight: 11, backgroundColor: HunterTheme.abyss, color: HunterTheme.emerald)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: OutlinedButton.icon(onPressed: () => _showWeightDialog(curW), icon: const Icon(Icons.monitor_weight_outlined, size: 17), label: const Text('Log Weight'))),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                      onPressed: () => Share.share(
                        '${bundle.profile.clientName} — 120-Day Personal System\nRank: ${ps.rankTitle} (Lv ${ps.level} · ${ps.totalXp} XP)\nDays Done: ${ps.completedDays.length}/120\nWeight: ${curW.toStringAsFixed(1)} kg / ${goalW.toStringAsFixed(0)} kg goal\nBuilt on Ascension Protocol (ascensions.in)',
                      ),
                      icon: const Icon(Icons.share, size: 17),
                      label: const Text('Share Card', style: TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        // Weight Trend Sparkline Chart
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('WEIGHT TREND CHART (40 KG → 55 KG)', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              SizedBox(
                height: 84,
                width: double.infinity,
                child: CustomPaint(
                  painter: _WeightTrendPainter(
                    weights: ps.weightLog.isEmpty ? [startW, startW] : ps.weightLog.reversed.map((e) => e.kg).toList(),
                    minW: startW - 1,
                    maxW: goalW + 1,
                    lineColor: HunterTheme.emerald,
                    gridColor: HunterTheme.surfaceLight,
                  ),
                ),
              ),
              const SizedBox(height: 4),
              Text('Start: ${startW.toStringAsFixed(1)} kg · Latest: ${curW.toStringAsFixed(1)} kg · Gained: ${ps.weightGainedKg >= 0 ? '+' : ''}${ps.weightGainedKg.toStringAsFixed(1)} kg', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
            ],
          ),
        ),
        // 120-Day Interactive Heatmap Grid
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('120-DAY CALENDAR HEATMAP', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 15, mainAxisSpacing: 4, crossAxisSpacing: 4),
                itemCount: 120,
                itemBuilder: (_, idx) {
                  final day = idx + 1;
                  final isDone = ps.completedDays.contains(day);
                  final isShield = ps.shieldedDays.contains(day);
                  final isToday = day == ps.maxUnlockedDay;
                  final locked = ps.isDayLocked(day);
                  final col = isShield
                      ? HunterTheme.gold
                      : isDone
                          ? HunterTheme.emerald
                          : isToday
                              ? HunterTheme.cyan
                              : locked
                                  ? HunterTheme.abyss
                                  : HunterTheme.surfaceLight;
                  return Container(
                    decoration: BoxDecoration(color: col, borderRadius: BorderRadius.circular(3)),
                  );
                },
              ),
              const SizedBox(height: 6),
              Text('Green: Done · Gold: Shield · Blue: Today · Dark: Locked future day', style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5)),
            ],
          ),
        ),
        // 9 Achievement Badges
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('9 ACHIEVEMENT BADGES & SHADOWS', style: TextStyle(color: HunterTheme.purple, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ps.badges.map((b) {
                  final u = b['unlocked'] == true;
                  return Container(
                    width: (MediaQuery.of(context).size.width - 80) / 3,
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: HunterTheme.abyss,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: u ? HunterTheme.gold : HunterTheme.surfaceLight),
                    ),
                    child: Column(
                      children: [
                        Icon(u ? Icons.workspace_premium : Icons.lock_outline, size: 18, color: u ? HunterTheme.gold : HunterTheme.textMuted),
                        const SizedBox(height: 3),
                        Text(b['title'].toString(), textAlign: TextAlign.center, style: TextStyle(color: u ? HunterTheme.textPrimary : HunterTheme.textMuted, fontWeight: FontWeight.w800, fontSize: 10.8)),
                        Text(b['sub'].toString(), textAlign: TextAlign.center, style: TextStyle(color: HunterTheme.textMuted, fontSize: 9.5)),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
        // 7-Stat Bars
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('7-STAT PERSONAL RADAR', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              ...stats.entries.map((e) => Padding(
                    padding: const EdgeInsets.only(bottom: 7),
                    child: Row(
                      children: [
                        SizedBox(width: 40, child: Text(e.key, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w800, fontSize: 12))),
                        Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: e.value / 100.0, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.purple))),
                        const SizedBox(width: 8),
                        SizedBox(width: 34, child: Text('${e.value}', textAlign: TextAlign.right, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12))),
                      ],
                    ),
                  )),
            ],
          ),
        ),
        // Body Measurements & PRs
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('BODY MEASUREMENTS & PRs', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _statTile('Height', '${ps.measuredHeightCm ?? bundle.profile.currentHeightCm}cm'),
                  _statTile('Chest', ps.chestCm == null ? '--' : '${ps.chestCm}cm'),
                  _statTile('Arm', ps.armCm == null ? '--' : '${ps.armCm}cm'),
                  _statTile('Waist', ps.waistCm == null ? '--' : '${ps.waistCm}cm'),
                ],
              ),
              const SizedBox(height: 8),
              SizedBox(width: double.infinity, child: OutlinedButton(onPressed: () => _showMeasurementsDialog(ps, bundle), child: const Text('Update Measurements (+20 XP)'))),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _statTile('Pushups', '${ps.maxPushups}'),
                  _statTile('Squats', '${ps.maxSquats}'),
                  _statTile('Plank', '${ps.maxPlankSec}s'),
                ],
              ),
              const SizedBox(height: 8),
              SizedBox(width: double.infinity, child: OutlinedButton(onPressed: () => _showPrDialog(ps), child: const Text('Update Max PRs (+30 XP)'))),
            ],
          ),
        ),
        // Growth Journal
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('GROWTH JOURNAL (+25 XP)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _journalCtrl,
                      style: TextStyle(color: HunterTheme.textPrimary),
                      decoration: InputDecoration(
                        hintText: 'Write a quick win or body note...',
                        hintStyle: TextStyle(color: HunterTheme.textMuted),
                        filled: true,
                        fillColor: HunterTheme.abyss,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                    onPressed: () async {
                      await ref.read(personalSystemProvider.notifier).addJournalEntry(_journalCtrl.text);
                      _journalCtrl.clear();
                    },
                    child: const Text('Save', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
              if (ps.journalEntries.isNotEmpty) ...[
                const SizedBox(height: 10),
                ...ps.journalEntries.take(5).map((j) => Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text('${j['date']}: ${j['note']}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
                    )),
              ],
            ],
          ),
        ),
        // Actions
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.gold, foregroundColor: HunterTheme.abyss),
                onPressed: _openThemePicker,
                icon: const Icon(Icons.palette_outlined),
                label: Text('Change Theme / Font (${HunterThemeId.values.length} Unlocked)', style: const TextStyle(fontWeight: FontWeight.w800)),
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => Share.share(ref.read(personalSystemProvider.notifier).exportBackupJson()),
                icon: const Icon(Icons.backup_outlined),
                label: const Text('Export Progress Backup (JSON)'),
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode(),
                icon: const Icon(Icons.swap_horiz),
                label: const Text('Switch to Normal System (Code Stays Saved)'),
              ),
              const SizedBox(height: 8),
              TextButton.icon(
                onPressed: () => ref.read(personalSystemProvider.notifier).logOutPersonalSystem(),
                icon: Icon(Icons.logout, color: HunterTheme.crimson, size: 18),
                label: Text('Log Out Personal Code', style: TextStyle(color: HunterTheme.crimson)),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _statTile(String label, String val) => Column(
        children: [
          Text(val, style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 18, fontWeight: FontWeight.w900)),
          Text(label, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.2)),
        ],
      );

  void _showWeightDialog(double current) {
    final ctrl = TextEditingController(text: current.toStringAsFixed(1));
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        title: Text('Log Today\'s Weight (kg)', style: TextStyle(color: HunterTheme.textPrimary)),
        content: TextField(controller: ctrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), style: TextStyle(color: HunterTheme.textPrimary)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
            onPressed: () {
              final v = double.tryParse(ctrl.text.trim());
              if (v != null && v > 20 && v < 200) {
                ref.read(personalSystemProvider.notifier).logWeight(v);
                SystemAudioService.playCue(SystemSfxCue.ping, haptic: SystemHapticPattern.lightPulse);
              }
              Navigator.pop(ctx);
            },
            child: const Text('Save (+25 XP)', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  void _showMeasurementsDialog(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final hCtrl = TextEditingController(text: '${ps.measuredHeightCm ?? bundle.profile.currentHeightCm}');
    final cCtrl = TextEditingController(text: ps.chestCm?.toString() ?? '');
    final aCtrl = TextEditingController(text: ps.armCm?.toString() ?? '');
    final wCtrl = TextEditingController(text: ps.waistCm?.toString() ?? '');
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        title: Text('Update Body Measurements', style: TextStyle(color: HunterTheme.textPrimary)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: hCtrl, keyboardType: TextInputType.number, style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Height (cm)')),
            TextField(controller: cCtrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Chest (cm)')),
            TextField(controller: aCtrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Arm (cm)')),
            TextField(controller: wCtrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Waist (cm)')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
            onPressed: () {
              ref.read(personalSystemProvider.notifier).updateMeasurements(
                    heightCm: int.tryParse(hCtrl.text),
                    chestCm: double.tryParse(cCtrl.text),
                    armCm: double.tryParse(aCtrl.text),
                    waistCm: double.tryParse(wCtrl.text),
                  );
              Navigator.pop(ctx);
            },
            child: const Text('Save (+20 XP)', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  void _showPrDialog(PersonalSystemState ps) {
    final pCtrl = TextEditingController(text: ps.maxPushups.toString());
    final sCtrl = TextEditingController(text: ps.maxSquats.toString());
    final plCtrl = TextEditingController(text: ps.maxPlankSec.toString());
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        title: Text('Update Max PRs', style: TextStyle(color: HunterTheme.textPrimary)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: pCtrl, keyboardType: TextInputType.number, style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Max Pushups')),
            TextField(controller: sCtrl, keyboardType: TextInputType.number, style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Max Squats')),
            TextField(controller: plCtrl, keyboardType: TextInputType.number, style: TextStyle(color: HunterTheme.textPrimary), decoration: const InputDecoration(labelText: 'Max Plank (seconds)')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
            onPressed: () {
              ref.read(personalSystemProvider.notifier).updatePrs(
                    pushups: int.tryParse(pCtrl.text) ?? ps.maxPushups,
                    squats: int.tryParse(sCtrl.text) ?? ps.maxSquats,
                    plankSec: int.tryParse(plCtrl.text) ?? ps.maxPlankSec,
                  );
              SystemAudioService.playCue(SystemSfxCue.levelUp, haptic: SystemHapticPattern.victoryBurst);
              Navigator.pop(ctx);
            },
            child: const Text('Save (+30 XP)', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }
}

class _WeightTrendPainter extends CustomPainter {
  final List<double> weights;
  final double minW;
  final double maxW;
  final Color lineColor;
  final Color gridColor;

  _WeightTrendPainter({
    required this.weights,
    required this.minW,
    required this.maxW,
    required this.lineColor,
    required this.gridColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()..color = gridColor..strokeWidth = 1;
    for (var i = 0; i <= 2; i++) {
      final y = size.height * (i / 2);
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }
    if (weights.isEmpty) return;
    final path = Path();
    final linePaint = Paint()..color = lineColor..strokeWidth = 2.6..style = PaintingStyle.stroke;
    final dotPaint = Paint()..color = lineColor;
    final span = (maxW - minW).abs() < 0.1 ? 1.0 : (maxW - minW);
    for (var i = 0; i < weights.length; i++) {
      final x = weights.length == 1 ? size.width / 2 : size.width * (i / (weights.length - 1));
      final norm = ((weights[i] - minW) / span).clamp(0.0, 1.0);
      final y = size.height - norm * size.height;
      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
      canvas.drawCircle(Offset(x, y), 3.2, dotPaint);
    }
    canvas.drawPath(path, linePaint);
  }

  @override
  bool shouldRepaint(covariant _WeightTrendPainter old) => old.weights != weights || old.lineColor != lineColor;
}
