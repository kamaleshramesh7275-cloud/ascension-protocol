import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:workmanager/workmanager.dart';
import 'app_update_service.dart';

const String sundayApkUpdateTaskName = 'ascension_sunday_apk_check';

@pragma('vm:entry-point')
void appUpdateCallbackDispatcher() {
  Workmanager().executeTask((task, inputData) async {
    try {
      if (task == sundayApkUpdateTaskName) {
        final manifest = await AppUpdateService.checkForUpdate();
        if (manifest != null &&
            manifest.updateAvailable &&
            manifest.downloadUrl.isNotEmpty) {
          await AppUpdateService.downloadAndVerifyApk(manifest);
          debugPrint(
            '[AppUpdateWorker] Pre-downloaded v${manifest.latestVersion} (build ${manifest.latestBuildNumber})',
          );
        }
      }
      return true;
    } catch (e) {
      debugPrint('[AppUpdateWorker] Background check failed: $e');
      return false;
    }
  });
}

class AppUpdateWorker {
  /// Computes delay until the next Sunday at 00:00 (Midnight) local time.
  static Duration computeDelayToNextSundayMidnight(DateTime now) {
    int daysUntilSunday = (DateTime.sunday - now.weekday) % 7;
    if (daysUntilSunday == 0) {
      daysUntilSunday = 7;
    }
    final nextSundayMidnight =
        DateTime(now.year, now.month, now.day).add(Duration(days: daysUntilSunday));
    return nextSundayMidnight.difference(now);
  }

  static Future<void> initialize() async {
    if (kIsWeb || !Platform.isAndroid) return;
    try {
      await Workmanager().initialize(
        appUpdateCallbackDispatcher,
        isInDebugMode: kDebugMode,
      );

      final initialDelay = computeDelayToNextSundayMidnight(DateTime.now());

      await Workmanager().registerPeriodicTask(
        sundayApkUpdateTaskName,
        sundayApkUpdateTaskName,
        frequency: const Duration(days: 7),
        initialDelay: initialDelay,
        existingWorkPolicy: ExistingPeriodicWorkPolicy.keep,
        constraints: Constraints(
          networkType: NetworkType.connected,
        ),
      );
      debugPrint(
        '[AppUpdateWorker] Scheduled Sunday 00:00 APK check (next run in ${initialDelay.inHours}h)',
      );
    } catch (e) {
      debugPrint('[AppUpdateWorker] Initialization error: $e');
    }
  }
}
