class PersonalExercise {
  final String name;
  final String sets;
  final String reps;
  final int restSec;
  final String muscle;
  final String cue;
  final String? progression;

  PersonalExercise({
    required this.name,
    required this.sets,
    required this.reps,
    required this.restSec,
    required this.muscle,
    required this.cue,
    this.progression,
  });

  factory PersonalExercise.fromJson(Map<String, dynamic> j) => PersonalExercise(
        name: (j['name'] ?? '').toString(),
        sets: (j['sets'] ?? '').toString(),
        reps: (j['reps'] ?? '').toString(),
        restSec: (j['restSec'] is num) ? (j['restSec'] as num).toInt() : 45,
        muscle: (j['muscle'] ?? '').toString(),
        cue: (j['cue'] ?? '').toString(),
        progression: j['progression']?.toString(),
      );
}

class PersonalDayPlan {
  final String dayKey;
  final String title;
  final String focus;
  final bool isRest;
  final List<String> warmup;
  final List<PersonalExercise> exercises;
  final List<PersonalExercise> comebackExercises;
  final List<String> cooldown;

  PersonalDayPlan({
    required this.dayKey,
    required this.title,
    required this.focus,
    required this.isRest,
    required this.warmup,
    required this.exercises,
    required this.comebackExercises,
    required this.cooldown,
  });

  factory PersonalDayPlan.fromJson(Map<String, dynamic> j) => PersonalDayPlan(
        dayKey: (j['dayKey'] ?? '').toString(),
        title: (j['title'] ?? '').toString(),
        focus: (j['focus'] ?? '').toString(),
        isRest: j['isRest'] == true,
        warmup: (j['warmup'] as List? ?? []).map((e) => e.toString()).toList(),
        exercises: (j['exercises'] as List? ?? [])
            .map((e) => PersonalExercise.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        comebackExercises: (j['comebackExercises'] as List? ?? [])
            .map((e) => PersonalExercise.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        cooldown: (j['cooldown'] as List? ?? []).map((e) => e.toString()).toList(),
      );
}

class MuscleLevel {
  final int level;
  final String name;
  final String target;
  final String cue;

  MuscleLevel({
    required this.level,
    required this.name,
    required this.target,
    required this.cue,
  });

  factory MuscleLevel.fromJson(Map<String, dynamic> j) => MuscleLevel(
        level: (j['level'] is num) ? (j['level'] as num).toInt() : 1,
        name: (j['name'] ?? '').toString(),
        target: (j['target'] ?? '').toString(),
        cue: (j['cue'] ?? '').toString(),
      );
}

class MuscleLadder {
  final String group;
  final List<MuscleLevel> levels;
  final String mistake;
  final String fix;

  MuscleLadder({
    required this.group,
    required this.levels,
    required this.mistake,
    required this.fix,
  });

  factory MuscleLadder.fromJson(Map<String, dynamic> j) {
    final mf = (j['mistakeFix'] is Map) ? Map<String, dynamic>.from(j['mistakeFix'] as Map) : <String, dynamic>{};
    return MuscleLadder(
      group: (j['group'] ?? '').toString(),
      levels: (j['levels'] as List? ?? [])
          .map((e) => MuscleLevel.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      mistake: (mf['mistake'] ?? '').toString(),
      fix: (mf['fix'] ?? '').toString(),
    );
  }
}

class MealSlot {
  final String time;
  final String label;
  final int kcal;
  final int protein;
  final String veg;
  final String egg;
  final String nonVeg;

  MealSlot({
    required this.time,
    required this.label,
    required this.kcal,
    required this.protein,
    required this.veg,
    required this.egg,
    required this.nonVeg,
  });

  factory MealSlot.fromJson(Map<String, dynamic> j) => MealSlot(
        time: (j['time'] ?? '').toString(),
        label: (j['label'] ?? '').toString(),
        kcal: (j['kcal'] is num) ? (j['kcal'] as num).toInt() : 0,
        protein: (j['protein'] is num) ? (j['protein'] as num).toInt() : 0,
        veg: (j['veg'] ?? '').toString(),
        egg: (j['egg'] ?? '').toString(),
        nonVeg: (j['nonVeg'] ?? '').toString(),
      );
}

class PersonalPhase {
  final int phase;
  final String name;
  final String days;
  final String focus;
  final String targetWeightKg;
  final String unlockGoal;

  PersonalPhase({
    required this.phase,
    required this.name,
    required this.days,
    required this.focus,
    required this.targetWeightKg,
    required this.unlockGoal,
  });

  factory PersonalPhase.fromJson(Map<String, dynamic> j) => PersonalPhase(
        phase: (j['phase'] is num) ? (j['phase'] as num).toInt() : 1,
        name: (j['name'] ?? '').toString(),
        days: (j['days'] ?? '').toString(),
        focus: (j['focus'] ?? '').toString(),
        targetWeightKg: (j['targetWeightKg'] ?? '').toString(),
        unlockGoal: (j['unlockGoal'] ?? '').toString(),
      );
}

class PersonalProfile {
  final String clientName;
  final int age;
  final String occupation;
  final double currentWeightKg;
  final double targetWeightKg;
  final int currentHeightCm;
  final int targetHeightCm;
  final String level;
  final String equipment;
  final int dailyMinutes;
  final int totalDays;
  final int dailyKcalTarget;
  final int dailyProteinTarget;
  final double waterTargetLiters;
  final double sleepTargetHours;
  final String heightNote;

  PersonalProfile({
    required this.clientName,
    required this.age,
    required this.occupation,
    required this.currentWeightKg,
    required this.targetWeightKg,
    required this.currentHeightCm,
    required this.targetHeightCm,
    required this.level,
    required this.equipment,
    required this.dailyMinutes,
    required this.totalDays,
    required this.dailyKcalTarget,
    required this.dailyProteinTarget,
    required this.waterTargetLiters,
    required this.sleepTargetHours,
    required this.heightNote,
  });

  factory PersonalProfile.fromJson(Map<String, dynamic> j) => PersonalProfile(
        clientName: (j['clientName'] ?? 'Hunter').toString(),
        age: (j['age'] is num) ? (j['age'] as num).toInt() : 16,
        occupation: (j['occupation'] ?? 'Student').toString(),
        currentWeightKg: (j['currentWeightKg'] is num) ? (j['currentWeightKg'] as num).toDouble() : 40.0,
        targetWeightKg: (j['targetWeightKg'] is num) ? (j['targetWeightKg'] as num).toDouble() : 55.0,
        currentHeightCm: (j['currentHeightCm'] is num) ? (j['currentHeightCm'] as num).toInt() : 159,
        targetHeightCm: (j['targetHeightCm'] is num) ? (j['targetHeightCm'] as num).toInt() : 170,
        level: (j['level'] ?? 'Beginner').toString(),
        equipment: (j['equipment'] ?? 'Bodyweight at home').toString(),
        dailyMinutes: (j['dailyMinutes'] is num) ? (j['dailyMinutes'] as num).toInt() : 30,
        totalDays: (j['totalDays'] is num) ? (j['totalDays'] as num).toInt() : 120,
        dailyKcalTarget: (j['dailyKcalTarget'] is num) ? (j['dailyKcalTarget'] as num).toInt() : 2300,
        dailyProteinTarget: (j['dailyProteinTarget'] is num) ? (j['dailyProteinTarget'] as num).toInt() : 75,
        waterTargetLiters: (j['waterTargetLiters'] is num) ? (j['waterTargetLiters'] as num).toDouble() : 2.8,
        sleepTargetHours: (j['sleepTargetHours'] is num) ? (j['sleepTargetHours'] as num).toDouble() : 8.5,
        heightNote: (j['heightNote'] ?? '').toString(),
      );
}

class PersonalSystemBundle {
  final String code;
  final PersonalProfile profile;
  final List<PersonalPhase> phases;
  final List<PersonalDayPlan> weeklySplit;
  final List<MuscleLadder> muscleLadders;
  final List<MealSlot> mealPlan;
  final List<Map<String, String>> shakeRecipes;
  final List<String> groceryList;
  final List<String> growthChecklist;

  PersonalSystemBundle({
    required this.code,
    required this.profile,
    required this.phases,
    required this.weeklySplit,
    required this.muscleLadders,
    required this.mealPlan,
    required this.shakeRecipes,
    required this.groceryList,
    required this.growthChecklist,
  });

  factory PersonalSystemBundle.fromJson(Map<String, dynamic> j) => PersonalSystemBundle(
        code: (j['code'] ?? '').toString(),
        profile: PersonalProfile.fromJson(Map<String, dynamic>.from(j['profile'] as Map)),
        phases: (j['phases'] as List? ?? [])
            .map((e) => PersonalPhase.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        weeklySplit: (j['weeklySplit'] as List? ?? [])
            .map((e) => PersonalDayPlan.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        muscleLadders: (j['muscleLadders'] as List? ?? [])
            .map((e) => MuscleLadder.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        mealPlan: (j['mealPlan'] as List? ?? [])
            .map((e) => MealSlot.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        shakeRecipes: (j['shakeRecipes'] as List? ?? [])
            .map((e) => Map<String, String>.from(
                  (e as Map).map((k, v) => MapEntry(k.toString(), v.toString())),
                ))
            .toList(),
        groceryList: (j['groceryList'] as List? ?? []).map((e) => e.toString()).toList(),
        growthChecklist: (j['growthChecklist'] as List? ?? []).map((e) => e.toString()).toList(),
      );
}

class CoachLogEntry {
  final String date;
  final String workoutStatus; // Full / Comeback / Rest / Skipped
  final int meals;
  final double waterL;
  final double sleepH;
  final int energy;
  final String struggle;
  final String advice;

  CoachLogEntry({
    required this.date,
    required this.workoutStatus,
    required this.meals,
    required this.waterL,
    required this.sleepH,
    required this.energy,
    required this.struggle,
    required this.advice,
  });

  Map<String, dynamic> toJson() => {
        'date': date,
        'workoutStatus': workoutStatus,
        'meals': meals,
        'waterL': waterL,
        'sleepH': sleepH,
        'energy': energy,
        'struggle': struggle,
        'advice': advice,
      };

  factory CoachLogEntry.fromJson(Map<String, dynamic> j) => CoachLogEntry(
        date: (j['date'] ?? '').toString(),
        workoutStatus: (j['workoutStatus'] ?? 'Rest').toString(),
        meals: (j['meals'] is num) ? (j['meals'] as num).toInt() : 3,
        waterL: (j['waterL'] is num) ? (j['waterL'] as num).toDouble() : 2.0,
        sleepH: (j['sleepH'] is num) ? (j['sleepH'] as num).toDouble() : 7.5,
        energy: (j['energy'] is num) ? (j['energy'] as num).toInt() : 6,
        struggle: (j['struggle'] ?? '').toString(),
        advice: (j['advice'] ?? '').toString(),
      );
}

class WeightEntry {
  final String date;
  final double kg;

  WeightEntry({required this.date, required this.kg});

  Map<String, dynamic> toJson() => {'date': date, 'kg': kg};

  factory WeightEntry.fromJson(Map<String, dynamic> j) => WeightEntry(
        date: (j['date'] ?? '').toString(),
        kg: (j['kg'] is num) ? (j['kg'] as num).toDouble() : 40.0,
      );
}
