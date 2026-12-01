import 'package:flutter/widgets.dart';
import 'telemetry_service.dart';
import 'app_session_tracker.dart';

/// Navigation Observer that tracks route transitions, maintains a rolling history
/// of visited screens, and detects "dead taps" (rapid user clicks with 0 response).
class HunterNavObserver extends NavigatorObserver {
  static final List<String> _routeHistory = [];
  static String _currentRoute = 'AppLaunch';

  static String get currentRoute => _currentRoute;
  static List<String> get routeHistory => List.unmodifiable(_routeHistory);

  // Dead-Tap tracking state
  static String? _lastTapWidget;
  static int _tapCount = 0;
  static DateTime? _firstTapTime;

  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPush(route, previousRoute);
    _onRouteChanged(route.settings.name);
  }

  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) {
    super.didReplace(newRoute: newRoute, oldRoute: oldRoute);
    _onRouteChanged(newRoute?.settings.name);
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPop(route, previousRoute);
    _onRouteChanged(previousRoute?.settings.name);
  }

  static void _onRouteChanged(String? routeName) {
    final name = routeName ?? 'UnnamedScreen';
    _currentRoute = name;
    if (name != 'UnnamedScreen' && name != '/') {
      AppSessionTracker.instance.setActiveScreen(name);
    }
    _routeHistory.add(name);
    if (_routeHistory.length > 20) {
      _routeHistory.removeAt(0);
    }
    // Reset tap frustration counter on successful screen change
    _lastTapWidget = null;
    _tapCount = 0;
    _firstTapTime = null;
  }

  /// Call whenever an interactive button or nav element is pressed.
  /// If the operative taps 3 times in 2.5 seconds without the page shifting,
  /// it flags a Dead-Tap / Navigation Block anomaly automatically.
  static void recordInteraction(String widgetLabel) {
    final now = DateTime.now();

    if (_lastTapWidget == widgetLabel && _firstTapTime != null) {
      final elapsedMs = now.difference(_firstTapTime!).inMilliseconds;
      if (elapsedMs < 2500) {
        _tapCount++;
        if (_tapCount >= 3) {
          // Detected dead tap / frozen button
          TelemetryService.reportAnomaly(
            anomalyType: 'NAV_BLOCKED',
            severity: 'WARNING',
            screen: _currentRoute,
            message: 'Dead Tap Detected: Widget "$widgetLabel" pressed 3 times with zero screen response.',
            details: {
              'widgetLabel': widgetLabel,
              'elapsedMs': elapsedMs,
              'routeHistory': _routeHistory,
            },
          );
          _tapCount = 0; // reset after report
        }
        return;
      }
    }

    // New interaction window
    _lastTapWidget = widgetLabel;
    _tapCount = 1;
    _firstTapTime = now;
  }
}
