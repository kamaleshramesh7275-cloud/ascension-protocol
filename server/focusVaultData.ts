// Comprehensive 30-Day Focus Reset, Lockout, Urge Swaps & Circadian Playbook

export interface FocusMissionFull {
  day: number;
  phase: string;
  title: string;
  targetMins: number;
  task: string;
  why: string;
}

export const FOCUS_MISSIONS_FULL: FocusMissionFull[] = [
  { day: 1, phase: "Reset", title: "Audit Your Baseline", targetMins: 15, task: "Screenshot today's Screen Time. Delete or hide top 2 scrolling apps from home screen.", why: "Awareness + friction beat willpower." },
  { day: 2, phase: "Reset", title: "Grayscale Mode", targetMins: 20, task: "Turn phone display to Grayscale for 24h. Turn off ALL non-human push notifications.", why: "Red badges hijack amygdala urgency." },
  { day: 3, phase: "Reset", title: "First Hour Offline", targetMins: 30, task: "Do NOT touch your phone for the first 60 minutes after waking. Drink water + get 10m sunlight.", why: "Prevents setting a cheap-dopamine baseline for the whole day." },
  { day: 4, phase: "Reset", title: "Bedroom Phone Ban", targetMins: 30, task: "Charge your phone outside the bedroom tonight. Use a cheap physical alarm clock.", why: "Eliminates late-night doomscrolling & morning bed-rotting." },
  { day: 5, phase: "Reset", title: "Unfollow Noise", targetMins: 35, task: "Unfollow/mute 30 accounts that trigger envy, outrage, or mindless scrolling.", why: "Clean inputs = calm nervous system." },
  { day: 6, phase: "Reset", title: "Single-Task Block", targetMins: 40, task: "Run one 40m phone-in-another-room sprint on your #1 priority task.", why: "Proves your brain can still hold deep focus." },
  { day: 7, phase: "Reset", title: "Week 1 Review", targetMins: 30, task: "Compare Day 7 Screen Time vs Day 1. Write 3 wins + 1 trigger that caught you.", why: "Feedback loops lock in identity change." },
  { day: 8, phase: "Rebuild", title: "Define One Anchor Habit", targetMins: 45, task: "Pick 1 non-negotiable morning deep-work block (same time daily).", why: "Fixed schedule kills decision fatigue." },
  { day: 9, phase: "Rebuild", title: "Desktop Declutter", targetMins: 45, task: "Close all extra tabs. Use 1 browser window with full-screen focus mode.", why: "Visual clutter drains working memory." },
  { day: 10, phase: "Rebuild", title: "2x25m Pomodoro Chain", targetMins: 50, task: "Complete two 25m sprints with a 5m zero-screen walk in between.", why: "Short rest resets prefrontal attention." },
  { day: 11, phase: "Rebuild", title: "No Screens While Eating", targetMins: 45, task: "Eat all meals today with zero YouTube, Reels, or Netflix.", why: "Breaks the boredom -> screen reflex." },
  { day: 12, phase: "Rebuild", title: "Delay Caffeine 90m", targetMins: 50, task: "Wait 90 minutes after waking before coffee/tea. Cut off caffeine by 2 PM.", why: "Prevents afternoon crash & deepens REM sleep." },
  { day: 13, phase: "Rebuild", title: "App Timer Hard Cap", targetMins: 50, task: "Set 20-minute daily hard limits on Instagram, YouTube Shorts, and X.", why: "Turns infinite scroll into a bounded snack." },
  { day: 14, phase: "Rebuild", title: "Week 2 Review", targetMins: 45, task: "Log total deep-work hours this week. Reward yourself with guilt-free offline leisure.", why: "Rest feels earned, not stolen." },
  { day: 15, phase: "Deepen", title: "First 60m Unbroken Sprint", targetMins: 60, task: "Write down ONE clear output metric before starting a 60m zero-notification sprint.", why: "Clarity prevents tab-switching escape." },
  { day: 16, phase: "Deepen", title: "Urge Surfing Drill", targetMins: 60, task: "When tempted to open an app, sit still for 60 seconds and breathe before deciding.", why: "Cravings peak and fade within ~90 seconds." },
  { day: 17, phase: "Deepen", title: "Boredom Walk (20m)", targetMins: 60, task: "Walk 20 minutes outside with NO podcasts, music, or phone.", why: "Lets your brain process ideas & lowers baseline noise." },
  { day: 18, phase: "Deepen", title: "Batch Messages Twice", targetMins: 65, task: "Check WhatsApp/Email ONLY at 12:30 PM and 6:00 PM today.", why: "Replaces reactive fragmented attention with deliberate blocks." },
  { day: 19, phase: "Deepen", title: "Two 45m Deep Sprints", targetMins: 90, task: "Run one morning sprint and one afternoon sprint with a 20m reset.", why: "Doubles meaningful daily output." },
  { day: 20, phase: "Deepen", title: "Reading Swap", targetMins: 75, task: "Replace 20m of evening scrolling with a physical book before bed.", why: "Lowers cortisol and improves sleep onset." },
  { day: 21, phase: "Deepen", title: "Week 3 Identity Check", targetMins: 60, task: "You've survived 21 days! Write a 3-line note describing your new default self.", why: "Identity drives permanent habits." },
  { day: 22, phase: "Mastery", title: "90m Ultradian Peak Sprint", targetMins: 90, task: "Complete one full 90m uninterrupted creative/study block at peak morning hours.", why: "Aligns hard work with biological alertness peak." },
  { day: 23, phase: "Mastery", title: "Zero-Input Morning", targetMins: 90, task: "Create BEFORE you consume today: ship something before opening any social feed.", why: "Turns you from consumer into producer." },
  { day: 24, phase: "Mastery", title: "Hard Thing First", targetMins: 90, task: "Tackle the single task you've been procrastinating on for 30+ minutes first thing.", why: "Instant momentum kills all-day guilt." },
  { day: 25, phase: "Mastery", title: "Digital Sabbath (Half Day)", targetMins: 90, task: "Spend 4 consecutive daytime hours completely offline.", why: "Rebuilds deep calm and presence." },
  { day: 26, phase: "Mastery", title: "Environment Redesign", targetMins: 90, task: "Remove 1 friction point from studying/coding and add 1 friction point to distractions.", why: "Systems win on tired days." },
  { day: 27, phase: "Mastery", title: "Energy Audit", targetMins: 90, task: "Rate your energy 1-10 at 9am, 1pm, 5pm, 9pm. Match hardest tasks to peak window.", why: "Manage energy, not just clock hours." },
  { day: 28, phase: "Mastery", title: "Double 90m Day", targetMins: 180, task: "Execute two 90m sprints separated by lunch + walk.", why: "3 hours of pure deep work beats 10h of distracted busyness." },
  { day: 29, phase: "Mastery", title: "Write Your Rules", targetMins: 90, task: "Draft your permanent 5-line Personal Phone & Focus Constitution.", why: "Prevents sliding back after Day 30." },
  { day: 30, phase: "Mastery", title: "Final Audit & Next 30", targetMins: 120, task: "Compare Day 30 Screen Time vs Day 1. Lock in your next month's #1 flagship goal.", why: "Momentum compounds month over month." },
];

export const PHONE_LOCKOUT_FULL: { platform: string; steps: string[] }[] = [
  { platform: "Android (Digital Wellbeing)", steps: [
    "Settings -> Digital Wellbeing -> Bedtime mode (Grayscale + Do Not Disturb 10 PM - 7 AM).",
    "Set App Timers (15-20m/day) on Instagram, YouTube, X, Reddit.",
    "Enable Focus Mode profile for Study/Work hours (pauses distracting apps).",
    "Remove social icons from home screen; turn off badges & marketing notifications.",
  ]},
  { platform: "iPhone (iOS Screen Time)", steps: [
    "Settings -> Screen Time -> Downtime (10 PM - 7 AM).",
    "App Limits -> Social -> 20m daily with passcode set by a trusted friend.",
    "Accessibility -> Display & Text Size -> Color Filters -> Grayscale (triple-click shortcut).",
    "Create a 'Deep Work' Focus profile showing only 1 blank home screen page.",
  ]},
  { platform: "Windows 11/10", steps: [
    "Enable Focus Sessions in Clock app (blocks notifications during sprints).",
    "Use Cold Turkey / LeechBlock browser extension to block feeds during work blocks.",
    "Press Win+K / hide taskbar & keep only 1 full-screen app open.",
    "Disable all browser site notification permissions in Settings -> Privacy.",
  ]},
  { platform: "macOS", steps: [
    "System Settings -> Focus -> Work (silence Slack/Mail/iMessage alerts).",
    "Use Screen Time -> App Limits on distracting sites in Safari/Chrome.",
    "Cmd+H to hide every background app during your 90m sprint.",
    "Enable Night Shift sunset-to-sunrise + dim brightness after 9 PM.",
  ]},
];

export const REPLACEMENT_MENU_FULL: { trigger: string; duration: string; swaps: string[] }[] = [
  { trigger: "Boredom between tasks", duration: "2 min", swaps: ["Drink a tall glass of water", "10 deep box breaths (4-4-4-4)", "Stretch neck/shoulders/wrists", "Stare at a distant tree/sky (20-20-20 eye rule)"] },
  { trigger: "Stuck / overwhelmed by hard task", duration: "5 min", swaps: ["Write the problem on paper in 1 sentence", "Shrink next step to a tiny 2-minute action", "Do 15 squats or pushups to reset blood flow", "Clean 1 small spot on your desk"] },
  { trigger: "Afternoon energy slump", duration: "15 min", swaps: ["Brisk sunlight walk outside (no phone)", "15-minute NSDR / eyes-closed rest", "Cold water face splash + green tea", "Light mobility/yoga flow"] },
  { trigger: "Late-night restless urge", duration: "15-30 min", swaps: ["Read 10 pages of a paper book", "Brain-dump tomorrow's top 3 tasks on paper", "Listen to calm instrumental/ambient audio", "Warm shower + dim room lights"] },
  { trigger: "Lonely / seeking novelty", duration: "15-30 min", swaps: ["Call a real friend or family member (voice > chat)", "Go to a cafe/library to work around humans", "Cook a simple real meal", "Journal 5 lines about what's on your mind"] },
  { trigger: "After finishing a hard sprint", duration: "10-20 min", swaps: ["Guilt-free snack away from desk", "Listen to 2 favorite songs", "Play a musical instrument or sketch", "Short outdoor walk to consolidate memory"] },
];

export const ANTI_DISTRACTION_SCIENCE: { principle: string; action: string }[] = [
  { principle: "Attention Residue (Sophie Leroy)", action: "Switching apps for 'just 10 seconds' leaves part of your brain stuck on the old tab for up to 23 minutes. Never switch mid-sprint." },
  { principle: "20-Second Rule (Shawn Achor)", action: "Add 20 seconds of friction to bad habits (log out, hide phone in another room) and remove 20 seconds from good habits (book on pillow, IDE open)." },
  { principle: "Ultradian Cycles (~90 min)", action: "Your brain naturally oscillates between high focus (~90m) and recovery (~20m). Fighting this causes sloppy work and burnout." },
  { principle: "Visual Cue Dominance", action: "Just seeing your phone face-down on your desk measurably lowers cognitive capacity. Out of sight = higher IQ on the task." },
  { principle: "Dopamine Homeostasis", action: "High-intensity novelty spikes drop baseline motivation afterward. Lowering junk input makes normal reading and coding feel engaging again." },
  { principle: "Implementation Intentions", action: "Write 'IF [trigger], THEN [action]' (e.g., 'IF I sit at 9 AM, THEN I start a 45m sprint before checking email'). Doubles follow-through." },
  { principle: "Zeigarnik Effect", action: "Unfinished tasks loop in your head. End every workday by writing tomorrow's #1 next step so your brain can fully rest." },
  { principle: "Circadian Cortisol Anchor", action: "10m of morning outdoor light boosts daytime focus and sets a ~16h timer for evening melatonin release." },
];
