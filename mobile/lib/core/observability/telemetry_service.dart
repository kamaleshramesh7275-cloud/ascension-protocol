import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../api/api_client.dart';
import '../storage/session_storage.dart';
import 'hunter_nav_observer.dart';

/// Central client telemetry dispatcher for Ascension Protocol.
/// Dispatches fatal crashes, UI stalls, dead taps, API timeouts, and user reports.
class TelemetryService {
  static final Map<String, int> _recentDispatches = {};
  static const int _rateLimitCooldownMs = 10000; // 10s cooldown per unique anomaly signature

  /// Report an anomaly to the backend and Telegram alert bridge.
  static Future<void> reportAnomaly({
    required String anomalyType,
    required String message,
    String severity = 'WARNING',
    String? screen,
    Map<String, dynamic>? details,
  }) async {
    final activeScreen = screen ?? HunterNavObserver.currentRoute;
    final signature = '$anomalyType:$activeScreen:${message.length > 30 ? message.substring(0, 30) : message}';
    final now = DateTime.now().millisecondsSinceEpoch;

    // Rate-limiting check to prevent infinite loops from flooding network/Telegram
    final lastSent = _recentDispatches[signature] ?? 0;
    if (now - lastSent < _rateLimitCooldownMs) {
      return;
    }
    _recentDispatches[signature] = now;

    try {
      final user = await SessionStorage.getCachedUser();
      final dio = await ApiClient.getInstance();

      final payload = {
        'anomalyType': anomalyType.toUpperCase(),
        'severity': severity.toUpperCase(),
        'screen': activeScreen,
        'message': message,
        'userId': user?.id,
        'userHandle': user?.name,
        'details': {
          'platform': Platform.operatingSystem,
          'platformVersion': Platform.operatingSystemVersion,
          'kReleaseMode': kReleaseMode,
          'routeHistory': HunterNavObserver.routeHistory,
          ...?details,
        },
      };

      // Dispatched with a short 5-second timeout so it never hangs background threads
      await dio.post(
        '/api/telemetry/anomaly',
        data: payload,
        options: Options(
          sendTimeout: const Duration(seconds: 5),
          receiveTimeout: const Duration(seconds: 5),
        ),
      );
    } catch (e) {
      // Telemetry failure is intentionally silent so it never interferes with user flow
      if (kDebugMode) {
        debugPrint('[TELEMETRY DISPATCH FAILED] $e');
      }
    }
  }

  /// Convenience helper for fatal or caught exceptions
  static void recordException(dynamic error, dynamic stackTrace, {String? screen, String? context}) {
    reportAnomaly(
      anomalyType: 'CRASH',
      severity: 'CRITICAL',
      screen: screen,
      message: error.toString(),
      details: {
        'stackTrace': stackTrace.toString(),
        'context': context,
      },
    );
  }
}
