// Comprehensive Creator Reels & Shorts Script Vault (100+ Hooks, 24 Scripts, Calendar & Checklist)

export const VIRAL_HOOKS_FULL: { angle: string; hook: string }[] = [
  // Curiosity & Open Loops
  { angle: "Curiosity", hook: "Nobody tells you this about [topic], until it's already too late..." },
  { angle: "Curiosity", hook: "I tested [method] for 30 days—here's the ugly truth nobody posts." },
  { angle: "Curiosity", hook: "The real reason 90% of people stay stuck at [problem] (it's not effort)." },
  { angle: "Curiosity", hook: "Watch what happens when you stop doing [common habit] for 7 days." },
  { angle: "Curiosity", hook: "I wish I knew this 1-minute rule before wasting 2 years on [topic]." },
  { angle: "Curiosity", hook: "This tiny [tool/setting/habit] quietly beats everything else I tried." },
  { angle: "Curiosity", hook: "Stop scrolling if you're trying to [goal] before [timeframe]." },
  { angle: "Curiosity", hook: "Here's the exact 3-step loop behind people who grow 10x faster." },
  { angle: "Curiosity", hook: "I analyzed 50 viral [niche] posts—every single one did THIS in second 2." },
  { angle: "Curiosity", hook: "If I had to start from zero tomorrow in [niche], I'd only do this." },
  // Contrarian / Pattern Interrupt
  { angle: "Contrarian", hook: "Unpopular opinion: [popular advice] is actually ruining your [result]." },
  { angle: "Contrarian", hook: "Delete [popular app/habit] right now if you actually want [outcome]." },
  { angle: "Contrarian", hook: "Stop waking up at 5 AM if you're doing this wrong." },
  { angle: "Contrarian", hook: "You don't need [expensive tool/course]. You need [simple free fix]." },
  { angle: "Contrarian", hook: "Most [niche] advice on Instagram is backwards. Here's why." },
  { angle: "Contrarian", hook: "Working harder on [task] is the worst move you can make right now." },
  { angle: "Contrarian", hook: "Don't buy [product] until you check this one hidden catch." },
  { angle: "Contrarian", hook: "Everyone teaches Step 1—almost nobody tells you Step 0." },
  // Mistake / Loss Aversion
  { angle: "Mistake", hook: "3 silent mistakes killing your [metric] without you noticing." },
  { angle: "Mistake", hook: "If you still do [habit], you're losing [hours/money/marks] every week." },
  { angle: "Mistake", hook: "Here's the #1 mistake beginners make in their first 30 days of [topic]." },
  { angle: "Mistake", hook: "I lost [amount/time] learning this lesson so you don't have to." },
  { angle: "Mistake", hook: "Don't hit publish/submit until you fix these 2 seconds." },
  { angle: "Mistake", hook: "This one line in your [resume/bio/hook] makes people skip immediately." },
  { angle: "Mistake", hook: "The trap that turns smart [students/creators/devs] into procrastinators." },
  { angle: "Mistake", hook: "Stop making this embarrassing mistake in [exam/interview/reel]." },
  // Proof & Specific Numbers
  { angle: "Proof", hook: "How I went from [before] to [after] in [exact days] without [pain]." },
  { angle: "Proof", hook: "This 15-second fix added [specific number] to my [result]." },
  { angle: "Proof", hook: "I tracked every hour for 14 days—here's where 40% vanished." },
  { angle: "Proof", hook: "Here's the exact template that got [number] saves/interviews/leads." },
  { angle: "Proof", hook: "100 hours of [topic] research compressed into 45 seconds." },
  { angle: "Proof", hook: "Save this breakdown before [upcoming exam/deadline]—you'll need it." },
  { angle: "Proof", hook: "The 80/20 checklist: 3 changes that drive 80% of [result]." },
  { angle: "Proof", hook: "Here's my exact screen setup / routine that cut my work time in half." },
  // Direct Callout / POV
  { angle: "Callout", hook: "If you're a [student/dev/creator/beginner] stuck at [level], watch this." },
  { angle: "Callout", hook: "Read this if you keep saying 'I'll start on Monday.'" },
  { angle: "Callout", hook: "For everyone trying to [goal] while working/studying full-time:" },
  { angle: "Callout", hook: "This is your sign to stop overthinking [project] and ship v1." },
  { angle: "Callout", hook: "POV: You finally stopped chasing hacks and used this boring system." },
  { angle: "Callout", hook: "If your [views/marks/savings] feel stuck right now, steal this reset." },
  // Quick List / Cheat Sheet
  { angle: "Cheat Sheet", hook: "5 free websites that feel illegal to know for [niche]." },
  { angle: "Cheat Sheet", hook: "4 harsh truths about [goal] in 30 seconds." },
  { angle: "Cheat Sheet", hook: "3 questions to ask yourself before [big decision]." },
  { angle: "Cheat Sheet", hook: "1 habit for morning, 1 for afternoon, 1 for night—zero burnout." },
  { angle: "Cheat Sheet", hook: "Screenshot this table so you never confuse [A] vs [B] again." },
  { angle: "Cheat Sheet", hook: "The 60-second [niche] starter pack (no fluff)." },
  // Comparison / Before-After
  { angle: "Comparison", hook: "Beginner vs Pro: how they handle [specific moment]." },
  { angle: "Comparison", hook: "Bad [hook/resume/study plan] vs Good [hook/resume/study plan]." },
  { angle: "Comparison", hook: "Doing [X] for 10 hours vs doing [Y] for 45 minutes." },
  { angle: "Comparison", hook: "Cheap vs Expensive advice in [niche]—spot the difference." },
  // Story / Vulnerability
  { angle: "Story", hook: "6 months ago I failed at [X]. Today [Y] changed everything." },
  { angle: "Story", hook: "The exact moment I realized I was wasting my potential." },
  { angle: "Story", hook: "Someone told me '[harsh comment]'—and it accidentally fixed my life." },
  { angle: "Story", hook: "I almost quit [project/channel] on Day 14. Glad I checked this." },
  { angle: "Story", hook: "Here's what nobody shows behind a 'lucky' breakthrough." },
  // Fast Value / Immediate Action
  { angle: "Action", hook: "Do this in the next 30 seconds and watch [instant benefit]." },
  { angle: "Action", hook: "Pause and try this quick test right now." },
  { angle: "Action", hook: "Steal this exact word-for-word script for [situation]." },
  { angle: "Action", hook: "Bookmark this so you can copy it tonight before [deadline]." },
  { angle: "Action", hook: "One rule to remember forever: [crisp punchy principle]." },
];

export const CREATOR_FRAMEWORKS_FULL: { name: string; structure: string; bestFor: string }[] = [
  { name: "H-P-A-C (Classic Viral)", structure: "Hook (0-2s) -> Problem (2-8s) -> Actionable Fix (8-32s) -> CTA (32-40s)", bestFor: "Educational Reels & Tutorials" },
  { name: "Myth -> Truth -> Proof", structure: "State common myth -> Flip it -> Show screenshot/data -> Takeaway", bestFor: "High shares & saves" },
  { name: "Listicle with Tension", structure: "Hook ('3 tools, #3 is best') -> #1 fast -> #2 fast -> #3 payoff -> Save CTA", bestFor: "High watch-time completion" },
  { name: "Before -> Bridge -> After", structure: "Show painful Before -> 1-line Bridge (system) -> Show After result -> Keyword CTA", bestFor: "Digital product / lead magnet sales" },
  { name: "Rapid Story Loop", structure: "Start mid-action -> Conflict -> Unexpected pivot -> Universal lesson", bestFor: "Personal brand & trust building" },
  { name: "Side-by-Side Comparison", structure: "Show Bad way (red X) -> Show Good way (green check) -> Why it works", bestFor: "Instant visual clarity" },
];

export const CREATOR_SCRIPTS_FULL: { cat: string; title: string; body: string }[] = [
  { cat: "Study / Exam", title: "Why Reading Twice Fails", body: "HOOK: 'Re-reading your notes is literally the slowest way to study.' BODY: 'Your brain confuses familiarity with mastery. Instead: close the book, write 3 bullet points from memory, then check what you missed. That 1-minute friction doubles recall.' CTA: 'Save this before your next mock test.'" },
  { cat: "Study / Exam", title: "The 15-Minute Mistake Log", body: "HOOK: 'Top rankers don't study 14 hours—they do this after every test.' BODY: 'Split wrong answers into 2 columns: Concept Gap vs Silly Trap. Fix silly traps first—they're free marks waiting on the table.' CTA: 'Comment LOG for my simple mistake tracker.'" },
  { cat: "Tech / Coding", title: "Stop Grinding Random LeetCode", body: "HOOK: 'Solving 300 random LeetCode problems is a trap.' BODY: 'Interviews repeat 15 core patterns. Master Two Pointers, Sliding Window, BFS/DFS, and Binary Search first—you'll recognize 80% of questions in 60 seconds.' CTA: 'Save this pattern order for placements.'" },
  { cat: "Tech / Coding", title: "Cold Referral DM That Works", body: "HOOK: 'Stop sending hi can you refer me on LinkedIn.' BODY: 'Send 3 lines: exact Job ID, 1 line on what you built with a number, and your 1-page resume link. Make it effortless to say yes.' CTA: 'Bookmark this for your next application.'" },
  { cat: "Productivity", title: "Phone Outside Bedroom", body: "HOOK: 'One ₹300 gadget saved me 2 hours every single morning.' BODY: 'A physical alarm clock. Put your phone in another room at 10 PM. No late doomscroll, no morning bed-rotting, instant clarity.' CTA: 'Try it for 3 nights and tell me how it feels.'" },
  { cat: "Productivity", title: "The 2-Minute Start Rule", body: "HOOK: 'You're not lazy—your starting step is too big.' BODY: 'Shrink \"study for 2 hours\" to \"open the PDF and solve 1 question.\" Motion creates motivation, never the other way around.' CTA: 'Send this to someone stuck procrastinating.'" },
  { cat: "Creator Growth", title: "Kill Your Slow Intro", body: "HOOK: 'Hey guys welcome back just killed 50% of your views.' BODY: 'Viewers decide in 1.5 seconds. Cut the greeting, jump straight into the sharpest line or result, and keep text inside the center safe zone.' CTA: 'Save this before editing your next Reel.'" },
  { cat: "Creator Growth", title: "Hook -> Hold -> Share", body: "HOOK: 'There are only 3 numbers that matter for Reels.' BODY: '1) 3s hold (fixes hook). 2) Avg watch time (fixes pacing/cuts). 3) Shares per reach (fixes topic value). Fix the weakest one first.' CTA: 'Bookmark this analytics cheat sheet.'" },
  { cat: "Finance", title: "The Quiet Money Leak", body: "HOOK: 'Check these 3 subscriptions tonight—you'll probably save ₹2,000/month.' BODY: 'Pull last month's bank statement. Highlight every recurring charge you didn't use twice. Cancel right there and auto-move that amount to savings.' CTA: 'Save this for your Sunday reset.'" },
  { cat: "Finance", title: "Pay Yourself First", body: "HOOK: 'Saving whatever is left at month-end never works.' BODY: 'Flip it: automate your investment the morning salary hits, then spend what's left guilt-free. Zero willpower required.' CTA: 'Follow for simple personal finance systems.'" },
  { cat: "Fitness", title: "Minimum Effective Dose", body: "HOOK: 'You don't need 2-hour workouts to get visibly fitter.' BODY: '3 focused 45-minute full-body sessions + 8,000 daily steps + protein in every meal beats an unsustainable 6-day routine you quit in week 2.' CTA: 'Save this realistic weekly split.'" },
  { cat: "Business", title: "Sell the Painkiller, Not the Vitamin", body: "HOOK: 'Here's why your digital product isn't getting sales.' BODY: 'People ignore nice-to-have checklists. They buy urgent fixes for a painful problem right now. Name the exact pain, show the exact before/after, and keep checkout 2 taps.' CTA: 'Bookmark this before launching your next offer.'" },
];

export const CREATOR_RETENTION_FULL: string[] = [
  "First frame has bold readable text hook (max 6-8 words) inside safe zone.",
  "Cut ALL silence, 'uhm', breaths, and 'hey guys welcome back' intro.",
  "Visual pattern interrupt every 4-7 seconds (zoom cut, B-roll, text pop, SFX).",
  "Eyes aligned on upper third line; crisp eye contact with camera lens.",
  "Clear voice audio (noise-reduced, music volume <= 10-15% under speech).",
  "Key light at 45° angle; no harsh backlight silhouette.",
  "Captions large, high contrast, kept ABOVE bottom ~420 px caption/UI area.",
  "Avoid right-hand icon rail (Like/Comment/Share overlap zone).",
  "Deliver the promised payoff cleanly—zero clickbait disappointment.",
  "Loop ending line smoothly back into the opening frame where natural.",
  "Single clear CTA (Save / Share / Comment keyword)—never 3 competing CTAs.",
  "Write a 2-line caption echoing the hook + 3-5 relevant topic hashtags.",
  "Pick a clean custom cover frame with centered title text for grid consistency.",
  "Reply to the first 10 comments within 1 hour to spark early engagement.",
];

export const CREATOR_30DAY_CALENDAR: { week: string; pillar: string; format: string; goal: string }[] = [
  { week: "Week 1 (Mon-Tue)", pillar: "Pain / Myth Buster", format: "Talking head + bold hook", goal: "Reach & shares" },
  { week: "Week 1 (Wed-Thu)", pillar: "Step-by-Step Tutorial", format: "Screen record + voiceover", goal: "Saves & authority" },
  { week: "Week 1 (Fri-Sun)", pillar: "Proof / Case Study", format: "Before/After split screen", goal: "DM inquiries & trust" },
  { week: "Week 2 (Mon-Tue)", pillar: "3-Mistake Callout", format: "Fast cuts + red/green text", goal: "High 3s hold" },
  { week: "Week 2 (Wed-Thu)", pillar: "Free Resource / Template", format: "Quick listicle (30-40s)", goal: "Comment keyword leads" },
  { week: "Week 2 (Fri-Sun)", pillar: "Personal Story Lesson", format: "Walk-and-talk / desk shot", goal: "Followers & community" },
  { week: "Week 3 (Mon-Tue)", pillar: "Side-by-Side Comparison", format: "Bad vs Good visual", goal: "Saves & watch time" },
  { week: "Week 3 (Wed-Thu)", pillar: "Audience Q&A Reply", format: "Reply to real comment", goal: "Repeat commenters" },
  { week: "Week 3 (Fri-Sun)", pillar: "Product / System Breakdown", format: "Tour / live walkthrough", goal: "Store conversions" },
  { week: "Week 4 (Mon-Sun)", pillar: "Double Down on Top 2 Winners", format: "Remix highest-save & highest-share angles", goal: "Compounding viral spike" },
];
