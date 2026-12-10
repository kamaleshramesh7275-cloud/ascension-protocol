import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api/api_error.dart';
import '../../core/notifications/notification_service.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/hunter_theme.dart';
import '../../core/utils/fitness_calculator.dart';
import '../../core/widgets/arise_ui_components.dart';
import '../../models/user_model.dart';
import '../home/main_navigation_screen.dart';

class SoloLevelingOnboardingScreen extends ConsumerStatefulWidget {
  final UserModel user;
  const SoloLevelingOnboardingScreen({super.key, required this.user});

  @override
  ConsumerState<SoloLevelingOnboardingScreen> createState() =>
      _SoloLevelingOnboardingScreenState();
}

class _SoloLevelingOnboardingScreenState
    extends ConsumerState<SoloLevelingOnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentPage = 0;
  static const int _totalPages = 14;
  bool _isSubmitting = false;

  // Identity (Name & Phone collected right after Google Sign-In)
  final _identityFormKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  late final TextEditingController _phoneController;
  late final TextEditingController _referralController;

  // Calibration answers
  String _gender = 'male';
  String _fitnessGoal = 'build_muscle';
  final Set<String> _focusAreas = {'Full Body'};
  String _fitnessLevel = 'beginner';
  String _activityLevel = 'sedentary';
  int _age = 22;
  double _heightCm = 175;
  double _currentWeightKg = 72;
  double _targetWeightKg = 76;
  String _equipment = 'bodyweight';
  int _workoutsPerWeek = 4;
  final Set<String> _workoutDays = {'Monday', 'Tuesday', 'Thursday', 'Saturday'};
  bool _smartReminders = true;
  int _preferredPeakHour = 18;
  int _focusMinutesTarget = 45;

  // Interactive UI states
  bool _showPotentialStats = false;
  int _carouselIndex = 0;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.user.name);
    _phoneController = TextEditingController(text: widget.user.phone ?? '');
    _referralController = TextEditingController();
    _prefillReferralFromClipboard();
  }

  Future<void> _prefillReferralFromClipboard() async {
    try {
      final data = await Clipboard.getData(Clipboard.kTextPlain);
      final text = (data?.text ?? '').trim().toUpperCase();
      if (RegExp(r'^[A-Z0-9]{2,10}_[A-Z0-9]{3,6}$').hasMatch(text) && mounted) {
        setState(() => _referralController.text = text);
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _pageController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _referralController.dispose();
    super.dispose();
  }

  void _nextPage() {
    FocusScope.of(context).unfocus();
    if (_currentPage == 1) {
      if (!_identityFormKey.currentState!.validate()) return;
    }
    if (_currentPage < _totalPages - 1) {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _prevPage() {
    FocusScope.of(context).unfocus();
    if (_currentPage > 0) {
      _pageController.previousPage(
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOutCubic,
      );
    }
  }

  Future<void> _finishAndEnterApp() async {
    if (_isSubmitting) return;
    HapticFeedback.heavyImpact();
    setState(() => _isSubmitting = true);

    final nutrition = FitnessCalculator.calculateNutrition(
      gender: _gender,
      age: _age,
      heightCm: _heightCm,
      currentWeightKg: _currentWeightKg,
      targetWeightKg: _targetWeightKg,
      activityLevel: _activityLevel,
      fitnessGoal: _fitnessGoal,
    );
    final stats = FitnessCalculator.calculateHunterPotential(
      fitnessLevel: _fitnessLevel,
      activityLevel: _activityLevel,
      workoutsPerWeek: _workoutsPerWeek,
      focusMinutesTarget: _focusMinutesTarget,
    );

    final payload = <String, dynamic>{
      'name': _nameController.text.trim(),
      if (_phoneController.text.trim().isNotEmpty)
        'phone': _phoneController.text.trim(),
      'gender': _gender,
      'age': _age,
      'heightCm': _heightCm,
      'currentWeightKg': _currentWeightKg,
      'targetWeightKg': _targetWeightKg,
      'fitnessGoal': _fitnessGoal,
      'prettyGoal': switch (_fitnessGoal) {
        'lose_fat' => 'Lose Fat',
        'athletic_conditioning' => 'Athletic Conditioning',
        'strength_endurance' => 'Strength & Discipline',
        _ => 'Build Muscle',
      },
      'focusAreas': _focusAreas.toList(),
      'fitnessLevel': _fitnessLevel,
      'activityLevel': _activityLevel,
      'equipment': _equipment,
      'workoutsPerWeek': _workoutsPerWeek,
      'workoutDays': _workoutDays.toList(),
      'smartReminders': _smartReminders,
      'preferredPeakHour': _preferredPeakHour,
      if (_referralController.text.trim().isNotEmpty)
        'referralCode': _referralController.text.trim().toUpperCase(),
      'focusMinutesTarget': _focusMinutesTarget,
      'bmi': nutrition.bmi,
      'calorieGoal': nutrition.calorieGoal,
      'proteinGrams': nutrition.proteinGrams,
      'carbsGrams': nutrition.carbsGrams,
      'fatGrams': nutrition.fatGrams,
      'startingStats': {
        'strength': stats.strCurrent,
        'vitality': stats.vitCurrent,
        'agility': stats.agiCurrent,
        'willpower': stats.wilCurrent,
      },
    };

    try {
      final ok = await ref.read(authProvider.notifier).saveCalibration(payload);
      if (!mounted) return;
      final updatedUser = ref.read(authProvider).value ?? widget.user;
      if (ok) {
        if (_smartReminders) {
          NotificationService.initialize().catchError((_) {});
        }
        // Zero paywall: enter the app directly after Start My Program
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(
            settings: const RouteSettings(name: 'Home'),
            builder: (_) => MainNavigationScreen(initialUser: updatedUser),
          ),
          (_) => false,
        );
      } else {
        setState(() => _isSubmitting = false);
        _showError('Could not save your calibration. Please try again.');
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _isSubmitting = false);
      _showError(extractApiError(e, 'Calibration failed. Please try again.'));
    }
  }

  void _showError(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: HunterTheme.surface,
        content: Text(msg, style: TextStyle(color: HunterTheme.crimson)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final showProgressHeader = _currentPage >= 1 && _currentPage <= 9;
    return Scaffold(
      backgroundColor: HunterTheme.abyss,
      body: SafeArea(
        child: Column(
          children: [
            if (showProgressHeader)
              OnboardingProgressHeader(
                progress: _currentPage / 9.0,
                onBack: _currentPage > 1 ? _prevPage : null,
              ),
            Expanded(
              child: PageView(
                controller: _pageController,
                physics: const NeverScrollableScrollPhysics(),
                onPageChanged: (idx) => setState(() => _currentPage = idx),
                children: [
                  _buildNotificationQualificationStep(), // 0
                  _buildIdentityStep(), // 1: Name & Phone
                  _buildGenderStep(), // 2
                  _buildGoalStep(), // 3
                  _buildFocusAreasStep(), // 4
                  _buildFitnessAndActivityStep(), // 5
                  _buildBodyMetricsStep(), // 6: Age, Height, Weight, Target
                  _buildEquipmentStep(), // 7
                  _buildScheduleAndRemindersStep(), // 8
                  _buildFocusSanctumTargetStep(), // 9
                  _buildSummaryPreviewStep(), // 10
                  _buildJinWooCarouselStep(), // 11
                  _buildStatsPotentialStep(), // 12
                  _buildLockInAndStartStep(), // 13
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 0. [!] SYSTEM NOTIFICATION Qualification Modal (Arise Screen 03 style)
  // ---------------------------------------------------------------------------
  Widget _buildNotificationQualificationStep() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Center(
        child: Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFF08101C),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: HunterTheme.cyan, width: 1.5),
            boxShadow: [
              BoxShadow(
                color: HunterTheme.cyan.withValues(alpha: 0.22),
                blurRadius: 28,
                spreadRadius: 1,
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.error_outline, color: HunterTheme.cyanLight, size: 22),
                  const SizedBox(width: 8),
                  Text(
                    'NOTIFICATION',
                    style: HunterTheme.monarchWordmarkStyle(
                      fontSize: 18,
                      color: HunterTheme.cyanLight,
                      letterSpacing: 3,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              Text(
                'You have acquired the qualifications to be a Player.\nWill you accept?',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: HunterTheme.textPrimary,
                  fontSize: 17,
                  height: 1.5,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 26),
              SizedBox(
                width: 180,
                height: 46,
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    side: BorderSide(color: HunterTheme.cyan, width: 1.2),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(6),
                    ),
                    backgroundColor: HunterTheme.cyan.withValues(alpha: 0.08),
                  ),
                  onPressed: () {
                    HapticFeedback.mediumImpact();
                    _nextPage();
                  },
                  child: Text(
                    'Accept',
                    style: TextStyle(
                      color: HunterTheme.cyanLight,
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.2,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 1. Hunter Identity: Name & Phone Number
  // ---------------------------------------------------------------------------
  Widget _buildIdentityStep() {
    return _StepScaffold(
      title: 'Register Player Identity',
      subtitle: 'Your Hunter name and mobile number secure your System record.',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: Form(
        key: _identityFormKey,
        child: Column(
          children: [
            _buildInputField(
              controller: _nameController,
              label: 'Hunter Name',
              hint: 'e.g. Sung Jin-Woo',
              icon: Icons.person_outline,
              validator: (v) =>
                  (v == null || v.trim().length < 2) ? 'Enter at least 2 characters' : null,
            ),
            const SizedBox(height: 16),
            _buildInputField(
              controller: _phoneController,
              label: 'Phone Number',
              hint: '10-digit mobile number',
              icon: Icons.phone_android_outlined,
              keyboardType: TextInputType.phone,
              validator: (v) {
                final digits = (v ?? '').replaceAll(RegExp(r'\D'), '');
                if (digits.length < 10) {
                  return 'Enter a valid 10-digit phone number';
                }
                return null;
              },
            ),
            const SizedBox(height: 16),
            _buildInputField(
              controller: _referralController,
              label: 'Squad / Referral Code (Optional)',
              hint: 'e.g. KAMAL_4F82 (+2 Mana Shields)',
              icon: Icons.group_add_outlined,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInputField({
    required TextEditingController controller,
    required String label,
    required String hint,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      validator: validator,
      style: TextStyle(color: HunterTheme.textPrimary, fontSize: 16),
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        prefixIcon: Icon(icon, color: HunterTheme.cyanLight),
        labelStyle: TextStyle(color: HunterTheme.textMuted),
        hintStyle: TextStyle(color: HunterTheme.textMuted.withValues(alpha: 0.5)),
        filled: true,
        fillColor: HunterTheme.surface,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: HunterTheme.cardBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: HunterTheme.cyan, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: HunterTheme.crimson),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: HunterTheme.crimson, width: 1.5),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 2. Gender
  // ---------------------------------------------------------------------------
  Widget _buildGenderStep() {
    final options = [
      ('male', 'Male', Icons.male),
      ('female', 'Female', Icons.female),
      ('other', 'Other', Icons.transgender),
    ];
    return _StepScaffold(
      title: 'Choose your gender',
      subtitle: 'Used to calibrate your BMR, calories, and strength standards.',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: Column(
        children: options
            .map(
              (o) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: HunterOptionCard(
                  title: o.$2,
                  selected: _gender == o.$1,
                  onTap: () => setState(() => _gender = o.$1),
                  trailing: Icon(o.$3, color: Colors.white70, size: 22),
                ),
              ),
            )
            .toList(),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 3. Primary Fitness Goal
  // ---------------------------------------------------------------------------
  Widget _buildGoalStep() {
    final goals = [
      ('build_muscle', 'Build Muscle', 'Hypertrophy + progressive overload splits'),
      ('lose_fat', 'Lose Fat', 'Calorie deficit + high-protein conditioning'),
      ('athletic_conditioning', 'Athletic Conditioning', 'Explosive stamina + lean physique'),
      ('strength_endurance', 'Strength & Discipline', 'Compound lifts + Focus Sanctum'),
    ];
    return _StepScaffold(
      title: 'Choose your goal',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: Column(
        children: goals
            .map(
              (g) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: HunterOptionCard(
                  title: g.$2,
                  subtitle: g.$3,
                  selected: _fitnessGoal == g.$1,
                  showRadioIndicator: true,
                  onTap: () => setState(() => _fitnessGoal = g.$1),
                ),
              ),
            )
            .toList(),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 4. Target Muscle Focus Areas
  // ---------------------------------------------------------------------------
  Widget _buildFocusAreasStep() {
    const areas = [
      'Full Body',
      'Chest',
      'Back',
      'Arms',
      'Shoulders',
      'Abs',
      'Legs',
    ];
    return _StepScaffold(
      title: 'Choose your focus areas',
      subtitle: 'Select all muscle zones you want to prioritize.',
      ctaLabel: 'Continue',
      onCta: _focusAreas.isEmpty ? null : _nextPage,
      child: ListView(
        children: areas.map((area) {
          final isSelected = _focusAreas.contains(area);
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: HunterOptionCard(
              title: area,
              selected: isSelected,
              showRadioIndicator: true,
              onTap: () {
                setState(() {
                  if (area == 'Full Body') {
                    _focusAreas
                      ..clear()
                      ..add('Full Body');
                  } else {
                    _focusAreas.remove('Full Body');
                    if (isSelected) {
                      _focusAreas.remove(area);
                    } else {
                      _focusAreas.add(area);
                    }
                  }
                });
              },
            ),
          );
        }).toList(),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 5. Fitness Level & Daily Activity Level
  // ---------------------------------------------------------------------------
  Widget _buildFitnessAndActivityStep() {
    final levels = [
      ('beginner', 'Beginner', 'New to structured training or restarting'),
      ('intermediate', 'Intermediate', 'Consistent 3–12 months of training'),
      ('advanced', 'Advanced', '1+ years of progressive lifting'),
    ];
    final activities = [
      ('sedentary', 'Sedentary (Desk / Study)'),
      ('lightly_active', 'Lightly Active (1–3k steps/day)'),
      ('moderately_active', 'Moderately Active (6–8k steps/day)'),
      ('very_active', 'Very Active (10k+ steps/day)'),
    ];
    return _StepScaffold(
      title: 'Your current baseline',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: ListView(
        children: [
          Text(
            'Fitness Experience',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          ...levels.map(
            (l) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: HunterOptionCard(
                title: l.$2,
                subtitle: l.$3,
                selected: _fitnessLevel == l.$1,
                onTap: () => setState(() => _fitnessLevel = l.$1),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            'Daily Activity Level',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          ...activities.map(
            (a) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: HunterOptionCard(
                title: a.$2,
                selected: _activityLevel == a.$1,
                onTap: () => setState(() => _activityLevel = a.$1),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 6. Age, Height, Current Weight, Target Weight
  // ---------------------------------------------------------------------------
  Widget _buildBodyMetricsStep() {
    return _StepScaffold(
      title: 'Body calibration metrics',
      subtitle: 'All calorie, macro, and strength rank targets scale dynamically.',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: ListView(
        children: [
          _MetricSliderCard(
            label: 'Age',
            valueText: '$_age yrs',
            value: _age.toDouble(),
            min: 14,
            max: 75,
            onChanged: (v) => setState(() => _age = v.round()),
          ),
          const SizedBox(height: 12),
          _MetricSliderCard(
            label: 'Height',
            valueText: '${_heightCm.round()} cm',
            value: _heightCm,
            min: 140,
            max: 215,
            onChanged: (v) => setState(() => _heightCm = v.roundToDouble()),
          ),
          const SizedBox(height: 12),
          _MetricSliderCard(
            label: 'Current Weight',
            valueText: '${_currentWeightKg.round()} kg',
            value: _currentWeightKg,
            min: 40,
            max: 160,
            onChanged: (v) => setState(() => _currentWeightKg = v.roundToDouble()),
          ),
          const SizedBox(height: 12),
          _MetricSliderCard(
            label: 'Target Weight',
            valueText: '${_targetWeightKg.round()} kg',
            value: _targetWeightKg,
            min: 40,
            max: 160,
            onChanged: (v) => setState(() => _targetWeightKg = v.roundToDouble()),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 7. Equipment Access
  // ---------------------------------------------------------------------------
  Widget _buildEquipmentStep() {
    final items = [
      ('bodyweight', 'No Equipment (Bodyweight)', 'Push-ups, squats, planks, calisthenics'),
      ('dumbbells', 'Dumbbells & Bench', 'Home hypertrophy & arm/chest splits'),
      ('home_gym', 'Home Gym (Barbell + Rack)', 'Squats, deadlifts, overhead press'),
      ('full_gym', 'Full Commercial Gym', 'Cables, machines, barbells, dumbbells'),
    ];
    return _StepScaffold(
      title: 'What equipment do you have?',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: Column(
        children: items
            .map(
              (e) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: HunterOptionCard(
                  title: e.$2,
                  subtitle: e.$3,
                  selected: _equipment == e.$1,
                  showRadioIndicator: true,
                  onTap: () => setState(() => _equipment = e.$1),
                ),
              ),
            )
            .toList(),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 8. Workout Frequency, Days & Smart Reminders
  // ---------------------------------------------------------------------------
  Widget _buildScheduleAndRemindersStep() {
    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    return _StepScaffold(
      title: 'Set your training days',
      ctaLabel: 'Continue',
      onCta: _workoutDays.isEmpty ? null : _nextPage,
      child: Column(
        children: [
          Text(
            '${_workoutsPerWeek}x',
            style: TextStyle(
              color: HunterTheme.cyan,
              fontSize: 48,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            'workouts per week',
            style: TextStyle(color: HunterTheme.textMuted, fontSize: 14),
          ),
          Slider(
            value: _workoutsPerWeek.toDouble(),
            min: 2,
            max: 7,
            divisions: 5,
            activeColor: HunterTheme.cyan,
            inactiveColor: HunterTheme.surfaceLight,
            onChanged: (v) => setState(() => _workoutsPerWeek = v.round()),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            alignment: WrapAlignment.center,
            children: days.map((d) {
              final selected = _workoutDays.contains(d);
              return ChoiceChip(
                label: Text(d.substring(0, 3)),
                selected: selected,
                selectedColor: HunterTheme.emerald.withValues(alpha: 0.2),
                backgroundColor: HunterTheme.surface,
                labelStyle: TextStyle(
                  color: selected ? HunterTheme.emeraldLight : HunterTheme.textPrimary,
                  fontWeight: FontWeight.w600,
                ),
                side: BorderSide(
                  color: selected ? HunterTheme.emerald : HunterTheme.cardBorder,
                ),
                onSelected: (_) {
                  setState(() {
                    if (selected && _workoutDays.length > 1) {
                      _workoutDays.remove(d);
                    } else {
                      _workoutDays.add(d);
                    }
                  });
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          Text(
            'When do you usually train or study?',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            alignment: WrapAlignment.center,
            children: const [
              (7, 'Morning 7 AM'),
              (14, 'Afternoon 2 PM'),
              (18, 'Evening 6 PM'),
              (21, 'Night 9 PM'),
            ].map((slot) {
              final active = _preferredPeakHour == slot.$1;
              return ChoiceChip(
                label: Text(slot.$2),
                selected: active,
                selectedColor: HunterTheme.cyan.withValues(alpha: 0.2),
                backgroundColor: HunterTheme.surface,
                labelStyle: TextStyle(
                  color: active ? HunterTheme.cyanLight : HunterTheme.textPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
                side: BorderSide(
                  color: active ? HunterTheme.cyan : HunterTheme.cardBorder,
                ),
                onSelected: (_) => setState(() => _preferredPeakHour = slot.$1),
              );
            }).toList(),
          ),
          const Spacer(),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: HunterTheme.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: HunterTheme.cardBorder),
            ),
            child: Row(
              children: [
                Icon(Icons.notifications_active_outlined,
                    color: HunterTheme.cyanLight),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Smart System Reminders',
                        style: TextStyle(
                          color: HunterTheme.textPrimary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        'Daily Quest countdown & Penalty warnings',
                        style: TextStyle(
                          color: HunterTheme.textMuted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                Switch(
                  value: _smartReminders,
                  activeThumbColor: Colors.white,
                  activeTrackColor: HunterTheme.cyan,
                  onChanged: (v) => setState(() => _smartReminders = v),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 9. Focus Sanctum Daily Target (for study / deep work / rest balance)
  // ---------------------------------------------------------------------------
  Widget _buildFocusSanctumTargetStep() {
    return _StepScaffold(
      title: 'Focus Sanctum daily goal',
      subtitle:
          'Alongside your workouts, set your daily deep-work or study target to earn Sovereign rest.',
      ctaLabel: 'Generate My Plan',
      onCta: _nextPage,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            '${_focusMinutesTarget}m',
            style: TextStyle(
              color: HunterTheme.cyanLight,
              fontSize: 54,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            'verified deep focus per day',
            style: TextStyle(color: HunterTheme.textMuted, fontSize: 14),
          ),
          const SizedBox(height: 20),
          Slider(
            value: _focusMinutesTarget.toDouble(),
            min: 15,
            max: 180,
            divisions: 11,
            activeColor: HunterTheme.cyan,
            inactiveColor: HunterTheme.surfaceLight,
            onChanged: (v) => setState(() => _focusMinutesTarget = v.round()),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 10. Dynamic Summary Preview (BMI, Calories, Macros, Projection)
  // ---------------------------------------------------------------------------
  Widget _buildSummaryPreviewStep() {
    final plan = FitnessCalculator.calculateNutrition(
      gender: _gender,
      age: _age,
      heightCm: _heightCm,
      currentWeightKg: _currentWeightKg,
      targetWeightKg: _targetWeightKg,
      activityLevel: _activityLevel,
      fitnessGoal: _fitnessGoal,
    );

    return _StepScaffold(
      title: 'Your dynamic System blueprint',
      subtitle:
          'Calculated from your metrics (${_currentWeightKg.round()}kg -> ${_targetWeightKg.round()}kg in ~${plan.estimatedWeeksToTarget} wks).',
      ctaLabel: 'Continue',
      onCta: _nextPage,
      child: ListView(
        children: [
          _SummaryCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('BMI Index',
                    style: TextStyle(color: HunterTheme.textMuted, fontSize: 13)),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${plan.bmi}',
                      style: const TextStyle(
                          color: Colors.white,
                          fontSize: 32,
                          fontWeight: FontWeight.w800),
                    ),
                    Text(
                      plan.bmiCategory,
                      style: TextStyle(
                        color: plan.bmiCategory == 'Normal'
                            ? HunterTheme.emeraldLight
                            : HunterTheme.gold,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _SummaryCard(
            child: Column(
              children: [
                Text(
                  'YOUR DYNAMIC CALORIE GOAL',
                  style: TextStyle(
                      color: HunterTheme.textMuted,
                      fontSize: 12,
                      letterSpacing: 1.1),
                ),
                const SizedBox(height: 6),
                Text(
                  '${plan.calorieGoal} kcal / day',
                  style: TextStyle(
                    color: HunterTheme.cyanLight,
                    fontSize: 28,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    _MacroPill('PROTEIN', '${plan.proteinGrams}g', HunterTheme.crimson),
                    _MacroPill('CARBS', '${plan.carbsGrams}g', HunterTheme.cyanLight),
                    _MacroPill('FAT', '${plan.fatGrams}g', HunterTheme.gold),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _SummaryCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Daily Dual-Core Protocol',
                    style: TextStyle(color: HunterTheme.textMuted, fontSize: 13)),
                const SizedBox(height: 8),
                Text(
                  'Fitness: $_workoutsPerWeek days/wk (${_focusAreas.join(", ")})',
                  style: const TextStyle(
                      color: Colors.white, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Text(
                  'Focus Sanctum: ${_focusMinutesTarget}m verified deep work/day',
                  style: TextStyle(color: HunterTheme.cyanLight, fontSize: 13),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 11. Sung Jin-Woo Awakening Carousel (Explicitly Solo Leveling)
  // ---------------------------------------------------------------------------
  Widget _buildJinWooCarouselStep() {
    const slides = [
      (
        'E-Rank Weakest Hunter',
        'Every missed rep and wasted hour keeps you trapped at Rank E while your potential waits.',
        Icons.bolt_outlined,
        Color(0xFFEF4444),
      ),
      (
        'System Fatigue & Stagnation',
        'Inaction drains Vitality and Willpower. Without a System, discipline fades by Day 7.',
        Icons.battery_alert_outlined,
        Color(0xFFF59E0B),
      ),
      (
        'Fragmented Focus',
        'Cheap dopamine steals the hours meant for training your body and sharpening your mind.',
        Icons.psychology_alt_outlined,
        Color(0xFF38BDF8),
      ),
      (
        'Day 90: Sung Jin-Woo (LVL 99)',
        'Every verified workout and Focus Sanctum sprint levels you toward Shadow Monarch status.',
        Icons.auto_awesome,
        Color(0xFF4ADE80),
      ),
    ];

    final slide = slides[_carouselIndex];

    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
      child: Column(
        children: [
          const SizedBox(height: 16),
          Text(
            'When do you usually train or study?',
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            alignment: WrapAlignment.center,
            children: const [
              (7, 'Morning 7 AM'),
              (14, 'Afternoon 2 PM'),
              (18, 'Evening 6 PM'),
              (21, 'Night 9 PM'),
            ].map((slot) {
              final active = _preferredPeakHour == slot.$1;
              return ChoiceChip(
                label: Text(slot.$2),
                selected: active,
                selectedColor: HunterTheme.cyan.withValues(alpha: 0.2),
                backgroundColor: HunterTheme.surface,
                labelStyle: TextStyle(
                  color: active ? HunterTheme.cyanLight : HunterTheme.textPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
                side: BorderSide(
                  color: active ? HunterTheme.cyan : HunterTheme.cardBorder,
                ),
                onSelected: (_) => setState(() => _preferredPeakHour = slot.$1),
              );
            }).toList(),
          ),
          const Spacer(),
          Container(
            width: 120,
            height: 120,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: slide.$4.withValues(alpha: 0.14),
              border: Border.all(color: slide.$4.withValues(alpha: 0.6), width: 2),
              boxShadow: [
                BoxShadow(
                  color: slide.$4.withValues(alpha: 0.25),
                  blurRadius: 36,
                ),
              ],
            ),
            child: Icon(slide.$3, color: slide.$4, size: 54),
          ),
          const SizedBox(height: 28),
          Text(
            slide.$1,
            textAlign: TextAlign.center,
            style: HunterTheme.monarchWordmarkStyle(fontSize: 24),
          ),
          const SizedBox(height: 12),
          Text(
            slide.$2,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: HunterTheme.textMuted,
              fontSize: 15,
              height: 1.5,
            ),
          ),
          const Spacer(),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(
              slides.length,
              (i) => Container(
                width: i == _carouselIndex ? 18 : 7,
                height: 7,
                margin: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(999),
                  color: i == _carouselIndex
                      ? Colors.white
                      : HunterTheme.surfaceLight,
                ),
              ),
            ),
          ),
          const SizedBox(height: 24),
          HunterPillButton(
            label: _carouselIndex < slides.length - 1 ? 'Next' : 'See My Stats',
            onPressed: () {
              if (_carouselIndex < slides.length - 1) {
                setState(() => _carouselIndex++);
              } else {
                _nextPage();
              }
            },
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 12. Current Stats (Red) vs 90-Day Potential Stats (Green)
  // ---------------------------------------------------------------------------
  Widget _buildStatsPotentialStep() {
    final stats = FitnessCalculator.calculateHunterPotential(
      fitnessLevel: _fitnessLevel,
      activityLevel: _activityLevel,
      workoutsPerWeek: _workoutsPerWeek,
      focusMinutesTarget: _focusMinutesTarget,
    );

    final color = _showPotentialStats ? HunterTheme.emerald : HunterTheme.crimson;
    final items = [
      ('Strength', _showPotentialStats ? stats.strPotential : stats.strCurrent),
      ('Vitality', _showPotentialStats ? stats.vitPotential : stats.vitCurrent),
      ('Agility', _showPotentialStats ? stats.agiPotential : stats.agiCurrent),
      ('Willpower', _showPotentialStats ? stats.wilPotential : stats.wilCurrent),
    ];

    return _StepScaffold(
      title: _showPotentialStats
          ? 'Your 90-Day Monarch Potential'
          : 'Your Current Hunter Stats',
      subtitle: _showPotentialStats
          ? 'Projected growth after 90 days of verified workouts & Focus Sanctum.'
          : 'Based on your calibration, this is your starting E-Rank baseline.',
      ctaLabel: _showPotentialStats ? 'Unlock My Potential' : 'Show Potential',
      onCta: () {
        if (!_showPotentialStats) {
          setState(() => _showPotentialStats = true);
        } else {
          _nextPage();
        }
      },
      child: GridView.count(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 1.55,
        children: items.map((item) {
          return Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: HunterTheme.surface,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: HunterTheme.cardBorder),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(item.$1,
                        style: const TextStyle(color: Colors.white, fontSize: 14)),
                    Text(
                      '${item.$2}',
                      style: TextStyle(
                        color: color,
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(
                    value: item.$2 / 100.0,
                    minHeight: 10,
                    backgroundColor: HunterTheme.surfaceLight,
                    valueColor: AlwaysStoppedAnimation<Color>(color),
                  ),
                ),
              ],
            ),
          );
        }).toList(),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // 13. Cartenon Tap-and-Hold Oath -> Direct App Entry (NO PAYWALL)
  // ---------------------------------------------------------------------------
  Widget _buildLockInAndStartStep() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 32, 24, 28),
      child: Column(
        children: [
          Text(
            'ASCENSION',
            style: HunterTheme.monarchWordmarkStyle(
              fontSize: 22,
              color: HunterTheme.cyanLight,
              letterSpacing: 3,
            ),
          ),
          const Spacer(),
          Text(
            'Are you ready\nto lock in?',
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 30,
              fontWeight: FontWeight.w800,
              height: 1.2,
            ),
          ),
          const SizedBox(height: 14),
          RichText(
            textAlign: TextAlign.center,
            text: TextSpan(
              style: TextStyle(
                color: HunterTheme.textMuted,
                fontSize: 14,
                height: 1.5,
              ),
              children: [
                TextSpan(
                  text: 'WARNING ',
                  style: TextStyle(
                    color: HunterTheme.crimson,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const TextSpan(
                  text:
                      '- Sung Jin-Woo chose to accept the System.\nHold below to start your program immediately.',
                ),
              ],
            ),
          ),
          const Spacer(),
          if (_isSubmitting)
            Column(
              children: [
                CircularProgressIndicator(color: HunterTheme.cyanLight),
                const SizedBox(height: 12),
                Text(
                  'INITIALIZING PLAYER SYSTEM...',
                  style: TextStyle(color: HunterTheme.cyanLight, letterSpacing: 1.5),
                ),
              ],
            )
          else
            TapAndHoldOathButton(
              label: 'Tap and hold to start your program',
              onCompleted: _finishAndEnterApp,
            ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}

class _StepScaffold extends StatelessWidget {
  final String title;
  final String? subtitle;
  final String ctaLabel;
  final VoidCallback? onCta;
  final Widget child;

  const _StepScaffold({
    required this.title,
    this.subtitle,
    required this.ctaLabel,
    required this.onCta,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(22, 12, 22, 20),
      child: Column(
        children: [
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 24,
              fontWeight: FontWeight.w700,
              height: 1.2,
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 8),
            Text(
              subtitle!,
              textAlign: TextAlign.center,
              style: TextStyle(
                color: HunterTheme.textMuted,
                fontSize: 14,
                height: 1.4,
              ),
            ),
          ],
          const SizedBox(height: 22),
          Expanded(child: child),
          const SizedBox(height: 14),
          HunterPillButton(label: ctaLabel, onPressed: onCta),
        ],
      ),
    );
  }
}

class _MetricSliderCard extends StatelessWidget {
  final String label;
  final String valueText;
  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;

  const _MetricSliderCard({
    required this.label,
    required this.valueText,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cardBorder),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label,
                  style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w600)),
              Text(valueText,
                  style: TextStyle(
                      color: HunterTheme.cyanLight,
                      fontSize: 17,
                      fontWeight: FontWeight.w800)),
            ],
          ),
          Slider(
            value: value.clamp(min, max),
            min: min,
            max: max,
            activeColor: HunterTheme.cyan,
            inactiveColor: HunterTheme.surfaceLight,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final Widget child;
  const _SummaryCard({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cardBorder),
      ),
      child: child,
    );
  }
}

class _MacroPill extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _MacroPill(this.label, this.value, this.color);

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          value,
          style: TextStyle(
            color: color,
            fontSize: 20,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: TextStyle(
            color: HunterTheme.textMuted,
            fontSize: 11,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}
