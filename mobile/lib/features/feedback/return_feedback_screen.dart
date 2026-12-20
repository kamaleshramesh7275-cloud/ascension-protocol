import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/api/api_client.dart';
import '../../core/api/api_endpoints.dart';
import '../../core/api/api_error.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/services/feedback_diagnostics_service.dart';
import '../../core/theme/hunter_theme.dart';
import '../../models/user_model.dart';

/// Compulsory first-return feedback gate (+10 Coins reward).
class ReturnFeedbackScreen extends ConsumerStatefulWidget {
  const ReturnFeedbackScreen({super.key});

  static Future<void> maybeShow(BuildContext context, UserModel? user) async {
    if (user == null || !user.onboardingCompleted) return;
    if (user.assessmentData?['returnFeedbackRewarded'] == true) return;

    final prefs = await SharedPreferences.getInstance();
    if (prefs.getBool('ascension_return_feedback_done') == true) return;

    // First session after onboarding sets the marker; next return session triggers the form.
    final seenOnce = prefs.getBool('ascension_post_onboarding_seen') ?? false;
    if (!seenOnce) {
      await prefs.setBool('ascension_post_onboarding_seen', true);
      return;
    }

    if (!context.mounted) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        settings: const RouteSettings(name: 'ReturnFeedback'),
        fullscreenDialog: true,
        builder: (_) => const ReturnFeedbackScreen(),
      ),
    );
  }

  @override
  ConsumerState<ReturnFeedbackScreen> createState() => _ReturnFeedbackScreenState();
}

class _ReturnFeedbackScreenState extends ConsumerState<ReturnFeedbackScreen> {
  final _formKey = GlobalKey<FormState>();
  final _attractedCtrl = TextEditingController();
  final _goalCtrl = TextEditingController();
  final _improveCtrl = TextEditingController();
  final _featureCtrl = TextEditingController();
  String _selectedHook = 'Solo Leveling RPG Theme';
  bool _submitting = false;

  static const _hooks = [
    'Solo Leveling RPG Theme',
    'Focus & Time Tracking',
    'Workout & Stats',
    'Daily Quests & Streaks',
  ];

  @override
  void dispose() {
    _attractedCtrl.dispose();
    _goalCtrl.dispose();
    _improveCtrl.dispose();
    _featureCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate() || _submitting) return;
    HapticFeedback.heavyImpact();
    setState(() => _submitting = true);
    final authNotifier = ref.read(authProvider.notifier);

    try {
      final dio = await ApiClient.getInstance();
      final diag = FeedbackDiagnosticsService.buildPayload(
        screenOverride: 'ReturnFeedbackScreen',
      );
      final desc = StringBuffer()
        ..writeln('1. Attracted by: $_selectedHook ${_attractedCtrl.text.trim()}')
        ..writeln('2. Wants to achieve: ${_goalCtrl.text.trim()}')
        ..writeln('3. Needs to be better: ${_improveCtrl.text.trim()}')
        ..writeln('4. Personal feature request: ${_featureCtrl.text.trim()}');

      await dio.post(
        ApiEndpoints.feedback,
        data: {
          'type': 'feature',
          'category': 'general',
          'title': 'Return-Visit Check-In ($_selectedHook)',
          'description': desc.toString().trim(),
          'diagnostics': diag,
        },
      );

      final rewardRes = await dio.post(ApiEndpoints.feedbackReturnReward);
      if (rewardRes.data is Map<String, dynamic>) {
        final data = rewardRes.data as Map<String, dynamic>;
        if (data['user'] is Map<String, dynamic>) {
          authNotifier.updateUser(
            UserModel.fromJson(data['user'] as Map<String, dynamic>),
          );
        }
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('ascension_return_feedback_done', true);

      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.surface,
          content: Text(
            '+10 Coins credited! Visit the Coin Store in Arsenal to unlock a 5-Coin Theme.',
            style: TextStyle(color: HunterTheme.gold, fontWeight: FontWeight.bold),
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: HunterTheme.crimson,
          content: Text(extractApiError(e, 'Could not submit feedback. Please retry.')),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: true,
      child: Scaffold(
        backgroundColor: HunterTheme.abyss,
        appBar: AppBar(
          backgroundColor: HunterTheme.abyss,
          elevation: 0,
          leading: IconButton(
            icon: Icon(Icons.arrow_back_ios_new_rounded, color: HunterTheme.textPrimary, size: 20),
            tooltip: 'Back',
            onPressed: () => Navigator.of(context).maybePop(),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).maybePop(),
              child: Text(
                'Later',
                style: TextStyle(color: HunterTheme.textMuted, fontWeight: FontWeight.w600),
              ),
            ),
          ],
          title: Text(
            'HUNTER CHECK-IN • +10 COINS',
            style: TextStyle(
              color: HunterTheme.gold,
              fontWeight: FontWeight.w900,
              fontSize: 14.5,
              letterSpacing: 1.3,
            ),
          ),
        ),
        body: SafeArea(
          child: Form(
            key: _formKey,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(18, 8, 18, 28),
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: HunterTheme.gold.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: HunterTheme.gold.withValues(alpha: 0.5)),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.monetization_on_rounded, color: HunterTheme.gold, size: 28),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Welcome back! Share 4 quick answers so we can build this around you — earn +10 Coins instantly (enough for 2 Store Themes).',
                          style: TextStyle(
                            color: HunterTheme.textPrimary,
                            fontSize: 12.5,
                            height: 1.4,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  '1. What attracted you to Ascension Protocol?',
                  style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.bold, fontSize: 13),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: _hooks.map((h) {
                    final sel = _selectedHook == h;
                    return ChoiceChip(
                      label: Text(h),
                      selected: sel,
                      onSelected: (_) => setState(() => _selectedHook = h),
                      selectedColor: HunterTheme.cyan,
                      backgroundColor: HunterTheme.surface,
                      labelStyle: TextStyle(
                        color: sel ? Colors.black : HunterTheme.textPrimary,
                        fontSize: 11.5,
                        fontWeight: FontWeight.bold,
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 8),
                _field(_attractedCtrl, 'Anything else that caught your eye? (optional)', required: false),
                const SizedBox(height: 14),
                _label('2. What do you want to achieve using this app?'),
                const SizedBox(height: 6),
                _field(_goalCtrl, 'e.g., Stay consistent with study / gym / quit scrolling'),
                const SizedBox(height: 14),
                _label('3. What feels like it needs to be better?'),
                const SizedBox(height: 6),
                _field(_improveCtrl, 'Be honest — UI, speed, workouts, reminders...'),
                const SizedBox(height: 14),
                _label('4. One feature you personally want added?'),
                const SizedBox(height: 6),
                _field(_featureCtrl, 'Tell us the #1 feature you wish existed here'),
                const SizedBox(height: 22),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: _submitting ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HunterTheme.gold,
                      foregroundColor: Colors.black,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    icon: _submitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.black),
                          )
                        : const Icon(Icons.monetization_on_rounded, size: 20),
                    label: Text(
                      _submitting ? 'CLAIMING REWARD...' : 'SUBMIT & CLAIM +10 COINS',
                      style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5, letterSpacing: 0.8),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _label(String text) => Text(
        text,
        style: TextStyle(color: HunterTheme.textPrimary, fontWeight: FontWeight.bold, fontSize: 13),
      );

  Widget _field(TextEditingController ctrl, String hint, {bool required = true}) {
    return TextFormField(
      controller: ctrl,
      maxLines: 2,
      minLines: 1,
      style: TextStyle(color: HunterTheme.textPrimary, fontSize: 13),
      validator: required
          ? (v) => (v == null || v.trim().length < 3) ? 'Please write a short answer' : null
          : null,
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: TextStyle(color: HunterTheme.textMuted, fontSize: 12),
        filled: true,
        fillColor: HunterTheme.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: HunterTheme.surfaceLight),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: HunterTheme.surfaceLight),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: HunterTheme.cyan),
        ),
      ),
    );
  }
}
