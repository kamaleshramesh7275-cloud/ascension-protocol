import 'dart:math' as math;

class NutritionPlan {
  final double bmi;
  final String bmiCategory;
  final int bmr;
  final int tdee;
  final int calorieGoal;
  final int proteinGrams;
  final int carbsGrams;
  final int fatGrams;
  final int estimatedWeeksToTarget;

  const NutritionPlan({
    required this.bmi,
    required this.bmiCategory,
    required this.bmr,
    required this.tdee,
    required this.calorieGoal,
    required this.proteinGrams,
    required this.carbsGrams,
    required this.fatGrams,
    required this.estimatedWeeksToTarget,
  });
}

class HunterPotentialPreview {
  final int strCurrent;
  final int vitCurrent;
  final int agiCurrent;
  final int wilCurrent;
  final int strPotential;
  final int vitPotential;
  final int agiPotential;
  final int wilPotential;

  const HunterPotentialPreview({
    required this.strCurrent,
    required this.vitCurrent,
    required this.agiCurrent,
    required this.wilCurrent,
    required this.strPotential,
    required this.vitPotential,
    required this.agiPotential,
    required this.wilPotential,
  });
}

class ExerciseRankResult {
  final String rank;
  final double estimated1RmKg;
  final double bodyweightRatio;
  final String nextRank;
  final double nextRankRatioTarget;

  const ExerciseRankResult({
    required this.rank,
    required this.estimated1RmKg,
    required this.bodyweightRatio,
    required this.nextRank,
    required this.nextRankRatioTarget,
  });
}

class FitnessCalculator {
  static double activityMultiplier(String activityLevel) {
    switch (activityLevel) {
      case 'lightly_active':
        return 1.375;
      case 'moderately_active':
        return 1.55;
      case 'very_active':
        return 1.725;
      case 'sedentary':
      default:
        return 1.2;
    }
  }

  static NutritionPlan calculateNutrition({
    required String gender,
    required int age,
    required double heightCm,
    required double currentWeightKg,
    required double targetWeightKg,
    required String activityLevel,
    required String fitnessGoal,
  }) {
    final safeHeightCm = heightCm.clamp(120.0, 230.0);
    final safeWeightKg = currentWeightKg.clamp(35.0, 220.0);
    final safeTargetKg = targetWeightKg.clamp(35.0, 220.0);
    final safeAge = age.clamp(13, 85);

    final heightM = safeHeightCm / 100.0;
    final bmi = safeWeightKg / (heightM * heightM);

    final String bmiCategory;
    if (bmi < 18.5) {
      bmiCategory = 'Underweight';
    } else if (bmi < 25.0) {
      bmiCategory = 'Normal';
    } else if (bmi < 30.0) {
      bmiCategory = 'Overweight';
    } else {
      bmiCategory = 'Obese';
    }

    final genderOffset = gender == 'female' ? -161.0 : 5.0;
    final bmrRaw =
        (10.0 * safeWeightKg) + (6.25 * safeHeightCm) - (5.0 * safeAge) + genderOffset;
    final tdeeRaw = bmrRaw * activityMultiplier(activityLevel);

    int goalDelta = 0;
    if (fitnessGoal == 'lose_fat') {
      goalDelta = -400;
    } else if (fitnessGoal == 'build_muscle') {
      goalDelta = 300;
    } else if (fitnessGoal == 'athletic_conditioning') {
      goalDelta = safeTargetKg < safeWeightKg ? -200 : 100;
    }

    final calorieGoal = math.max(1200, (tdeeRaw + goalDelta).round());
    final proteinMultiplier =
        fitnessGoal == 'build_muscle' || fitnessGoal == 'lose_fat' ? 2.0 : 1.7;
    final proteinGrams = (safeTargetKg * proteinMultiplier).round().clamp(60, 260);
    final fatGrams = ((calorieGoal * 0.25) / 9.0).round().clamp(35, 130);
    final remainingCalories =
        math.max(200, calorieGoal - (proteinGrams * 4) - (fatGrams * 9));
    final carbsGrams = (remainingCalories / 4.0).round();

    final weightDiff = (safeTargetKg - safeWeightKg).abs();
    final estimatedWeeks = weightDiff < 0.5 ? 4 : (weightDiff / 0.45).ceil().clamp(4, 52);

    return NutritionPlan(
      bmi: double.parse(bmi.toStringAsFixed(1)),
      bmiCategory: bmiCategory,
      bmr: bmrRaw.round(),
      tdee: tdeeRaw.round(),
      calorieGoal: calorieGoal,
      proteinGrams: proteinGrams,
      carbsGrams: carbsGrams,
      fatGrams: fatGrams,
      estimatedWeeksToTarget: estimatedWeeks,
    );
  }

  static HunterPotentialPreview calculateHunterPotential({
    required String fitnessLevel,
    required String activityLevel,
    required int workoutsPerWeek,
    required int focusMinutesTarget,
  }) {
    final levelBase = switch (fitnessLevel) {
      'advanced' => 24,
      'intermediate' => 17,
      _ => 12,
    };
    final activityBonus = switch (activityLevel) {
      'very_active' => 6,
      'moderately_active' => 4,
      'lightly_active' => 2,
      _ => 0,
    };

    final strCur = (levelBase + (workoutsPerWeek >= 4 ? 2 : 0)).clamp(10, 40);
    final vitCur = (levelBase + activityBonus).clamp(10, 40);
    final agiCur = (levelBase + (activityBonus ~/ 2) + 2).clamp(10, 40);
    final wilCur = (levelBase + (focusMinutesTarget >= 60 ? 3 : 0)).clamp(10, 40);

    return HunterPotentialPreview(
      strCurrent: strCur,
      vitCurrent: vitCur,
      agiCurrent: agiCur,
      wilCurrent: wilCur,
      strPotential: (strCur + 68).clamp(75, 95),
      vitPotential: (vitCur + 64).clamp(72, 92),
      agiPotential: (agiCur + 62).clamp(70, 90),
      wilPotential: (wilCur + 66).clamp(74, 94),
    );
  }

  /// Computes Solo Leveling Rank (E -> SSS) for any lift using bodyweight ratio.
  static ExerciseRankResult calculateExerciseRank({
    required String exerciseName,
    required double weightKg,
    required int reps,
    required double bodyweightKg,
  }) {
    final safeBw = math.max(40.0, bodyweightKg);
    final safeReps = reps.clamp(1, 30);
    final est1Rm = weightKg <= 0
        ? 0.0
        : weightKg * (1.0 + (safeReps / 30.0));
    final ratio = est1Rm / safeBw;

    final lower = exerciseName.toLowerCase();
    final List<(String, double)> tiers;
    if (lower.contains('deadlift')) {
      tiers = [
        ('SSS', 2.75),
        ('SS', 2.40),
        ('S', 2.05),
        ('A', 1.75),
        ('B', 1.45),
        ('C', 1.15),
        ('D', 0.85),
        ('E', 0.0),
      ];
    } else if (lower.contains('squat')) {
      tiers = [
        ('SSS', 2.35),
        ('SS', 2.05),
        ('S', 1.75),
        ('A', 1.50),
        ('B', 1.25),
        ('C', 1.00),
        ('D', 0.75),
        ('E', 0.0),
      ];
    } else if (lower.contains('bench') || lower.contains('press')) {
      tiers = [
        ('SSS', 1.85),
        ('SS', 1.60),
        ('S', 1.35),
        ('A', 1.15),
        ('B', 0.95),
        ('C', 0.75),
        ('D', 0.55),
        ('E', 0.0),
      ];
    } else if (lower.contains('curl') || lower.contains('raise')) {
      tiers = [
        ('SSS', 0.75),
        ('SS', 0.62),
        ('S', 0.50),
        ('A', 0.40),
        ('B', 0.30),
        ('C', 0.22),
        ('D', 0.14),
        ('E', 0.0),
      ];
    } else {
      tiers = [
        ('SSS', 1.75),
        ('SS', 1.50),
        ('S', 1.25),
        ('A', 1.05),
        ('B', 0.85),
        ('C', 0.65),
        ('D', 0.45),
        ('E', 0.0),
      ];
    }

    String rank = 'E';
    String nextRank = 'D';
    double nextTarget = tiers[tiers.length - 2].$2;

    for (var i = 0; i < tiers.length; i++) {
      if (ratio >= tiers[i].$2) {
        rank = tiers[i].$1;
        if (i == 0) {
          nextRank = 'SSS';
          nextTarget = tiers[0].$2;
        } else {
          nextRank = tiers[i - 1].$1;
          nextTarget = tiers[i - 1].$2;
        }
        break;
      }
    }

    return ExerciseRankResult(
      rank: rank,
      estimated1RmKg: double.parse(est1Rm.toStringAsFixed(1)),
      bodyweightRatio: double.parse(ratio.toStringAsFixed(2)),
      nextRank: nextRank,
      nextRankRatioTarget: nextTarget,
    );
  }

  /// Dynamic Sung Jin-Woo Daily Quest rep target scaled by level & streak.
  static int dynamicDailyRepTarget({
    required int baseReps,
    required String fitnessLevel,
    required int streakDays,
  }) {
    final levelScale = switch (fitnessLevel) {
      'advanced' => 1.4,
      'intermediate' => 1.0,
      _ => 0.5,
    };
    final streakBonus = 1.0 + math.min(0.35, streakDays * 0.015);
    return (baseReps * levelScale * streakBonus).round().clamp(10, 120);
  }
}
