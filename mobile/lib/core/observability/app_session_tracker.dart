import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:dio/dio.dart';
import '../api/api_client.dart';
import '../storage/session_storage.dart';

/// Ultra-low-overhead session time tracker for Ascension Protocol.
/// Tracks active in-app foreground duration with ZERO periodic network heartbeats.
/// Accumulates time locally in memory and SharedPreferences, flushing only on:
/// 1. App exit / backgrounding (paused / detached)
/// 2. Long active sessions (safety checkpoint every 15 minutes)
/// 3. App resume / launch (recovering unflushed seconds from unexpected termination)
class AppSessionTracker with WidgetsBindingObserver {
  static final AppSessionTracker instance = AppSessionTracker._();
  AppSessionTracker._();

  static const String _prefKeyPendingSeconds = 'ascension_pending_session_seconds';
  static const String _prefKeyPendingScreens = 'ascension_pending_screen_seconds';
  static const String _prefKeyLastActiveDate = 'ascension_last_active_date';
  static const String _prefKeyAnonDeviceId = 'ascension_anon_device_id';
  static const int _periodicCheckpointMinutes = 15;
  static const int _minFlushThresholdSeconds = 5;

  DateTime? _resumeTimestamp;
  DateTime? _screenEnteredAt;
  String _currentScreenName = 'Home';
  final Map<String, int> _pendingScreenSeconds = {};
  Timer? _safetyCheckpointTimer;
  Timer? _localPersistenceTimer;
  bool _isInitialized = false;

  /// Records elapsed time on the previous screen and begins timing [screenName].
  void setActiveScreen(String screenName) {
    final cleaned = screenName.trim();
    if (cleaned.isEmpty || cleaned == 'UnnamedScreen') return;
    _captureCurrentScreenElapsed();
    _currentScreenName = cleaned;
    _screenEnteredAt = DateTime.now();
  }

  void _captureCurrentScreenElapsed() {
    if (_screenEnteredAt == null) {
      _screenEnteredAt = DateTime.now();
      return;
    }
    final now = DateTime.now();
    final elapsed = now.difference(_screenEnteredAt!).inSeconds;
    if (elapsed > 0) {
      _pendingScreenSeconds[_currentScreenName] =
          (_pendingScreenSeconds[_currentScreenName] ?? 0) + elapsed;
    }
    _screenEnteredAt = now;
  }

  Map<String, int> _decodeScreenMap(String? raw) {
    if (raw == null || raw.isEmpty) return {};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        final out = <String, int>{};
        decoded.forEach((k, v) {
          final key = k.toString();
          final val = int.tryParse(v.toString()) ?? 0;
          if (key.isNotEmpty && val > 0) out[key] = val;
        });
        return out;
      }
    } catch (_) {}
    return {};
  }

  Map<String, int> _mergeScreenMaps(Map<String, int> a, Map<String, int> b) {
    final merged = Map<String, int>.from(a);
    b.forEach((k, v) {
      if (v > 0) merged[k] = (merged[k] ?? 0) + v;
    });
    return merged;
  }

  Future<String> _getOrCreateAnonDeviceId() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      var anonId = prefs.getString(_prefKeyAnonDeviceId);
      if (anonId == null || anonId.isEmpty) {
        anonId = 'anon_${DateTime.now().millisecondsSinceEpoch}_${(1000 + DateTime.now().microsecond % 9000)}';
        await prefs.setString(_prefKeyAnonDeviceId, anonId);
      }
      return anonId;
    } catch (_) {
      return 'anon_device_default';
    }
  }

  /// Initialize observer on app startup
  void initialize() {
    if (_isInitialized) return;
    _isInitialized = true;

    WidgetsBinding.instance.addObserver(this);
    _resumeTimestamp = DateTime.now();
    _screenEnteredAt = DateTime.now();

    _startPersistenceTimer();
    _startCheckpointTimer();

    // Recover and flush any unflushed seconds from a previous crash/termination
    _flushPendingFromDisk();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _resumeTimestamp = DateTime.now();
      _screenEnteredAt = DateTime.now();
      _startPersistenceTimer();
      _startCheckpointTimer();
      _flushPendingFromDisk();
    } else if (state == AppLifecycleState.paused ||
               state == AppLifecycleState.inactive ||
               state == AppLifecycleState.detached) {
      _recordElapsedAndFlush();
      _stopTimers();
    }
  }

  void _startPersistenceTimer() {
    _localPersistenceTimer?.cancel();
    // Persist current session elapsed seconds to disk every 60s
    _localPersistenceTimer = Timer.periodic(const Duration(seconds: 60), (_) {
      _persistCurrentElapsedToDisk();
    });
  }

  void _startCheckpointTimer() {
    _safetyCheckpointTimer?.cancel();
    // Flush to server every 15 minutes of continuous foreground usage
    _safetyCheckpointTimer = Timer.periodic(
      const Duration(minutes: _periodicCheckpointMinutes),
      (_) => _recordElapsedAndFlush(),
    );
  }

  void _stopTimers() {
    _localPersistenceTimer?.cancel();
    _localPersistenceTimer = null;
    _safetyCheckpointTimer?.cancel();
    _safetyCheckpointTimer = null;
  }

  String _getTodayYmd() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> _persistCurrentElapsedToDisk() async {
    _captureCurrentScreenElapsed();
    if (_resumeTimestamp == null) return;
    final now = DateTime.now();
    final elapsed = now.difference(_resumeTimestamp!).inSeconds;
    if (elapsed <= 0 && _pendingScreenSeconds.isEmpty) return;

    try {
      final prefs = await SharedPreferences.getInstance();
      if (elapsed > 0) {
        final currentPending = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
        await prefs.setInt(_prefKeyPendingSeconds, currentPending + elapsed);
        _resumeTimestamp = now;
      }
      if (_pendingScreenSeconds.isNotEmpty) {
        final diskScreens = _decodeScreenMap(prefs.getString(_prefKeyPendingScreens));
        final merged = _mergeScreenMaps(diskScreens, _pendingScreenSeconds);
        await prefs.setString(_prefKeyPendingScreens, jsonEncode(merged));
        _pendingScreenSeconds.clear();
      }
      await prefs.setString(_prefKeyLastActiveDate, _getTodayYmd());
    } catch (_) {}
  }

  Future<void> _recordElapsedAndFlush({String? forcedUserId}) async {
    _captureCurrentScreenElapsed();
    int totalSecondsToFlush = 0;
    String targetDate = _getTodayYmd();

    if (_resumeTimestamp != null) {
      final now = DateTime.now();
      final elapsed = now.difference(_resumeTimestamp!).inSeconds;
      if (elapsed > 0) {
        totalSecondsToFlush += elapsed;
      }
      _resumeTimestamp = now;
    }

    try {
      final prefs = await SharedPreferences.getInstance();
      final pendingOnDisk = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
      final diskScreens = _decodeScreenMap(prefs.getString(_prefKeyPendingScreens));
      final screensToFlush = _mergeScreenMaps(diskScreens, _pendingScreenSeconds);
      _pendingScreenSeconds.clear();

      final savedDate = prefs.getString(_prefKeyLastActiveDate);
      if (savedDate != null && savedDate.isNotEmpty) {
        targetDate = savedDate;
      }
      totalSecondsToFlush += pendingOnDisk;

      if (totalSecondsToFlush < _minFlushThresholdSeconds) {
        // Not enough time to justify a network request, save to disk
        await prefs.setInt(_prefKeyPendingSeconds, totalSecondsToFlush);
        if (screensToFlush.isNotEmpty) {
          await prefs.setString(_prefKeyPendingScreens, jsonEncode(screensToFlush));
        }
        await prefs.setString(_prefKeyLastActiveDate, targetDate);
        return;
      }

      // Clear disk pending before transmitting to avoid double counting
      await prefs.remove(_prefKeyPendingSeconds);
      await prefs.remove(_prefKeyPendingScreens);

      final success = await _dispatchSessionFlush(
        totalSecondsToFlush,
        targetDate,
        screenSeconds: screensToFlush,
        forcedUserId: forcedUserId,
      );
      if (!success) {
        // Restore to disk on failure so it can be retried on next resume/launch
        final existing = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
        await prefs.setInt(_prefKeyPendingSeconds, existing + totalSecondsToFlush);
        if (screensToFlush.isNotEmpty) {
          final existingScr = _decodeScreenMap(prefs.getString(_prefKeyPendingScreens));
          await prefs.setString(
            _prefKeyPendingScreens,
            jsonEncode(_mergeScreenMaps(existingScr, screensToFlush)),
          );
        }
        await prefs.setString(_prefKeyLastActiveDate, targetDate);
      }
    } catch (e) {
      if (kDebugMode) {
        debugPrint('[SESSION TRACKER FLUSH ERROR] $e');
      }
    }
  }

  Future<void> _flushPendingFromDisk() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final pending = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
      final diskScreens = _decodeScreenMap(prefs.getString(_prefKeyPendingScreens));
      final savedDate = prefs.getString(_prefKeyLastActiveDate) ?? _getTodayYmd();

      if (pending >= _minFlushThresholdSeconds) {
        await prefs.remove(_prefKeyPendingSeconds);
        await prefs.remove(_prefKeyPendingScreens);
        final success = await _dispatchSessionFlush(
          pending,
          savedDate,
          screenSeconds: diskScreens,
        );
        if (!success) {
          final existing = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
          await prefs.setInt(_prefKeyPendingSeconds, existing + pending);
          if (diskScreens.isNotEmpty) {
            final existingScr = _decodeScreenMap(prefs.getString(_prefKeyPendingScreens));
            await prefs.setString(
              _prefKeyPendingScreens,
              jsonEncode(_mergeScreenMaps(existingScr, diskScreens)),
            );
          }
        }
      }
    } catch (_) {}
  }

  Future<bool> _dispatchSessionFlush(
    int seconds,
    String localDate, {
    Map<String, int>? screenSeconds,
    String? forcedUserId,
  }) async {
    // Cap single request to 1800s (30m) to match backend limit
    final clampedSeconds = seconds.clamp(1, 1800);
    final clampedScreens = <String, int>{};
    screenSeconds?.forEach((k, v) {
      if (k.isNotEmpty && v > 0) {
        clampedScreens[k] = v.clamp(1, 1800);
      }
    });

    try {
      final user = await SessionStorage.getCachedUser();
      final dio = await ApiClient.getInstance();

      final userId = forcedUserId ?? user?.id;
      String? anonDeviceId;
      if (userId == null || userId.isEmpty) {
        anonDeviceId = await _getOrCreateAnonDeviceId();
      }

      final payload = <String, dynamic>{
        'seconds': clampedSeconds,
        'localDate': localDate,
        if (clampedScreens.isNotEmpty) 'screenSeconds': clampedScreens,
      };
      if (userId != null && userId.isNotEmpty) {
        payload['userId'] = userId;
      } else if (anonDeviceId != null) {
        payload['anonDeviceId'] = anonDeviceId;
      }

      final response = await dio.post(
        '/api/telemetry/session-flush',
        data: payload,
        options: Options(
          sendTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(seconds: 15),
        ),
      );

      if (kDebugMode) {
        debugPrint('[SESSION TRACKER] Flushed $clampedSeconds seconds for $localDate (${userId != null ? "User: $userId" : "Anon: $anonDeviceId"}) Status: ${response.statusCode}');
      }
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('[SESSION TRACKER DISPATCH FAILED] $e');
      }
      return false;
    }
  }

  /// Public hook called when a user successfully logs in or registers.
  /// 1. Flushes any remaining local time directly under the real user ID.
  /// 2. Claims all accumulated pre-auth time from the server, transferring it to their new account!
  Future<void> onUserAuthenticated(String userId) async {
    if (userId.isEmpty) return;
    try {
      // 1. Record and flush current elapsed foreground time directly to the new user ID
      await _recordElapsedAndFlush(forcedUserId: userId);

      // 2. Claim pre-auth time from server using anonDeviceId
      final prefs = await SharedPreferences.getInstance();
      final anonId = prefs.getString(_prefKeyAnonDeviceId);
      if (anonId != null && anonId.isNotEmpty) {
        final dio = await ApiClient.getInstance();
        await dio.post(
          '/api/telemetry/claim-pre-auth',
          data: {
            'userId': userId,
            'anonDeviceId': anonId,
          },
          options: Options(
            sendTimeout: const Duration(seconds: 5),
            receiveTimeout: const Duration(seconds: 5),
          ),
        );
        if (kDebugMode) {
          debugPrint('[SESSION TRACKER] Successfully claimed pre-auth time for $userId');
        }
      }
    } catch (e) {
      if (kDebugMode) {
        debugPrint('[SESSION TRACKER] Failed to claim pre-auth time: $e');
      }
    }
  }

  /// Clean up resources (if ever destroyed)
  void dispose() {
    _stopTimers();
    WidgetsBinding.instance.removeObserver(this);
    _isInitialized = false;
  }
}
