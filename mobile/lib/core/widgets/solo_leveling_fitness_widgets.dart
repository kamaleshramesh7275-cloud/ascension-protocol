import 'package:flutter/material.dart';
import '../../models/user_model.dart';
import '../../models/workout_models.dart';
import '../theme/hunter_theme.dart';
import '../utils/fitness_calculator.dart';

/// Dynamic Calorie & Macro Card computed from UserModel.assessmentData.
class DynamicNutritionSummaryCard extends StatelessWidget {
  final UserModel user;
  const DynamicNutritionSummaryCard({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    final a = user.assessmentData ?? {};
    final gender = (a['gender'] ?? 'male').toString();
    final age = (a['age'] is num) ? (a['age'] as num).toInt() : 22;
    final heightCm =
        (a['height'] is num) ? (a['height'] as num).toDouble() : 175.0;
    final weightKg =
        (a['weight'] is num) ? (a['weight'] as num).toDouble() : 72.0;
    final targetWeightKg = (a['targetWeightKg'] is num)
        ? (a['targetWeightKg'] as num).toDouble()
        : weightKg;
    final activityLevel = (a['activityLevel'] ?? 'sedentary').toString();
    final fitnessGoal = (a['fitnessGoal'] ?? 'build_muscle').toString();

    final plan = FitnessCalculator.calculateNutrition(
      gender: gender,
      age: age,
      heightCm: heightCm,
      currentWeightKg: weightKg,
      targetWeightKg: targetWeightKg,
      activityLevel: activityLevel,
      fitnessGoal: fitnessGoal,
    );

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cardBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'DYNAMIC NUTRITION PROTOCOL',
                style: TextStyle(
                  color: HunterTheme.cyanLight,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.4,
                ),
              ),
              Text(
                'BMI ${plan.bmi} (${plan.bmiCategory})',
                style: TextStyle(
                  color: HunterTheme.textMuted,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(
                '${plan.calorieGoal}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                'kcal / day',
                style: TextStyle(color: HunterTheme.textMuted, fontSize: 13),
              ),
              const Spacer(),
              Text(
                '${weightKg.round()}kg -> ${targetWeightKg.round()}kg',
                style: TextStyle(
                  color: HunterTheme.emeraldLight,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _MacroBox('PROTEIN', '${plan.proteinGrams}g', HunterTheme.crimson),
              const SizedBox(width: 8),
              _MacroBox('CARBS', '${plan.carbsGrams}g', HunterTheme.cyanLight),
              const SizedBox(width: 8),
              _MacroBox('FAT', '${plan.fatGrams}g', HunterTheme.gold),
            ],
          ),
        ],
      ),
    );
  }
}

class _MacroBox extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _MacroBox(this.label, this.value, this.color);

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: HunterTheme.abyss,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: HunterTheme.cardBorder),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                color: color,
                fontSize: 16,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                color: HunterTheme.textMuted,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.8,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Fitbod-inspired Muscle Recovery Readiness % computed from recent 72h sessions.
class MuscleRecoveryReadinessCard extends StatelessWidget {
  final List<WorkoutSessionModel> sessions;
  const MuscleRecoveryReadinessCard({super.key, required this.sessions});

  Map<String, int> _computeRecovery() {
    const groups = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];
    final now = DateTime.now();
    final Map<String, double> fatigue = {for (final g in groups) g: 0.0};

    for (final s in sessions) {
      final sessionTime = s.finishedAt ?? s.startedAt;
      final hoursAgo = now.difference(sessionTime).inHours.toDouble();
      if (hoursAgo > 72 || hoursAgo < 0) continue;
      final decay = (72.0 - hoursAgo) / 72.0; // 1.0 right after, 0 at 72h
      final title = s.name.toLowerCase();
      for (final g in groups) {
        if (title.contains(g.toLowerCase()) ||
            (g == 'Chest' && title.contains('push')) ||
            (g == 'Back' && title.contains('pull')) ||
            (g == 'Legs' && (title.contains('squat') || title.contains('lower'))) ||
            title.contains('full')) {
          fatigue[g] = (fatigue[g]! + (decay * 65.0)).clamp(0.0, 85.0);
        }
      }
    }

    return {
      for (final g in groups) g: (100 - fatigue[g]!.round()).clamp(15, 100),
    };
  }

  @override
  Widget build(BuildContext context) {
    final readiness = _computeRecovery();
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cardBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'MUSCLE RECOVERY READINESS',
            style: TextStyle(
              color: HunterTheme.cyanLight,
              fontSize: 11,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.4,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: readiness.entries.map((e) {
              final color = e.value >= 80
                  ? HunterTheme.emeraldLight
                  : (e.value >= 50 ? HunterTheme.gold : HunterTheme.crimson);
              return Container(
                width: 96,
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(
                  color: HunterTheme.abyss,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: color.withValues(alpha: 0.35)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      e.key,
                      style: TextStyle(
                        color: HunterTheme.textMuted,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${e.value}%',
                      style: TextStyle(
                        color: color,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}

/// Solo Leveling Rank Badge (E -> SSS) for any logged exercise PR.
class ExerciseRankBadge extends StatelessWidget {
  final String rank;
  const ExerciseRankBadge({super.key, required this.rank});

  Color _rankColor() {
    switch (rank) {
      case 'SSS':
      case 'SS':
        return HunterTheme.gold;
      case 'S':
        return HunterTheme.cyanLight;
      case 'A':
        return HunterTheme.emeraldLight;
      case 'B':
        return const Color(0xFF60A5FA);
      case 'C':
        return const Color(0xFFA78BFA);
      default:
        return HunterTheme.textMuted;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _rankColor();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: c.withValues(alpha: 0.65)),
      ),
      child: Text(
        'RANK $rank',
        style: TextStyle(
          color: c,
          fontSize: 11,
          fontWeight: FontWeight.w900,
          letterSpacing: 1.0,
        ),
      ),
    );
  }
}

/// Sung Jin-Woo Fitness-First Daily Quest Info Card with dynamic rep targets.
class JinWooDailyQuestCard extends StatelessWidget {
  final UserModel user;
  const JinWooDailyQuestCard({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    final a = user.assessmentData ?? {};
    final levelStr = (a['fitnessLevel'] ?? 'beginner').toString();
    final focusMin = (a['focusMinutesTarget'] is num)
        ? (a['focusMinutesTarget'] as num).toInt()
        : 45;

    final pushups = FitnessCalculator.dynamicDailyRepTarget(
      baseReps: 60,
      fitnessLevel: levelStr,
      streakDays: user.streak,
    );
    final situps = FitnessCalculator.dynamicDailyRepTarget(
      baseReps: 60,
      fitnessLevel: levelStr,
      streakDays: user.streak,
    );
    final squats = FitnessCalculator.dynamicDailyRepTarget(
      baseReps: 70,
      fitnessLevel: levelStr,
      streakDays: user.streak,
    );

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF08101C),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.65)),
        boxShadow: [
          BoxShadow(
            color: HunterTheme.cyan.withValues(alpha: 0.12),
            blurRadius: 18,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.error_outline, color: HunterTheme.cyanLight, size: 18),
              const SizedBox(width: 8),
              Text(
                'SUNG JIN-WOO DAILY QUEST',
                style: HunterTheme.monarchWordmarkStyle(
                  fontSize: 13,
                  color: HunterTheme.cyanLight,
                  letterSpacing: 1.6,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          _QuestLine('Push-Ups (Fitness)', '$pushups reps'),
          _QuestLine('Sit-Ups (Core)', '$situps reps'),
          _QuestLine('Squats (Legs)', '$squats reps'),
          _QuestLine('Focus Sanctum Sprint', '$focusMin min'),
        ],
      ),
    );
  }
}

class _QuestLine extends StatelessWidget {
  final String title;
  final String target;
  const _QuestLine(this.title, this.target);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title, style: const TextStyle(color: Colors.white, fontSize: 13)),
          Text(
            target,
            style: TextStyle(
              color: HunterTheme.cyanLight,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

/// Pillar 1: Locked Day-2 Gate card showing exact time user returns tomorrow.
class Day2GateCountdownCard extends StatelessWidget {
  final UserModel user;
  const Day2GateCountdownCard({super.key, required this.user});

  String _formatHour(int hour) {
    final h = hour % 24;
    if (h == 0) return '12:00 AM';
    if (h < 12) return '$h:00 AM';
    if (h == 12) return '12:00 PM';
    return '${h - 12}:00 PM';
  }

  @override
  Widget build(BuildContext context) {
    final peakHour = user.preferredPeakHour ?? 18;
    final formatted = _formatHour(peakHour);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF08101C),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cyan.withValues(alpha: 0.5)),
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: HunterTheme.cyan.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(Icons.lock_clock_outlined, color: HunterTheme.cyanLight, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'DAY 2 GATE LOCKED',
                  style: TextStyle(
                    color: HunterTheme.cyanLight,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.3,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'Opens tomorrow at $formatted — return then to lock your Day 2 streak.',
                  style: TextStyle(
                    color: HunterTheme.textPrimary,
                    fontSize: 12.5,
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Pillar 2: Simple 7-Day Awakening Milestone Strip + Rank D Forecast.
class SevenDayAwakeningStrip extends StatelessWidget {
  final int streak;
  final String tier;
  const SevenDayAwakeningStrip({
    super.key,
    required this.streak,
    required this.tier,
  });

  @override
  Widget build(BuildContext context) {
    const milestones = [
      (1, 'D1', 'First Win'),
      (2, 'D2', 'Streak'),
      (3, 'D3', 'Title'),
      (5, 'D5', 'Trial'),
      (7, 'D7', 'Boss'),
    ];
    final currentDay = streak.clamp(1, 7);
    final daysToRankD = (6 - streak).clamp(0, 6);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: HunterTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: HunterTheme.cardBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '7-DAY AWAKENING PATH',
                style: TextStyle(
                  color: HunterTheme.cyanLight,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.3,
                ),
              ),
              Text(
                daysToRankD == 0
                    ? 'Rank $tier Ready'
                    : '$daysToRankD days to Rank D',
                style: TextStyle(
                  color: HunterTheme.emeraldLight,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: milestones.map((m) {
              final reached = currentDay >= m.$1;
              return Column(
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: reached
                          ? HunterTheme.cyan.withValues(alpha: 0.2)
                          : HunterTheme.abyss,
                      border: Border.all(
                        color: reached ? HunterTheme.cyan : HunterTheme.cardBorder,
                        width: reached ? 1.5 : 1.0,
                      ),
                    ),
                    child: Center(
                      child: Text(
                        m.$2,
                        style: TextStyle(
                          color: reached ? HunterTheme.cyanLight : HunterTheme.textMuted,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    m.$3,
                    style: TextStyle(
                      color: reached ? HunterTheme.textPrimary : HunterTheme.textMuted,
                      fontSize: 10,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}
