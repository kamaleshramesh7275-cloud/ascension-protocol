import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/services/system_audio_service.dart';
import 'personal_focus_tab.dart';
import 'personal_system_models.dart';
import 'personal_system_provider.dart';
import 'personal_widgets.dart';
import 'workout_voice_assistant.dart';

class PersonalHomeScreen extends ConsumerStatefulWidget {
  const PersonalHomeScreen({super.key});

  @override
  ConsumerState<PersonalHomeScreen> createState() => _PersonalHomeScreenState();
}

class _PersonalHomeScreenState extends ConsumerState<PersonalHomeScreen> {
  int _tab = 0;
  int _activeExIdx = 0;
  bool _comebackMode = false;
  int _timerSec = 30 * 60;
  int _timerTotalSec = 30 * 60;
  bool _isRestTimer = false;
  Timer? _timer;
  bool _running = false;
  String _selectedMuscle = 'All';

  // Option 1: Workout Voice Assistant state
  final WorkoutVoiceAssistant _voice = WorkoutVoiceAssistant();
  bool _voiceEnabled = true;
  bool _teluguMode = false;
  bool _aiBusy = false;
  bool _voiceListening = false;
  bool _aiListening = false;
  String _voiceStatus = 'Say "start", "log set", "12 reps", "form", "swap", "status", "motivate", or "finish"';
  String _geminiReply = 'Ask Gemini AI anything about your workout, diet, fatigue, or 55kg goal.';
  double _voiceSpeed = 0.50;
  int _tempoRep = 0;
  bool _tempoActive = false;
  int _plankLeft = 0;
  bool _plankActive = false;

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
  bool _tutorialChecked = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || _tutorialChecked) return;
      _tutorialChecked = true;
      final ps = ref.read(personalSystemProvider);
      if (ps.initialized && !ps.tutorialSeen) {
        _openStepByStepTutorial();
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _voice.dispose();
    _cStruggleCtrl.dispose();
    _askCtrl.dispose();
    _journalCtrl.dispose();
    super.dispose();
  }

  void _startTimer(int seconds, {bool isRest = false}) {
    _timer?.cancel();
    setState(() {
      _timerSec = seconds;
      _timerTotalSec = seconds > 0 ? seconds : 1;
      _isRestTimer = isRest;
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
        if (_voiceEnabled && isRest) {
          _voice.speakRestCountdownTick(0);
        }
        _showSystemWindow(
          isRest ? 'REST COMPLETE' : 'SESSION COMPLETE',
          isRest ? 'Rest over! Step back in and crush your next set.' : 'Awesome work! Mark Day done to claim +120 XP.',
        );
      } else {
        setState(() => _timerSec--);
        if (_voiceEnabled && isRest && (_timerSec == 10 || _timerSec == 3 || _timerSec == 2 || _timerSec == 1)) {
          _voice.speakRestCountdownTick(_timerSec);
        }
      }
    });
  }

  void _pauseTimer() {
    _timer?.cancel();
    setState(() => _running = false);
  }

  void _addTimerSeconds(int sec) {
    setState(() {
      _timerSec += sec;
      if (_timerSec > _timerTotalSec) _timerTotalSec = _timerSec;
    });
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

  void _openStepByStepTutorial() {
    const steps = <Map<String, dynamic>>[
      {
        'tab': 0,
        'icon': Icons.home_rounded,
        'title': 'Welcome to Your Personal OS',
        'sub': 'Track your 40 kg → 55 kg weight & 159 → 170 cm height transformation.',
        'bullets': [
          '1. Tap Log Weight anytime to auto-update your daily calorie & protein targets.',
          '2. Watch your 4 Execution Rings & 7-Stat Spider Radar grow every day.',
          '3. Use Today\'s Command Center to jump straight into Workout or Study Focus.',
        ],
      },
      {
        'tab': 1,
        'icon': Icons.fitness_center_rounded,
        'title': 'Pro Workout Engine',
        'sub': 'Guided 30-minute home workouts built for beginners.',
        'bullets': [
          '1. Tap Complete Next Set + Rest to log your set and auto-start the rest ring.',
          '2. Tap the tune icon on any exercise to Swap or Level Up (L1–L5) variations.',
          '3. Busy with school exams? Toggle 10m Exam/Bad-Day Mode or use Streak Shield.',
        ],
      },
      {
        'tab': 1,
        'icon': Icons.record_voice_over_rounded,
        'title': 'Voice Assistant & Gemini AI',
        'sub': 'Hands-free workout control + 15/day AI Coach.',
        'bullets': [
          '1. Tap Speak Command: say "Start", "Log set", "12 reps", "Next", "Form cue", or "Finish".',
          '2. Use Tempo (1–10 rep pacer), Plank (30s hold), 1.0x speed, and EN/TE audio toggle.',
          '3. Tap Ask Gemini Voice (15/day) for custom fatigue, diet, or form advice.',
        ],
      },
      {
        'tab': 2,
        'icon': Icons.timer_rounded,
        'title': 'Student Focus Sanctum',
        'sub': 'Study without phone distraction and earn guilt-free breaks.',
        'bullets': [
          '1. Pick a subject (Maths, Science, Coding, Exam Prep) and set a study goal.',
          '2. Stay inside the app during the timer for a +15 XP Clean Sprint bonus.',
          '3. Every 2 min of focused study earns 1 min of Guilt-Free Break time.',
        ],
      },
      {
        'tab': 3,
        'icon': Icons.restaurant_rounded,
        'title': 'Daily Coach & Dynamic Fuel',
        'sub': 'Hit your calorie surplus and sleep recovery every night.',
        'bullets': [
          '1. Coach Tab: Complete Nightly Check-In (0–100 Day Score) for +40 XP.',
          '2. Fuel Tab: Switch Veg / Egg / Non-Veg, tick meals, and tap +250ml Water.',
          '3. Use Quick Food presets (Banana, Eggs, Mass Shake) to hit your daily target.',
        ],
      },
      {
        'tab': 5,
        'icon': Icons.military_tech_rounded,
        'title': 'Shadows, Ranks & 13 VIP Themes',
        'sub': 'Level up from E-Rank Recruit to S-Rank Monarch.',
        'bullets': [
          '1. Unlock Shadows (Igris, Tank, Iron, Beru) at 14, 30, 60, and 90 days.',
          '2. Open the Palette icon at the top right anytime to switch between all 13 VIP Themes.',
          '3. Need this guide again? Tap the (?) icon at the top right anytime!',
        ],
      },
    ];

    int idx = 0;
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) {
          final s = steps[idx];
          final bullets = s['bullets'] as List<String>;
          return AlertDialog(
            backgroundColor: HunterTheme.surface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
              side: BorderSide(color: HunterTheme.cyan, width: 1.5),
            ),
            titlePadding: const EdgeInsets.fromLTRB(18, 14, 10, 4),
            title: Row(
              children: [
                Text(
                  'GUIDE · STEP ${idx + 1} OF ${steps.length}',
                  style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                ),
                const Spacer(),
                TextButton(
                  onPressed: () {
                    ref.read(personalSystemProvider.notifier).markTutorialSeen();
                    Navigator.of(ctx).pop();
                  },
                  child: Text('Skip', style: TextStyle(color: HunterTheme.textMuted, fontWeight: FontWeight.w700)),
                ),
              ],
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(999),
                  child: LinearProgressIndicator(
                    value: (idx + 1) / steps.length,
                    minHeight: 5,
                    backgroundColor: HunterTheme.abyss,
                    color: HunterTheme.cyan,
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: HunterTheme.cyan.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(s['icon'] as IconData, color: HunterTheme.cyanLight, size: 24),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(s['title'] as String, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 16, fontWeight: FontWeight.w900)),
                          const SizedBox(height: 2),
                          Text(s['sub'] as String, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                ...bullets.map((b) => Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(b, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.8, height: 1.38)),
                    )),
              ],
            ),
            actions: [
              if (idx > 0)
                TextButton(
                  onPressed: () {
                    setDlgState(() => idx--);
                    setState(() => _tab = steps[idx]['tab'] as int);
                  },
                  child: const Text('Back'),
                ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                onPressed: () {
                  if (idx < steps.length - 1) {
                    setDlgState(() => idx++);
                    setState(() => _tab = steps[idx]['tab'] as int);
                  } else {
                    setState(() => _tab = 0);
                    ref.read(personalSystemProvider.notifier).markTutorialSeen();
                    Navigator.of(ctx).pop();
                  }
                },
                child: Text(idx < steps.length - 1 ? 'Next →' : 'Start Leveling Up!', style: const TextStyle(fontWeight: FontWeight.w800)),
              ),
            ],
          );
        },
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

  void _openExerciseLibraryModal(PersonalSystemBundle bundle) {
    showModalBottomSheet(
      context: context,
      backgroundColor: HunterTheme.abyss,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) {
          final groups = ['All', ...bundle.muscleLadders.map((m) => m.group)];
          final filtered = _selectedMuscle == 'All'
              ? bundle.muscleLadders
              : bundle.muscleLadders.where((m) => m.group == _selectedMuscle).toList();
          return DraggableScrollableSheet(
            expand: false,
            initialChildSize: 0.85,
            maxChildSize: 0.95,
            builder: (_, scrollCtrl) => Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 16, 18, 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('10-Muscle Exercise Library', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w900)),
                      IconButton(onPressed: () => Navigator.pop(ctx), icon: Icon(Icons.close, color: HunterTheme.textMuted)),
                    ],
                  ),
                ),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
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
                                onSelected: (_) {
                                  setState(() => _selectedMuscle = g);
                                  setModalState(() {});
                                },
                              ),
                            ))
                        .toList(),
                  ),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: ListView(
                    controller: scrollCtrl,
                    padding: const EdgeInsets.all(16),
                    children: filtered
                        .map((m) => _box(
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
                            ))
                        .toList(),
                  ),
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
      _buildHomeTab(ps, bundle),
      _buildWorkoutTab(ps, bundle),
      const PersonalFocusTab(),
      _buildCoachTab(ps, bundle),
      _buildNutritionTab(ps, bundle),
      _buildProgressTab(ps, bundle),
    ];

    return PopScope(
      canPop: _tab == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && _tab != 0) {
          setState(() => _tab = 0);
        }
      },
      child: Scaffold(
        backgroundColor: HunterTheme.abyss,
        appBar: AppBar(
          backgroundColor: HunterTheme.abyss,
          elevation: 0,
          leading: _tab != 0
              ? IconButton(
                  tooltip: 'Back to Home',
                  icon: Icon(Icons.arrow_back_ios_new_rounded, color: HunterTheme.cyanLight, size: 20),
                  onPressed: () => setState(() => _tab = 0),
                )
              : null,
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${bundle.profile.clientName.toUpperCase()} · PERSONAL OS', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 15, fontWeight: FontWeight.w900, letterSpacing: 0.4)),
              Text('Day ${ps.currentDay}/${ps.maxUnlockedDay} · Lv ${ps.level} · ${ps.rankTitle}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.2, fontWeight: FontWeight.w700)),
            ],
          ),
          actions: [
            IconButton(tooltip: 'App Tutorial', icon: Icon(Icons.help_outline_rounded, color: HunterTheme.cyanLight), onPressed: _openStepByStepTutorial),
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
            NavigationDestination(icon: Icon(Icons.home_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.home, color: HunterTheme.cyanLight), label: 'Home'),
            NavigationDestination(icon: Icon(Icons.fitness_center_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.fitness_center, color: HunterTheme.cyanLight), label: 'Workout'),
            NavigationDestination(icon: Icon(Icons.timer_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.timer, color: HunterTheme.cyanLight), label: 'Focus'),
            NavigationDestination(icon: Icon(Icons.psychology_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.psychology, color: HunterTheme.cyanLight), label: 'Coach'),
            NavigationDestination(icon: Icon(Icons.restaurant_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.restaurant, color: HunterTheme.cyanLight), label: 'Fuel'),
            NavigationDestination(icon: Icon(Icons.military_tech_outlined, color: HunterTheme.textMuted), selectedIcon: Icon(Icons.military_tech, color: HunterTheme.cyanLight), label: 'Hub'),
          ],
        ),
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

  // ==================== TAB 1: FLAGSHIP PERSONAL HOME COMMAND CENTER ====================
  Widget _buildHomeTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final p = bundle.profile;
    final hr = DateTime.now().hour;
    final greeting = hr < 12 ? 'Good Morning' : (hr < 17 ? 'Good Afternoon' : 'Good Evening');
    final phaseIdx = ((ps.currentDay - 1) ~/ 30).clamp(0, bundle.phases.length - 1);
    final phase = bundle.phases[phaseIdx];
    final split = bundle.weeklySplit[(ps.currentDay - 1) % bundle.weeklySplit.length];
    final exList = _comebackMode ? split.comebackExercises : split.exercises;

    // Set progress for workout ring
    int totalSets = 0;
    int doneSets = 0;
    for (final e in exList) {
      final n = int.tryParse(e.sets) ?? 3;
      totalSets += n;
      for (var i = 0; i < n; i++) {
        if (ps.completedSets.contains('${ps.currentDay}:${e.name}:$i')) doneSets++;
      }
    }
    final workoutProg = ps.completedDays.contains(ps.currentDay)
        ? 1.0
        : (totalSets == 0 ? 0.0 : doneSets / totalSets);
    final calProg = (ps.consumedKcal / ps.dynamicKcalTarget).clamp(0.0, 1.0);
    final proProg = (ps.consumedProtein / ps.dynamicProteinTarget).clamp(0.0, 1.0);
    final watProg = (ps.waterMlToday / ps.waterTargetMl).clamp(0.0, 1.0);

    final startW = p.currentWeightKg;
    final goalW = p.targetWeightKg;
    final curW = ps.latestWeightKg;
    final wPct = ((curW - startW) / (goalW - startW)).clamp(0.0, 1.0);

    final stats = ps.stats7;
    final sortedStats = stats.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
    final strongest = sortedStats.first;
    final weakest = sortedStats.last;

    // Coach Day Scores
    final scores = ps.coachLogs.take(7).map((c) {
      final m = RegExp(r'DAY SCORE:\s*(\d+)').firstMatch(c.advice);
      return m != null ? (int.tryParse(m.group(1) ?? '0') ?? 0) : 70;
    }).toList();
    final avgScore = scores.isEmpty ? 0 : (scores.reduce((a, b) => a + b) / scores.length).round();

    // Next Shadow Unlock
    final nextShadow = ps.shadows.firstWhere(
      (s) => s['unlocked'] != true,
      orElse: () => {'name': 'All Shadows', 'reqDays': 120, 'buff': 'Complete Mastery'},
    );
    final daysLeftShadow = ((nextShadow['reqDays'] as int) - ps.completedDays.length).clamp(0, 120);

    // Next meal due
    final nextMeal = hr < 10
        ? bundle.mealPlan[1]
        : (hr < 13 ? bundle.mealPlan[2] : (hr < 16 ? bundle.mealPlan[3] : (hr < 19 ? bundle.mealPlan[4] : bundle.mealPlan[5])));

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // 1. Hero Identity & Day Counter Banner
        Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [HunterTheme.surface, HunterTheme.cyan.withValues(alpha: 0.16)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: HunterTheme.cyan, width: 1.4),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('VIP PERSONAL SYSTEM · ${bundle.code}', style: TextStyle(color: HunterTheme.gold, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1)),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                    decoration: BoxDecoration(color: HunterTheme.cyan, borderRadius: BorderRadius.circular(999)),
                    child: Text('DAY ${ps.currentDay} / 120', style: TextStyle(color: HunterTheme.abyss, fontSize: 11, fontWeight: FontWeight.w900)),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text('$greeting, ${p.clientName}!', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 22, fontWeight: FontWeight.w900)),
              Text('Age ${p.age} · ${p.occupation} · ${phase.name}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12.5, fontWeight: FontWeight.w600)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Text('Lv ${ps.level} · ${ps.rankTitle}', style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.w800, fontSize: 12.5)),
                  const Spacer(),
                  Text('${ps.totalXp} XP · ${ps.completedDays.length} days done', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11.5, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 6),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: ps.levelProgress, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.gold)),
            ],
          ),
        ),

        // 2. Body Transformation Goals (Weight + Height + Phase Checkpoints)
        _box(
          border: HunterTheme.emerald.withValues(alpha: 0.7),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('BODY & GROWTH GOALS', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                  TextButton.icon(
                    style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 0), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                    onPressed: () => _showWeightDialog(curW),
                    icon: Icon(Icons.add_circle_outline, size: 15, color: HunterTheme.cyanLight),
                    label: Text('Log Weight', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Current Weight', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
                        Text('${curW.toStringAsFixed(1)} kg', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 22, fontWeight: FontWeight.w900)),
                      ],
                    ),
                  ),
                  Icon(Icons.arrow_forward, color: HunterTheme.emeraldLight, size: 20),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text('Goal Weight', style: TextStyle(color: HunterTheme.textMuted, fontSize: 11)),
                        Text('${goalW.toStringAsFixed(0)} kg', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 22, fontWeight: FontWeight.w900)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: wPct, minHeight: 10, backgroundColor: HunterTheme.abyss, color: HunterTheme.emerald)),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Gained: ${ps.weightGainedKg >= 0 ? '+' : ''}${ps.weightGainedKg.toStringAsFixed(1)} kg (${(wPct * 100).round()}%)', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11.5, fontWeight: FontWeight.w700)),
                  Text('Height Goal: ${ps.measuredHeightCm ?? p.currentHeightCm} → ${p.targetHeightCm} cm', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: const [
                  'D30: 41.8kg',
                  'D60: 43.8kg',
                  'D90: 46.0kg',
                  'D120: 48+kg',
                ].map((c) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: HunterTheme.abyss, borderRadius: BorderRadius.circular(8), border: Border.all(color: HunterTheme.surfaceLight)),
                      child: Text(c, style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5, fontWeight: FontWeight.w700)),
                    )).toList(),
              ),
            ],
          ),
        ),

        // 3. 4-Ring Daily Execution Analytics
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('TODAY\'S LIVE EXECUTION RINGS', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _ringItem('Workout', workoutProg, '${(workoutProg * 100).round()}%', HunterTheme.cyan),
                  _ringItem('Calories', calProg, '${ps.consumedKcal}', HunterTheme.gold),
                  _ringItem('Protein', proProg, '${ps.consumedProtein}g', HunterTheme.emerald),
                  _ringItem('Water', watProg, '${(ps.waterMlToday / 1000).toStringAsFixed(1)}L', HunterTheme.purple),
                ],
              ),
            ],
          ),
        ),

        // 4. 7-Stat RPG Spider Radar + Smart Insight
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('7-STAT PERSONAL SPIDER RADAR', style: TextStyle(color: HunterTheme.purple, fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
              SevenStatRadarChart(
                stats: stats,
                accentColor: HunterTheme.cyan,
                gridColor: HunterTheme.surfaceLight,
                textColor: HunterTheme.textPrimary,
              ),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: HunterTheme.abyss, borderRadius: BorderRadius.circular(10), border: Border.all(color: HunterTheme.surfaceLight)),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Strongest: ${strongest.key} (${strongest.value})', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w700)),
                    Text('Boost Today: ${weakest.key} (${weakest.value})', style: TextStyle(color: HunterTheme.gold, fontSize: 12, fontWeight: FontWeight.w700)),
                  ],
                ),
              ),
            ],
          ),
        ),

        // 5. Today's Mission Snapshot & Next Shadow Unlock
        _box(
          border: HunterTheme.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('TODAY\'S MISSION SNAPSHOT', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w900)),
              const SizedBox(height: 6),
              Text('Workout: ${split.dayKey} · ${split.title}', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w800, fontSize: 14)),
              const SizedBox(height: 3),
              Text('Next Meal: ${nextMeal.time} — ${nextMeal.label} (${nextMeal.kcal} kcal / ${nextMeal.protein}g P)', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
              const SizedBox(height: 3),
              Text('Next Shadow: ${nextShadow['name']} in $daysLeftShadow days (${nextShadow['buff']})', style: TextStyle(color: HunterTheme.purple, fontSize: 12, fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss, padding: const EdgeInsets.symmetric(vertical: 12)),
                  onPressed: () => setState(() => _tab = 1),
                  icon: const Icon(Icons.play_arrow_rounded),
                  label: Text('Start Day ${ps.currentDay} Workout →', style: const TextStyle(fontWeight: FontWeight.w900)),
                ),
              ),
            ],
          ),
        ),

        // 6. 7-Day Day-Score Analytics Bar Chart
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('WEEKLY DAY-SCORE ANALYTICS', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
                  Text(scores.isEmpty ? 'No check-ins yet' : 'Avg: $avgScore / 100', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12, fontWeight: FontWeight.w800)),
                ],
              ),
              const SizedBox(height: 10),
              DayScoreBarChart(
                scores: scores,
                barColor: HunterTheme.cyan,
                trackColor: HunterTheme.abyss,
                textColor: HunterTheme.textPrimary,
              ),
            ],
          ),
        ),

        // 7. Quick Command Grid
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('QUICK COMMANDS', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 3,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                childAspectRatio: 1.35,
                children: [
                  _cmdTile(Icons.fitness_center, 'Workout', () => setState(() => _tab = 1)),
                  _cmdTile(Icons.timer, 'Study Focus', () => setState(() => _tab = 2)),
                  _cmdTile(Icons.monitor_weight, 'Log Weight', () => _showWeightDialog(curW)),
                  _cmdTile(Icons.water_drop, '+250ml Water', () => ref.read(personalSystemProvider.notifier).addWater(250)),
                  _cmdTile(Icons.psychology, 'Ask Coach', () => setState(() => _tab = 3)),
                  _cmdTile(Icons.menu_book, '10-Muscle Lib', () => _openExerciseLibraryModal(bundle)),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _ringItem(String label, double prog, String centerTxt, Color col) => Column(
        children: [
          CircularRingGauge(
            progress: prog,
            size: 64,
            strokeWidth: 6.5,
            color: col,
            trackColor: HunterTheme.abyss,
            child: Text(centerTxt, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11.5, fontWeight: FontWeight.w900)),
          ),
          const SizedBox(height: 6),
          Text(label, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11, fontWeight: FontWeight.w700)),
        ],
      );

  Widget _cmdTile(IconData icon, String label, VoidCallback onTap) => InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(color: HunterTheme.abyss, borderRadius: BorderRadius.circular(10), border: Border.all(color: HunterTheme.surfaceLight)),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: HunterTheme.cyanLight, size: 20),
              const SizedBox(height: 4),
              Text(label, textAlign: TextAlign.center, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 10.8, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      );

  // ==================== TAB 2: HEAVY-APP WORKOUT STUDIO ====================
  Widget _buildWorkoutTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final phaseIdx = ((ps.currentDay - 1) ~/ 30).clamp(0, bundle.phases.length - 1);
    final phase = bundle.phases[phaseIdx];
    final split = bundle.weeklySplit[(ps.currentDay - 1) % bundle.weeklySplit.length];
    final exList = _comebackMode ? split.comebackExercises : split.exercises;
    final done = ps.completedDays.contains(ps.currentDay);
    final canGoNext = ps.currentDay < ps.maxUnlockedDay;
    final diff = ps.dayDifficulty[ps.currentDay];

    int totalSets = 0;
    int doneSets = 0;
    for (final e in exList) {
      final n = int.tryParse(e.sets) ?? 3;
      totalSets += n;
      for (var i = 0; i < n; i++) {
        if (ps.completedSets.contains('${ps.currentDay}:${e.name}:$i')) doneSets++;
      }
    }
    final volPct = totalSets == 0 ? 0.0 : (doneSets / totalSets).clamp(0.0, 1.0);
    final timerPct = _timerTotalSec <= 0 ? 0.0 : (_timerSec / _timerTotalSec).clamp(0.0, 1.0);
    final safeIdx = exList.isEmpty ? 0 : _activeExIdx.clamp(0, exList.length - 1);
    final activeEx = exList.isEmpty ? null : exList[safeIdx];
    final estKcal = split.isRest ? 40 : (_comebackMode ? 65 : 140 + (doneSets * 8));

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // 1. Gradient Workout Hero Card
        Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [HunterTheme.surface, HunterTheme.purple.withValues(alpha: 0.18)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: HunterTheme.cyan, width: 1.4),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('${phase.name.toUpperCase()} · ${_comebackMode ? '10 MIN' : '30 MIN'}', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w900)),
                  TextButton.icon(
                    style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 0), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                    onPressed: () => _openExerciseLibraryModal(bundle),
                    icon: Icon(Icons.menu_book, size: 15, color: HunterTheme.gold),
                    label: Text('10-Muscle Library', style: TextStyle(color: HunterTheme.gold, fontSize: 11.5, fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text('Day ${ps.currentDay} · ${split.dayKey} — ${split.title}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w900)),
              Text(split.focus, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
              const SizedBox(height: 10),
              // Quick Workout Stats Pills
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  _miniStatPill(Icons.local_fire_department, '~$estKcal kcal', HunterTheme.gold),
                  _miniStatPill(Icons.layers, '$doneSets/$totalSets sets', HunterTheme.emeraldLight),
                  _miniStatPill(Icons.timer_outlined, _comebackMode ? '10m Express' : '30m Full', HunterTheme.cyanLight),
                ],
              ),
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
                        ClipRRect(borderRadius: BorderRadius.circular(999), child: LinearProgressIndicator(value: volPct, minHeight: 8, backgroundColor: HunterTheme.abyss, color: HunterTheme.emerald)),
                        const SizedBox(height: 4),
                        Text(ps.maxUnlockedDay < 120 ? '🔒 Day ${ps.maxUnlockedDay + 1} unlocks tomorrow' : 'All 120 days unlocked', style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5)),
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
                    onSelected: (v) => setState(() {
                      _comebackMode = v;
                      _activeExIdx = 0;
                    }),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(backgroundColor: done ? HunterTheme.emerald : HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                    onPressed: () async {
                      final nowDone = await ref.read(personalSystemProvider.notifier).toggleDayComplete(ps.currentDay);
                      if (nowDone) {
                        await SystemAudioService.playCue(SystemSfxCue.levelUp, haptic: SystemHapticPattern.victoryBurst);
                        if (_voiceEnabled) {
                          _voice.speakPostWorkoutSummary(ps.currentDay, split, doneSets, estKcal, 120);
                        }
                        _showSystemWindow('DAY ${ps.currentDay} CLEARED', '+120 XP earned! Next day unlocks tomorrow so you recover & grow.');
                      }
                    },
                    icon: Icon(done ? Icons.check_circle : Icons.radio_button_unchecked, size: 18),
                    label: Text(done ? 'Completed' : 'Finish Day (+120 XP)', style: const TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
            ],
          ),
        ),

        // 1.5 Normal Workout Voice Assistant HUD (Offline Hands-Free)
        _buildVoiceAssistantCard(ps, bundle, split, exList, safeIdx, doneSets, totalSets, estKcal),

        // 1.6 Separate Gemini AI Voice Coach (Pradeep Only · 15/day)
        if (bundle.code == 'PRD-2034-8X9K')
          _buildGeminiVoiceCard(ps),

        // 2. Active Exercise Spotlight (One-Handed Guided Mode)
        if (activeEx != null) ...[
          _box(
            border: HunterTheme.purple,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('ACTIVE SPOTLIGHT · ${safeIdx + 1} OF ${exList.length}', style: TextStyle(color: HunterTheme.purple, fontSize: 10.8, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                    Row(
                      children: [
                        IconButton(
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                          onPressed: safeIdx > 0 ? () => setState(() => _activeExIdx = safeIdx - 1) : null,
                          icon: Icon(Icons.skip_previous_rounded, color: safeIdx > 0 ? HunterTheme.textPrimary : HunterTheme.textMuted.withValues(alpha: 0.3)),
                        ),
                        IconButton(
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                          onPressed: safeIdx < exList.length - 1 ? () => setState(() => _activeExIdx = safeIdx + 1) : null,
                          icon: Icon(Icons.skip_next_rounded, color: safeIdx < exList.length - 1 ? HunterTheme.textPrimary : HunterTheme.textMuted.withValues(alpha: 0.3)),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  ps.exerciseOverrides['${ps.currentDay}:${activeEx.name}'] ?? activeEx.name,
                  style: TextStyle(color: HunterTheme.textPrimary, fontSize: 17.5, fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 3),
                Text('${activeEx.sets}×${activeEx.reps} · Rest ${activeEx.restSec}s — ${activeEx.cue}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.purple, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 11)),
                        onPressed: () => _completeNextSetAndRest(ps, exList, safeIdx),
                        icon: const Icon(Icons.check_rounded, size: 18),
                        label: const Text('Complete Next Set + Rest', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                      ),
                    ),
                    const SizedBox(width: 8),
                    OutlinedButton.icon(
                      onPressed: () => _openRepCounterDialog(ps.exerciseOverrides['${ps.currentDay}:${activeEx.name}'] ?? activeEx.name),
                      icon: const Icon(Icons.exposure_plus_1, size: 18),
                      label: const Text('Reps'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],

        // 3. Pro Circular Timer Ring + Presets
        _box(
          child: Row(
            children: [
              CircularRingGauge(
                progress: timerPct,
                size: 88,
                strokeWidth: 7,
                color: _isRestTimer ? HunterTheme.gold : HunterTheme.cyan,
                trackColor: HunterTheme.abyss,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_fmt(_timerSec), style: TextStyle(color: HunterTheme.textPrimary, fontSize: 17, fontWeight: FontWeight.w900)),
                    Text(_isRestTimer ? 'REST' : 'SESSION', style: TextStyle(color: _isRestTimer ? HunterTheme.gold : HunterTheme.cyanLight, fontSize: 9, fontWeight: FontWeight.w800)),
                  ],
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: _running
                      ? [
                          ElevatedButton(onPressed: _pauseTimer, style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.crimson, foregroundColor: Colors.white), child: const Text('Pause')),
                          OutlinedButton(onPressed: () => _addTimerSeconds(15), child: const Text('+15s')),
                          OutlinedButton(
                            onPressed: () {
                              _pauseTimer();
                              setState(() {
                                _timerSec = (_comebackMode ? 10 : 30) * 60;
                                _timerTotalSec = _timerSec;
                                _isRestTimer = false;
                              });
                            },
                            child: const Text('Reset'),
                          ),
                        ]
                      : [
                          OutlinedButton(onPressed: () => _startTimer(45, isRest: true), child: const Text('45s')),
                          OutlinedButton(onPressed: () => _startTimer(60, isRest: true), child: const Text('60s')),
                          OutlinedButton(onPressed: () => _startTimer(90, isRest: true), child: const Text('90s')),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
                            onPressed: () => _startTimer((_comebackMode ? 10 : 30) * 60),
                            child: Text(_comebackMode ? 'Start 10m' : 'Start 30m', style: const TextStyle(fontWeight: FontWeight.w800)),
                          ),
                        ],
                ),
              ),
            ],
          ),
        ),

        // 4. Warm-Up + Pro Exercise Cards (with Swap/Level-Up!) + Cool-Down
        if (!split.isRest) ...[
          _box(
            child: ExpansionTile(
              tilePadding: EdgeInsets.zero,
              title: Text(
                'WARM-UP (4 MIN) · ${split.warmup.asMap().entries.where((e) => ps.tickedWarmups.contains('${ps.currentDay}:${e.key}')).length}/${split.warmup.length} done',
                style: TextStyle(color: HunterTheme.gold, fontSize: 11.5, fontWeight: FontWeight.w800),
              ),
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
          ...exList.asMap().entries.map((entry) {
            final idx = entry.key;
            final e = entry.value;
            final nSets = int.tryParse(e.sets) ?? 3;
            final displayName = ps.exerciseOverrides['${ps.currentDay}:${e.name}'] ?? e.name;
            final ladder = bundle.muscleLadders.where((m) => e.muscle.toLowerCase().contains(m.group.split(' ').first.toLowerCase())).toList();
            return _box(
              border: idx == safeIdx ? HunterTheme.purple : HunterTheme.surfaceLight,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(color: HunterTheme.cyan, borderRadius: BorderRadius.circular(6)),
                        child: Text('0${idx + 1}', style: TextStyle(color: HunterTheme.abyss, fontWeight: FontWeight.w900, fontSize: 11)),
                      ),
                      const SizedBox(width: 8),
                      Expanded(child: Text(displayName, style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w800, fontSize: 15))),
                      if (ladder.isNotEmpty)
                        IconButton(
                          tooltip: 'Swap / Level Up Variation',
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                          icon: Icon(Icons.tune_rounded, size: 18, color: HunterTheme.gold),
                          onPressed: () => _openSwapDialog(ps.currentDay, e.name, ladder.first),
                        ),
                      Text('${e.sets}×${e.reps}', style: TextStyle(color: HunterTheme.cyanLight, fontWeight: FontWeight.w800, fontSize: 12.5)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text('${e.muscle} · Rest ${e.restSec}s — ${e.cue}', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
                  if (ladder.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text('Avoid: ${ladder.first.mistake}', style: TextStyle(color: HunterTheme.crimson, fontSize: 11.2)),
                    Text('Fix: ${ladder.first.fix}', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11.5)),
                  ],
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    children: List.generate(nSets, (si) {
                      final sk = '${ps.currentDay}:${e.name}:$si';
                      final sDone = ps.completedSets.contains(sk);
                      return FilterChip(
                        selected: sDone,
                        selectedColor: HunterTheme.emerald.withValues(alpha: 0.35),
                        backgroundColor: HunterTheme.abyss,
                        label: Text('S${si + 1}${sDone ? ' ✓' : ''}', style: TextStyle(color: sDone ? HunterTheme.emeraldLight : HunterTheme.textPrimary, fontSize: 12, fontWeight: FontWeight.w800)),
                        onSelected: (_) {
                          ref.read(personalSystemProvider.notifier).toggleSet(sk);
                          setState(() => _activeExIdx = idx);
                          if (!sDone) _startTimer(e.restSec, isRest: true);
                        },
                      );
                    }),
                  ),
                ],
              ),
            );
          }),
          _box(
            child: ExpansionTile(
              tilePadding: EdgeInsets.zero,
              title: Text(
                'COOL-DOWN & HEIGHT POSTURE (4 MIN) · ${split.cooldown.asMap().entries.where((e) => ps.tickedCooldowns.contains('${ps.currentDay}:${e.key}')).length}/${split.cooldown.length} done',
                style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 11.5, fontWeight: FontWeight.w800),
              ),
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
          _box(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('HOW DID TODAY FEEL?', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.8, fontWeight: FontWeight.w800)),
                    TextButton(onPressed: () => _showPrDialog(ps), child: const Text('Update Max PRs (+30 XP)', style: TextStyle(fontSize: 11.5))),
                  ],
                ),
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
                    child: Text('Progression tip: Tap the tune icon on any exercise card to level up 1 step!', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 12)),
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

  Widget _miniStatPill(IconData icon, String txt, Color col) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(color: HunterTheme.abyss, borderRadius: BorderRadius.circular(999), border: Border.all(color: HunterTheme.surfaceLight)),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 13, color: col),
            const SizedBox(width: 4),
            Text(txt, style: TextStyle(color: col, fontSize: 11, fontWeight: FontWeight.w800)),
          ],
        ),
      );

  void _openSwapDialog(int day, String origName, MuscleLadder ladder) {
    showModalBottomSheet(
      context: context,
      backgroundColor: HunterTheme.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('LEVEL UP OR SWAP (${ladder.group.toUpperCase()})', style: TextStyle(color: HunterTheme.gold, fontSize: 11, fontWeight: FontWeight.w900)),
            const SizedBox(height: 6),
            Text('Choose the variation that matches your current strength:', style: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5)),
            const SizedBox(height: 10),
            ...ladder.levels.map((l) => ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: CircleAvatar(backgroundColor: HunterTheme.cyan, radius: 14, child: Text('L${l.level}', style: TextStyle(color: HunterTheme.abyss, fontSize: 11, fontWeight: FontWeight.w900))),
                  title: Text('${l.name} (${l.target})', style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5)),
                  subtitle: Text(l.cue, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
                  onTap: () {
                    ref.read(personalSystemProvider.notifier).setExerciseOverride(day, origName, l.name);
                    Navigator.pop(ctx);
                  },
                )),
            TextButton(
              onPressed: () {
                ref.read(personalSystemProvider.notifier).setExerciseOverride(day, origName, origName);
                Navigator.pop(ctx);
              },
              child: const Text('Reset to Default'),
            ),
          ],
        ),
      ),
    );
  }

  void _openRepCounterDialog(String exerciseName) {
    int count = 0;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setD) => AlertDialog(
          backgroundColor: HunterTheme.surface,
          title: Text('Rep Counter · $exerciseName', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 16)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('$count', style: TextStyle(color: HunterTheme.emeraldLight, fontSize: 48, fontWeight: FontWeight.w900)),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  OutlinedButton(onPressed: count > 0 ? () => setD(() => count--) : null, child: const Text('-1')),
                  const SizedBox(width: 14),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss, padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12)),
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      setD(() => count++);
                    },
                    child: const Text('+1 REP', style: TextStyle(fontWeight: FontWeight.w900)),
                  ),
                ],
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => setD(() => count = 0), child: const Text('Reset')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.emerald, foregroundColor: HunterTheme.abyss),
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Done', style: TextStyle(fontWeight: FontWeight.w800)),
            ),
          ],
        ),
      ),
    );
  }

  // ==================== TAB 3: COACH v2 ====================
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
        _box(
          border: HunterTheme.purple,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('ASK YOUR COACH ANYTHING (+5 XP)', style: TextStyle(color: HunterTheme.purple, fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                  if (bundle.code == 'PRD-2034-8X9K')
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: HunterTheme.cyan.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text('Gemini AI ${ps.aiRemainingToday}/15 today', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800)),
                    ),
                ],
              ),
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
                      final txt = _askCtrl.text.trim();
                      if (txt.isEmpty) return;
                      _askCtrl.clear();
                      if (bundle.code == 'PRD-2034-8X9K') {
                        final ans = await ref.read(personalSystemProvider.notifier).askPersonalGemini(prompt: txt, telugu: _teluguMode);
                        if (!mounted) return;
                        _showSystemWindow('GEMINI AI COACH', ans);
                        if (_voiceEnabled) _voice.speak(ans);
                      } else {
                        await ref.read(personalSystemProvider.notifier).askCoach(txt);
                      }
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
                    child: Text('${isCoach ? 'COACH: ' : 'YOU: '}${m['text'] ?? ''}', style: TextStyle(color: HunterTheme.textPrimary, fontSize: 12.8, height: 1.4)),
                  );
                }),
              ],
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
                  Text('NIGHTLY CHECK-IN · 0-100 DAY SCORE (+40 XP)', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.2, fontWeight: FontWeight.w800, letterSpacing: 0.6)),
                  TextButton.icon(
                    style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 0), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                    onPressed: () => setState(() => _tab = 0),
                    icon: Icon(Icons.arrow_back_rounded, size: 15, color: HunterTheme.cyanLight),
                    label: Text('Back to Home', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11.5, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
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

  // ==================== TAB 4: FUEL v2 ====================
  Widget _buildNutritionTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final kTarget = ps.dynamicKcalTarget;
    final pTarget = ps.dynamicProteinTarget;
    final kCons = ps.consumedKcal;
    final pCons = ps.consumedProtein;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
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

  // ==================== TAB 5: HUB ====================
  Widget _buildProgressTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final startW = bundle.profile.currentWeightKg;
    final goalW = bundle.profile.targetWeightKg;
    final curW = ps.latestWeightKg;
    final pct = ((curW - startW) / (goalW - startW)).clamp(0.0, 1.0);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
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
                  return Container(decoration: BoxDecoration(color: col, borderRadius: BorderRadius.circular(3)));
                },
              ),
              const SizedBox(height: 6),
              Text('Green: Done · Gold: Shield · Blue: Today · Dark: Locked future day', style: TextStyle(color: HunterTheme.textMuted, fontSize: 10.5)),
            ],
          ),
        ),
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

  void _completeNextSetAndRest(PersonalSystemState ps, List<PersonalExercise> exList, int safeIdx) {
    if (exList.isEmpty) return;
    final activeEx = exList[safeIdx];
    final n = int.tryParse(activeEx.sets) ?? 3;
    int nextIdx = -1;
    for (var i = 0; i < n; i++) {
      if (!ps.completedSets.contains('${ps.currentDay}:${activeEx.name}:$i')) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx >= 0) {
      ref.read(personalSystemProvider.notifier).toggleSet('${ps.currentDay}:${activeEx.name}:$nextIdx');
      _startTimer(activeEx.restSec, isRest: true);
      if (_voiceEnabled) {
        final nextName = (nextIdx + 1 >= n && safeIdx + 1 < exList.length)
            ? (ps.exerciseOverrides['${ps.currentDay}:${exList[safeIdx + 1].name}'] ?? exList[safeIdx + 1].name)
            : null;
        _voice.speakRestAndNextExercise(activeEx.restSec, nextName);
      }
    } else if (safeIdx < exList.length - 1) {
      setState(() => _activeExIdx = safeIdx + 1);
      if (_voiceEnabled) {
        final nextName = ps.exerciseOverrides['${ps.currentDay}:${exList[safeIdx + 1].name}'] ?? exList[safeIdx + 1].name;
        _voice.speak('Moving to next exercise: $nextName.');
      }
    }
  }

  void _handleVoiceCommand(
    ParsedVoiceCommand cmd,
    PersonalSystemState ps,
    PersonalSystemBundle bundle,
    PersonalDayPlan split,
    List<PersonalExercise> exList,
    int safeIdx,
    int doneSets,
    int totalSets,
    int estKcal,
  ) {
    setState(() => _voiceStatus = 'Heard: "${cmd.raw}"');
    switch (cmd.intent) {
      case VoiceIntent.startWorkout:
        _startTimer(_comebackMode ? 10 * 60 : 30 * 60);
        if (_voiceEnabled) _voice.speak(_teluguMode ? 'వర్కౌట్ మొదలైంది! ఆల్ ది బెస్ట్!' : 'Workout started! Let\'s go!');
        break;
      case VoiceIntent.pauseWorkout:
        _pauseTimer();
        if (_voiceEnabled) _voice.speak(_teluguMode ? 'టైమర్ ఆపబడింది.' : 'Timer paused.');
        break;
      case VoiceIntent.finishWorkout:
        _pauseTimer();
        ref.read(personalSystemProvider.notifier).toggleDayComplete(ps.currentDay).then((nowDone) {
          if (nowDone && _voiceEnabled) {
            _voice.speakPostWorkoutSummary(ps.currentDay, split, doneSets, estKcal, 120);
          }
        });
        break;
      case VoiceIntent.nextExercise:
        if (safeIdx < exList.length - 1) {
          setState(() => _activeExIdx = safeIdx + 1);
          final nextName = ps.exerciseOverrides['${ps.currentDay}:${exList[safeIdx + 1].name}'] ?? exList[safeIdx + 1].name;
          if (_voiceEnabled) _voice.speak(_teluguMode ? 'తదుపరి వ్యాయామం: $nextName.' : 'Next exercise: $nextName.');
        }
        break;
      case VoiceIntent.prevExercise:
        if (safeIdx > 0) {
          setState(() => _activeExIdx = safeIdx - 1);
          final prevName = ps.exerciseOverrides['${ps.currentDay}:${exList[safeIdx - 1].name}'] ?? exList[safeIdx - 1].name;
          if (_voiceEnabled) _voice.speak(_teluguMode ? 'మునుపటి వ్యాయామం: $prevName.' : 'Previous exercise: $prevName.');
        }
        break;
      case VoiceIntent.logSet:
        _completeNextSetAndRest(ps, exList, safeIdx);
        break;
      case VoiceIntent.logRepsWeight:
        _completeNextSetAndRest(ps, exList, safeIdx);
        final repPart = cmd.reps != null ? '${cmd.reps} reps' : '';
        final wtPart = cmd.weightKg != null ? '${cmd.weightKg} kg' : '';
        final msg = 'Logged ${[repPart, wtPart].where((s) => s.isNotEmpty).join(' at ')}!';
        setState(() => _voiceStatus = msg);
        if (_voiceEnabled) _voice.speak(msg);
        break;
      case VoiceIntent.startRest:
        final sec = exList.isNotEmpty ? exList[safeIdx].restSec : 60;
        _startTimer(sec, isRest: true);
        if (_voiceEnabled) _voice.speak(_teluguMode ? '$sec సెకన్ల విశ్రాంతి మొదలైంది.' : 'Rest timer started for $sec seconds.');
        break;
      case VoiceIntent.addRest15:
        _addTimerSeconds(15);
        if (_voiceEnabled) _voice.speak(_teluguMode ? '15 సెకన్లు కలపబడ్డాయి.' : 'Added 15 seconds to rest timer.');
        break;
      case VoiceIntent.readSplit:
        _voice.speakDailySplitAndWarmup(ps.currentDay, split);
        break;
      case VoiceIntent.readCooldown:
        _voice.speakCooldownAndStretch(split.cooldown);
        break;
      case VoiceIntent.formCue:
        if (exList.isNotEmpty) {
          final ex = exList[safeIdx];
          final name = ps.exerciseOverrides['${ps.currentDay}:${ex.name}'] ?? ex.name;
          final ladder = bundle.muscleLadders.where((m) => ex.muscle.toLowerCase().contains(m.group.split(' ').first.toLowerCase())).toList();
          final mistake = ladder.isNotEmpty ? ladder.first.mistake : 'Rushing reps with poor posture';
          final fix = ladder.isNotEmpty ? ladder.first.fix : 'Control the movement and keep core tight';
          _voice.speakFormCue(name, ex.cue, mistake, fix);
        }
        break;
      case VoiceIntent.swapExercise:
        if (exList.isNotEmpty) {
          final ex = exList[safeIdx];
          final ladder = bundle.muscleLadders.where((m) => ex.muscle.toLowerCase().contains(m.group.split(' ').first.toLowerCase())).toList();
          if (ladder.isNotEmpty) {
            _openSwapDialog(ps.currentDay, ex.name, ladder.first);
          }
          if (_voiceEnabled) _voice.speak(_teluguMode ? 'వేరియేషన్ ఎంపిక ఓపెన్ చేయబడింది.' : 'Opening variation swap for ${ex.name}.');
        }
        break;
      case VoiceIntent.statusReport:
        _voice.speakStatusReport(doneSets, totalSets, estKcal, ps.aiRemainingToday);
        break;
      case VoiceIntent.motivate:
        _voice.speakMotivation();
        break;
      case VoiceIntent.repeatLast:
        _voice.repeatLast();
        break;
      case VoiceIntent.hydrate:
        ref.read(personalSystemProvider.notifier).addWater(250);
        if (_voiceEnabled) _voice.speak(_teluguMode ? '250 మిల్లీలీటర్ల నీరు నమోదు చేయబడింది!' : 'Logged 250 milliliters of water. Stay hydrated!');
        break;
      case VoiceIntent.tempoStart:
        setState(() {
          _tempoActive = true;
          _tempoRep = 0;
        });
        _voice.startTempoCounter(
          targetReps: 10,
          onRepTick: (r) {
            if (mounted) setState(() => _tempoRep = r);
          },
          onDone: () {
            if (mounted) setState(() => _tempoActive = false);
          },
        );
        break;
      case VoiceIntent.tempoStop:
        _voice.stopTempoCounter();
        setState(() => _tempoActive = false);
        break;
      case VoiceIntent.askAi:
        _runVoiceAiQuery(cmd.raw);
        break;
    }
  }

  Future<void> _runVoiceAiQuery(String prompt) async {
    if (_aiBusy || prompt.trim().isEmpty) return;
    setState(() {
      _aiBusy = true;
      _geminiReply = 'Thinking...';
    });
    final reply = await ref.read(personalSystemProvider.notifier).askPersonalGemini(prompt: prompt, telugu: _teluguMode);
    if (!mounted) return;
    setState(() {
      _aiBusy = false;
      _geminiReply = reply;
    });
    if (_voiceEnabled && reply.isNotEmpty) {
      _voice.speak(reply);
    }
  }

  void _openVoiceCommandsHelp() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: HunterTheme.cyan)),
        title: Text('Hands-Free Voice Commands', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 16, fontWeight: FontWeight.w800)),
        content: SingleChildScrollView(
          child: Text(
            '• "Start" / "Pause" / "Finish"\n'
            '• "Log set" / "12 reps" / "15 kg"\n'
            '• "Next" / "Previous" exercise\n'
            '• "Rest" / "Add 15 seconds"\n'
            '• "Tempo" / "Stop tempo"\n'
            '• "Form cue" / "Swap"\n'
            '• "Read split" / "Cooldown"\n'
            '• "Status" / "Motivate" / "Repeat"\n'
            '• "Water" / "Hydrate"\n\n'
            'Switch EN / TE to hear Telugu audio cues while keeping English text.',
            style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13, height: 1.45),
          ),
        ),
        actions: [
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.cyan, foregroundColor: HunterTheme.abyss),
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Got It', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  void _openAskAiDialog(PersonalSystemState ps) {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: HunterTheme.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: HunterTheme.purple)),
        title: Text(
          'Ask Gemini AI Coach (${ps.aiRemainingToday}/15 left)',
          style: TextStyle(color: HunterTheme.cyanLight, fontSize: 15.5, fontWeight: FontWeight.w800),
        ),
        content: TextField(
          controller: ctrl,
          style: TextStyle(color: HunterTheme.textPrimary),
          decoration: InputDecoration(
            hintText: 'e.g. Feeling tired today, what should I do?',
            hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 12.5),
            filled: true,
            fillColor: HunterTheme.abyss,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HunterTheme.purple, foregroundColor: Colors.white),
            onPressed: () {
              final q = ctrl.text.trim();
              Navigator.pop(ctx);
              if (q.isNotEmpty) _runVoiceAiQuery(q);
            },
            child: const Text('Ask & Speak', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }

  Widget _buildGeminiVoiceCard(PersonalSystemState ps) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [HunterTheme.surface, HunterTheme.purple.withValues(alpha: 0.16)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: _aiListening ? HunterTheme.gold : HunterTheme.purple.withValues(alpha: 0.65),
          width: _aiListening ? 1.6 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.auto_awesome, color: HunterTheme.purple, size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  'GEMINI AI VOICE COACH',
                  style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.7),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: HunterTheme.purple.withValues(alpha: 0.22),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text('AI ${ps.aiRemainingToday}/15', style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(_geminiReply, maxLines: 4, overflow: TextOverflow.ellipsis, style: TextStyle(color: HunterTheme.textMuted, fontSize: 12, height: 1.35)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _aiListening ? HunterTheme.crimson : HunterTheme.purple,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  onPressed: _aiBusy
                      ? null
                      : () async {
                          if (_aiListening) {
                            await _voice.stopListening();
                            if (mounted) setState(() => _aiListening = false);
                          } else {
                            await _voice.startListening(
                              onListeningChanged: (l) {
                                if (mounted) setState(() => _aiListening = l);
                              },
                              onPartial: (p) {
                                if (mounted && p.isNotEmpty) setState(() => _geminiReply = 'Listening: "$p"');
                              },
                              onCommand: (cmd) => _runVoiceAiQuery(cmd.raw),
                              onError: (err) {
                                if (mounted) setState(() => _geminiReply = err);
                              },
                            );
                          }
                        },
                  icon: Icon(_aiListening ? Icons.mic : Icons.psychology_alt_rounded, size: 18),
                  label: Text(_aiListening ? 'Listening... Stop' : (_aiBusy ? 'Thinking...' : 'Ask Gemini Voice'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                ),
              ),
              const SizedBox(width: 8),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(foregroundColor: HunterTheme.cyanLight, side: BorderSide(color: HunterTheme.purple.withValues(alpha: 0.6)), padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10)),
                onPressed: () => _openAskAiDialog(ps),
                icon: const Icon(Icons.edit_note_rounded, size: 18),
                label: const Text('Type', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
              ),
              const SizedBox(width: 6),
              IconButton(
                tooltip: 'Replay AI Audio',
                onPressed: () => _voice.speak(_geminiReply),
                icon: Icon(Icons.volume_up_rounded, color: HunterTheme.cyanLight, size: 20),
              ),
            ],
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _voiceQuickChip('Tired today?', Icons.battery_alert, () => _runVoiceAiQuery('I feel tired today, how should I adjust my workout?')),
                _voiceQuickChip('Post-workout meal', Icons.restaurant, () => _runVoiceAiQuery('Suggest a quick Indian post-workout meal for gaining weight to 55kg.')),
                _voiceQuickChip('Form tip', Icons.fitness_center, () => _runVoiceAiQuery('Give me one key form tip for today\'s workout.')),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVoiceAssistantCard(
    PersonalSystemState ps,
    PersonalSystemBundle bundle,
    PersonalDayPlan split,
    List<PersonalExercise> exList,
    int safeIdx,
    int doneSets,
    int totalSets,
    int estKcal,
  ) {
    final speedLabel = _voiceSpeed > 0.54 ? '1.2x' : (_voiceSpeed < 0.46 ? '0.85x' : '1.0x');
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: _voiceListening ? HunterTheme.gold : HunterTheme.cyan.withValues(alpha: 0.45),
          width: _voiceListening ? 1.6 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.record_voice_over_rounded, color: HunterTheme.cyanLight, size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  'WORKOUT VOICE ASSISTANT',
                  style: TextStyle(color: HunterTheme.cyanLight, fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.6),
                ),
              ),
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  final nextSpeed = _voiceSpeed < 0.46 ? 0.50 : (_voiceSpeed > 0.54 ? 0.42 : 0.58);
                  setState(() => _voiceSpeed = nextSpeed);
                  _voice.setSpeechRate(nextSpeed);
                },
                child: Container(
                  margin: const EdgeInsets.only(right: 5),
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                  decoration: BoxDecoration(color: HunterTheme.abyss, borderRadius: BorderRadius.circular(8), border: Border.all(color: HunterTheme.surfaceLight)),
                  child: Text(speedLabel, style: TextStyle(color: HunterTheme.cyanLight, fontSize: 10.5, fontWeight: FontWeight.w800)),
                ),
              ),
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  setState(() => _teluguMode = !_teluguMode);
                  _voice.setTeluguMode(_teluguMode);
                },
                child: Container(
                  margin: const EdgeInsets.only(right: 4),
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                  decoration: BoxDecoration(
                    color: _teluguMode ? HunterTheme.gold.withValues(alpha: 0.22) : HunterTheme.abyss,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: _teluguMode ? HunterTheme.gold : HunterTheme.surfaceLight),
                  ),
                  child: Text(
                    _teluguMode ? 'TE' : 'EN',
                    style: TextStyle(color: _teluguMode ? HunterTheme.gold : HunterTheme.textPrimary, fontSize: 10.5, fontWeight: FontWeight.w800),
                  ),
                ),
              ),
              IconButton(
                tooltip: 'Voice Commands Help',
                constraints: const BoxConstraints(),
                padding: const EdgeInsets.symmetric(horizontal: 4),
                onPressed: _openVoiceCommandsHelp,
                icon: Icon(Icons.help_outline_rounded, color: HunterTheme.textMuted, size: 18),
              ),
              Switch(
                value: _voiceEnabled,
                activeThumbColor: HunterTheme.cyanLight,
                onChanged: (v) {
                  setState(() {
                    _voiceEnabled = v;
                    _voice.enabled = v;
                  });
                  if (!v) _voice.stopSpeaking();
                },
              ),
            ],
          ),
          Text(_voiceStatus, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: HunterTheme.textMuted, fontSize: 11.5)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _voiceListening ? HunterTheme.crimson : HunterTheme.cyan,
                    foregroundColor: _voiceListening ? Colors.white : HunterTheme.abyss,
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  onPressed: () async {
                    if (_voiceListening) {
                      await _voice.stopListening();
                      if (mounted) setState(() => _voiceListening = false);
                    } else {
                      await _voice.startListening(
                        onListeningChanged: (l) {
                          if (mounted) setState(() => _voiceListening = l);
                        },
                        onPartial: (p) {
                          if (mounted && p.isNotEmpty) setState(() => _voiceStatus = 'Listening: "$p"');
                        },
                        onCommand: (cmd) => _handleVoiceCommand(cmd, ps, bundle, split, exList, safeIdx, doneSets, totalSets, estKcal),
                        onError: (err) {
                          if (mounted) setState(() => _voiceStatus = err);
                        },
                      );
                    }
                  },
                  icon: Icon(_voiceListening ? Icons.mic : Icons.mic_none_rounded, size: 18),
                  label: Text(_voiceListening ? 'Listening... Stop' : 'Speak Command', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                ),
              ),
              const SizedBox(width: 6),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: _tempoActive ? HunterTheme.gold : HunterTheme.cyanLight,
                  side: BorderSide(color: _tempoActive ? HunterTheme.gold : HunterTheme.cyan.withValues(alpha: 0.5)),
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 10),
                ),
                onPressed: () {
                  if (_tempoActive) {
                    _voice.stopTempoCounter();
                    setState(() => _tempoActive = false);
                  } else {
                    setState(() {
                      _tempoActive = true;
                      _tempoRep = 0;
                    });
                    _voice.startTempoCounter(
                      targetReps: 10,
                      onRepTick: (r) {
                        if (mounted) setState(() => _tempoRep = r);
                      },
                      onDone: () {
                        if (mounted) setState(() => _tempoActive = false);
                      },
                    );
                  }
                },
                icon: Icon(_tempoActive ? Icons.stop_rounded : Icons.speed_rounded, size: 16),
                label: Text(_tempoActive ? '$_tempoRep/10' : 'Tempo', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 11.5)),
              ),
              const SizedBox(width: 6),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: _plankActive ? HunterTheme.emeraldLight : HunterTheme.textPrimary,
                  side: BorderSide(color: _plankActive ? HunterTheme.emeraldLight : HunterTheme.surfaceLight),
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 10),
                ),
                onPressed: () {
                  if (_plankActive) {
                    _voice.stopPlankAudioTimer();
                    setState(() => _plankActive = false);
                  } else {
                    setState(() {
                      _plankActive = true;
                      _plankLeft = 30;
                    });
                    _voice.startPlankAudioTimer(
                      targetSec: 30,
                      onTick: (s) {
                        if (mounted) setState(() => _plankLeft = s);
                      },
                      onDone: () {
                        if (mounted) setState(() => _plankActive = false);
                      },
                    );
                  }
                },
                icon: Icon(_plankActive ? Icons.stop_rounded : Icons.timer_outlined, size: 16),
                label: Text(_plankActive ? '${_plankLeft}s' : 'Plank', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 11.5)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _voiceQuickChip('Pre-Workout', Icons.bolt, () => _voice.speakPreWorkoutBrief(ps.currentDay, split, ps.completedDays.length, ps.maxPushups)),
                _voiceQuickChip('Read Split', Icons.menu_book_rounded, () => _voice.speakDailySplitAndWarmup(ps.currentDay, split)),
                _voiceQuickChip('Circuit Guide', Icons.queue_music_rounded, () => _voice.speakCircuitPreview(ps.currentDay, split, safeIdx)),
                _voiceQuickChip('Form Cue', Icons.accessibility_new, () {
                  if (exList.isNotEmpty) {
                    final ex = exList[safeIdx];
                    final name = ps.exerciseOverrides['${ps.currentDay}:${ex.name}'] ?? ex.name;
                    final ladder = bundle.muscleLadders.where((m) => ex.muscle.toLowerCase().contains(m.group.split(' ').first.toLowerCase())).toList();
                    final mistake = ladder.isNotEmpty ? ladder.first.mistake : 'Rushing reps with poor posture';
                    final fix = ladder.isNotEmpty ? ladder.first.fix : 'Control the movement and keep core tight';
                    _voice.speakFormCue(name, ex.cue, mistake, fix);
                  }
                }),
                _voiceQuickChip('Posture & Breath', Icons.air, () => _voice.speakBreathingAndPosture()),
                _voiceQuickChip('Status', Icons.analytics_outlined, () => _voice.speakStatusReport(doneSets, totalSets, estKcal, ps.aiRemainingToday)),
                _voiceQuickChip('Motivate', Icons.local_fire_department, () => _voice.speakMotivation()),
                _voiceQuickChip('+15s Rest', Icons.more_time, () {
                  _addTimerSeconds(15);
                  _voice.speak('Added 15 seconds to rest timer.');
                }),
                _voiceQuickChip('Repeat', Icons.replay, () => _voice.repeatLast()),
                _voiceQuickChip('Cooldown', Icons.self_improvement, () => _voice.speakCooldownAndStretch(split.cooldown)),
                _voiceQuickChip('Hydrate', Icons.water_drop_outlined, () => _voice.speakHydrationReminder()),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _voiceQuickChip(String label, IconData icon, VoidCallback onTap) => Padding(
        padding: const EdgeInsets.only(right: 6),
        child: ActionChip(
          avatar: Icon(icon, size: 14, color: HunterTheme.cyanLight),
          label: Text(label, style: TextStyle(color: HunterTheme.textPrimary, fontSize: 11, fontWeight: FontWeight.w700)),
          backgroundColor: HunterTheme.abyss,
          side: BorderSide(color: HunterTheme.surfaceLight),
          onPressed: onTap,
        ),
      );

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
              final newPush = int.tryParse(pCtrl.text) ?? ps.maxPushups;
              final newSquat = int.tryParse(sCtrl.text) ?? ps.maxSquats;
              final newPlank = int.tryParse(plCtrl.text) ?? ps.maxPlankSec;
              ref.read(personalSystemProvider.notifier).updatePrs(
                    pushups: newPush,
                    squats: newSquat,
                    plankSec: newPlank,
                  );
              SystemAudioService.playCue(SystemSfxCue.levelUp, haptic: SystemHapticPattern.victoryBurst);
              if (_voiceEnabled) {
                if (newPush > ps.maxPushups) {
                  _voice.speakPrCallout('Max Pushups', newPush);
                } else if (newSquat > ps.maxSquats) {
                  _voice.speakPrCallout('Max Squats', newSquat);
                } else if (newPlank > ps.maxPlankSec) {
                  _voice.speakPrCallout('Max Plank seconds', newPlank);
                }
              }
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
