import type { Express } from "express";

export interface PersonalExercise {
  name: string;
  sets: string;
  reps: string;
  restSec: number;
  muscle: string;
  cue: string;
  progression?: string;
}

export interface PersonalDayPlan {
  dayKey: string; // Mon..Sun
  title: string;
  focus: string;
  isRest: boolean;
  warmup: string[];
  exercises: PersonalExercise[];
  comebackExercises: PersonalExercise[]; // 10-min bad day / exam day swap
  cooldown: string[];
}

export interface MuscleLadder {
  group: string;
  levels: { level: number; name: string; target: string; cue: string }[];
  mistakeFix: { mistake: string; fix: string };
}

export interface MealSlot {
  time: string;
  label: string;
  kcal: number;
  protein: number;
  veg: string;
  egg: string;
  nonVeg: string;
}

export interface PersonalPhase {
  phase: number;
  name: string;
  days: string;
  focus: string;
  targetWeightKg: string;
  unlockGoal: string;
}

export interface PersonalSystemBundle {
  code: string;
  profile: {
    clientName: string;
    instagramHandle: string;
    email: string;
    age: number;
    occupation: string;
    currentWeightKg: number;
    targetWeightKg: number;
    currentHeightCm: number;
    targetHeightCm: number;
    level: string;
    equipment: string;
    dailyMinutes: number;
    totalDays: number;
    dailyKcalTarget: number;
    dailyProteinTarget: number;
    waterTargetLiters: number;
    sleepTargetHours: number;
    heightNote: string;
  };
  phases: PersonalPhase[];
  weeklySplit: PersonalDayPlan[];
  muscleLadders: MuscleLadder[];
  mealPlan: MealSlot[];
  shakeRecipes: { name: string; cost: string; macros: string; ingredients: string }[];
  groceryList: string[];
  growthChecklist: string[];
}

export const PRADEEP_SYSTEM: PersonalSystemBundle = {
  code: "PRD-2034-8X9K",
  profile: {
    clientName: "Pradeep",
    instagramHandle: "@unique.boy.pradeep",
    email: "phoenixpradeep005@gmail.com",
    age: 16,
    occupation: "Student",
    currentWeightKg: 40,
    targetWeightKg: 55,
    currentHeightCm: 159,
    targetHeightCm: 170,
    level: "Beginner",
    equipment: "Bodyweight at home",
    dailyMinutes: 30,
    totalDays: 120,
    dailyKcalTarget: 2300,
    dailyProteinTarget: 75,
    waterTargetLiters: 2.8,
    sleepTargetHours: 8.5,
    heightNote:
      "At 16, your growth plates are still active. Final height is guided by genetics, so this plan maximizes your full natural potential via 8-9h deep sleep, protein + calcium + Vitamin D whole foods, and daily spinal posture mobility.",
  },
  phases: [
    {
      phase: 1,
      name: "Phase 1: Foundation & Form",
      days: "Days 1-30",
      focus: "Master clean bodyweight form, build the 30-min daily habit, posture reset, lock in 3 meals + 2 snacks.",
      targetWeightKg: "40.0 -> 41.8 kg",
      unlockGoal: "3x10 incline pushups, 3x15 squats, 45s plank",
    },
    {
      phase: 2,
      name: "Phase 2: Lean Mass Build",
      days: "Days 31-60",
      focus: "Increase reps, slow 3-sec lowering tempo, introduce backpack/towel resistance for back & arms.",
      targetWeightKg: "41.8 -> 43.8 kg",
      unlockGoal: "3x10 knee/standard pushups, 3x12 lunges/leg, 60s plank",
    },
    {
      phase: 3,
      name: "Phase 3: Strength & Width",
      days: "Days 61-90",
      focus: "Build V-taper shoulders/back with pike pushups & rows, stronger single-leg strength & core control.",
      targetWeightKg: "43.8 -> 46.0 kg",
      unlockGoal: "3x12 standard pushups, 3x10 pike pushups, 3x10 split squats",
    },
    {
      phase: 4,
      name: "Phase 4: Density & Peak",
      days: "Days 91-120",
      focus: "Tighten rest periods inside 30 min, harder leverage moves, lock in lifelong strength & food habits.",
      targetWeightKg: "46.0 -> 48.0+ kg (on track to 55 kg)",
      unlockGoal: "3x15 pushups, 3x12 chair dips, 90s plank",
    },
  ],
  weeklySplit: [
    {
      dayKey: "Mon",
      title: "Push — Chest, Shoulders & Triceps",
      focus: "Upper-body pressing strength & posture balance",
      isRest: false,
      warmup: ["Arm circles (30s each way)", "Wall slides (10 reps)", "Wrist rotations (30s)", "Jumping jacks (45s)"],
      exercises: [
        { name: "Incline / Knee Pushups", sets: "3", reps: "8-12", restSec: 60, muscle: "Chest", cue: "Hands shoulder-width, body straight, lower chest slowly for 2s.", progression: "Move hands lower -> floor pushups" },
        { name: "Wide-Grip Pushups (Incline or Floor)", sets: "3", reps: "8-10", restSec: 60, muscle: "Chest", cue: "Elbows at ~45 deg angle, squeeze chest at the top." },
        { name: "Pike Hold / Elevated Pike Pushup", sets: "3", reps: "6-10 / 25s hold", restSec: 60, muscle: "Shoulders", cue: "Hips high like an inverted V, lower top of head gently toward floor." },
        { name: "Chair / Bench Dips (Bent Knees)", sets: "3", reps: "8-12", restSec: 45, muscle: "Triceps", cue: "Keep back close to chair, elbows pointing straight back." },
        { name: "Plank Shoulder Taps", sets: "2", reps: "16 taps", restSec: 45, muscle: "Core & Shoulders", cue: "Keep hips completely still while tapping opposite shoulder." },
      ],
      comebackExercises: [
        { name: "Incline Pushups", sets: "3", reps: "8", restSec: 45, muscle: "Chest", cue: "Clean controlled reps." },
        { name: "Chair Dips", sets: "2", reps: "8", restSec: 45, muscle: "Triceps", cue: "Keep elbows tucked." },
        { name: "Plank Hold", sets: "2", reps: "30s", restSec: 30, muscle: "Core", cue: "Brace abs & glutes." },
      ],
      cooldown: ["Doorway chest stretch (30s/side)", "Overhead triceps stretch (25s/side)", "Cobra stretch (30s)"],
    },
    {
      dayKey: "Tue",
      title: "Pull & Posture — Back, Rear Delts & Biceps",
      focus: "Build upper back thickness & upright height posture",
      isRest: false,
      warmup: ["Cat-Cow stretch (10 reps)", "Shoulder shrugs (12 reps)", "Bandless pull-aparts (15 reps)", "Torso twists (30s)"],
      exercises: [
        { name: "Towel Doorway Rows / Under-Table Rows", sets: "4", reps: "8-12", restSec: 60, muscle: "Back & Lats", cue: "Pull chest to anchor, squeeze shoulder blades together for 1s." },
        { name: "Prone Y-T-W Raises (On Floor)", sets: "3", reps: "10 each letter", restSec: 45, muscle: "Upper Back & Posture", cue: "Thumbs up, lift chest slightly off floor, hold 1s at top." },
        { name: "Reverse Snow Angels", sets: "3", reps: "12 slow", restSec: 45, muscle: "Rear Delts & Lats", cue: "Sweep arms wide without letting hands touch the floor." },
        { name: "Towel Isometric Bicep Curls", sets: "3", reps: "20s hold / side", restSec: 45, muscle: "Biceps", cue: "Hook towel under thigh, pull hard with bicep while resisting with leg." },
        { name: "Wall Angels", sets: "3", reps: "10 slow", restSec: 30, muscle: "Posture", cue: "Keep lower back, head, elbows & wrists touching the wall." },
      ],
      comebackExercises: [
        { name: "Towel Doorway Rows", sets: "3", reps: "10", restSec: 45, muscle: "Back", cue: "Squeeze shoulder blades." },
        { name: "Prone Y-T-W Raises", sets: "2", reps: "8 each", restSec: 30, muscle: "Posture", cue: "Slow & controlled." },
        { name: "Wall Angels", sets: "2", reps: "10", restSec: 30, muscle: "Posture", cue: "Press back into wall." },
      ],
      cooldown: ["Child's pose (45s)", "Thoracic open-book twist (30s/side)", "Dead hang (30s if bar available)"],
    },
    {
      dayKey: "Wed",
      title: "Legs & Core — Quads, Glutes, Calves & Abs",
      focus: "Lower-body strength drives natural growth & appetite",
      isRest: false,
      warmup: ["High knees (30s)", "Bodyweight hip hinges (10)", "Leg swings (10/leg)", "Ankle circles (20s)"],
      exercises: [
        { name: "Bodyweight Squats (3s Lowering)", sets: "4", reps: "12-15", restSec: 60, muscle: "Quads & Glutes", cue: "Chest tall, push knees slightly outward, weight mid-foot." },
        { name: "Reverse Lunges", sets: "3", reps: "8-10 / leg", restSec: 60, muscle: "Quads & Glutes", cue: "Step back softly, lightly tap back knee, drive up through front heel." },
        { name: "Glute Bridges (2s Squeeze)", sets: "3", reps: "15", restSec: 45, muscle: "Hamstrings & Glutes", cue: "Drive heels into floor, squeeze glutes hard at the top." },
        { name: "Single-Leg / Double-Leg Calf Raises", sets: "3", reps: "15-20", restSec: 45, muscle: "Calves", cue: "Pause 1s at the very top and lower slowly." },
        { name: "Dead Bug", sets: "3", reps: "10 / side", restSec: 45, muscle: "Deep Core", cue: "Keep lower back glued flat to the floor throughout." },
      ],
      comebackExercises: [
        { name: "Bodyweight Squats", sets: "3", reps: "15", restSec: 45, muscle: "Legs", cue: "Full depth, tall chest." },
        { name: "Glute Bridges", sets: "2", reps: "15", restSec: 30, muscle: "Glutes", cue: "Hold 2s at top." },
        { name: "Dead Bug", sets: "2", reps: "8/side", restSec: 30, muscle: "Core", cue: "Lower back flat." },
      ],
      cooldown: ["Standing quad stretch (30s/leg)", "Seated hamstring stretch (30s/leg)", "Deep squat hold (45s)"],
    },
    {
      dayKey: "Thu",
      title: "Active Recovery & Height-Support Posture",
      focus: "Spinal decompression, flexibility & blood flow",
      isRest: false,
      warmup: ["Gentle neck rolls (20s)", "Shoulder rolls (20s)", "Easy brisk walk in place (60s)"],
      exercises: [
        { name: "Cat-Cow Spinal Flow", sets: "3", reps: "10 slow cycles", restSec: 30, muscle: "Spine", cue: "Inhale arch, exhale round spine smoothly." },
        { name: "Cobra Stretch", sets: "3", reps: "30s hold", restSec: 30, muscle: "Spine & Chest", cue: "Keep hips down, lengthen chest forward and up." },
        { name: "Wall Angels", sets: "3", reps: "12 reps", restSec: 30, muscle: "Upper Back", cue: "Fixes rounded student desk posture." },
        { name: "Hip Flexor Lunge Stretch", sets: "2", reps: "35s / side", restSec: 30, muscle: "Hips", cue: "Squeeze back glute gently to open front hip." },
        { name: "Child's Pose Breathing", sets: "2", reps: "45s hold", restSec: 20, muscle: "Full Spine", cue: "Deep nasal breaths — lower stress & cortisol." },
      ],
      comebackExercises: [
        { name: "Cobra Stretch", sets: "2", reps: "30s", restSec: 20, muscle: "Spine", cue: "Gentle lengthening." },
        { name: "Wall Angels", sets: "2", reps: "10", restSec: 20, muscle: "Posture", cue: "Reset shoulders." },
      ],
      cooldown: ["10 slow nasal breaths lying flat on back", "Drink 1 full glass of water"],
    },
    {
      dayKey: "Fri",
      title: "Full-Body Strength Circuit",
      focus: "Total-body lean mass stimulus inside 30 minutes",
      isRest: false,
      warmup: ["Jumping jacks (45s)", "Arm circles (30s)", "Air squats (10)", "Inchworms (5)"],
      exercises: [
        { name: "Pushups (Best Clean Variation)", sets: "3", reps: "8-12", restSec: 60, muscle: "Chest & Arms", cue: "Stay rigid like a plank from head to heel." },
        { name: "Towel / Table Inverted Rows", sets: "3", reps: "8-12", restSec: 60, muscle: "Back", cue: "Pull elbows back past ribs." },
        { name: "Split Squats (Static Lunge)", sets: "3", reps: "10 / leg", restSec: 60, muscle: "Legs", cue: "Front shin mostly vertical, smooth controlled drop." },
        { name: "Single-Leg Glute Bridge", sets: "2", reps: "10 / leg", restSec: 45, muscle: "Hamstrings & Glutes", cue: "Keep hips level without twisting." },
        { name: "Forearm Plank", sets: "3", reps: "35-60s", restSec: 45, muscle: "Core", cue: "Squeeze glutes & pull belly button slightly up." },
      ],
      comebackExercises: [
        { name: "Pushups", sets: "2", reps: "8", restSec: 45, muscle: "Upper", cue: "Clean reps." },
        { name: "Squats", sets: "2", reps: "15", restSec: 45, muscle: "Legs", cue: "Strong depth." },
        { name: "Plank", sets: "2", reps: "30s", restSec: 30, muscle: "Core", cue: "Solid form." },
      ],
      cooldown: ["Full-body reach overhead (20s)", "Hamstring fold (30s)", "Doorway chest opener (30s)"],
    },
    {
      dayKey: "Sat",
      title: "Arms, Core & Posture Polish",
      focus: "Build sleeve-filling arms, strong abs & confident stance",
      isRest: false,
      warmup: ["Wrist mobility (30s)", "Arm swings (30s)", "Torso rotations (30s)", "Dead bug warm-up (8)"],
      exercises: [
        { name: "Close-Grip / Diamond Pushups (Incline ok)", sets: "3", reps: "6-10", restSec: 60, muscle: "Triceps & Inner Chest", cue: "Keep elbows close to your sides." },
        { name: "Backpack Bicep Curls (Books/Water Bottles)", sets: "3", reps: "10-12", restSec: 45, muscle: "Biceps", cue: "Keep upper arms pinned; lift with zero swinging." },
        { name: "Backpack Overhead Press", sets: "3", reps: "10", restSec: 60, muscle: "Shoulders", cue: "Brace core; press straight up overhead." },
        { name: "Lying Leg Raises", sets: "3", reps: "10-12", restSec: 45, muscle: "Lower Abs", cue: "Lower legs slowly without arching lower back." },
        { name: "Side Plank", sets: "2", reps: "25-40s / side", restSec: 30, muscle: "Obliques", cue: "Straight line from ankles to head." },
      ],
      comebackExercises: [
        { name: "Backpack Curls", sets: "2", reps: "12", restSec: 30, muscle: "Biceps", cue: "Slow squeeze." },
        { name: "Close-Grip Pushups", sets: "2", reps: "8", restSec: 30, muscle: "Triceps", cue: "Elbows tucked." },
        { name: "Lying Leg Raises", sets: "2", reps: "10", restSec: 30, muscle: "Core", cue: "Slow down." },
      ],
      cooldown: ["Triceps stretch (25s/side)", "Cobra stretch (30s)", "Wall stand tall posture check (60s)"],
    },
    {
      dayKey: "Sun",
      title: "Full Rest, Weigh-In & Weekly Audit",
      focus: "Muscles grow while you rest and sleep!",
      isRest: true,
      warmup: ["No formal workout needed today — take a relaxed 15-min walk outside."],
      exercises: [],
      comebackExercises: [],
      cooldown: ["Log weekly weight in the Progress tab", "Review your Weekly Sunday Audit in the Coach tab"],
    },
  ],
  muscleLadders: [
    { group: "Chest", levels: [
      { level: 1, name: "Wall Pushup", target: "3x15", cue: "Learn straight body line." },
      { level: 2, name: "Incline Pushup (Table/Bed)", target: "3x12", cue: "Chest to edge, 2s lower." },
      { level: 3, name: "Knee Pushup", target: "3x12", cue: "Hips straight, don't bend waist." },
      { level: 4, name: "Standard Pushup", target: "3x12", cue: "Full chest tap, lock out top." },
      { level: 5, name: "Decline / Wide Pushup", target: "3x12", cue: "Feet elevated for upper chest." },
    ], mistakeFix: { mistake: "Elbows flaring straight out (90 deg) or hips sagging.", fix: "Tuck elbows to ~45 deg and squeeze glutes + abs tight." } },
    { group: "Shoulders", levels: [
      { level: 1, name: "Wall Slides", target: "3x12", cue: "Activate upper back & delts." },
      { level: 2, name: "Pike Hold", target: "3x30s", cue: "Inverted V hips high." },
      { level: 3, name: "Pike Pushup", target: "3x10", cue: "Crown of head toward floor." },
      { level: 4, name: "Backpack Overhead Press", target: "3x12", cue: "Brace core, lock overhead." },
    ], mistakeFix: { mistake: "Arching lower back when pressing overhead.", fix: "Squeeze glutes & keep ribs tucked down." } },
    { group: "Triceps", levels: [
      { level: 1, name: "Chair Dips (Bent Knees)", target: "3x12", cue: "Keep back close to chair." },
      { level: 2, name: "Straight-Leg Chair Dips", target: "3x12", cue: "Harder bodyweight load." },
      { level: 3, name: "Close-Grip Pushup", target: "3x10", cue: "Elbows brush ribs." },
      { level: 4, name: "Diamond Pushup", target: "3x10", cue: "Hands form diamond under chest." },
    ], mistakeFix: { mistake: "Shoulders shrugging up near ears during dips.", fix: "Push shoulders down and away from ears." } },
    { group: "Back & Lats", levels: [
      { level: 1, name: "Prone Y-T-W Raises", target: "3x10 each", cue: "Strengthens upper back posture." },
      { level: 2, name: "Reverse Snow Angels", target: "3x12", cue: "Keep arms hovering off floor." },
      { level: 3, name: "Towel Doorway Rows", target: "4x12", cue: "Pull chest toward anchor." },
      { level: 4, name: "Under-Table Inverted Rows", target: "4x10", cue: "Sturdy table only; straight body." },
    ], mistakeFix: { mistake: "Pulling with wrists/neck instead of back.", fix: "Think 'drive elbows back' and squeeze shoulder blades." } },
    { group: "Biceps", levels: [
      { level: 1, name: "Towel Isometric Curls", target: "3x20s/side", cue: "Full tension hold." },
      { level: 2, name: "Backpack Curls", target: "3x12", cue: "Fill bag with books/bottles." },
      { level: 3, name: "Slow-Eccentric Curls (4s down)", target: "3x10", cue: "Massive arm tension." },
    ], mistakeFix: { mistake: "Swinging torso backward to cheat reps.", fix: "Stand tall against a wall to lock elbows." } },
    { group: "Quads", levels: [
      { level: 1, name: "Box / Chair Squat", target: "3x15", cue: "Tap chair gently, stand tall." },
      { level: 2, name: "Bodyweight Squat", target: "4x15", cue: "Hips below knees if comfortable." },
      { level: 3, name: "3s Pause Squat", target: "3x12", cue: "Pause low with tight core." },
      { level: 4, name: "Bulgarian Split Squat", target: "3x10/leg", cue: "Back foot on chair." },
    ], mistakeFix: { mistake: "Knees collapsing inward on the way up.", fix: "Push knees out in line with toes." } },
    { group: "Hamstrings & Glutes", levels: [
      { level: 1, name: "Glute Bridge", target: "3x15", cue: "Pause 2s squeezing glutes." },
      { level: 2, name: "Reverse Lunges", target: "3x10/leg", cue: "Soft back knee tap." },
      { level: 3, name: "Single-Leg Glute Bridge", target: "3x10/leg", cue: "Keep hips square." },
      { level: 4, name: "Sliding Towel Leg Curl", target: "3x8", cue: "Smooth floor + towel under heels." },
    ], mistakeFix: { mistake: "Over-arching lower back in glute bridges.", fix: "Tuck tailbone slightly and squeeze glutes, not back." } },
    { group: "Calves", levels: [
      { level: 1, name: "Double-Leg Calf Raise", target: "3x20", cue: "Full stretch + pause top." },
      { level: 2, name: "Single-Leg Calf Raise", target: "3x15/leg", cue: "Hold wall for balance." },
    ], mistakeFix: { mistake: "Bouncing fast with zero pause.", fix: "Hold 1 full second at the top." } },
    { group: "Core & Abs", levels: [
      { level: 1, name: "Dead Bug", target: "3x10/side", cue: "Lower back glued to floor." },
      { level: 2, name: "Forearm Plank", target: "3x45-90s", cue: "Tight abs & glutes." },
      { level: 3, name: "Side Plank", target: "2x30s/side", cue: "Builds waist stability." },
      { level: 4, name: "Lying Leg Raises", target: "3x12", cue: "Slow 3s lowering." },
    ], mistakeFix: { mistake: "Holding breath during planks.", fix: "Take calm steady nasal breaths." } },
    { group: "Posture & Growth", levels: [
      { level: 1, name: "Cobra Stretch", target: "3x30s", cue: "Opens chest & lengthens spine." },
      { level: 2, name: "Cat-Cow Flow", target: "3x10", cue: "Keeps spine mobile." },
      { level: 3, name: "Wall Angels", target: "3x12", cue: "Fixes hunched school posture." },
      { level: 4, name: "Doorway Chest Opener", target: "2x30s", cue: "Pulls shoulders back naturally." },
    ], mistakeFix: { mistake: "Looking down at phone with forward head.", fix: "Hold phone at eye level whenever possible." } },
  ],
  mealPlan: [
    { time: "6:30 AM", label: "Wake-Up Hydration", kcal: 150, protein: 4, veg: "2 glasses water + 1 banana + 5 soaked almonds", egg: "2 glasses water + 1 banana + 5 soaked almonds", nonVeg: "2 glasses water + 1 banana + 5 soaked almonds" },
    { time: "7:30 AM", label: "Breakfast (Growth Fuel)", kcal: 480, protein: 18, veg: "2 besan/paneer chilla + 1 glass warm milk + 2 chapati", egg: "3 boiled eggs + 2 chapati/oats + 1 glass warm milk", nonVeg: "3 boiled eggs + 2 chapati/oats + 1 glass warm milk" },
    { time: "10:30 AM", label: "School / Mid-Morning Snack", kcal: 240, protein: 9, veg: "Handful roasted peanuts + chana + 1 fruit", egg: "Handful roasted peanuts + chana + 1 fruit", nonVeg: "Handful roasted peanuts + chana + 1 fruit" },
    { time: "1:30 PM", label: "Lunch (Carb + Protein Base)", kcal: 560, protein: 16, veg: "2 cups rice or 3 chapati + thick dal/rajma + sabzi + curd", egg: "2 cups rice or 3 chapati + thick dal + 1 boiled egg + curd", nonVeg: "2 cups rice + chicken/dal curry + sabzi + curd" },
    { time: "4:30 PM", label: "Pre-Workout Energy", kcal: 260, protein: 7, veg: "1 banana + 2 peanut butter bread slices (or boiled potato)", egg: "1 banana + 2 peanut butter bread slices", nonVeg: "1 banana + 2 peanut butter bread slices" },
    { time: "7:30 PM", label: "Post-Workout Dinner (Muscle Build)", kcal: 460, protein: 24, veg: "80g paneer / 50g soya chunks curry + 3 chapati/rice + salad", egg: "3 egg bhurji/curry + 3 chapati/rice + salad", nonVeg: "100g chicken curry + 3 chapati/rice + salad" },
    { time: "9:45 PM", label: "Before Bed Recovery", kcal: 160, protein: 7, veg: "1 glass warm milk + 1 tsp ghee/jaggery or 2 dates", egg: "1 glass warm milk + 1 tsp ghee/jaggery or 2 dates", nonVeg: "1 glass warm milk + 1 tsp ghee/jaggery or 2 dates" },
  ],
  shakeRecipes: [
    { name: "₹25 Homemade Mass Shake (Best Daily)", cost: "~₹25", macros: "~520 kcal · 18g protein", ingredients: "300ml milk + 1 ripe banana + 2 tbsp oats + 1.5 tbsp peanut butter (or roasted peanuts) + 1 tsp cocoa/jaggery. Blend 30s!" },
    { name: "Sattu Power Cooler (Summer/Budget)", cost: "~₹15", macros: "~300 kcal · 15g protein", ingredients: "4 tbsp roasted sattu + 300ml chilled water/buttermilk + pinch of salt + lemon + roasted jeera." },
  ],
  groceryList: [
    "Milk (1L daily or 500ml + curd)",
    "Bananas (1 dozen/week)",
    "Oats (500g pack)",
    "Roasted peanuts / Peanut butter",
    "Eggs (1 tray) OR Paneer / Soya chunks",
    "Dal / Rajma / Chana",
    "Dates / Jaggery + Almonds",
    "Seasonal vegetables & fruits",
  ],
  growthChecklist: [
    "8-9 hours of uninterrupted sleep (lights off by 10:15 PM)",
    "15 min morning sunlight for natural Vitamin D & bone strength",
    "2.5-3.0 L water throughout the day",
    "Calcium-rich foods daily (milk, curd, ragi, sesame)",
    "5 min posture stretches (Cobra + Wall Angels + Chest Opener)",
    "Phone out of bed 30 min before sleep",
  ],
};

const PERSONAL_SYSTEMS: Record<string, PersonalSystemBundle> = {
  [PRADEEP_SYSTEM.code.toUpperCase()]: PRADEEP_SYSTEM,
};

export function getPersonalSystemByCode(rawCode: string): PersonalSystemBundle | null {
  const clean = String(rawCode || "").trim().toUpperCase();
  return PERSONAL_SYSTEMS[clean] || null;
}

export function registerPersonalSystemRoutes(app: Express) {
  app.get("/api/personal-system/health", (_req, res) => {
    res.json({ ok: true, count: Object.keys(PERSONAL_SYSTEMS).length });
  });

  app.post("/api/personal-system/unlock", (req, res) => {
    const code = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
    if (!code) {
      return res.status(400).json({ ok: false, error: "Please enter your Personal System Access Code." });
    }
    const bundle = getPersonalSystemByCode(code);
    if (!bundle) {
      return res.status(404).json({ ok: false, error: "Invalid Access Code. Double-check the code sent to your email." });
    }
    return res.json({ ok: true, bundle });
  });
}
