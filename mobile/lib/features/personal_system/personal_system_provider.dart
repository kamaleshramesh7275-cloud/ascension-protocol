import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/api/api_client.dart';
import 'personal_system_models.dart';

class QuickFoodPreset {
  final String name;
  final int kcal;
  final int protein;
  const QuickFoodPreset(this.name, this.kcal, this.protein);
}

const kQuickFoods = <QuickFoodPreset>[
  QuickFoodPreset('1 Banana', 105, 1),
  QuickFoodPreset('1 Boiled Egg', 75, 6),
  QuickFoodPreset('1 Glass Milk', 150, 8),
  QuickFoodPreset('2 Tbsp Peanuts', 170, 7),
  QuickFoodPreset('1 Roti / Chapati', 110, 3),
  QuickFoodPreset('Mass Shake', 520, 18),
  QuickFoodPreset('1 Cup Dal', 160, 9),
  QuickFoodPreset('50g Paneer', 145, 9),
];

const kProteinSwaps = <Map<String, String>>[
  {'food': 'Soya Chunks (50g dry)', 'protein': '26g', 'cost': '~₹10', 'type': 'Pure Veg'},
  {'food': 'Boiled Eggs (3 whole)', 'protein': '18g', 'cost': '~₹21', 'type': 'Egg'},
  {'food': 'Paneer (80g)', 'protein': '15g', 'cost': '~₹32', 'type': 'Pure Veg'},
  {'food': 'Roasted Chana / Sattu (60g)', 'protein': '13g', 'cost': '~₹12', 'type': 'Pure Veg'},
  {'food': 'Chicken Breast (100g)', 'protein': '27g', 'cost': '~₹35', 'type': 'Non-Veg'},
  {'food': 'Thick Dal + Curd Bowl', 'protein': '14g', 'cost': '~₹20', 'type': 'Pure Veg'},
];

class PersonalSystemState {
  final bool initialized;
  final String? mode; // null | 'normal' | 'personal'
  final bool loading;
  final String? error;
  final PersonalSystemBundle? bundle;
  final String? startDateIso; // YYYY-MM-DD anchor for strict 1-day/day unlock
  final Set<int> completedDays;
  final Set<int> shieldedDays;
  final Set<String> tickedMealsToday;
  final Set<String> tickedGrowthToday;
  final Set<String> tickedGroceries;
  final Set<String> completedSets; // "day:exName:setIdx"
  final Set<String> tickedWarmups; // "day:idx"
  final Set<String> tickedCooldowns; // "day:idx"
  final Map<int, String> dayDifficulty; // 'easy' | 'right' | 'hard'
  final Map<String, String> exerciseOverrides; // "day:origName" -> custom level name
  final int waterMlToday;
  final List<Map<String, dynamic>> extraFoodsToday;
  final String dietPref; // 'veg' | 'egg' | 'nonVeg'
  final int currentDay; // 1..120
  final int freezeShieldsLeft;
  final int maxPushups;
  final int maxSquats;
  final int maxPlankSec;
  final double? chestCm;
  final double? armCm;
  final double? waistCm;
  final int? measuredHeightCm;
  final int bonusXp;
  final bool vipAllThemesUnlocked;
  final List<WeightEntry> weightLog;
  final List<CoachLogEntry> coachLogs;
  final List<Map<String, String>> coachChat; // {'role':'user'|'coach','text':...}
  final List<Map<String, String>> journalEntries;

  const PersonalSystemState({
    this.initialized = false,
    this.mode,
    this.loading = false,
    this.error,
    this.bundle,
    this.startDateIso,
    this.completedDays = const {},
    this.shieldedDays = const {},
    this.tickedMealsToday = const {},
    this.tickedGrowthToday = const {},
    this.tickedGroceries = const {},
    this.completedSets = const {},
    this.tickedWarmups = const {},
    this.tickedCooldowns = const {},
    this.dayDifficulty = const {},
    this.exerciseOverrides = const {},
    this.waterMlToday = 0,
    this.extraFoodsToday = const [],
    this.dietPref = 'egg',
    this.currentDay = 1,
    this.freezeShieldsLeft = 1,
    this.maxPushups = 0,
    this.maxSquats = 0,
    this.maxPlankSec = 0,
    this.chestCm,
    this.armCm,
    this.waistCm,
    this.measuredHeightCm,
    this.bonusXp = 0,
    this.vipAllThemesUnlocked = false,
    this.weightLog = const [],
    this.coachLogs = const [],
    this.coachChat = const [],
    this.journalEntries = const [],
    this.focusMinutesToday = 0,
    this.totalFocusMinutes = 0,
    this.focusSessionsCount = 0,
    this.zeroBreachSessions = 0,
    this.leisureCreditsMin = 0,
    this.focusLogs = const [],
    this.aiCallsToday = 0,
    this.tutorialSeen = false,
  });

  final bool tutorialSeen;

  static const int dailyAiLimit = 15;
  final int aiCallsToday;
  int get aiRemainingToday => (dailyAiLimit - aiCallsToday).clamp(0, dailyAiLimit);

  final int focusMinutesToday;
  final int totalFocusMinutes;
  final int focusSessionsCount;
  final int zeroBreachSessions;
  final int leisureCreditsMin;
  final List<Map<String, dynamic>> focusLogs;

  PersonalSystemState copyWith({
    bool? initialized,
    String? mode,
    bool clearMode = false,
    bool? loading,
    String? error,
    bool clearError = false,
    PersonalSystemBundle? bundle,
    bool clearBundle = false,
    String? startDateIso,
    Set<int>? completedDays,
    Set<int>? shieldedDays,
    Set<String>? tickedMealsToday,
    Set<String>? tickedGrowthToday,
    Set<String>? tickedGroceries,
    Set<String>? completedSets,
    Set<String>? tickedWarmups,
    Set<String>? tickedCooldowns,
    Map<int, String>? dayDifficulty,
    Map<String, String>? exerciseOverrides,
    int? waterMlToday,
    List<Map<String, dynamic>>? extraFoodsToday,
    String? dietPref,
    int? currentDay,
    int? freezeShieldsLeft,
    int? maxPushups,
    int? maxSquats,
    int? maxPlankSec,
    double? chestCm,
    double? armCm,
    double? waistCm,
    int? measuredHeightCm,
    int? bonusXp,
    bool? vipAllThemesUnlocked,
    List<WeightEntry>? weightLog,
    List<CoachLogEntry>? coachLogs,
    List<Map<String, String>>? coachChat,
    List<Map<String, String>>? journalEntries,
    int? focusMinutesToday,
    int? totalFocusMinutes,
    int? focusSessionsCount,
    int? zeroBreachSessions,
    int? leisureCreditsMin,
    List<Map<String, dynamic>>? focusLogs,
    int? aiCallsToday,
    bool? tutorialSeen,
  }) =>
      PersonalSystemState(
        initialized: initialized ?? this.initialized,
        mode: clearMode ? null : (mode ?? this.mode),
        loading: loading ?? this.loading,
        error: clearError ? null : (error ?? this.error),
        bundle: clearBundle ? null : (bundle ?? this.bundle),
        startDateIso: startDateIso ?? this.startDateIso,
        completedDays: completedDays ?? this.completedDays,
        shieldedDays: shieldedDays ?? this.shieldedDays,
        tickedMealsToday: tickedMealsToday ?? this.tickedMealsToday,
        tickedGrowthToday: tickedGrowthToday ?? this.tickedGrowthToday,
        tickedGroceries: tickedGroceries ?? this.tickedGroceries,
        completedSets: completedSets ?? this.completedSets,
        tickedWarmups: tickedWarmups ?? this.tickedWarmups,
        tickedCooldowns: tickedCooldowns ?? this.tickedCooldowns,
        dayDifficulty: dayDifficulty ?? this.dayDifficulty,
        exerciseOverrides: exerciseOverrides ?? this.exerciseOverrides,
        waterMlToday: waterMlToday ?? this.waterMlToday,
        extraFoodsToday: extraFoodsToday ?? this.extraFoodsToday,
        dietPref: dietPref ?? this.dietPref,
        currentDay: currentDay ?? this.currentDay,
        freezeShieldsLeft: freezeShieldsLeft ?? this.freezeShieldsLeft,
        maxPushups: maxPushups ?? this.maxPushups,
        maxSquats: maxSquats ?? this.maxSquats,
        maxPlankSec: maxPlankSec ?? this.maxPlankSec,
        chestCm: chestCm ?? this.chestCm,
        armCm: armCm ?? this.armCm,
        waistCm: waistCm ?? this.waistCm,
        measuredHeightCm: measuredHeightCm ?? this.measuredHeightCm,
        bonusXp: bonusXp ?? this.bonusXp,
        vipAllThemesUnlocked: vipAllThemesUnlocked ?? this.vipAllThemesUnlocked,
        weightLog: weightLog ?? this.weightLog,
        coachLogs: coachLogs ?? this.coachLogs,
        coachChat: coachChat ?? this.coachChat,
        journalEntries: journalEntries ?? this.journalEntries,
        focusMinutesToday: focusMinutesToday ?? this.focusMinutesToday,
        totalFocusMinutes: totalFocusMinutes ?? this.totalFocusMinutes,
        focusSessionsCount: focusSessionsCount ?? this.focusSessionsCount,
        zeroBreachSessions: zeroBreachSessions ?? this.zeroBreachSessions,
        leisureCreditsMin: leisureCreditsMin ?? this.leisureCreditsMin,
        focusLogs: focusLogs ?? this.focusLogs,
        aiCallsToday: aiCallsToday ?? this.aiCallsToday,
        tutorialSeen: tutorialSeen ?? this.tutorialSeen,
      );

  /// Strict real-calendar day lock: unlocks ONLY 1 new day per calendar day since startDateIso.
  int get maxUnlockedDay {
    if (startDateIso == null || startDateIso!.isEmpty) return 1;
    final parsed = DateTime.tryParse(startDateIso!);
    if (parsed == null) return 1;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final start = DateTime(parsed.year, parsed.month, parsed.day);
    final diff = today.difference(start).inDays;
    return (diff + 1).clamp(1, 120);
  }

  bool isDayLocked(int day) => day > maxUnlockedDay;

  double get latestWeightKg {
    if (weightLog.isNotEmpty) return weightLog.first.kg;
    return bundle?.profile.currentWeightKg ?? 40.0;
  }

  double get weightGainedKg => latestWeightKg - (bundle?.profile.currentWeightKg ?? 40.0);

  /// Dynamic weight-scaled daily calorie & protein targets (updates automatically as he gains!)
  int get dynamicKcalTarget => (latestWeightKg * 48 + 380).round();
  int get dynamicProteinTarget => (latestWeightKg * 1.85).round();
  int get waterTargetMl => ((bundle?.profile.waterTargetLiters ?? 2.8) * 1000).round();

  int get consumedKcal {
    int sum = 0;
    for (final m in bundle?.mealPlan ?? const <MealSlot>[]) {
      if (tickedMealsToday.contains(m.time)) sum += m.kcal;
    }
    for (final f in extraFoodsToday) {
      sum += (f['kcal'] is num) ? (f['kcal'] as num).toInt() : 0;
    }
    return sum;
  }

  int get consumedProtein {
    int sum = 0;
    for (final m in bundle?.mealPlan ?? const <MealSlot>[]) {
      if (tickedMealsToday.contains(m.time)) sum += m.protein;
    }
    for (final f in extraFoodsToday) {
      sum += (f['protein'] is num) ? (f['protein'] as num).toInt() : 0;
    }
    return sum;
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
      {'name': 'Tank', 'reqDays': 30, 'buff': 'Lean-Gain Discipline', 'unlocked': d >= 30},
      {'name': 'Iron', 'reqDays': 60, 'buff': 'Core & Posture Armor', 'unlocked': d >= 60},
      {'name': 'Beru', 'reqDays': 90, 'buff': 'Peak 120-Day Momentum', 'unlocked': d >= 90},
    ];
  }

  List<Map<String, dynamic>> get badges {
    final d = completedDays.length;
    final g = weightGainedKg;
    return [
      {'title': 'First Step', 'sub': 'Day 1 done', 'unlocked': d >= 1},
      {'title': 'Iron Will', 'sub': '7 days done', 'unlocked': d >= 7},
      {'title': 'Igris', 'sub': '14 days done', 'unlocked': d >= 14},
      {'title': 'Tank', 'sub': '30 days done', 'unlocked': d >= 30},
      {'title': '+2 kg Gain', 'sub': 'Steady surplus', 'unlocked': g >= 2.0},
      {'title': 'Iron', 'sub': '60 days done', 'unlocked': d >= 60},
      {'title': '+5 kg Gain', 'sub': 'Major growth', 'unlocked': g >= 5.0},
      {'title': 'Beru', 'sub': '90 days done', 'unlocked': d >= 90},
      {'title': 'S-Rank', 'sub': '120 days', 'unlocked': d >= 115},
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
      'VIT': (15 + ((consumedKcal / dynamicKcalTarget) * 85).round()).clamp(0, 100),
      'SLP': ((avgSleep / 9.0) * 100).round().clamp(0, 100),
      'PST': (20 + tickedGrowthToday.length * 13).clamp(0, 100),
      'FOC': (20 + coachLogs.length * 6 + journalEntries.length * 4 + (totalFocusMinutes ~/ 5) + zeroBreachSessions * 4).clamp(0, 100),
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
  static const _kProgress = 'ps_progress_v2';

  static String _todayIso() {
    final n = DateTime.now();
    return '${n.year}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
  }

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
    String startIso = _todayIso();
    Set<int> days = {};
    Set<int> shielded = {};
    Set<String> meals = {};
    Set<String> growth = {};
    Set<String> groceries = {};
    Set<String> sets = {};
    Set<String> warmups = {};
    Set<String> cooldowns = {};
    Map<int, String> diffs = {};
    Map<String, String> overrides = {};
    int waterMl = 0;
    List<Map<String, dynamic>> extraFoods = [];
    String diet = 'egg';
    int curDay = 1;
    int shields = 1;
    int push = 0, squat = 0, plank = 0, bonus = 0;
    double? chest, arm, waist;
    int? hCm;
    List<WeightEntry> wLog = [];
    List<CoachLogEntry> cLog = [];
    List<Map<String, String>> chat = [];
    List<Map<String, String>> jLog = [];
    int fMinToday = 0, fMinTotal = 0, fSessions = 0, fZeroBreach = 0, fLeisure = 0, aiToday = 0;
    bool tutSeen = false;
    List<Map<String, dynamic>> fLogs = [];

    if (rawProg != null && rawProg.isNotEmpty) {
      try {
        final m = jsonDecode(rawProg) as Map<String, dynamic>;
        startIso = (m['startDateIso'] ?? _todayIso()).toString();
        days = ((m['completedDays'] as List?) ?? []).map((e) => (e as num).toInt()).toSet();
        shielded = ((m['shieldedDays'] as List?) ?? []).map((e) => (e as num).toInt()).toSet();
        meals = ((m['tickedMealsToday'] as List?) ?? []).map((e) => e.toString()).toSet();
        growth = ((m['tickedGrowthToday'] as List?) ?? []).map((e) => e.toString()).toSet();
        groceries = ((m['tickedGroceries'] as List?) ?? []).map((e) => e.toString()).toSet();
        sets = ((m['completedSets'] as List?) ?? []).map((e) => e.toString()).toSet();
        warmups = ((m['tickedWarmups'] as List?) ?? []).map((e) => e.toString()).toSet();
        cooldowns = ((m['tickedCooldowns'] as List?) ?? []).map((e) => e.toString()).toSet();
        if (m['dayDifficulty'] is Map) {
          (m['dayDifficulty'] as Map).forEach((k, v) {
            final di = int.tryParse(k.toString());
            if (di != null) diffs[di] = v.toString();
          });
        }
        if (m['exerciseOverrides'] is Map) {
          (m['exerciseOverrides'] as Map).forEach((k, v) {
            overrides[k.toString()] = v.toString();
          });
        }
        waterMl = (m['waterMlToday'] is num) ? (m['waterMlToday'] as num).toInt() : 0;
        extraFoods = ((m['extraFoodsToday'] as List?) ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
        diet = (m['dietPref'] ?? 'egg').toString();
        curDay = (m['currentDay'] is num) ? (m['currentDay'] as num).toInt() : 1;
        shields = (m['freezeShieldsLeft'] is num) ? (m['freezeShieldsLeft'] as num).toInt() : 1;
        push = (m['maxPushups'] is num) ? (m['maxPushups'] as num).toInt() : 0;
        squat = (m['maxSquats'] is num) ? (m['maxSquats'] as num).toInt() : 0;
        plank = (m['maxPlankSec'] is num) ? (m['maxPlankSec'] as num).toInt() : 0;
        chest = (m['chestCm'] is num) ? (m['chestCm'] as num).toDouble() : null;
        arm = (m['armCm'] is num) ? (m['armCm'] as num).toDouble() : null;
        waist = (m['waistCm'] is num) ? (m['waistCm'] as num).toDouble() : null;
        hCm = (m['measuredHeightCm'] is num) ? (m['measuredHeightCm'] as num).toInt() : null;
        bonus = (m['bonusXp'] is num) ? (m['bonusXp'] as num).toInt() : 0;
        wLog = ((m['weightLog'] as List?) ?? [])
            .map((e) => WeightEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
        cLog = ((m['coachLogs'] as List?) ?? [])
            .map((e) => CoachLogEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
        chat = ((m['coachChat'] as List?) ?? [])
            .map((e) => Map<String, String>.from((e as Map).map((k, v) => MapEntry(k.toString(), v.toString()))))
            .toList();
        jLog = ((m['journalEntries'] as List?) ?? [])
            .map((e) => Map<String, String>.from((e as Map).map((k, v) => MapEntry(k.toString(), v.toString()))))
            .toList();
        final fDate = (m['focusDateIso'] ?? '').toString();
        fMinToday = fDate == _todayIso() && m['focusMinutesToday'] is num ? (m['focusMinutesToday'] as num).toInt() : 0;
        fMinTotal = (m['totalFocusMinutes'] is num) ? (m['totalFocusMinutes'] as num).toInt() : 0;
        fSessions = (m['focusSessionsCount'] is num) ? (m['focusSessionsCount'] as num).toInt() : 0;
        fZeroBreach = (m['zeroBreachSessions'] is num) ? (m['zeroBreachSessions'] as num).toInt() : 0;
        fLeisure = (m['leisureCreditsMin'] is num) ? (m['leisureCreditsMin'] as num).toInt() : 0;
        fLogs = ((m['focusLogs'] as List?) ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
        final aiDate = (m['aiDateIso'] ?? '').toString();
        aiToday = aiDate == _todayIso() && m['aiCallsToday'] is num ? (m['aiCallsToday'] as num).toInt() : 0;
        tutSeen = m['tutorialSeen'] == true;
      } catch (_) {}
    }

    final parsedStart = DateTime.tryParse(startIso);
    final now = DateTime.now();
    final maxUnlocked = parsedStart == null
        ? 1
        : (DateTime(now.year, now.month, now.day).difference(DateTime(parsedStart.year, parsedStart.month, parsedStart.day)).inDays + 1).clamp(1, 120);

    state = state.copyWith(
      initialized: true,
      mode: mode,
      bundle: bundle,
      startDateIso: startIso,
      vipAllThemesUnlocked: bundle != null,
      completedDays: days,
      shieldedDays: shielded,
      tickedMealsToday: meals,
      tickedGrowthToday: growth,
      tickedGroceries: groceries,
      completedSets: sets,
      tickedWarmups: warmups,
      tickedCooldowns: cooldowns,
      dayDifficulty: diffs,
      exerciseOverrides: overrides,
      waterMlToday: waterMl,
      extraFoodsToday: extraFoods,
      dietPref: diet,
      currentDay: curDay.clamp(1, maxUnlocked),
      freezeShieldsLeft: shields,
      maxPushups: push,
      maxSquats: squat,
      maxPlankSec: plank,
      chestCm: chest,
      armCm: arm,
      waistCm: waist,
      measuredHeightCm: hCm,
      bonusXp: bonus,
      weightLog: wLog,
      coachLogs: cLog,
      coachChat: chat,
      journalEntries: jLog,
      focusMinutesToday: fMinToday,
      totalFocusMinutes: fMinTotal,
      focusSessionsCount: fSessions,
      zeroBreachSessions: fZeroBreach,
      leisureCreditsMin: fLeisure,
      focusLogs: fLogs,
      aiCallsToday: aiToday,
      tutorialSeen: tutSeen,
    );
  }

  Future<void> _persistProgress() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _kProgress,
      jsonEncode({
        'startDateIso': state.startDateIso ?? _todayIso(),
        'completedDays': state.completedDays.toList(),
        'shieldedDays': state.shieldedDays.toList(),
        'tickedMealsToday': state.tickedMealsToday.toList(),
        'tickedGrowthToday': state.tickedGrowthToday.toList(),
        'tickedGroceries': state.tickedGroceries.toList(),
        'completedSets': state.completedSets.toList(),
        'tickedWarmups': state.tickedWarmups.toList(),
        'tickedCooldowns': state.tickedCooldowns.toList(),
        'dayDifficulty': state.dayDifficulty.map((k, v) => MapEntry(k.toString(), v)),
        'exerciseOverrides': state.exerciseOverrides,
        'waterMlToday': state.waterMlToday,
        'extraFoodsToday': state.extraFoodsToday,
        'dietPref': state.dietPref,
        'currentDay': state.currentDay,
        'freezeShieldsLeft': state.freezeShieldsLeft,
        'maxPushups': state.maxPushups,
        'maxSquats': state.maxSquats,
        'focusDateIso': _todayIso(),
        'focusMinutesToday': state.focusMinutesToday,
        'totalFocusMinutes': state.totalFocusMinutes,
        'focusSessionsCount': state.focusSessionsCount,
        'zeroBreachSessions': state.zeroBreachSessions,
        'leisureCreditsMin': state.leisureCreditsMin,
        'focusLogs': state.focusLogs,
        'aiDateIso': _todayIso(),
        'aiCallsToday': state.aiCallsToday,
        'tutorialSeen': state.tutorialSeen,
        'maxPlankSec': state.maxPlankSec,
        'chestCm': state.chestCm,
        'armCm': state.armCm,
        'waistCm': state.waistCm,
        'measuredHeightCm': state.measuredHeightCm,
        'bonusXp': state.bonusXp,
        'weightLog': state.weightLog.map((e) => e.toJson()).toList(),
        'coachLogs': state.coachLogs.map((e) => e.toJson()).toList(),
        'coachChat': state.coachChat,
        'journalEntries': state.journalEntries,
      }),
    );
  }

  Future<void> selectNormalMode() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kMode, 'normal');
    state = state.copyWith(mode: 'normal', clearError: true);
  }

  Future<void> resumePersonalMode() async {
    if (state.bundle == null) return;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kMode, 'personal');
    state = state.copyWith(mode: 'personal', clearError: true);
  }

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
          startDateIso: state.startDateIso ?? _todayIso(),
          vipAllThemesUnlocked: true,
          clearError: true,
        );
        await _persistProgress();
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

  /// Strictly enforces real-calendar unlocking (never allows skipping into future days).
  Future<bool> setCurrentDay(int day) async {
    if (day < 1 || day > state.maxUnlockedDay) return false;
    state = state.copyWith(currentDay: day);
    await _persistProgress();
    return true;
  }

  Future<bool> toggleDayComplete(int day) async {
    if (state.isDayLocked(day)) return false;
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

  Future<void> toggleSet(String key) async {
    final next = Set<String>.from(state.completedSets);
    if (!next.add(key)) next.remove(key);
    state = state.copyWith(completedSets: next);
    await _persistProgress();
  }

  Future<void> toggleWarmup(String key) async {
    final next = Set<String>.from(state.tickedWarmups);
    if (!next.add(key)) next.remove(key);
    state = state.copyWith(tickedWarmups: next);
    await _persistProgress();
  }

  Future<void> toggleCooldown(String key) async {
    final next = Set<String>.from(state.tickedCooldowns);
    if (!next.add(key)) next.remove(key);
    state = state.copyWith(tickedCooldowns: next);
    await _persistProgress();
  }

  Future<void> setDayDifficulty(int day, String level) async {
    final next = Map<int, String>.from(state.dayDifficulty)..[day] = level;
    state = state.copyWith(dayDifficulty: next);
    await _persistProgress();
  }

  Future<void> setExerciseOverride(int day, String origName, String customName) async {
    final next = Map<String, String>.from(state.exerciseOverrides);
    final key = '$day:$origName';
    if (customName == origName) {
      next.remove(key);
    } else {
      next[key] = customName;
    }
    state = state.copyWith(exerciseOverrides: next);
    await _persistProgress();
  }

  Future<void> addWater(int deltaMl) async {
    final prevHit = state.waterMlToday >= state.waterTargetMl;
    final nextMl = (state.waterMlToday + deltaMl).clamp(0, 6000);
    final nowHit = nextMl >= state.waterTargetMl;
    state = state.copyWith(
      waterMlToday: nextMl,
      bonusXp: (!prevHit && nowHit) ? state.bonusXp + 15 : state.bonusXp,
    );
    await _persistProgress();
  }

  Future<void> addQuickFood(QuickFoodPreset food) async {
    state = state.copyWith(
      extraFoodsToday: [
        {'name': food.name, 'kcal': food.kcal, 'protein': food.protein},
        ...state.extraFoodsToday,
      ].take(20).toList(),
      bonusXp: state.bonusXp + 5,
    );
    await _persistProgress();
  }

  Future<void> clearExtraFoods() async {
    state = state.copyWith(extraFoodsToday: []);
    await _persistProgress();
  }

  Future<void> useFreezeShield(int day) async {
    if (state.freezeShieldsLeft <= 0 || state.isDayLocked(day)) return;
    final next = Set<int>.from(state.completedDays)..add(day);
    final nextShielded = Set<int>.from(state.shieldedDays)..add(day);
    state = state.copyWith(
      completedDays: next,
      shieldedDays: nextShielded,
      freezeShieldsLeft: state.freezeShieldsLeft - 1,
    );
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
    final next = [WeightEntry(date: _todayIso(), kg: kg), ...state.weightLog].take(40).toList();
    state = state.copyWith(weightLog: next, bonusXp: state.bonusXp + 25);
    await _persistProgress();
  }

  Future<void> updateMeasurements({int? heightCm, double? chestCm, double? armCm, double? waistCm}) async {
    state = state.copyWith(
      measuredHeightCm: heightCm ?? state.measuredHeightCm,
      chestCm: chestCm ?? state.chestCm,
      armCm: armCm ?? state.armCm,
      waistCm: waistCm ?? state.waistCm,
      bonusXp: state.bonusXp + 20,
    );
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
    state = state.copyWith(
      journalEntries: [{'date': _todayIso(), 'note': clean}, ...state.journalEntries].take(40).toList(),
    );
    await _persistProgress();
  }

  /// Smart Offline Ask Coach Q&A (100% on-device, zero API cost)
  Future<void> askCoach(String rawQuestion) async {
    final q = rawQuestion.trim();
    if (q.isEmpty) return;
    final low = q.toLowerCase();
    final name = state.bundle?.profile.clientName ?? 'Pradeep';
    final hour = DateTime.now().hour;
    String reply;

    if (low.contains('eat') || low.contains('food') || low.contains('meal') || low.contains('hungry')) {
      final remK = (state.dynamicKcalTarget - state.consumedKcal).clamp(0, 4000);
      final remP = (state.dynamicProteinTarget - state.consumedProtein).clamp(0, 200);
      if (hour < 11) {
        reply = 'Morning fuel for $name: eat breakfast with eggs/paneer + 2 chapati + warm milk. You still need ~$remK kcal & ${remP}g protein today!';
      } else if (hour < 17) {
        reply = 'Midday fuel: thick dal/rajma + rice/chapati + curd, then 1 banana + peanut butter before workout. Remaining today: ~$remK kcal / ${remP}g P.';
      } else {
        reply = 'Evening muscle repair: hit paneer/soya/egg/chicken curry + 3 chapati + warm milk before bed. You have ~$remK kcal & ${remP}g protein left today.';
      }
    } else if (low.contains('miss') || low.contains('skip') || low.contains('yesterday')) {
      reply = 'Never double up to punish yourself! Just lock in today\'s workout — even the 10-min Comeback Mode keeps your momentum alive. One missed day changes nothing; quitting does.';
    } else if (low.contains('weight') || low.contains('gain') || low.contains('bulk') || low.contains('thin')) {
      reply = 'At ${state.latestWeightKg.toStringAsFixed(1)} kg, aim for ~${state.dynamicKcalTarget} kcal/day & ${state.dynamicProteinTarget}g protein. Secret weapon: drink the ₹25 Homemade Mass Shake (520 kcal) DAILY after dinner. If weight stays flat for 2 weeks, add 1 banana + 1 tbsp peanuts.';
    } else if (low.contains('height') || low.contains('tall') || low.contains('posture') || low.contains('grow')) {
      reply = 'At age 16, focus on the 3 controllable growth levers: (1) 8.5-9h deep sleep before 10:15 PM, (2) protein + calcium (milk/curd) + 15m morning sunlight, and (3) daily Cobra + Wall Angels so you stand at your full natural height.';
    } else if (low.contains('sore') || low.contains('pain') || low.contains('tired')) {
      reply = 'Normal muscle soreness fades in 48h. Hydrate (${(state.waterTargetMl/1000).toStringAsFixed(1)}L), eat extra protein, walk 15 mins, and sleep early. If it feels like sharp joint pain, stop and rest that area.';
    } else if (low.contains('exam') || low.contains('study') || low.contains('school')) {
      reply = 'During exams, switch Today to 10-min Comeback Mode between study blocks! It actually improves memory & focus without stealing study time.';
    } else if (low.contains('sleep') || low.contains('night')) {
      reply = 'Golden Teen Sleep Rule: dim lights by 9:30 PM, phone outside arm\'s reach by 9:45 PM, drink 1 warm glass of milk, lights out by 10:15 PM for 8.5h deep growth sleep.';
    } else if (low.contains('phone') || low.contains('reel') || low.contains('scroll') || low.contains('distract')) {
      reply = 'Put your phone in another room BEFORE starting your 30-min workout. Rule: "Workout first, scroll second" — instant focus win.';
    } else {
      reply = 'Stay locked in on today\'s 4 basics, $name: (1) Finish Day ${state.currentDay} workout (or 10m Comeback), (2) Hit ${state.dynamicKcalTarget} kcal, (3) Drink ${(state.waterTargetMl/1000).toStringAsFixed(1)}L water, (4) Sleep 8.5h. Consistency compounds fast!';
    }

    state = state.copyWith(
      coachChat: [
        {'role': 'coach', 'text': reply},
        {'role': 'user', 'text': q},
        ...state.coachChat,
      ].take(30).toList(),
      bonusXp: state.bonusXp + 5,
    );
    await _persistProgress();
  }

  /// 100% Offline Smart Daily Check-In Coach with 0-100 Day Score & 7-day Trend Warnings
  Future<CoachLogEntry> submitDailyCoach({
    required String workoutStatus,
    required int meals,
    required double waterL,
    required double sleepH,
    required int energy,
    required String struggle,
  }) async {
    // 0-100 Day Score
    int score = 0;
    score += workoutStatus == 'Full' ? 35 : (workoutStatus == 'Comeback' ? 25 : (workoutStatus == 'Rest' ? 30 : 0));
    score += ((meals / 6.0) * 25).round().clamp(0, 25);
    score += ((sleepH / 8.5) * 20).round().clamp(0, 20);
    score += ((waterL / 2.8) * 10).round().clamp(0, 10);
    score += ((energy / 10.0) * 10).round().clamp(0, 10);

    final tips = <String>['DAY SCORE: $score / 100'];
    if (workoutStatus == 'Full') {
      tips.add('1. Training: Full 30-min win! If last 2 reps felt easy, advance 1 level tomorrow.');
    } else if (workoutStatus == 'Comeback') {
      tips.add('1. Training: Smart 10-min Comeback — streak protected on a busy day.');
    } else if (workoutStatus == 'Skipped') {
      tips.add('1. Training: Bounce back tomorrow with 10-min Comeback right after school.');
    } else {
      tips.add('1. Training: Solid recovery day — growth happens while resting.');
    }

    if (sleepH < 7.5) {
      tips.add('2. Recovery: Sleep (${sleepH.toStringAsFixed(1)}h) was low! Lights off by 10:15 PM tonight for growth hormone.');
    } else {
      tips.add('2. Recovery: Strong sleep (${sleepH.toStringAsFixed(1)}h) — great fuel for growth & focus.');
    }

    if (meals < 4) {
      tips.add('3. Fuel: Calories low ($meals meals). Add the ₹25 Mass Shake to keep gaining from 40 kg → 55 kg.');
    } else {
      tips.add('3. Fuel: Solid $meals meals/snacks logged — keep this steady surplus going.');
    }

    // 7-day trend check
    final recentLowSleep = state.coachLogs.take(3).where((e) => e.sleepH < 7.5).length;
    if (recentLowSleep >= 2 && sleepH < 7.5) {
      tips.add('TREND ALERT: 3+ recent low-sleep nights detected. Prioritize sleep over late scrolling tonight!');
    }

    final entry = CoachLogEntry(
      date: _todayIso(),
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

  Future<int> logFocusSession({
    required String subject,
    required int minutes,
    required int breaches,
    required String deliverableNote,
  }) async {
    final earnedXp = (minutes * 2) + (breaches == 0 ? 15 : 0);
    final earnedLeisure = (minutes / 2).floor().clamp(1, 60);
    final entry = <String, dynamic>{
      'subject': subject,
      'minutes': minutes,
      'breaches': breaches,
      'xp': earnedXp,
      'leisure': earnedLeisure,
      'note': deliverableNote.trim().isEmpty ? 'Completed $subject sprint' : deliverableNote.trim(),
      'iso': DateTime.now().toIso8601String(),
    };
    state = state.copyWith(
      focusMinutesToday: state.focusMinutesToday + minutes,
      totalFocusMinutes: state.totalFocusMinutes + minutes,
      focusSessionsCount: state.focusSessionsCount + 1,
      zeroBreachSessions: breaches == 0 ? state.zeroBreachSessions + 1 : state.zeroBreachSessions,
      leisureCreditsMin: state.leisureCreditsMin + earnedLeisure,
      bonusXp: state.bonusXp + earnedXp,
      focusLogs: [entry, ...state.focusLogs].take(30).toList(),
    );
    await _persistProgress();
    return earnedXp;
  }

  Future<void> spendLeisureCredits(int mins) async {
    final next = (state.leisureCreditsMin - mins).clamp(0, 9999);
    state = state.copyWith(leisureCreditsMin: next);
    await _persistProgress();
  }

  Future<void> markTutorialSeen() async {
    if (state.tutorialSeen) return;
    state = state.copyWith(tutorialSeen: true);
    await _persistProgress();
  }

  static const String _pradeepGeminiKey = String.fromEnvironment('PRADEEP_GEMINI_KEY');

  /// Pradeep-only daily-limited Gemini AI coach (English or Telugu) with graceful offline fallback.
  Future<String> askPersonalGemini({required String prompt, bool telugu = false}) async {
    final q = prompt.trim();
    if (q.isEmpty) return '';

    // Strictly only for Pradeep's Personal System
    if (state.bundle?.code != 'PRD-2034-8X9K') {
      await askCoach(q);
      return state.coachChat.isNotEmpty ? (state.coachChat.first['a'] ?? '') : '';
    }

    if (state.aiCallsToday >= PersonalSystemState.dailyAiLimit) {
      await askCoach(q);
      final off = state.coachChat.isNotEmpty ? (state.coachChat.first['a'] ?? '') : '';
      return telugu
          ? 'ఈ రోజు 15/15 AI పరిమితి పూర్తయింది. ఆఫ్‌లైన్ కోచ్ సమాధానం: $off'
          : 'Daily AI limit (15/15) reached for today! Offline Coach: $off';
    }

    final p = state.bundle?.profile;
    final langRule = telugu
        ? 'Reply ONLY in simple spoken Telugu (తెలుగు) using short, encouraging sentences (2-3 sentences max).'
        : 'Reply in clear, encouraging English (2-3 concise sentences max).';
    final sysContext =
        'You are Pradeep\'s Personal Fitness & Growth Voice Coach. '
        'Profile: Age ${p?.age ?? 16}, Student, Current ${state.latestWeightKg.toStringAsFixed(1)}kg -> Goal ${p?.targetWeightKg ?? 55}kg, '
        'Height ${p?.currentHeightCm ?? 159}cm -> ${p?.targetHeightCm ?? 170}cm, Day ${state.currentDay}/120, Home bodyweight 30m/day. '
        '$langRule';

    try {
      final dio = Dio(BaseOptions(
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(seconds: 12),
      ));
      final res = await dio.post(
        'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=$_pradeepGeminiKey',
        data: {
          'contents': [
            {
              'role': 'user',
              'parts': [
                {'text': '$sysContext\n\nUser question: $q'}
              ]
            }
          ]
        },
      );
      final data = res.data;
      if (data is Map && data['candidates'] is List && (data['candidates'] as List).isNotEmpty) {
        final cand = (data['candidates'] as List).first;
        final parts = cand['content']?['parts'];
        if (parts is List && parts.isNotEmpty) {
          final reply = (parts.first['text'] ?? '').toString().trim();
          if (reply.isNotEmpty) {
            state = state.copyWith(aiCallsToday: state.aiCallsToday + 1);
            await _persistProgress();
            return reply;
          }
        }
      }
    } catch (_) {}

    // Fallback without consuming daily AI quota
    if (telugu) {
      return 'కోచ్ సూచన: రోజూ ${state.dynamicKcalTarget} kcal ఆహారం, ${state.dynamicProteinTarget}g ప్రోటీన్, 8 గంటల నిద్ర మరియు పూర్తి ఫామ్‌తో వ్యాయామం చేయండి.';
    }
    await askCoach(q);
    return state.coachChat.isNotEmpty ? (state.coachChat.first['a'] ?? '') : '';
  }

  String exportBackupJson() => jsonEncode({
        'code': state.bundle?.code,
        'startDateIso': state.startDateIso,
        'completedDays': state.completedDays.toList(),
        'maxPushups': state.maxPushups,
        'maxSquats': state.maxSquats,
        'focusDateIso': _todayIso(),
        'focusMinutesToday': state.focusMinutesToday,
        'totalFocusMinutes': state.totalFocusMinutes,
        'focusSessionsCount': state.focusSessionsCount,
        'zeroBreachSessions': state.zeroBreachSessions,
        'leisureCreditsMin': state.leisureCreditsMin,
        'focusLogs': state.focusLogs,
        'aiDateIso': _todayIso(),
        'aiCallsToday': state.aiCallsToday,
        'tutorialSeen': state.tutorialSeen,
        'maxPlankSec': state.maxPlankSec,
        'weightLog': state.weightLog.map((e) => e.toJson()).toList(),
        'coachLogs': state.coachLogs.map((e) => e.toJson()).toList(),
        'journalEntries': state.journalEntries,
      });
}

final personalSystemProvider =
    StateNotifierProvider<PersonalSystemNotifier, PersonalSystemState>(
  (ref) => PersonalSystemNotifier(),
);
