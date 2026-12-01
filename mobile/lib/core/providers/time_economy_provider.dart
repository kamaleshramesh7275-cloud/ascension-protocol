import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';
import '../api/api_endpoints.dart';

class TimeEconomyConfig {
  final String currency;
  final int targetAnnualIncome;
  final int productiveHoursPerWeek;
  final double dailyTargetHours;
  final int hourlyRate;
  final int dailyCapitalTarget;
  final int profitableDayStreak;
  final int bestProfitableStreak;
  final String? birthDate;
  final double leisureRatio;
  final List<String> distractionApps;
  final bool isConfigured;

  const TimeEconomyConfig({
    this.currency = 'INR',
    this.targetAnnualIncome = 1200000,
    this.productiveHoursPerWeek = 40,
    this.dailyTargetHours = 2.0,
    this.hourlyRate = 625,
    this.dailyCapitalTarget = 1250,
    this.profitableDayStreak = 0,
    this.bestProfitableStreak = 0,
    this.birthDate,
    this.leisureRatio = 0.5,
    this.distractionApps = const ['Instagram', 'YouTube', 'X'],
    this.isConfigured = false,
  });

  String get symbol => currency == 'USD' ? '\$' : '₹';

  double get perMinuteRate => hourlyRate / 60.0;

  String formatMoney(num amount) {
    final val = amount.round();
    if (val < 0) return '-$symbol${val.abs()}';
    return '$symbol$val';
  }

  factory TimeEconomyConfig.fromJson(Map<String, dynamic> json) {
    final appsRaw = json['distractionApps'];
    final apps = appsRaw is List
        ? appsRaw.map((e) => e.toString()).toList()
        : const ['Instagram', 'YouTube', 'X'];
    return TimeEconomyConfig(
      currency: (json['currency'] ?? 'INR').toString(),
      targetAnnualIncome: int.tryParse('${json['targetAnnualIncome'] ?? 1200000}') ?? 1200000,
      productiveHoursPerWeek: int.tryParse('${json['productiveHoursPerWeek'] ?? 40}') ?? 40,
      dailyTargetHours: double.tryParse('${json['dailyTargetHours'] ?? 2.0}') ?? 2.0,
      hourlyRate: int.tryParse('${json['hourlyRate'] ?? 625}') ?? 625,
      dailyCapitalTarget: int.tryParse('${json['dailyCapitalTarget'] ?? 1250}') ?? 1250,
      profitableDayStreak: int.tryParse('${json['profitableDayStreak'] ?? 0}') ?? 0,
      bestProfitableStreak: int.tryParse('${json['bestProfitableStreak'] ?? 0}') ?? 0,
      birthDate: json['birthDate']?.toString(),
      leisureRatio: double.tryParse('${json['leisureRatio'] ?? 0.5}') ?? 0.5,
      distractionApps: apps.isNotEmpty ? apps : const ['Instagram', 'YouTube', 'X'],
      isConfigured: json['configuredAt'] != null,
    );
  }
}

class DailyTimeInvoice {
  final String date;
  final int focusMinutes;
  final int workoutMinutes;
  final int breachMinutes;
  final int distractionMinutes;
  final int capitalEarned;
  final int capitalLost;
  final int netCapital;
  final int dailyTarget;
  final bool targetCleared;
  final String multiplierApplied;
  final int leisureMinutesEarned;
  final int leisureMinutesSpent;
  final bool reclaimedViaSprint;
  final List<Map<String, dynamic>> distractionLogs;

  const DailyTimeInvoice({
    required this.date,
    this.focusMinutes = 0,
    this.workoutMinutes = 0,
    this.breachMinutes = 0,
    this.distractionMinutes = 0,
    this.capitalEarned = 0,
    this.capitalLost = 0,
    this.netCapital = 0,
    this.dailyTarget = 1250,
    this.targetCleared = false,
    this.multiplierApplied = '1.00',
    this.leisureMinutesEarned = 0,
    this.leisureMinutesSpent = 0,
    this.reclaimedViaSprint = false,
    this.distractionLogs = const [],
  });

  factory DailyTimeInvoice.fromJson(Map<String, dynamic> json) {
    final logsRaw = json['distractionLogs'];
    final logs = logsRaw is List
        ? logsRaw.map((e) => Map<String, dynamic>.from(e as Map)).toList()
        : <Map<String, dynamic>>[];
    return DailyTimeInvoice(
      date: (json['date'] ?? '').toString(),
      focusMinutes: int.tryParse('${json['focusMinutes'] ?? 0}') ?? 0,
      workoutMinutes: int.tryParse('${json['workoutMinutes'] ?? 0}') ?? 0,
      breachMinutes: int.tryParse('${json['breachMinutes'] ?? 0}') ?? 0,
      distractionMinutes: int.tryParse('${json['distractionMinutes'] ?? 0}') ?? 0,
      capitalEarned: int.tryParse('${json['capitalEarned'] ?? 0}') ?? 0,
      capitalLost: int.tryParse('${json['capitalLost'] ?? 0}') ?? 0,
      netCapital: int.tryParse('${json['netCapital'] ?? 0}') ?? 0,
      dailyTarget: int.tryParse('${json['dailyTarget'] ?? 1250}') ?? 1250,
      targetCleared: json['targetCleared'] == true,
      multiplierApplied: (json['multiplierApplied'] ?? '1.00').toString(),
      leisureMinutesEarned: int.tryParse('${json['leisureMinutesEarned'] ?? 0}') ?? 0,
      leisureMinutesSpent: int.tryParse('${json['leisureMinutesSpent'] ?? 0}') ?? 0,
      reclaimedViaSprint: json['reclaimedViaSprint'] == true,
      distractionLogs: logs,
    );
  }
}

class TimeEconomySummary {
  final TimeEconomyConfig config;
  final double multiplier;
  final int effectiveDailyTarget;
  final String systemReasoning;
  final DailyTimeInvoice todayInvoice;
  final int leisureBalanceMinutes;
  final bool saveTheDayNeeded;
  final int saveTheDayRemainingCapital;
  final int saveTheDaySuggestedMinutes;
  final int assetRatioPct30d;
  final int totalCapitalMinted30d;
  final int totalWeeks;
  final int livedWeeks;
  final int remainingWeeks;
  final int peakYouthRemainingWeeks;

  const TimeEconomySummary({
    this.config = const TimeEconomyConfig(),
    this.multiplier = 1.0,
    this.effectiveDailyTarget = 1250,
    this.systemReasoning = 'Set your Target Income to calibrate your hourly value.',
    this.todayInvoice = const DailyTimeInvoice(date: ''),
    this.leisureBalanceMinutes = 0,
    this.saveTheDayNeeded = true,
    this.saveTheDayRemainingCapital = 1250,
    this.saveTheDaySuggestedMinutes = 30,
    this.assetRatioPct30d = 100,
    this.totalCapitalMinted30d = 0,
    this.totalWeeks = 4160,
    this.livedWeeks = 0,
    this.remainingWeeks = 4160,
    this.peakYouthRemainingWeeks = 780,
  });

  factory TimeEconomySummary.fromJson(Map<String, dynamic> json) {
    final cfg = json['config'] is Map<String, dynamic>
        ? TimeEconomyConfig.fromJson(json['config'] as Map<String, dynamic>)
        : const TimeEconomyConfig();
    final inv = json['todayInvoice'] is Map<String, dynamic>
        ? DailyTimeInvoice.fromJson(json['todayInvoice'] as Map<String, dynamic>)
        : const DailyTimeInvoice(date: '');
    final save = json['saveTheDaySprint'] is Map ? json['saveTheDaySprint'] as Map : const {};
    final stats = json['stats30d'] is Map ? json['stats30d'] as Map : const {};
    final mm = json['mementoMori'] is Map ? json['mementoMori'] as Map : const {};

    return TimeEconomySummary(
      config: cfg,
      multiplier: double.tryParse('${json['multiplier'] ?? 1.0}') ?? 1.0,
      effectiveDailyTarget: int.tryParse('${json['effectiveDailyTarget'] ?? cfg.dailyCapitalTarget}') ?? cfg.dailyCapitalTarget,
      systemReasoning: (json['systemReasoning'] ?? '').toString(),
      todayInvoice: inv,
      leisureBalanceMinutes: int.tryParse('${json['leisureBalanceMinutes'] ?? 0}') ?? 0,
      saveTheDayNeeded: save['needed'] == true,
      saveTheDayRemainingCapital: int.tryParse('${save['remainingCapital'] ?? 0}') ?? 0,
      saveTheDaySuggestedMinutes: int.tryParse('${save['suggestedMinutes'] ?? 30}') ?? 30,
      assetRatioPct30d: int.tryParse('${stats['assetRatioPct'] ?? 100}') ?? 100,
      totalCapitalMinted30d: int.tryParse('${stats['totalCapitalMinted'] ?? 0}') ?? 0,
      totalWeeks: int.tryParse('${mm['totalWeeks'] ?? 4160}') ?? 4160,
      livedWeeks: int.tryParse('${mm['livedWeeks'] ?? 0}') ?? 0,
      remainingWeeks: int.tryParse('${mm['remainingWeeks'] ?? 4160}') ?? 4160,
      peakYouthRemainingWeeks: int.tryParse('${mm['peakYouthRemainingWeeks'] ?? 780}') ?? 780,
    );
  }
}

class TimeEconomyNotifier extends StateNotifier<AsyncValue<TimeEconomySummary>> {
  TimeEconomyNotifier() : super(const AsyncValue.loading()) {
    refresh();
  }

  String _todayYmd() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> refresh() async {
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.get(
        ApiEndpoints.timeEconomySummary,
        queryParameters: {'date': _todayYmd()},
      );
      if (res.data is Map<String, dynamic>) {
        state = AsyncValue.data(TimeEconomySummary.fromJson(res.data as Map<String, dynamic>));
      }
    } catch (e, st) {
      debugPrint('[TimeEconomy] refresh error: $e');
      if (!state.hasValue) {
        state = AsyncValue.error(e, st);
      }
    }
  }

  Future<bool> updateConfig({
    required String currency,
    required int targetAnnualIncome,
    required double dailyTargetHours,
    String? birthDate,
    List<String>? distractionApps,
  }) async {
    try {
      final dio = await ApiClient.getInstance();
      await dio.patch(
        ApiEndpoints.timeEconomyConfig,
        data: {
          'currency': currency,
          'targetAnnualIncome': targetAnnualIncome,
          'dailyTargetHours': dailyTargetHours,
          if (birthDate != null && birthDate.isNotEmpty) 'birthDate': birthDate,
          'distractionApps': ?distractionApps,
        },
      );
      await refresh();
      return true;
    } catch (e) {
      debugPrint('[TimeEconomy] updateConfig error: $e');
      return false;
    }
  }

  Future<Map<String, dynamic>?> recordActivity({
    int focusMinutes = 0,
    int workoutMinutes = 0,
    int breachMinutes = 0,
    int distractionMinutes = 0,
    String? distractionApp,
    bool reclaimedViaSprint = false,
  }) async {
    try {
      final dio = await ApiClient.getInstance();
      final res = await dio.post(
        ApiEndpoints.timeEconomyRecord,
        data: {
          'date': _todayYmd(),
          'focusMinutes': focusMinutes,
          'workoutMinutes': workoutMinutes,
          'breachMinutes': breachMinutes,
          'distractionMinutes': distractionMinutes,
          'distractionApp': ?distractionApp,
          'reclaimedViaSprint': reclaimedViaSprint,
        },
      );
      await refresh();
      return res.data is Map<String, dynamic> ? res.data as Map<String, dynamic> : null;
    } catch (e) {
      debugPrint('[TimeEconomy] recordActivity error: $e');
      return null;
    }
  }

  Future<bool> spendLeisure(int minutes) async {
    try {
      final dio = await ApiClient.getInstance();
      await dio.post(
        ApiEndpoints.timeEconomyLeisureSpend,
        data: {'date': _todayYmd(), 'minutes': minutes},
      );
      await refresh();
      return true;
    } catch (e) {
      debugPrint('[TimeEconomy] spendLeisure error: $e');
      return false;
    }
  }
}

final timeEconomyProvider =
    StateNotifierProvider<TimeEconomyNotifier, AsyncValue<TimeEconomySummary>>((ref) {
  return TimeEconomyNotifier();
});
