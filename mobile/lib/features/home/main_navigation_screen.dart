import 'dart:async';
import 'dart:ui';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/notifications/notification_service.dart';
import '../../core/observability/app_session_tracker.dart';
import '../../core/providers/appearance_provider.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/quests_provider.dart';
import '../../core/providers/roadmap_provider.dart';
import '../../core/providers/time_economy_provider.dart';
import '../../core/storage/session_storage.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/widgets/home_widget_bridge.dart';
import '../../core/widgets/system_command_sheet.dart';
import '../../core/widgets/hunter_system_tour.dart';
import '../../models/quest_model.dart';
import '../../models/user_model.dart';
import '../accountability/contracts_arena_screen.dart';
import '../arsenal/arsenal_hub_screen.dart';
import '../debrief/debrief_screen.dart';
import '../divisions/rival_divisions_screen.dart';
import '../feedback/post_registration_feedback_dialog.dart';
import '../feedback/return_feedback_screen.dart';
import '../focus/focus_screen.dart';
import '../quests/quests_screen.dart';
import '../shop/shop_screen.dart';
import '../time_economy/life_capital_audit_sheet.dart';
import '../stats/stats_screen.dart';
import '../stats/weekly_recap_sheet.dart';
import '../workout/workout_screen.dart';
import 'comeback_gate_sheet.dart';
import 'home_screen.dart';

class MainNavigationScreen extends ConsumerStatefulWidget {
  final UserModel? initialUser;
  const MainNavigationScreen({super.key, this.initialUser});

  @override
  ConsumerState<MainNavigationScreen> createState() =>
      _MainNavigationScreenState();
}

class _MainNavigationScreenState extends ConsumerState<MainNavigationScreen>
    with WidgetsBindingObserver {
  int _currentIndex = 0;
  late final PageController _pageController = PageController(initialPage: 0);
  bool _isOffline = false;
  StreamSubscription? _connectivitySub;
  StreamSubscription<String>? _notificationRouteSub;
  StreamSubscription<String>? _widgetRouteSub;
  DateTime? _lastBackPressTime;
  Timer? _feedbackTimer;
  bool _showTour = false;

  static const List<String> _tabScreenNames = [
    'Home',
    'Quests',
    'Workout',
    'Focus',
    'ArsenalHub',
  ];

  @override
  void initState() {
    super.initState();
    AppSessionTracker.instance.setActiveScreen(_tabScreenNames[_currentIndex]);
    WidgetsBinding.instance.addObserver(this);
    _checkInitialConnectivity();
    _connectivitySub = Connectivity().onConnectivityChanged.listen((results) {
      final offline = results.every((r) => r == ConnectivityResult.none);
      if (mounted && offline != _isOffline) {
        setState(() => _isOffline = offline);
      }
    });
    _notificationRouteSub =
        NotificationService.routeStream.listen(_handleDeepLinkRoute);
    HomeWidgetBridge.initializeDeepLinkListener();
    _widgetRouteSub =
        HomeWidgetBridge.deepLinkStream.listen(_handleDeepLinkRoute);
    Future.microtask(() async {
      final initialRoute = await HomeWidgetBridge.consumeLaunchRoute();
      if (initialRoute != null && initialRoute.isNotEmpty) {
        _handleDeepLinkRoute(initialRoute);
      }
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkComebackGate();
      _maybeSchedulePostRegFeedback();
      _checkFirstTimeTour();
      _maybePromptLifeCapitalAudit();
      _maybeShowReturnFeedback();
    });
  }

  Future<void> _maybeShowReturnFeedback() async {
    await Future.delayed(const Duration(milliseconds: 500));
    if (!mounted) return;
    final u = ref.read(authProvider).value ?? widget.initialUser;
    await ReturnFeedbackScreen.maybeShow(context, u);
  }

  Future<void> _maybePromptLifeCapitalAudit() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (prefs.getBool('ascension_life_audit_prompted') == true) return;
      await Future.delayed(const Duration(milliseconds: 900));
      if (!mounted) return;
      final summary = ref.read(timeEconomyProvider).valueOrNull;
      if (summary != null && !summary.config.isConfigured) {
        await prefs.setBool('ascension_life_audit_prompted', true);
        if (mounted) {
          await LifeCapitalAuditSheet.show(context);
        }
      }
    } catch (_) {}
  }

  void _checkComebackGate() {
    final u = ref.read(authProvider).value ?? widget.initialUser;
    final gate = u?.comebackGate;
    if (gate != null && gate['active'] == true && mounted) {
      ComebackGateSheet.show(context, gate);
    }
  }

  Future<void> _checkFirstTimeTour() async {
    final shouldTour = await HunterSystemTourOverlay.shouldShow();
    if (shouldTour && mounted) {
      setState(() => _showTour = true);
    }
  }

  Future<void> _maybeSchedulePostRegFeedback() async {
    _feedbackTimer?.cancel();
    final shown = await SessionStorage.isPostRegFeedbackShown();
    final regTs = await SessionStorage.getRegistrationTimestamp();
    final delay = PostRegistrationFeedbackDialog.evaluatePopupDelay(
      registrationTimestampMs: regTs,
      alreadyShown: shown,
      nowMs: DateTime.now().millisecondsSinceEpoch,
    );
    if (delay == null || !mounted) return;
    if (delay == Duration.zero) {
      await PostRegistrationFeedbackDialog.show(context);
    } else {
      _feedbackTimer = Timer(delay, () {
        if (mounted) {
          PostRegistrationFeedbackDialog.show(context);
        }
      });
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (!mounted) return;
    if (state == AppLifecycleState.resumed) {
      _maybeSchedulePostRegFeedback();
      HomeWidgetBridge.consumeLaunchRoute().then((route) {
        if (route != null && route.isNotEmpty) {
          _handleDeepLinkRoute(route);
        }
      });
      final u = ref.read(authProvider).value;
      if (u != null) {
        final activeWeek = ref.read(roadmapProvider).roadmap?.activeWeek;
        final bossName = activeWeek?.bossName ?? 'WEEKLY BOSS: COMMANDER IGRIS';
        final bossHpPercent = activeWeek == null || activeWeek.bossMaxHp <= 0
            ? 100
            : ((activeWeek.bossCurrentHp / activeWeek.bossMaxHp) * 100).round().clamp(0, 100);
        final bossDefeated = activeWeek?.bossDefeated ?? false;
        HomeWidgetBridge.syncFromState(
          user: u,
          quests: ref.read(questsProvider),
          bossName: bossName,
          bossHpPercent: bossHpPercent,
          bossDefeated: bossDefeated,
        );
      }
    }
  }

  void _handleDeepLinkRoute(String route) {
    if (!mounted) return;
    final clean = route.toLowerCase().trim();
    if (clean.contains('quest')) {
      _onTabTapped(1);
    } else if (clean.contains('workout')) {
      _onTabTapped(2);
    } else if (clean.contains('focus')) {
      _onTabTapped(3);
    } else if (clean.contains('debrief')) {
      final u = ref.read(authProvider).value ?? widget.initialUser;
      if (u != null) {
        Navigator.of(context).push(
          MaterialPageRoute(
            settings: const RouteSettings(name: 'Debrief'),
            builder: (_) => DebriefScreen(user: u),
          ),
        );
      }
    } else if (clean.contains('arsenal')) {
      _onTabTapped(4);
    } else if (clean.contains('division')) {
      Navigator.of(context).push(
        MaterialPageRoute(
          settings: const RouteSettings(name: 'RivalDivisions'),
          builder: (_) => const RivalDivisionsScreen(),
        ),
      );
    } else if (clean.contains('shop')) {
      Navigator.of(context).push(
        MaterialPageRoute(
          settings: const RouteSettings(name: 'Shop'),
          builder: (_) => const ShopScreen(),
        ),
      );
    } else if (clean.contains('contract') ||
        clean.contains('covenant') ||
        clean.contains('arena')) {
      Navigator.of(context).push(
        MaterialPageRoute(
          settings: const RouteSettings(name: 'ContractsArena'),
          builder: (_) => const ContractsArenaScreen(),
        ),
      );
    } else if (clean.contains('recap')) {
      WeeklyRecapSheet.show(context);
    } else if (clean.contains('stats')) {
      final u = ref.read(authProvider).value ?? widget.initialUser;
      if (u != null) {
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => StatsScreen(user: u)),
        );
      }
    } else {
      setState(() => _currentIndex = 0);
    }
  }

  Future<void> _checkInitialConnectivity() async {
    try {
      final results = await Connectivity().checkConnectivity();
      final offline = results.every((r) => r == ConnectivityResult.none);
      if (mounted) setState(() => _isOffline = offline);
    } catch (_) {}
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _feedbackTimer?.cancel();
    _connectivitySub?.cancel();
    _notificationRouteSub?.cancel();
    _widgetRouteSub?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  void _onTabTapped(int index) {
    HapticFeedback.selectionClick();
    setState(() => _currentIndex = index);
    AppSessionTracker.instance.setActiveScreen(_tabScreenNames[index]);
    if (_pageController.hasClients) {
      _pageController.animateToPage(
        index,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _handlePopInvoked(bool didPop, dynamic result) {
    if (didPop) return;

    if (_currentIndex != 0) {
      setState(() => _currentIndex = 0);
      AppSessionTracker.instance.setActiveScreen(_tabScreenNames[0]);
      return;
    }

    final now = DateTime.now();
    if (_lastBackPressTime == null ||
        now.difference(_lastBackPressTime!) > const Duration(seconds: 2)) {
      _lastBackPressTime = now;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.surface,
          duration: Duration(seconds: 2),
          content: Text(
            'Press back again to exit Ascension Protocol',
            style: TextStyle(color: HunterTheme.cyanLight),
          ),
        ),
      );
    } else {
      SystemNavigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(appearanceProvider);
    final activeWeek = ref.watch(roadmapProvider).roadmap?.activeWeek;
    final bossName = activeWeek?.bossName ?? 'WEEKLY BOSS: COMMANDER IGRIS';
    final bossHpPercent = activeWeek == null || activeWeek.bossMaxHp <= 0
        ? 100
        : ((activeWeek.bossCurrentHp / activeWeek.bossMaxHp) * 100).round().clamp(0, 100);
    final bossDefeated = activeWeek?.bossDefeated ?? false;

    ref.listen<AsyncValue<UserModel?>>(authProvider, (_, next) {
      final nextUser = next.value;
      if (nextUser != null) {
        HomeWidgetBridge.syncFromState(
          user: nextUser,
          quests: ref.read(questsProvider),
          bossName: bossName,
          bossHpPercent: bossHpPercent,
          bossDefeated: bossDefeated,
        );
      }
    });
    ref.listen<List<QuestModel>>(questsProvider, (_, nextQuests) {
      final currentUser = ref.read(authProvider).value;
      if (currentUser != null) {
        HomeWidgetBridge.syncFromState(
          user: currentUser,
          quests: nextQuests,
          bossName: bossName,
          bossHpPercent: bossHpPercent,
          bossDefeated: bossDefeated,
        );
      }
    });

    final authState = ref.watch(authProvider);
    final user = authState.value ??
        widget.initialUser ??
        const UserModel(
          id: 'guest',
          name: 'Hunter Shadow',
          email: 'hunter@ascension.app',
          level: 1,
          xp: 0,
          tier: 'D',
          streak: 1,
          coins: 100,
          hunterClass: 'assassin',
          streakShields: 1,
          activeRecoveryDay: false,
          onboardingCompleted: true,
          strength: 15,
          agility: 20,
          stamina: 12,
          vitality: 15,
          intelligence: 18,
          willpower: 25,
          charisma: 14,
        );

    final screens = [
      HomeScreen(
        user: user,
        onNavigateTab: _onTabTapped,
        onOpenSystemCommand: () => SystemCommandSheet.show(context, user),
      ),
      QuestsScreen(user: user),
      const WorkoutScreen(),
      const FocusScreen(),
      ArsenalHubScreen(user: user),
    ];

    final navAccent = user.inPenaltyZone ? HunterTheme.crimson : HunterTheme.cyan;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: _handlePopInvoked,
      child: Stack(
        children: [
          Scaffold(
            backgroundColor: HunterTheme.abyss,
            body: Column(
              children: [
                if (_isOffline)
                  SafeArea(
                    bottom: false,
                    child: Container(
                      width: double.infinity,
                      color: Colors.amber.shade800,
                      padding:
                          const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: const [
                          Icon(Icons.wifi_off, color: Colors.white, size: 14),
                          SizedBox(width: 8),
                          Text(
                            'OFFLINE MODE — Local records will sync on reconnect',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                              fontSize: 11,
                              letterSpacing: 0.8,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                Expanded(
                  child: PageView(
                    controller: _pageController,
                    onPageChanged: (idx) {
                      if (_currentIndex != idx) {
                        HapticFeedback.selectionClick();
                        setState(() => _currentIndex = idx);
                      }
                    },
                    children: screens,
                  ),
                ),
              ],
            ),
            bottomNavigationBar: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 4, 12, 10),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(22),
                  child: BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                    child: Container(
                      decoration: BoxDecoration(
                        color: const Color(0xFF08101C).withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(
                          color: HunterTheme.cardBorder,
                          width: 1.0,
                        ),
                      ),
                      child: Row(
                        children: [
                          _navItem(0, Icons.home_outlined, Icons.home_rounded, 'HOME', navAccent),
                          _navItem(1, Icons.assignment_outlined, Icons.assignment, 'QUESTS', navAccent),
                          _navItem(2, Icons.fitness_center_outlined, Icons.fitness_center, 'WORKOUT', navAccent),
                          _navItem(3, Icons.timer_outlined, Icons.timer, 'FOCUS', navAccent),
                          _navItem(
                            4,
                            Icons.dashboard_customize_outlined,
                            Icons.dashboard_customize,
                            'ARSENAL',
                            navAccent,
                            onLongPress: () {
                              HapticFeedback.mediumImpact();
                              SystemCommandSheet.show(context, user);
                            },
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (_showTour)
            Positioned.fill(
              child: HunterSystemTourOverlay(
                onSwitchTab: _onTabTapped,
                onFinished: () {
                  if (mounted) setState(() => _showTour = false);
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _navItem(
    int index,
    IconData icon,
    IconData activeIcon,
    String label,
    Color accent, {
    VoidCallback? onLongPress,
  }) {
    final selected = _currentIndex == index;
    return Expanded(
      child: Semantics(
        button: true,
        selected: selected,
        label: label,
        child: InkWell(
          onTap: () => _onTabTapped(index),
          onLongPress: onLongPress,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: selected ? accent.withValues(alpha: 0.16) : Colors.transparent,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    selected ? activeIcon : icon,
                    size: 21,
                    color: selected ? accent : HunterTheme.textMuted,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: selected ? accent : HunterTheme.textMuted,
                    fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                    fontSize: 9.5,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 2),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
