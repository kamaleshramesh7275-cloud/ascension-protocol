import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'personal_system_models.dart';
import 'personal_system_provider.dart';

class PersonalHomeScreen extends ConsumerStatefulWidget {
  const PersonalHomeScreen({super.key});

  @override
  ConsumerState<PersonalHomeScreen> createState() => _PersonalHomeScreenState();
}

class _PersonalHomeScreenState extends ConsumerState<PersonalHomeScreen> {
  static const _bg = Color(0xFF191922);
  static const _card = Color(0xFF242430);
  static const _border = Color(0xFF353545);
  static const _accent = Color(0xFF6366F1);
  static const _accentLight = Color(0xFFC7D2FE);
  static const _green = Color(0xFF86EFAC);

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
  CoachLogEntry? _latestAdvice;

  @override
  void dispose() {
    _timer?.cancel();
    _cStruggleCtrl.dispose();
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
        HapticFeedback.mediumImpact();
        setState(() {
          _timerSec = 0;
          _running = false;
        });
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

  @override
  Widget build(BuildContext context) {
    final ps = ref.watch(personalSystemProvider);
    final bundle = ps.bundle;
    if (bundle == null) {
      return Scaffold(
        backgroundColor: _bg,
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
      backgroundColor: _bg,
      appBar: AppBar(
        backgroundColor: _bg,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${bundle.profile.clientName} · Personal System',
              style: const TextStyle(color: Color(0xFFF4F4F5), fontSize: 16, fontWeight: FontWeight.w800),
            ),
            Text(
              'Day ${ps.currentDay}/${bundle.profile.totalDays} · ${ps.rankTitle}',
              style: const TextStyle(color: _accentLight, fontSize: 11.5, fontWeight: FontWeight.w600),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Switch to Normal System',
            icon: const Icon(Icons.swap_horiz, color: _accentLight),
            onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode(),
          ),
        ],
      ),
      body: SafeArea(child: pages[_tab]),
      bottomNavigationBar: NavigationBar(
        backgroundColor: _card,
        indicatorColor: const Color(0xFF312E81),
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.fitness_center_outlined), selectedIcon: Icon(Icons.fitness_center, color: _accentLight), label: 'Today'),
          NavigationDestination(icon: Icon(Icons.psychology_outlined), selectedIcon: Icon(Icons.psychology, color: _accentLight), label: 'Coach'),
          NavigationDestination(icon: Icon(Icons.menu_book_outlined), selectedIcon: Icon(Icons.menu_book, color: _accentLight), label: 'Library'),
          NavigationDestination(icon: Icon(Icons.restaurant_outlined), selectedIcon: Icon(Icons.restaurant, color: _accentLight), label: 'Fuel'),
          NavigationDestination(icon: Icon(Icons.trending_up_outlined), selectedIcon: Icon(Icons.trending_up, color: _accentLight), label: 'Progress'),
        ],
      ),
    );
  }

  Widget _box({required Widget child, Color border = _border}) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: border),
        ),
        child: child,
      );

  // ==================== TAB 1: TODAY (120-DAY WORKOUT ENGINE) ====================
  Widget _buildTodayTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final phaseIdx = ((ps.currentDay - 1) ~/ 30).clamp(0, bundle.phases.length - 1);
    final phase = bundle.phases[phaseIdx];
    final split = bundle.weeklySplit[(ps.currentDay - 1) % bundle.weeklySplit.length];
    final exList = _comebackMode ? split.comebackExercises : split.exercises;
    final done = ps.completedDays.contains(ps.currentDay);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: _accent,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(phase.name.toUpperCase(), style: const TextStyle(color: _accentLight, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
                  Text('${ps.completedDays.length}/120 Done', style: const TextStyle(color: _green, fontSize: 12, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 6),
              Text('${split.dayKey} · ${split.title}', style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(split.focus, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 13)),
              const SizedBox(height: 12),
              Row(
                children: [
                  IconButton(
                    onPressed: ps.currentDay > 1 ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay - 1) : null,
                    icon: const Icon(Icons.chevron_left, color: Colors.white),
                  ),
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: LinearProgressIndicator(
                        value: ps.currentDay / 120.0,
                        minHeight: 8,
                        backgroundColor: _bg,
                        color: _accent,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: ps.currentDay < 120 ? () => ref.read(personalSystemProvider.notifier).setCurrentDay(ps.currentDay + 1) : null,
                    icon: const Icon(Icons.chevron_right, color: Colors.white),
                  ),
                ],
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  FilterChip(
                    selected: _comebackMode,
                    selectedColor: const Color(0xFF78350F),
                    backgroundColor: _bg,
                    label: Text(
                      _comebackMode ? '10m Comeback ON' : '10m Exam/Bad-Day Mode',
                      style: const TextStyle(color: Colors.white, fontSize: 11.5),
                    ),
                    onSelected: (v) => setState(() => _comebackMode = v),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: done ? const Color(0xFF15803D) : _accent,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      ref.read(personalSystemProvider.notifier).toggleDayComplete(ps.currentDay);
                    },
                    icon: Icon(done ? Icons.check_circle : Icons.radio_button_unchecked, size: 18),
                    label: Text(done ? 'Completed' : 'Mark Done', style: const TextStyle(fontWeight: FontWeight.w700)),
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
                  const Text('SESSION / REST TIMER', style: TextStyle(color: _accentLight, fontSize: 10.5, fontWeight: FontWeight.w800)),
                  Text(_fmt(_timerSec), style: const TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w900)),
                ],
              ),
              const Spacer(),
              if (_running)
                ElevatedButton(onPressed: _pauseTimer, style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white), child: const Text('Pause'))
              else ...[
                OutlinedButton(onPressed: () => _startTimer(45), child: const Text('45s')),
                const SizedBox(width: 6),
                OutlinedButton(onPressed: () => _startTimer(60), child: const Text('60s')),
                const SizedBox(width: 6),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: _accent, foregroundColor: Colors.white),
                  onPressed: () => _startTimer((_comebackMode ? 10 : 30) * 60),
                  child: Text(_comebackMode ? '10m' : '30m'),
                ),
              ],
            ],
          ),
        ),
        if (!split.isRest) ...[
          _box(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_comebackMode ? '10-MIN COMEBACK SET' : 'TODAY\'S EXERCISES', style: const TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
                const SizedBox(height: 10),
                ...exList.map((e) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(child: Text(e.name, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 14.5))),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(color: const Color(0xFF312E81), borderRadius: BorderRadius.circular(6)),
                                child: Text('${e.sets}×${e.reps} · ${e.restSec}s', style: const TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w700)),
                              ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text('${e.muscle} — ${e.cue}', style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12.5)),
                        ],
                      ),
                    )),
              ],
            ),
          ),
        ] else
          _box(child: Text(split.warmup.join('\n'), style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 14))),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('STREAK SHIELD (1/MONTH)', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
                  Text('${ps.freezeShieldsLeft} left', style: const TextStyle(color: _green, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 8),
              const Text('Sick or exam crunch today? Use 1 Freeze Shield to protect your streak without losing momentum.', style: TextStyle(color: Color(0xFFD4D4D8), fontSize: 12.5)),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: (ps.freezeShieldsLeft > 0 && !done)
                    ? () => ref.read(personalSystemProvider.notifier).useFreezeShield(ps.currentDay)
                    : null,
                child: const Text('Use Freeze Shield on Today'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 2: OFFLINE DAILY CHECK-IN COACH ====================
  Widget _buildCoachTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final last7 = ps.coachLogs.take(7).toList();
    final avgSleep = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.sleepH) / last7.length;
    final avgWater = last7.isEmpty ? 0.0 : last7.fold<double>(0, (a, b) => a + b.waterL) / last7.length;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: _accent,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('OFFLINE DAILY TRAINER · ZERO API COST', style: TextStyle(color: _accentLight, fontSize: 10.5, fontWeight: FontWeight.w800, letterSpacing: 1)),
              const SizedBox(height: 6),
              Text('Hey ${bundle.profile.clientName}, how did today go?', style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
              const Text('Workout Status:', style: TextStyle(color: Color(0xFFE4E4E7), fontSize: 12.5, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: ['Full', 'Comeback', 'Rest', 'Skipped'].map((w) => ChoiceChip(
                      label: Text(w),
                      selected: _cWorkout == w,
                      selectedColor: _accent,
                      labelStyle: TextStyle(color: _cWorkout == w ? Colors.white : const Color(0xFFD4D4D8)),
                      backgroundColor: _bg,
                      onSelected: (_) => setState(() => _cWorkout = w),
                    )).toList(),
              ),
              const SizedBox(height: 12),
              Text('Meals & snacks eaten: $_cMeals / 6', style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13)),
              Slider(value: _cMeals.toDouble(), min: 1, max: 6, divisions: 5, activeColor: _accent, onChanged: (v) => setState(() => _cMeals = v.round())),
              Text('Sleep last night: ${_cSleep.toStringAsFixed(1)} hrs (Target: 8.5h)', style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13)),
              Slider(value: _cSleep, min: 4, max: 11, divisions: 14, activeColor: _accent, onChanged: (v) => setState(() => _cSleep = v)),
              Text('Water drunk: ${_cWater.toStringAsFixed(1)} L (Target: 2.8L)', style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13)),
              Slider(value: _cWater, min: 0.5, max: 4.5, divisions: 16, activeColor: _accent, onChanged: (v) => setState(() => _cWater = v)),
              Text('Energy level: $_cEnergy / 10', style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13)),
              Slider(value: _cEnergy.toDouble(), min: 1, max: 10, divisions: 9, activeColor: _accent, onChanged: (v) => setState(() => _cEnergy = v.round())),
              TextField(
                controller: _cStruggleCtrl,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: 'Biggest struggle today? (e.g., tired, phone reels, exams)',
                  hintStyle: const TextStyle(color: Color(0xFF71717A)),
                  filled: true,
                  fillColor: _bg,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: _accent, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 13)),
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
                    setState(() => _latestAdvice = e);
                  },
                  child: const Text('Get My Personal Coach Advice →', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
        ),
        if (_latestAdvice != null)
          _box(
            border: const Color(0xFF22C55E),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('COACH VERDICT FOR TOMORROW', style: TextStyle(color: _green, fontSize: 11, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Text(_latestAdvice!.advice, style: const TextStyle(color: Colors.white, fontSize: 13.5, height: 1.5)),
              ],
            ),
          ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('WEEKLY SUNDAY AUDIT (LAST 7 CHECK-INS)', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Text(
                last7.isEmpty
                    ? 'Complete your first daily check-in above to unlock your weekly growth audit.'
                    : 'Avg Sleep: ${avgSleep.toStringAsFixed(1)}h · Avg Water: ${avgWater.toStringAsFixed(1)}L · Check-ins: ${last7.length}',
                style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13.5),
              ),
            ],
          ),
        ),
        ...ps.coachLogs.take(10).map((c) => _box(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${c.date} · ${c.workoutStatus} · ${c.meals} meals · ${c.sleepH.toStringAsFixed(1)}h sleep', style: const TextStyle(color: _accentLight, fontSize: 12, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text(c.advice, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12.5, height: 1.45)),
                ],
              ),
            )),
      ],
    );
  }

  // ==================== TAB 3: 10-MUSCLE-GROUP LIBRARY ====================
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
                        selectedColor: _accent,
                        backgroundColor: _card,
                        labelStyle: TextStyle(color: _selectedMuscle == g ? Colors.white : const Color(0xFFD4D4D8), fontSize: 12),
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
                  Text(m.group, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  ...m.levels.map((l) => Padding(
                        padding: const EdgeInsets.only(bottom: 7),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(color: const Color(0xFF312E81), borderRadius: BorderRadius.circular(5)),
                              child: Text('L${l.level}', style: const TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${l.name} (${l.target})', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5)),
                                  Text(l.cue, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      )),
                  const Divider(color: _border, height: 18),
                  Text('Avoid: ${m.mistake}', style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 12)),
                  Text('Fix: ${m.fix}', style: const TextStyle(color: _green, fontSize: 12)),
                ],
              ),
            )),
      ],
    );
  }

  // ==================== TAB 4: INDIAN NUTRITION & GROWTH ====================
  Widget _buildNutritionTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: _accent,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('DAILY TARGET: ~${bundle.profile.dailyKcalTarget} kcal · ${bundle.profile.dailyProteinTarget}g Protein', style: const TextStyle(color: _green, fontWeight: FontWeight.w800, fontSize: 14)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: [
                  ('veg', 'Pure Veg'),
                  ('egg', 'Eggetarian'),
                  ('nonVeg', 'Non-Veg'),
                ].map((opt) => ChoiceChip(
                      label: Text(opt.$2),
                      selected: ps.dietPref == opt.$1,
                      selectedColor: _accent,
                      backgroundColor: _bg,
                      labelStyle: TextStyle(color: ps.dietPref == opt.$1 ? Colors.white : const Color(0xFFD4D4D8)),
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
              activeColor: const Color(0xFF22C55E),
              value: ticked,
              onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleMeal(m.time),
              title: Text('${m.time} · ${m.label} (${m.kcal} kcal / ${m.protein}g P)', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5)),
              subtitle: Text(text, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12.5)),
            ),
          );
        }),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('HOMEMADE WEIGHT-GAIN SHAKES', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              ...bundle.shakeRecipes.map((s) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${s['name']} (${s['cost']} · ${s['macros']})', style: const TextStyle(color: _green, fontWeight: FontWeight.w700, fontSize: 13)),
                        Text(s['ingredients'] ?? '', style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 12.5)),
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
              const Text('HEIGHT-SUPPORT, SLEEP & POSTURE CHECKLIST', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(bundle.profile.heightNote, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12, height: 1.4)),
              const SizedBox(height: 8),
              ...bundle.growthChecklist.map((g) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: const Color(0xFF22C55E),
                    value: ps.tickedGrowthToday.contains(g),
                    onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleGrowth(g),
                    title: Text(g, style: const TextStyle(color: Colors.white, fontSize: 13)),
                  )),
            ],
          ),
        ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('WEEKLY GROCERY LIST', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
              ...bundle.groceryList.map((g) => CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    activeColor: _accent,
                    value: ps.tickedGroceries.contains(g),
                    onChanged: (_) => ref.read(personalSystemProvider.notifier).toggleGrocery(g),
                    title: Text(g, style: const TextStyle(color: Color(0xFFE4E4E7), fontSize: 13)),
                  )),
            ],
          ),
        ),
      ],
    );
  }

  // ==================== TAB 5: PROGRESS LAB & RANK CARD ====================
  Widget _buildProgressTab(PersonalSystemState ps, PersonalSystemBundle bundle) {
    final startW = bundle.profile.currentWeightKg;
    final goalW = bundle.profile.targetWeightKg;
    final curW = ps.latestWeightKg;
    final pct = ((curW - startW) / (goalW - startW)).clamp(0.0, 1.0);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _box(
          border: _accent,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('TRANSFORMATION RANK: ${ps.rankTitle}', style: const TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 0.8)),
              const SizedBox(height: 8),
              Text('${curW.toStringAsFixed(1)} kg  →  ${goalW.toStringAsFixed(0)} kg Target', style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(value: pct, minHeight: 12, backgroundColor: _bg, color: const Color(0xFF22C55E)),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _showWeightDialog(curW),
                      icon: const Icon(Icons.monitor_weight_outlined),
                      label: const Text('Log Weight'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(backgroundColor: _accent, foregroundColor: Colors.white),
                      onPressed: () => Share.share(
                        '${bundle.profile.clientName} — 120-Day Personal System\nRank: ${ps.rankTitle}\nDays Completed: ${ps.completedDays.length}/120\nWeight: ${curW.toStringAsFixed(1)} kg / ${goalW.toStringAsFixed(0)} kg goal\nBuilt on Ascension Protocol (ascensions.in)',
                      ),
                      icon: const Icon(Icons.share, size: 17),
                      label: const Text('Share Rank'),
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
              const Text('PERSONAL RECORDS (PRs)', style: TextStyle(color: _accentLight, fontSize: 11, fontWeight: FontWeight.w800)),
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
              SizedBox(
                width: double.infinity,
                child: OutlinedButton(onPressed: () => _showPrDialog(ps), child: const Text('Update Max PRs')),
              ),
            ],
          ),
        ),
        _box(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              OutlinedButton.icon(
                onPressed: () => Share.share(ref.read(personalSystemProvider.notifier).exportBackupJson()),
                icon: const Icon(Icons.backup_outlined),
                label: const Text('Export Progress Backup (JSON)'),
              ),
              const SizedBox(height: 8),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: _bg, foregroundColor: Colors.white, side: const BorderSide(color: _border)),
                onPressed: () => ref.read(personalSystemProvider.notifier).selectNormalMode(),
                icon: const Icon(Icons.swap_horiz),
                label: const Text('Switch to Normal System'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _statTile(String label, String val) => Column(
        children: [
          Text(val, style: const TextStyle(color: _green, fontSize: 22, fontWeight: FontWeight.w900)),
          Text(label, style: const TextStyle(color: Color(0xFFD4D4D8), fontSize: 12)),
        ],
      );

  void _showWeightDialog(double current) {
    final ctrl = TextEditingController(text: current.toStringAsFixed(1));
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: _card,
        title: const Text('Log Today\'s Weight (kg)', style: TextStyle(color: Colors.white)),
        content: TextField(
          controller: ctrl,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          style: const TextStyle(color: Colors.white),
          decoration: const InputDecoration(hintText: 'e.g. 41.2'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: _accent, foregroundColor: Colors.white),
            onPressed: () {
              final v = double.tryParse(ctrl.text.trim());
              if (v != null && v > 20 && v < 200) {
                ref.read(personalSystemProvider.notifier).logWeight(v);
              }
              Navigator.pop(ctx);
            },
            child: const Text('Save'),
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
        backgroundColor: _card,
        title: const Text('Update Max PRs', style: TextStyle(color: Colors.white)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: pCtrl, keyboardType: TextInputType.number, style: const TextStyle(color: Colors.white), decoration: const InputDecoration(labelText: 'Max Pushups')),
            TextField(controller: sCtrl, keyboardType: TextInputType.number, style: const TextStyle(color: Colors.white), decoration: const InputDecoration(labelText: 'Max Squats')),
            TextField(controller: plCtrl, keyboardType: TextInputType.number, style: const TextStyle(color: Colors.white), decoration: const InputDecoration(labelText: 'Max Plank (seconds)')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: _accent, foregroundColor: Colors.white),
            onPressed: () {
              ref.read(personalSystemProvider.notifier).updatePrs(
                    pushups: int.tryParse(pCtrl.text) ?? ps.maxPushups,
                    squats: int.tryParse(sCtrl.text) ?? ps.maxSquats,
                    plankSec: int.tryParse(plCtrl.text) ?? ps.maxPlankSec,
                  );
              Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }
}
