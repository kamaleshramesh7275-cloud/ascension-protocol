import 'dart:async';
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
  static const String _prefKeyLastActiveDate = 'ascension_last_active_date';
  static const int _periodicCheckpointMinutes = 15;
  static const int _minFlushThresholdSeconds = 5;

  DateTime? _resumeTimestamp;
  Timer? _safetyCheckpointTimer;
  Timer? _localPersistenceTimer;
  bool _isInitialized = false;

  /// Initialize observer on app startup
  void initialize() {
    if (_isInitialized) return;
    _isInitialized = true;

    WidgetsBinding.instance.addObserver(this);
    _resumeTimestamp = DateTime.now();

    _startPersistenceTimer();
    _startCheckpointTimer();

    // Recover and flush any unflushed seconds from a previous crash/termination
    _flushPendingFromDisk();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _resumeTimestamp = DateTime.now();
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
    if (_resumeTimestamp == null) return;
    final now = DateTime.now();
    final elapsed = now.difference(_resumeTimestamp!).inSeconds;
    if (elapsed <= 0) return;

    try {
      final prefs = await SharedPreferences.getInstance();
      final currentPending = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
      await prefs.setInt(_prefKeyPendingSeconds, currentPending + elapsed);
      await prefs.setString(_prefKeyLastActiveDate, _getTodayYmd());
      _resumeTimestamp = now;
    } catch (_) {}
  }

  Future<void> _recordElapsedAndFlush() async {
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
      final savedDate = prefs.getString(_prefKeyLastActiveDate);
      if (savedDate != null && savedDate.isNotEmpty) {
        targetDate = savedDate;
      }
      totalSecondsToFlush += pendingOnDisk;

      if (totalSecondsToFlush < _minFlushThresholdSeconds) {
        // Not enough time to justify a network request, save to disk
        await prefs.setInt(_prefKeyPendingSeconds, totalSecondsToFlush);
        await prefs.setString(_prefKeyLastActiveDate, targetDate);
        return;
      }

      // Clear disk pending before transmitting to avoid double counting
      await prefs.remove(_prefKeyPendingSeconds);

      final success = await _dispatchSessionFlush(totalSecondsToFlush, targetDate);
      if (!success) {
        // Restore to disk on failure so it can be retried on next resume/launch
        final existing = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
        await prefs.setInt(_prefKeyPendingSeconds, existing + totalSecondsToFlush);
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
      final savedDate = prefs.getString(_prefKeyLastActiveDate) ?? _getTodayYmd();

      if (pending >= _minFlushThresholdSeconds) {
        await prefs.remove(_prefKeyPendingSeconds);
        final success = await _dispatchSessionFlush(pending, savedDate);
        if (!success) {
          final existing = prefs.getInt(_prefKeyPendingSeconds) ?? 0;
          await prefs.setInt(_prefKeyPendingSeconds, existing + pending);
        }
      }
    } catch (_) {}
  }

  Future<bool> _dispatchSessionFlush(int seconds, String localDate) async {
    // Cap single request to 1800s (30m) to match backend limit
    final clampedSeconds = seconds.clamp(1, 1800);

    try {
      final user = await SessionStorage.getCachedUser();
      final dio = await ApiClient.getInstance();

      final response = await dio.post(
        '/api/telemetry/session-flush',
        data: {
          'seconds': clampedSeconds,
          'localDate': localDate,
          'userId': user?.id,
        },
        options: Options(
          sendTimeout: const Duration(seconds: 5),
          receiveTimeout: const Duration(seconds: 5),
        ),
      );

      if (kDebugMode) {
        debugPrint('[SESSION TRACKER] Flushed $clampedSeconds seconds for $localDate (Status: ${response.statusCode})');
      }
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('[SESSION TRACKER DISPATCH FAILED] $e');
      }
      return false;
    }
  }

  /// Clean up resources (if ever destroyed)
  void dispose() {
    _stopTimers();
    WidgetsBinding.instance.removeObserver(this);
    _isInitialized = false;
  }
}
