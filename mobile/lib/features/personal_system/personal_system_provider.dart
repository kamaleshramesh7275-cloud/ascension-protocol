import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/api/api_client.dart';
import 'personal_system_models.dart';

class PersonalSystemState {
  final bool initialized;
  final String? mode; // null | 'normal' | 'personal'
  final bool loading;
  final String? error;
  final PersonalSystemBundle? bundle;
  final Set<int> completedDays;
  final Set<String> tickedMealsToday;
  final Set<String> tickedGrowthToday;
  final Set<String> tickedGroceries;
  final String dietPref; // 'veg' | 'egg' | 'nonVeg'
  final int currentDay; // 1..120
  final int freezeShieldsLeft;
  final int maxPushups;
  final int maxSquats;
  final int maxPlankSec;
  final int bonusXp;
  final bool vipAllThemesUnlocked;
  final List<WeightEntry> weightLog;
  final List<CoachLogEntry> coachLogs;
  final List<Map<String, String>> journalEntries;

  const PersonalSystemState({
    this.initialized = false,
    this.mode,
    this.loading = false,
    this.error,
    this.bundle,
    this.completedDays = const {},
    this.tickedMealsToday = const {},
    this.tickedGrowthToday = const {},
    this.tickedGroceries = const {},
    this.dietPref = 'egg',
    this.currentDay = 1,
    this.freezeShieldsLeft = 1,
    this.maxPushups = 0,
    this.maxSquats = 0,
    this.maxPlankSec = 0,
    this.bonusXp = 0,
    this.vipAllThemesUnlocked = false,
    this.weightLog = const [],
    this.coachLogs = const [],
    this.journalEntries = const [],
  });

  PersonalSystemState copyWith({
    bool? initialized,
    String? mode,
    bool clearMode = false,
    bool? loading,
    String? error,
    bool clearError = false,
    PersonalSystemBundle? bundle,
    bool clearBundle = false,
    Set<int>? completedDays,
    Set<String>? tickedMealsToday,
    Set<String>? tickedGrowthToday,
    Set<String>? tickedGroceries,
    String? dietPref,
    int? currentDay,
    int? freezeShieldsLeft,
    int? maxPushups,
    int? maxSquats,
    int? maxPlankSec,
    int? bonusXp,
    bool? vipAllThemesUnlocked,
    List<WeightEntry>? weightLog,
    List<CoachLogEntry>? coachLogs,
    List<Map<String, String>>? journalEntries,
  }) =>
      PersonalSystemState(
        initialized: initialized ?? this.initialized,
        mode: clearMode ? null : (mode ?? this.mode),
        loading: loading ?? this.loading,
        error: clearError ? null : (error ?? this.error),
        bundle: clearBundle ? null : (bundle ?? this.bundle),
        completedDays: completedDays ?? this.completedDays,
        tickedMealsToday: tickedMealsToday ?? this.tickedMealsToday,
        tickedGrowthToday: tickedGrowthToday ?? this.tickedGrowthToday,
        tickedGroceries: tickedGroceries ?? this.tickedGroceries,
        dietPref: dietPref ?? this.dietPref,
        currentDay: currentDay ?? this.currentDay,
        freezeShieldsLeft: freezeShieldsLeft ?? this.freezeShieldsLeft,
        maxPushups: maxPushups ?? this.maxPushups,
        maxSquats: maxSquats ?? this.maxSquats,
        maxPlankSec: maxPlankSec ?? this.maxPlankSec,
        bonusXp: bonusXp ?? this.bonusXp,
        vipAllThemesUnlocked: vipAllThemesUnlocked ?? this.vipAllThemesUnlocked,
        weightLog: weightLog ?? this.weightLog,
        coachLogs: coachLogs ?? this.coachLogs,
        journalEntries: journalEntries ?? this.journalEntries,
      );

  double get latestWeightKg {
    if (weightLog.isNotEmpty) return weightLog.first.kg;
    return bundle?.profile.currentWeightKg ?? 40.0;
  }

  int get totalXp =>
      (completedDays.length * 120) +
      (tickedMealsToday.length * 20) +
      (tickedGrowthToday.length * 15) +
      (coachLogs.length * 40) +
      (journalEntries.length * 25) +
      bonusXp;

  int get level => (totalXp ~/ 250) + 1;
  int get xpIntoLevel => totalXp % 250;
  double get levelProgress => (xpIntoLevel / 250.0).clamp(0.0, 1.0);

  String get rankTitle {
    final c = completedDays.length;
    if (c >= 110) return 'S-Rank Monarch';
    if (c >= 85) return 'A-Rank Vanguard';
    if (c >= 60) return 'B-Rank Striker';
    if (c >= 35) return 'C-Rank Challenger';
    if (c >= 14) return 'D-Rank Trainee';
    return 'E-Rank Recruit';
  }

  List<Map<String, dynamic>> get shadows {
    final d = completedDays.length;
    return [
      {'name': 'Igris', 'reqDays': 14, 'buff': 'Pushup Form Mastery', 'unlocked': d >= 14},
      {'name': 'Tank', 'reqDays': 30, 'buff': 'Steady Lean-Gain Discipline', 'unlocked': d >= 30},
      {'name': 'Iron', 'reqDays': 60, 'buff': 'Core & Posture Armor', 'unlocked': d >= 60},
      {'name': 'Beru', 'reqDays': 90, 'buff': 'Peak 120-Day Momentum', 'unlocked': d >= 90},
    ];
  }

  Map<String, int> get stats7 {
    final startW = bundle?.profile.currentWeightKg ?? 40.0;
    final goalW = bundle?.profile.targetWeightKg ?? 55.0;
    final grwPct = (((latestWeightKg - startW) / (goalW - startW)).clamp(0.0, 1.0) * 100).round();
    final avgSleep = coachLogs.isEmpty
        ? 7.5
        : coachLogs.take(7).fold<double>(0, (a, b) => a + b.sleepH) / coachLogs.take(7).length;
    return {
      'STR': (15 + completedDays.length * 2 + maxPushups).clamp(0, 100),
      'VIT': (20 + tickedMealsToday.length * 11).clamp(0, 100),
      'SLP': ((avgSleep / 9.0) * 100).round().clamp(0, 100),
      'PST': (20 + tickedGrowthToday.length * 13).clamp(0, 100),
      'FOC': (20 + coachLogs.length * 8 + journalEntries.length * 5).clamp(0, 100),
      'DIS': ((completedDays.length / 120.0) * 100).round().clamp(0, 100),
      'GRW': grwPct.clamp(10, 100),
    };
  }
}

class PersonalSystemNotifier extends StateNotifier<PersonalSystemState> {
  PersonalSystemNotifier() : super(const PersonalSystemState()) {
    _hydrate();
  }

  static const _kMode = 'ps_mode_v1';
  static const _kBundle = 'ps_bundle_v1';
  static const _kProgress = 'ps_progress_v1';

  Future<void> _hydrate() async {
    final prefs = await SharedPreferences.getInstance();
    final mode = prefs.getString(_kMode);
    final rawBundle = prefs.getString(_kBundle);
    PersonalSystemBundle? bundle;
    if (rawBundle != null && rawBundle.isNotEmpty) {
      try {
        bundle = PersonalSystemBundle.fromJson(jsonDecode(rawBundle) as Map<String, dynamic>);
      } catch (_) {}
    }
    final rawProg = prefs.getString(_kProgress);
    Set<int> days = {};
    Set<String> meals = {};
    Set<String> growth = {};
    Set<String> groceries = {};
    String diet = 'egg';
    int curDay = 1;
    int shields = 1;
    int push = 0, squat = 0, plank = 0, bonus = 0;
    List<WeightEntry> wLog = [];
    List<CoachLogEntry> cLog = [];
    List<Map<String, String>> jLog = [];

    if (rawProg != null && rawProg.isNotEmpty) {
      try {
        final m = jsonDecode(rawProg) as Map<String, dynamic>;
        days = ((m['completedDays'] as List?) ?? []).map((e) => (e as num).toInt()).toSet();
        meals = ((m['tickedMealsToday'] as List?) ?? []).map((e) => e.toString()).toSet();
        growth = ((m['tickedGrowthToday'] as List?) ?? []).map((e) => e.toString()).toSet();
        groceries = ((m['tickedGroceries'] as List?) ?? []).map((e) => e.toString()).toSet();
        diet = (m['dietPref'] ?? 'egg').toString();
        curDay = (m['currentDay'] is num) ? (m['currentDay'] as num).toInt() : 1;
        shields = (m['freezeShieldsLeft'] is num) ? (m['freezeShieldsLeft'] as num).toInt() : 1;
        push = (m['maxPushups'] is num) ? (m['maxPushups'] as num).toInt() : 0;
        squat = (m['maxSquats'] is num) ? (m['maxSquats'] as num).toInt() : 0;
        plank = (m['maxPlankSec'] is num) ? (m['maxPlankSec'] as num).toInt() : 0;
        bonus = (m['bonusXp'] is num) ? (m['bonusXp'] as num).toInt() : 0;
        wLog = ((m['weightLog'] as List?) ?? [])
            .map((e) => WeightEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
        cLog = ((m['coachLogs'] as List?) ?? [])
            .map((e) => CoachLogEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
        jLog = ((m['journalEntries'] as List?) ?? [])
            .map((e) => Map<String, String>.from((e as Map).map((k, v) => MapEntry(k.toString(), v.toString()))))
            .toList();
      } catch (_) {}
    }

    state = state.copyWith(
      initialized: true,
      mode: mode,
      bundle: bundle,
      vipAllThemesUnlocked: bundle != null,
      completedDays: days,
      tickedMealsToday: meals,
      tickedGrowthToday: growth,
      tickedGroceries: groceries,
      dietPref: diet,
      currentDay: curDay.clamp(1, 120),
      freezeShieldsLeft: shields,
      maxPushups: push,
      maxSquats: squat,
      maxPlankSec: plank,
      bonusXp: bonus,
      weightLog: wLog,
      coachLogs: cLog,
      journalEntries: jLog,
    );
  }

  Future<void> _persistProgress() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _kProgress,
      jsonEncode({
        'completedDays': state.completedDays.toList(),
        'tickedMealsToday': state.tickedMealsToday.toList(),
        'tickedGrowthToday': state.tickedGrowthToday.toList(),
        'tickedGroceries': state.tickedGroceries.toList(),
        'dietPref': state.dietPref,
        'currentDay': state.currentDay,
        'freezeShieldsLeft': state.freezeShieldsLeft,
        'maxPushups': state.maxPushups,
        'maxSquats': state.maxSquats,
        'maxPlankSec': state.maxPlankSec,
        'bonusXp': state.bonusXp,
        'weightLog': state.weightLog.map((e) => e.toJson()).toList(),
        'coachLogs': state.coachLogs.map((e) => e.toJson()).toList(),
        'journalEntries': state.journalEntries,
      }),
    );
  }

  /// Switch temporarily to Normal System — KEEPS the Personal Access Code unlocked!
  Future<void> selectNormalMode() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kMode, 'normal');
    state = state.copyWith(mode: 'normal', clearError: true);
  }

  /// Resume already-unlocked Personal System WITHOUT re-entering code.
  Future<void> resumePersonalMode() async {
    if (state.bundle == null) return;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kMode, 'personal');
    state = state.copyWith(mode: 'personal', clearError: true);
  }

  /// Explicit Logout — clears saved mode & code lock so the app asks again next login.
  Future<void> logOutPersonalSystem() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kMode);
    await prefs.remove(_kBundle);
    state = state.copyWith(clearMode: true, clearBundle: true, vipAllThemesUnlocked: false, clearError: true);
  }

  Future<bool> unlockWithCode(String rawCode) async {
    final code = rawCode.trim().toUpperCase();
    if (code.isEmpty) {
      state = state.copyWith(error: 'Please enter your Personal Access Code.');
      return false;
    }
    state = state.copyWith(loading: true, clearError: true);
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post('/api/personal-system/unlock', data: {'code': code});
      final data = res.data is Map ? Map<String, dynamic>.from(res.data as Map) : <String, dynamic>{};
      if (data['ok'] == true && data['bundle'] is Map) {
        final bundleMap = Map<String, dynamic>.from(data['bundle'] as Map);
        final bundle = PersonalSystemBundle.fromJson(bundleMap);
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString(_kBundle, jsonEncode(bundleMap));
        await prefs.setString(_kMode, 'personal');
        state = state.copyWith(
          loading: false,
          mode: 'personal',
          bundle: bundle,
          vipAllThemesUnlocked: true,
          clearError: true,
        );
        return true;
      }
      state = state.copyWith(loading: false, error: (data['error'] ?? 'Invalid Access Code.').toString());
      return false;
    } catch (_) {
      state = state.copyWith(
        loading: false,
        error: 'Could not verify code. Check your internet or double-check the code.',
      );
      return false;
    }
  }

  Future<void> setCurrentDay(int day) async {
    state = state.copyWith(currentDay: day.clamp(1, 120));
    await _persistProgress();
  }

  Future<bool> toggleDayComplete(int day) async {
    final next = Set<int>.from(state.completedDays);
    bool completedNow = false;
    if (next.contains(day)) {
      next.remove(day);
    } else {
      next.add(day);
      completedNow = true;
    }
    state = state.copyWith(completedDays: next);
    await _persistProgress();
    return completedNow;
  }

  Future<void> useFreezeShield(int day) async {
    if (state.freezeShieldsLeft <= 0) return;
    final next = Set<int>.from(state.completedDays)..add(day);
    state = state.copyWith(completedDays: next, freezeShieldsLeft: state.freezeShieldsLeft - 1);
    await _persistProgress();
  }

  Future<void> setDietPref(String pref) async {
    state = state.copyWith(dietPref: pref);
    await _persistProgress();
  }

  Future<void> toggleMeal(String key) async {
    final next = Set<String>.from(state.tickedMealsToday);
    if (!next.add(key)) next.remove(key);
    state = state.copyWith(tickedMealsToday: next);
    await _persistProgress();
  }

  Future<void> toggleGrowth(String item) async {
    final next = Set<String>.from(state.tickedGrowthToday);
    if (!next.add(item)) next.remove(item);
    state = state.copyWith(tickedGrowthToday: next);
    await _persistProgress();
  }

  Future<void> toggleGrocery(String item) async {
    final next = Set<String>.from(state.tickedGroceries);
    if (!next.add(item)) next.remove(item);
    state = state.copyWith(tickedGroceries: next);
    await _persistProgress();
  }

  Future<void> logWeight(double kg) async {
    final now = DateTime.now();
    final ds = '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    final next = [WeightEntry(date: ds, kg: kg), ...state.weightLog].take(30).toList();
    state = state.copyWith(weightLog: next, bonusXp: state.bonusXp + 25);
    await _persistProgress();
  }

  Future<void> updatePrs({int? pushups, int? squats, int? plankSec}) async {
    state = state.copyWith(
      maxPushups: pushups ?? state.maxPushups,
      maxSquats: squats ?? state.maxSquats,
      maxPlankSec: plankSec ?? state.maxPlankSec,
      bonusXp: state.bonusXp + 30,
    );
    await _persistProgress();
  }

  Future<void> addJournalEntry(String note) async {
    final clean = note.trim();
    if (clean.isEmpty) return;
    final now = DateTime.now();
    final ds = '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    state = state.copyWith(
      journalEntries: [{'date': ds, 'note': clean}, ...state.journalEntries].take(40).toList(),
    );
    await _persistProgress();
  }

  /// 100% Offline Smart Rule-Based Daily Check-In Coach (zero API calls)
  Future<CoachLogEntry> submitDailyCoach({
    required String workoutStatus,
    required int meals,
    required double waterL,
    required double sleepH,
    required int energy,
    required String struggle,
  }) async {
    final tips = <String>[];
    if (workoutStatus == 'Full') {
      tips.add('Solid win! You completed your full 30-min training block. If the last 2 reps felt easy, try 1 harder variation next session.');
    } else if (workoutStatus == 'Comeback') {
      tips.add('Smart move using the 10-min Comeback set — protecting your streak matters more than perfection on busy school days.');
    } else if (workoutStatus == 'Skipped') {
      tips.add('Zero guilt, just bounce back tomorrow: commit to the 10-min Comeback set right after school before opening your phone.');
    } else {
      tips.add('Good rest day. Your muscles repair and grow while you rest.');
    }

    if (sleepH < 7.5) {
      tips.add('Sleep alert (${sleepH.toStringAsFixed(1)}h): At age 16, deep sleep drives natural growth hormone & muscle repair. Put your phone away by 10:00 PM tonight.');
    } else if (sleepH >= 8.5) {
      tips.add('Elite recovery (${sleepH.toStringAsFixed(1)}h sleep) — ideal for natural growth & strength!');
    }

    if (meals < 4) {
      tips.add('Calories look low ($meals meals). Add the ₹25 Homemade Mass Shake (milk + banana + oats + peanuts) to stay on track from 40 kg toward 55 kg.');
    } else {
      tips.add('Great fuel consistency ($meals meals/snacks) — that steady surplus is how lean mass compounds.');
    }

    if (waterL < 2.2) {
      tips.add('Drink 2 extra glasses of water early tomorrow (${waterL.toStringAsFixed(1)}L is below your 2.8L target).');
    }

    if (struggle.trim().isNotEmpty) {
      final s = struggle.toLowerCase();
      if (s.contains('phone') || s.contains('reel') || s.contains('scroll')) {
        tips.add('Phone trap spotted: leave your phone in another room until your 30-min workout is done.');
      } else if (s.contains('tired') || s.contains('lazy') || s.contains('energy')) {
        tips.add('Low-energy fix: drink 1 glass of water + eat 1 banana 20 mins before starting — momentum wakes your brain up.');
      } else if (s.contains('study') || s.contains('exam') || s.contains('homework')) {
        tips.add('Exam-week rule: use the 10-min Comeback Mode right between study blocks to refresh focus.');
      }
    }

    final now = DateTime.now();
    final ds = '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    final entry = CoachLogEntry(
      date: ds,
      workoutStatus: workoutStatus,
      meals: meals,
      waterL: waterL,
      sleepH: sleepH,
      energy: energy,
      struggle: struggle.trim(),
      advice: tips.join('\n\n'),
    );
    state = state.copyWith(coachLogs: [entry, ...state.coachLogs].take(60).toList());
    await _persistProgress();
    return entry;
  }

  String exportBackupJson() => jsonEncode({
        'code': state.bundle?.code,
        'completedDays': state.completedDays.toList(),
        'maxPushups': state.maxPushups,
        'maxSquats': state.maxSquats,
        'maxPlankSec': state.maxPlankSec,
        'bonusXp': state.bonusXp,
        'weightLog': state.weightLog.map((e) => e.toJson()).toList(),
        'coachLogs': state.coachLogs.map((e) => e.toJson()).toList(),
        'journalEntries': state.journalEntries,
      });
}

final personalSystemProvider =
    StateNotifierProvider<PersonalSystemNotifier, PersonalSystemState>(
  (ref) => PersonalSystemNotifier(),
);
