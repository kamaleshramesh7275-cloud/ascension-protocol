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
  final _journalCtrl = TextEditingController();
  CoachLogEntry? _latestAdvice;

  @override
  void dispose() {
    _timer?.cancel();
    _cStruggleCtrl.dispose();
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
                Text(
                  'VIP ALL THEMES UNLOCKED (${HunterThemeId.values.length})',
                  style: TextStyle(color: HunterTheme.gold, fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.2),
                ),
                const SizedBox(height: 6),
                Text(
                  'Choose Any Theme & Font',
                  style: TextStyle(color: HunterTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w800),
                ),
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
    ref.watch(appearanceProvider); // rebuilds live on ANY theme/font switch!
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
            Text(
              'WELCOME, ${bundle.profile.clientName.toUpperCase()}',
              style: TextStyle(color: HunterTheme.textPrimary, fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 0.4),
            ),
            Text(
              'Lv ${ps.level} · Day ${ps.currentDay}/120 · ${ps.rankTitle}',
              style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w700),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'VIP All Themes & Fonts',
            icon: Icon(Icons.palette_outlined, color: HunterTheme.gold),
            onPressed: _openThemePicker,
          ),
          IconButton(
            tooltip: 'Switch to Normal System',
            icon: Icon(Icons.swap_horiz, color: HunterTheme.cyanLight),
            onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode(),
          ),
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

  // ==================== TAB 1: TODAY ====================
  Widget _buildTodayTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final phaseIdx = ((ps.currentDay - 1) ~/ 30).clamp(0, bundle.phases.length - 1);
    final phase = bundle.phases[phaseIdx];
    final split = bundle.weeklySplit[(ps.currentDay - 1) % bundle.weeklySplit.length];
    final exList = _comebackMode ? split.comebackExercises : split.exercises;
    final done = ps.completedDays.contains(ps.currentDay);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // VIP Personal XP Bar
        _box(
          border: HunterTheme.gold.withValues(alpha: 0.65),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('VIP PERSONAL EDITION · ${bundle.code}', style: TextStyle(color: HunterTheme.gold, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                  Text('${ps.totalXp} XP', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w800)),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Text('Lv ${ps.level}', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w900, fontSize: 16)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: LinearProgressIndicator(value: ps.levelProgress, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.gold),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text('${ps.xpIntoLevel}/250', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
                ],
              ),
            ],
          ),
        ),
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
              Text('${split.dayKey} · ${split.title}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(split.focus, style: TextStyle(color: HunterTheme.textMuted, fontSize: 13)),
              const SizedBox(height: 12),
              Row(
                children: [
                  IconButton(
                    onPressed: ps.currentDay > 1 ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay - 1) : null,
                    icon: Icon(Icons.chevron_left, color: HunterTheme.textPrimary),
                  ),
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: LinearProgressIndicator(value: ps.currentDay / 120.0, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.cyan),
                    ),
                  ),
                  IconButton(
                    onPressed: ps.currentDay < 120 ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay + 1) : null,
                    icon: Icon(Icons.chevron_right, color: HunterTheme.textPrimary),
                  ),
                ],
              ),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                alignment: WrapAlignment.spaceBetween,
                children: [
                  FilterChip(
                    selected: _comebackMode,
                    selectedColor: HunterTheme.gold.withValues(alpha: 0.25),
                    backgroundColor: HunterTheme.abyss,
                    label: Text(_comebackMode ? '10m Comeback ON' : '10m Exam/Bad-Day Mode', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11.5)),
                    onSelected: (v) => setState(() => _comebackMode = v),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: done ? HunterTheme.emerald : HunterTheme.cyan,
                      foregroundColor: HunterTheme.abyss,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: () async {
                      final nowDone = await ref.read(personalSystemProvider.notifier).toggleDayComplete(ps.currentDay);
                      if (nowDone) {
                        await SystemAudioService.playCue(SystemSfxCue.levelUp, haptic: SystemHapticPattern.victoryBurst);
                        _showSystemWindow('DAY ${ps.currentDay} CLEARED', '+120 XP earned! Stay fueled and aim for 8.5h sleep tonight, ${bundle.profile.clientName}.');
                      }
                    },
                    icon: Icon(done ? Icons.check_circle : Icons.radio_button_unchecked, size: 18),
                    label: Text(done ? 'Completed (+120 XP)' : 'Mark Done (+120 XP)', style: const TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
            ],
          ),
        ),
        _box(
          child: Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('SESSION / REST TIMER', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800)),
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
        if (!split.isRest)
          _box(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_comebackMode ? '10-MIN COMEBACK SET' : 'TODAY\'S EXERCISES', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
                const SizedBox(height: 10),
                ...exList.map((e) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(child: Text(e.name, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 14.5))),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(color: HunterTheme.cyan.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(6)),
                                child: Text('${e.sets}×${e.reps} · ${e.restSec}s', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w700)),
                              ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text('${e.muscle} — ${e.cue}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
                        ],
                      ),
                    )),
              ],
            ),
          )
        else
          _box(child: Text(split.warmup.join('\n'), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14))),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('STREAK SHIELD (1/MONTH)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                  Text('${ps.freezeShieldsLeft} left', style: TextStyle(color: HunterTheme.emeraldLight, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 6),
              Text('Sick or exam crunch today? Use 1 Freeze Shield to protect your streak.', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: (ps.freezeShieldsLeft > 0 && !done) ? () => ref.read(personalSystemProvider.notifier).useFreezeShield(ps.currentDay) : null,
                child: const Text('Use Freeze Shield on Today'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 2: OFFLINE DAILY COACH ====================
  Widget _buildCoachTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final last7 = ps.coachLogs.take(7).toList();
    final avgSleep = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.sleepH) / last7.length;
    final avgWater = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.waterL) / last7.length;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: HunterTheme.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('OFFLINE DAILY TRAINER · +40 XP PER CHECK-IN', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
              const SizedBox(height: 6),
              Text('Hey ${bundle.profile.clientName}, how did today go?', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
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
              const SizedBox(height: 10),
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
                  hintText: 'Biggest struggle today? (tired, phone reels, exams)',
                  hintStyle: TextStyle(color: HunterTheme.textMuted),
                  filled: true,
                  fillColor: HunterTheme.abyss,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide(color: HunterTheme.surfaceLight)),
                ),
              ),
              const SizedBox(height: 12),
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
                  child: const Text('Get My Personal Coach Advice (+40 XP) →', style: TextStyle(fontWeight: FontWeight.w800)),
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
                Text('COACH VERDICT FOR TOMORROW', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11, fontWeight: FontWeight.w800)),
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
              const SizedBox(height: 8),
              Text(
                last7.isEmpty
                    ? 'Complete your first daily check-in above to unlock your weekly growth audit.'
                    : 'Avg Sleep: ${avgSleep.toStringAsFixed(1)}h · Avg Water: ${avgWater.toStringAsFixed(1)}L · Check-ins: ${last7.length}',
                style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13.5),
              ),
            ],
          ),
        ),
        ...ps.coachLogs.take(8).map((c) => _box(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${c.date} · ${c.workoutStatus} · ${c.meals} meals · ${c.sleepH.toStringAsFixed(1)}h sleep', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text(c.advice, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5, height: 1.45)),
                ],
              ),
            )),
      ],
    );
  }

  // ==================== TAB 3: LIBRARY ====================
  Widget _buildLibraryTab(PersonalSystemBundle bundle) {
    final groups = ['All', ...bundle.muscleLadders.map((m) => m.group)];
    final filtered = _selectedMuscle == 'All'
        ? bundle.muscleLadders
        : bundle.muscleLadders.where((m) => m.group == _selectedMuscle).toList();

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

  // ==================== TAB 4: FUEL ====================
  Widget _buildNutritionTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: HunterTheme.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('DAILY TARGET: ~${bundle.profile.dailyKcalTarget} kcal · ${bundle.profile.dailyProteinTarget}g Protein', style: TextStyle(color: HunterTheme.emeraldLight, fontWeight: FontWeight.w800, fontSize: 14)),
              const SizedBox(height: 8),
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
        ...bundle.mealPlan.map((m) {
          final text = ps.dietPref == 'veg' ? m.veg : (ps.dietPref == 'nonVeg' ? m.nonVeg : m.egg);
          final ticked = ps.tickedMealsToday.contains(m.time);
          return _box(
            child: CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              activeColor: HunterTheme.emerald,
              value: ticked,
              onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleMeal(m.time),
              title: Text('${m.time} · ${m.label} (${m.kcal} kcal / ${m.protein}g P)', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5)),
              subtitle: Text(text, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
            ),
          );
        }),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('HOMEMADE WEIGHT-GAIN SHAKES', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              ...bundle.shakeRecipes.map((s) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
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
              const SizedBox(height: 6),
              Text(bundle.profile.heightNote, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12, height: 1.4)),
              const SizedBox(height: 8),
              ...bundle.growthChecklist.map((g) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: HunterTheme.emerald,
                    value: ps.tickedGrowthToday.contains(g),
                    onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleGrowth(g),
                    title: Text(g, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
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
                    title: Text(g, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13)),
                  )),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 5: PERSONAL HUB (LICENSE CARD + 7 STATS + SHADOWS + JOURNAL) ====================
  Widget _buildProgressTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final startW = bundle.profile.currentWeightKg;
    final goalW = bundle.profile.targetWeightKg;
    final curW = ps.latestWeightKg;
    final pct = ((curW - startW) / (goalW - startW)).clamp(0.0, 1.0);
    final stats = ps.stats7;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Personal Hunter License Card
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
              Text('${curW.toStringAsFixed(1)} kg → ${goalW.toStringAsFixed(0)} kg · ${bundle.profile.currentHeightCm} → ${bundle.profile.targetHeightCm} cm goal', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 14, fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(value: pct, minHeight: 11, backgroundColor: HunterTheme.abyss, color: HunterTheme.emerald),
              ),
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
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(999),
                            child: LinearProgressIndicator(value: e.value / 100.0, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.purple),
                          ),
                        ),
                        const SizedBox(width: 8),
                        SizedBox(width: 34, child: Text('${e.value}', textAlign: TextAlign.right, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12))),
                      ],
                    ),
                  )),
            ],
          ),
        ),
        // Shadow Army Milestones
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('SHADOW ARMY MILESTONES', style: TextStyle(color: HunterTheme.purple, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ps.shadows.map((sh) {
                  final u = sh['unlocked'] == true;
                  return Container(
                    width: (MediaQuery.of(context).size.width - 74) / 2,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: HunterTheme.abyss,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: u ? HunterTheme.purple : HunterTheme.surfaceLight),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${sh['name']} ${u ? '✓' : '🔒'}', style: TextStyle(color: u ? HunterTheme.purple : HunterTheme.textMuted, fontWeight: FontWeight.w800, fontSize: 13.5)),
                        Text('Day ${sh['reqDays']} · ${sh['buff']}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
        // PRs
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('PERSONAL RECORDS (PRs)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _statTile('Pushups', '${ps.maxPushups}'),
                  _statTile('Squats', '${ps.maxSquats}'),
                  _statTile('Plank', '${ps.maxPlankSec}s'),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(width: double.infinity, child: OutlinedButton(onPressed: () => _showPrDialog(ps), child: const Text('Update Max PRs (+30 XP)'))),
            ],
          ),
        ),
        // Offline Growth Journal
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
        // Theme, Backup, Switch & Logout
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
          Text(val, style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 22, fontWeight: FontWeight.w900)),
          Text(label, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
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
