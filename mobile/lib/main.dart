import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'dart:ui';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/theme/hunter_theme.dart';
import 'core/providers/appearance_provider.dart';
import 'core/providers/auth_provider.dart';
import 'core/notifications/notification_service.dart';
import 'core/sync/sync_queue.dart';
import 'core/observability/telemetry_service.dart';
import 'core/observability/hunter_nav_observer.dart';
import 'core/observability/app_session_tracker.dart';
import 'core/services/app_update_worker.dart';
import 'core/widgets/force_update_gate.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/solo_leveling_onboarding_screen.dart';
import 'features/home/main_navigation_screen.dart';
import 'features/personal_system/personal_system_provider.dart';
import 'features/personal_system/mode_selector_screen.dart';
import 'features/personal_system/personal_home_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Catch synchronous Flutter framework UI render crashes
  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.presentError(details);
    TelemetryService.reportAnomaly(
      anomalyType: 'CRASH',
      severity: 'CRITICAL',
      screen: HunterNavObserver.currentRoute,
      message: details.exceptionAsString(),
      details: {
        'stackTrace': details.stack.toString(),
        'library': details.library,
      },
    );
  };

  // Catch asynchronous unhandled errors outside widget tree
  PlatformDispatcher.instance.onError = (Object error, StackTrace stack) {
    TelemetryService.reportAnomaly(
      anomalyType: 'CRASH',
      severity: 'CRITICAL',
      screen: HunterNavObserver.currentRoute,
      message: error.toString(),
      details: {
        'stackTrace': stack.toString(),
      },
    );
    return true;
  };

  // Initialize Appearance (theme + font) before first paint
  await AppearanceNotifier.initStatic();

  // Initialize Firebase Cloud Messaging & offline sync queue listener
  await NotificationService.initialize();
  SyncQueueService.initializeConnectivityListener();
  AppSessionTracker.instance.initialize();
  AppUpdateWorker.initialize();

  // Immersive Edge-to-Edge System Bar Styling
  SystemChrome.setSystemUIOverlayStyle(
    SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: HunterTheme.abyss,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );

  runApp(
    const ProviderScope(
      child: AscensionMobileApp(),
    ),
  );
}

class AscensionMobileApp extends ConsumerWidget {
  const AscensionMobileApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final appearance = ref.watch(appearanceProvider);
    final ps = ref.watch(personalSystemProvider);

    Widget normalHome() => authState.when(
        data: (user) {
          if (user != null) {
            // 1. Phone + Solo Leveling Onboarding Calibration (No Paywall)
            final isGuest =
                user.id.startsWith('guest_') || user.email.endsWith('@ascension.app');
            if ((!isGuest && (user.phone == null || user.phone!.isEmpty)) ||
                !user.onboardingCompleted) {
              return SoloLevelingOnboardingScreen(user: user);
            }
            // 2. Direct access to Main Dashboard
            return MainNavigationScreen(initialUser: user);
          }
          return const LoginScreen();
        },
        loading: () => Scaffold(
          backgroundColor: HunterTheme.abyss,
          body: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: [HunterTheme.cyan, HunterTheme.purple],
                    ),
                  ),
                  child: const Center(
                    child: CircularProgressIndicator(
                      strokeWidth: 3,
                      valueColor: AlwaysStoppedAnimation<Color>(Colors.black),
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  'AWAKENING HUNTER SYSTEM...',
                  style: TextStyle(
                    color: HunterTheme.cyanLight,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 2,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
        ),
        error: (_, _) {
          // If error occurs, check if there's any active cached state in authState value
          final user = authState.value;
          if (user != null) {
            final isGuest =
                user.id.startsWith('guest_') || user.email.endsWith('@ascension.app');
            if ((!isGuest && (user.phone == null || user.phone!.isEmpty)) ||
                !user.onboardingCompleted) {
              return SoloLevelingOnboardingScreen(user: user);
            }
            return MainNavigationScreen(initialUser: user);
          }
          return const LoginScreen();
        },
      );

    Widget resolvedHome;
    if (!ps.initialized) {
      resolvedHome = const Scaffold(
        backgroundColor: Color(0xFF191922),
        body: Center(child: CircularProgressIndicator(color: Color(0xFF6366F1))),
      );
    } else if (ps.mode == null) {
      resolvedHome = const ModeSelectorScreen();
    } else if (ps.mode == 'personal' && ps.bundle != null) {
      resolvedHome = const PersonalHomeScreen();
    } else {
      resolvedHome = normalHome();
    }

    return MaterialApp(
      title: 'Ascension Protocol',
      debugShowCheckedModeBanner: false,
      navigatorObservers: [
        HunterNavObserver(),
      ],
      theme: HunterTheme.buildTheme(appearance.themeId, appearance.fontId),
      builder: (context, child) {
        final baseStyle = HunterTheme.baseTextStyle(appearance.fontId);
        return ForceUpdateGate(
          child: DefaultTextStyle.merge(
            style: baseStyle,
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
      home: resolvedHome,
    );
  }
}
