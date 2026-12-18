export interface KitMeta {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  badge: string;
  audience: string;
  priceInr: number;
  anchorPriceInr: number;
  priceUsd: number;
  anchorPriceUsd: number;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  problemHeadline: string;
  painPoints: string[];
  features: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  roiNote: string;
}

export const KIT_CATALOG: Record<string, KitMeta> = {
  kit_neet_650: {
    id: "kit_neet_650",
    slug: "neet-kit",
    name: "NEET 650+ NCERT Line-Trap & 90-Day Sprint Kit",
    shortName: "NEET 650+ Kit",
    tagline: "150+ NCERT Traps, Assertion-Reason Decoder, 720-Mark Post-Mortem Analyzer & Printable Formula Sheets",
    badge: "NEET UG 2026 · HIGHEST ROI",
    audience: "Built for NEET droppers, Class 12 & repeaters aiming for 650+ in Govt Medical Seats",
    priceInr: 249,
    anchorPriceInr: 1999,
    priceUsd: 14,
    anchorPriceUsd: 79,
    seoTitle: "NEET 650+ NCERT Line-Trap & 90-Day Revision Kit (2026) — Ascension",
    seoDescription: "Stop losing 50+ marks to NCERT wording traps. Interactive 150+ NCERT Traps Bank, Values & Scientists Vault, Mock Post-Mortem Analyzer, and Printable Formula Sheets.",
    seoKeywords: "neet ncert traps, neet 650+ revision kit, neet biology ncert exceptions, neet mock post mortem analyzer, neet formula sheet",
    problemHeadline: "You Don't Lose Seats Because You Didn't Study—You Lose 60 Marks to NCERT Traps Every Sunday.",
    painPoints: [
      "Reading NCERT 5 times and still getting Assertion-Reason & Statement I/II questions wrong.",
      "Forgetting exact cardiac/respiratory numbers, enzyme origins, scientists & ecology years in the exam hall.",
      "Taking Sunday 720-mark mocks, feeling stressed, and repeating the exact same negative-mark mistakes next week.",
    ],
    features: [
      { title: "Searchable NCERT Line-Trap Bank", desc: "Side-by-side 'Common Student Trap' vs. 'Exact NCERT Fact' across Botany, Zoology, Chemistry & Physics with weak-flag bookmarking." },
      { title: "NCERT Values, Scientists & Years Vault", desc: "Every high-yield biological value, pH, ecological year, and scientist discovery in one rapid-scan vault." },
      { title: "Assertion-Reason & Statement Decoder", desc: "Breaks down the exact NTA wording tricks ('only', 'always', 'direct vs indirect') that flip answers." },
      { title: "98-Chapter ROI Priority Matrix", desc: "Tier-A, Tier-B & Tier-C ranking by historical marks per hour so you fix high-ROI chapters first." },
      { title: "Interactive 720-Mark Post-Mortem Analyzer", desc: "Diagnoses Concept Gaps vs. Silly Mistakes vs. Guessing Penalty and computes Recoverable Marks." },
      { title: "Printable Physics & Organic Reaction Sheets", desc: "1-click Print / Save-as-PDF cheat sheets plus an interactive 90-Day 3-Cycle Quota Planner." },
    ],
    faqs: [
      { q: "How do I use this kit on my phone?", a: "Right after payment, your private web vault opens instantly in Chrome or Safari—search traps, flag weak lines, analyze Sunday mocks, and export printable PDF sheets with zero extra apps." },
      { q: "Does it cover Class 11 and Class 12 NCERT?", a: "Yes, all high-yield units across Class 11 and Class 12 Biology, Chemistry, and Physics formulas are organized cleanly inside." },
      { q: "Is this a one-time payment?", a: "Yes, pay once and keep permanent access via your signed link + email receipt." },
    ],
    roiNote: "Even 2 MCQs saved in NEET (+10 marks swing) can shift your All-India Rank by thousands.",
  },

  kit_dsa_150: {
    id: "kit_dsa_150",
    slug: "dsa-kit",
    name: "DSA 150-Pattern & SDE Placement Kit",
    shortName: "DSA & Placement Kit",
    tagline: "Interactive Pattern Matcher, 150 Curated Problems, CS Core Rapid-Fire Vault & Cold Referral Scripts",
    badge: "SDE / INTERNSHIPS · TECH CAREERS",
    audience: "Built for B.Tech / CS students, freshers & devs preparing for OAs and product company interviews",
    priceInr: 249,
    anchorPriceInr: 1999,
    priceUsd: 14,
    anchorPriceUsd: 79,
    seoTitle: "DSA 150-Pattern & SDE Placement Kit (Resume + Referrals + CS Core) — Ascension",
    seoDescription: "Stop solving random LeetCode questions. Get the 20-Pattern Decision Matrix, 150 Curated Problems, OS/DBMS/CN Interview Q&A Vault, ATS Resume Scorer & Referral Scripts.",
    seoKeywords: "dsa patterns sheet, sde placement kit, cold referral dm script, os dbms cn interview notes, ats resume checklist",
    problemHeadline: "Stop Grinding 500 Random Questions Only to Blank Out in Online Assessments.",
    painPoints: [
      "Seeing a new OA problem and having zero clue whether it needs Sliding Window, Binary Search on Answer, or DP.",
      "Applying to 100+ jobs on portals and getting zero callbacks because your resume lacks ATS impact metrics.",
      "Freezing on CS Core rapid-fire rounds (Deadlocks, B+ Tree Indexing, TCP vs UDP, ACID isolation).",
    ],
    features: [
      { title: "Interactive DSA Pattern Decision Matrix", desc: "Filter by problem clue ('Sorted Array', 'Subarray', 'Top-K', 'Dependencies') to see exact pattern, Big-O & code skeleton." },
      { title: "150 Curated Problems Checklist", desc: "Topic-wise high-frequency interview problems with Easy/Med/Hard tags and 7-day re-solve tracking." },
      { title: "CS Core Rapid-Fire Q&A Vault", desc: "Crisp 30-second interview answers for OS, DBMS, Computer Networks, and OOPS/System Design." },
      { title: "15 Copy-Paste Referral & Recruiter Scripts", desc: "1-click copy LinkedIn connection notes, alumni referral asks, cold emails & follow-ups." },
      { title: "Interactive ATS Resume Scorer & Formula", desc: "Score your resume before applying and rewrite weak bullets using Action + Tech + Metric templates." },
      { title: "Behavioral STAR Answer Builder", desc: "Pre-structured frameworks for 'Tell me about yourself', failures, and project deep dives." },
    ],
    faqs: [
      { q: "Which programming languages are supported?", a: "Patterns focus on language-agnostic mental models with clean pseudocode/C++/Python/JS templates you can copy immediately." },
      { q: "Does it help if I have zero prior internships?", a: "Yes—the ATS Resume section includes specific bullet templates engineered for personal & college projects." },
      { q: "Is progress saved?", a: "Yes, all solved problems, re-solve checkboxes, and ATS scorechecks save directly in your browser + printable summary." },
    ],
    roiNote: "One OA cleared or one referral reply pays this back hundreds of times over.",
  },

  kit_focus_30: {
    id: "kit_focus_30",
    slug: "focus-reset",
    name: "30-Day Phone Addiction & Exam Focus Reset Kit",
    shortName: "30-Day Focus Reset",
    tagline: "30-Day Dopamine Reset Protocol, Built-In Focus Timer, Scroll Emergency Rescue & Phone Lockout Guide",
    badge: "DEEP WORK · STOP DOOMSCROLLING",
    audience: "Built for students & builders losing 3–5 hours/day to Instagram Reels, YouTube Shorts & distraction",
    priceInr: 149,
    anchorPriceInr: 999,
    priceUsd: 9,
    anchorPriceUsd: 49,
    seoTitle: "30-Day Phone Addiction & Exam Focus Reset Kit — Ascension",
    seoDescription: "Break Reels & Shorts addiction in 30 days. Interactive Screen-Time Audit, 30-Day Protocol, iOS/Android Lockout Checklist, Built-In Focus Timer & Urge-Surf Rescue.",
    seoKeywords: "stop phone addiction, dopamine detox protocol, reels addiction fix for students, exam focus timer",
    problemHeadline: "Reclaiming Even 2 Hours a Day From Reels Gives You 730 Extra Hours This Year.",
    painPoints: [
      "Opening your phone 'for 5 minutes' between study blocks and losing 90 minutes to Reels/Shorts.",
      "Deleting Instagram on Sunday night and reinstalling it by Tuesday afternoon when stress hits.",
      "Going to sleep at 1 AM hating yourself for another wasted day despite knowing your exams/goals matter.",
    ],
    features: [
      { title: "Screen-Time & Opportunity-Cost Audit", desc: "Calculates exact study/skill hours lost yearly and diagnoses your personal Scroll Trigger Archetype." },
      { title: "30-Day Guided Reset Curriculum", desc: "30 daily 2-minute missions across Friction Engineering (D1–7), Focus Rewiring (D8–21) & Lock-In (D22–30)." },
      { title: "Android & iPhone Lockout Checklist", desc: "Exact system settings for Grayscale shortcuts, app caps, notification batching & morning barriers." },
      { title: "Built-In Focus Timer + Urge Rescue Button", desc: "25m/50m/90m sprint timer plus a 90-second 'I'm About to Scroll' craving breaker." },
      { title: "Relapse Root-Cause & Replacement Menu", desc: "Log triggers cleanly without guilt and swap mindless scrolling for 15-minute resets." },
    ],
    faqs: [
      { q: "Do I need willpower or a dumbphone?", a: "No—this kit uses friction engineering so the default path on your normal smartphone protects your focus automatically." },
      { q: "Can I use it right on my phone?", a: "Yes, open your unlocked kit in Chrome/Safari to run the timer, Urge Rescue, and daily checkboxes directly." },
    ],
    roiNote: "Recovering just 2 hours/day gives you an entire extra workday every 4 days.",
  },

  kit_creator_50k: {
    id: "kit_creator_50k",
    slug: "creator-deal-kit",
    name: "Creator & Freelancer First-₹50k Client & Deal Kit",
    shortName: "Creator & Deal Kit",
    tagline: "30+ Copy-Paste Pitch & Closing Scripts, Rate-Card Calculator, Printable Proposal/Invoice & 50+ Viral Hooks",
    badge: "MONETIZE SKILLS · CREATORS & FREELANCERS",
    audience: "Built for Reels/YouTube creators, video editors, designers & devs landing paid clients and sponsorships",
    priceInr: 299,
    anchorPriceInr: 2499,
    priceUsd: 19,
    anchorPriceUsd: 99,
    seoTitle: "Creator & Freelancer First-₹50k Client & Brand Deal Kit — Ascension",
    seoDescription: "Close your first ₹50k/month with 30+ copy-paste DM/email outreach scripts, interactive Rate-Card Calculator, printable Invoice & Proposal generator, and 50+ Viral Hooks.",
    seoKeywords: "brand sponsorship email template, freelance cold dm scripts, creator rate card calculator, video editor client outreach",
    problemHeadline: "Stop Undercharging ₹500 Per Edit or Waiting Silently for Brands to DM You.",
    painPoints: [
      "Sending awkward DMs that get left on Read—or getting asked 'what are your charges?' and panicking.",
      "Delivering great Reels/edits for barter products or tiny one-off fees instead of high-value retainers.",
      "Not having a clean professional Proposal or PDF Invoice when a client actually says yes.",
    ],
    features: [
      { title: "30+ Copy-Paste Pitch & Objection Scripts", desc: "1-click copy Instagram DMs, Brand Sponsor emails, Freelance pitches, Follow-ups & Rate-Objection replies." },
      { title: "Interactive Rate-Card & Package Calculator", desc: "Computes your Base Rate, 3-Video Retainer Bundle, and Usage Rights add-ons so you price confidently." },
      { title: "Printable Proposal & Invoice Generator", desc: "Fill client, deliverables & amount → click Print / Save PDF to send a polished invoice or deal proposal." },
      { title: "50+ Fill-in-the-Blank Viral Hook Formulas", desc: "Filterable by Curiosity, Contrarian, Pain-Point, and Transformation angles + Retention checklist." },
      { title: "Client & Sponsorship Tracker", desc: "Track Pitched -> Negotiating -> Paid deals with a live ₹50k/mo milestone bar." },
    ],
    faqs: [
      { q: "Does this work if I have under 5,000 followers or zero agency experience?", a: "Yes—it includes specific UGC/portfolio outreach scripts and retainer bundling strategies that work even with small audiences." },
      { q: "Can I generate real PDF invoices for Indian & international clients?", a: "Yes, fill your details inside the Proposal & Invoice tab and use the Print / Save PDF button directly in your browser." },
    ],
    roiNote: "Closing just 1 retainer or brand deal pays back this entire kit 30x–100x over.",
  },
};

// ------------------ KIT 1: NEET 650+ REAL DATA ------------------
export const NEET_TRAPS: { id: string; subj: string; chapter: string; trap: string; fact: string }[] = [
  { id: "nt1", subj: "Botany", chapter: "Biological Classification", trap: "Viruses have both DNA and RNA.", fact: "No virus contains both RNA and DNA; a virus is a nucleoprotein with infectious genetic material (either RNA or DNA)." },
  { id: "nt2", subj: "Botany", chapter: "Plant Kingdom", trap: "In bryophytes and pteridophytes, the main plant body is diploid sporophyte.", fact: "In bryophytes the dominant phase is haploid gametophyte; in pteridophytes it is diploid sporophyte." },
  { id: "nt3", subj: "Botany", chapter: "Morphology of Flowering Plants", trap: "Sweet potato is a stem modification and potato is a root modification.", fact: "Potato is a modified stem (tuber); sweet potato is a modified adventitious root (analogous structures)." },
  { id: "nt4", subj: "Botany", chapter: "Cell Cycle & Division", trap: "DNA replication occurs in G2 phase.", fact: "DNA replication occurs in S (synthesis) phase; amount of DNA doubles (2C -> 4C) while chromosome number stays 2n." },
  { id: "nt5", subj: "Botany", chapter: "Photosynthesis", trap: "RuBisCO is present in mesophyll cells of C4 plants.", fact: "In C4 plants, PEPcase is in mesophyll cells (lacks RuBisCO), while RuBisCO is localized in bundle sheath cells." },
  { id: "nt6", subj: "Botany", chapter: "Plant Growth", trap: "Cytokinin is a gaseous hormone causing fruit ripening.", fact: "Ethylene is the gaseous PGR responsible for fruit ripening; kinetin/cytokinin promotes cytokinesis and delays leaf senescence." },
  { id: "nt7", subj: "Botany", chapter: "Molecular Basis", trap: "All three RNAs in eukaryotes are transcribed by RNA polymerase II.", fact: "RNA Pol I = rRNAs (28S, 18S, 5.8S); Pol II = hnRNA/mRNA; Pol III = tRNA, 5srRNA, snRNAs." },
  { id: "nt8", subj: "Botany", chapter: "Ecology", trap: "Secondary succession takes longer than primary succession.", fact: "Secondary succession is faster because soil/sediment is already present." },
  { id: "nt9", subj: "Zoology", chapter: "Animal Kingdom", trap: "All chordates are vertebrates.", fact: "All vertebrates are chordates, but not all chordates are vertebrates (Urochordata & Cephalochordata lack vertebral column)." },
  { id: "nt10", subj: "Zoology", chapter: "Breathing & Exchange", trap: "Partial pressure of O2 in alveoli is 159 mmHg.", fact: "pO2 is 159 mmHg in atmospheric air, 104 mmHg in alveoli, 95 mmHg in oxygenated blood, and 40 mmHg in tissues." },
  { id: "nt11", subj: "Zoology", chapter: "Body Fluids", trap: "SAN is present in the lower left corner of left atrium.", fact: "SA Node (pacemaker) is in the right upper corner of the right atrium; AV Node is in the lower left corner of the right atrium." },
  { id: "nt12", subj: "Zoology", chapter: "Excretory Products", trap: "PCT is impermeable to water.", fact: "PCT reabsorbs ~70-80% of electrolytes and water; descending limb of Henle's loop is permeable to water and almost impermeable to electrolytes, ascending limb is impermeable to water." },
  { id: "nt13", subj: "Zoology", chapter: "Locomotion", trap: "During muscle contraction, A-band shortens.", fact: "I-band gets reduced while A-band retains its length during sarcomere contraction." },
  { id: "nt14", subj: "Zoology", chapter: "Human Reproduction", trap: "LH surge occurs due to high progesterone before ovulation.", fact: "Rapid secretion of LH leading to LH surge (~Day 14) induces rupture of Graafian follicle; progesterone rises sharply AFTER ovulation from corpus luteum." },
  { id: "nt15", subj: "Zoology", chapter: "Biotechnology", trap: "EcoRI cuts between A and T leaving blunt ends.", fact: "EcoRI recognizes 5'-GAATTC-3' and cuts between G and A on both strands, creating sticky ends." },
  { id: "nt16", subj: "Zoology", chapter: "Human Health", trap: "IgE crosses the placenta to protect the fetus.", fact: "IgG crosses the placenta; IgA is abundant in colostrum; IgE mediates allergic reactions." },
  { id: "nt17", subj: "Inorganic Chem", chapter: "Chemical Bonding", trap: "O2 molecule has no unpaired electrons and is diamagnetic.", fact: "MO theory shows O2 has 2 unpaired electrons in pi*2p orbitals -> paramagnetic (B2 is also paramagnetic)." },
  { id: "nt18", subj: "Inorganic Chem", chapter: "p-Block", trap: "NH3 has higher boiling point than H2O and HF.", fact: "Boiling point order: H2O > HF > NH3; Bond strength of H-bond is highest in HF, while H2O forms 4 H-bonds per molecule in ice/network." },
  { id: "nt19", subj: "Inorganic Chem", chapter: "Coordination Comp.", trap: "[Ni(CN)4]2- is tetrahedral and paramagnetic.", fact: "CN- is a strong field ligand -> dsp2 hybridization, square planar, diamagnetic; [NiCl4]2- is sp3, tetrahedral, paramagnetic (2 unpaired e-)." },
  { id: "nt20", subj: "Organic Chem", chapter: "Aldehydes & Ketones", trap: "Benzaldehyde gives positive Fehling's test.", fact: "Aromatic aldehydes (like benzaldehyde) give Tollens' test (silver mirror) but do NOT reduce Fehling's solution." },
  { id: "nt21", subj: "Organic Chem", chapter: "Amines", trap: "In aqueous phase, basicity of methylamines is 3 > 2 > 1.", fact: "In aqueous solution: (CH3)2NH > CH3NH2 > (CH3)3N > NH3 (2 > 1 > 3); for ethylamines it is 2 > 3 > 1; in gas phase always 3 > 2 > 1." },
  { id: "nt22", subj: "Organic Chem", chapter: "Biomolecules", trap: "Sucrose is a reducing sugar because it has glucose and fructose.", fact: "Sucrose is non-reducing because the glycosidic linkage connects C1 of alpha-D-glucose and C2 of beta-D-fructose (no free aldehyde/ketone group)." },
  { id: "nt23", subj: "Physical Chem", chapter: "Thermodynamics", trap: "Work done in free expansion of an ideal gas is non-zero.", fact: "For free expansion (P_ext = 0), W = 0; for isothermal free expansion of ideal gas, delta U = 0 and q = 0." },
  { id: "nt24", subj: "Physical Chem", chapter: "Electrochemistry", trap: "On dilution, both conductivity (kappa) and molar conductivity increase.", fact: "Conductivity (kappa) ALWAYS decreases with dilution (fewer ions per unit volume), while molar conductivity (Lambda_m) increases." },
  { id: "nt25", subj: "Physics", chapter: "Electrostatics", trap: "Electric field inside a uniformly charged spherical shell is non-zero.", fact: "Electric field inside a uniformly charged spherical shell is ZERO everywhere, while electric potential inside is constant (= kQ/R)." },
  { id: "nt26", subj: "Physics", chapter: "Modern Physics", trap: "Stopping potential depends on intensity of incident light.", fact: "Stopping potential depends ONLY on frequency/wavelength (above threshold) and work function; photocurrent depends on intensity." },
  { id: "nt27", subj: "Physics", chapter: "Semiconductors", trap: "In an unbiased p-n junction, current flows due to drift only.", fact: "At equilibrium, diffusion current equals drift current in opposite directions so net current is zero; reverse saturation current is due to minority carriers (drift)." },
];

export const NEET_VALUES: { cat: string; item: string; value: string }[] = [
  { cat: "Human Phys", item: "Cardiac Output / Stroke Volume", value: "~5040 mL/min (~5 L) | 70 mL/beat × 72 bpm" },
  { cat: "Human Phys", item: "GFR (Glomerular Filtration Rate)", value: "125 mL/min (~180 L/day); 99% reabsorbed" },
  { cat: "Human Phys", item: "Tidal Volume (TV) & Vital Capacity", value: "TV = 500 mL | Inspiratory Reserve = 2500–3000 mL | Residual = 1100–1200 mL" },
  { cat: "Human Phys", item: "Normal Blood Pressure / Hb / WBC", value: "120/80 mmHg | Hb 12–16 g/100mL | RBC 5–5.5M | WBC 6000–8000/mm³" },
  { cat: "Human Phys", item: "Resting Membrane Potential & Node of Ranvier", value: "-70 mV (maintained by Na+/K+ ATPase pumping 3 Na+ out, 2 K+ in)" },
  { cat: "Genetics", item: "Human Genome Base Pairs & Genes", value: "3.1647 billion bp (~3×10⁹) | ~30,000 genes | Dystrophin = 2.4M bases | <2% codes" },
  { cat: "Ecology", item: "Earth Summit (Rio) & World Summit (Johannesburg)", value: "1992 (Rio de Janeiro) | 2002 (Johannesburg) | Montreal Protocol: 1987 (effective 1989)" },
  { cat: "Ecology", item: "Robert May Global Species Estimate", value: "~7 million total species (India has 2.4% world land area, 8.1% global biodiversity)" },
  { cat: "Scientists", item: "Meselson & Stahl (1958) / Hershey & Chase (1952)", value: "E. coli 15N/14N semiconservative DNA | T2 phage 32P/35S DNA is genetic material" },
  { cat: "Scientists", item: "Alexander von Humboldt / Tilman / Paul Ehrlich", value: "Species-Area log S = log C + Z log A | Productivity stability | Rivet Popper hypothesis" },
];

export const NEET_CHAPTER_ROI: { subj: string; chap: string; tier: string; avgQ: string }[] = [
  { subj: "Biology", chap: "Molecular Basis of Inheritance & Principles of Inheritance", tier: "Tier-A", avgQ: "7–10 Qs" },
  { subj: "Biology", chap: "Biotechnology: Principles, Processes & Applications", tier: "Tier-A", avgQ: "6–8 Qs" },
  { subj: "Biology", chap: "Cell: The Unit of Life & Cell Cycle / Division", tier: "Tier-A", avgQ: "5–7 Qs" },
  { subj: "Biology", chap: "Human Reproduction & Reproductive Health", tier: "Tier-A", avgQ: "4–6 Qs" },
  { subj: "Biology", chap: "Plant Kingdom, Animal Kingdom & Morphology", tier: "Tier-A", avgQ: "7–9 Qs" },
  { subj: "Chemistry", chap: "Chemical Bonding & Coordination Compounds", tier: "Tier-A", avgQ: "5–7 Qs" },
  { subj: "Chemistry", chap: "Aldehydes, Ketones, Carboxylic Acids & Amines", tier: "Tier-A", avgQ: "5–6 Qs" },
  { subj: "Chemistry", chap: "Electrochemistry, Solutions & Chemical Kinetics", tier: "Tier-A", avgQ: "5–6 Qs" },
  { subj: "Physics", chap: "Current Electricity, Electrostatics & Magnetism", tier: "Tier-A", avgQ: "7–9 Qs" },
  { subj: "Physics", chap: "Modern Physics (Atoms, Nuclei, Dual Nature) & Semiconductors", tier: "Tier-A", avgQ: "7–9 Qs" },
  { subj: "Physics", chap: "Ray & Wave Optics", tier: "Tier-B", avgQ: "3–5 Qs" },
  { subj: "Physics", chap: "Rotational Motion & Thermodynamics / KTG", tier: "Tier-B", avgQ: "4–6 Qs" },
];

// ------------------ KIT 2: DSA 150-PATTERN DATA ------------------
export const DSA_PATTERNS: { name: string; clues: string; complexity: string; skeleton: string; problems: string[] }[] = [
  {
    name: "1. Sliding Window (Variable / Fixed)",
    clues: "Contiguous subarray or substring; longest/shortest/count with constraint",
    complexity: "O(n) Time · O(k) Space",
    skeleton: "int l=0; for(int r=0; r<n; r++){ add(a[r]); while(!valid()) remove(a[l++]); ans=max(ans,r-l+1); }",
    problems: ["Longest Substring Without Repeating Characters", "Minimum Window Substring", "Fruit Into Baskets", "Max Consecutive Ones III"],
  },
  {
    name: "2. Two Pointers (Opposite / Same Direction)",
    clues: "Sorted array, pairs/triplets summing to target, palindrome, remove duplicates in-place",
    complexity: "O(n) Time · O(1) Space",
    skeleton: "int l=0, r=n-1; while(l<r){ sum=a[l]+a[r]; if(sum==t) return; sum<t ? l++ : r--; }",
    problems: ["3Sum", "Container With Most Water", "Trapping Rain Water", "Two Sum II"],
  },
  {
    name: "3. Monotonic Stack",
    clues: "Next Greater/Smaller Element, histogram area, daily temperatures, stock span",
    complexity: "O(n) Time · O(n) Space",
    skeleton: "for(int i=0;i<n;i++){ while(!st.empty() && a[st.top()]<a[i]){ res[st.top()]=a[i]; st.pop(); } st.push(i); }",
    problems: ["Daily Temperatures", "Largest Rectangle in Histogram", "Next Greater Element II", "Sum of Subarray Minimums"],
  },
  {
    name: "4. Binary Search on Answer",
    clues: "Minimize maximum / maximize minimum; monotonic feasibility check check(mid)",
    complexity: "O(n log Range) · O(1) Space",
    skeleton: "while(lo<=hi){ mid=(lo+hi)/2; if(canDo(mid)){ ans=mid; hi=mid-1; } else lo=mid+1; }",
    problems: ["Koko Eating Bananas", "Capacity To Ship Packages Within D Days", "Allocate Minimum Pages", "Aggressive Cows"],
  },
  {
    name: "5. Merge Intervals",
    clues: "Overlapping time ranges, meeting rooms, schedule conflicts",
    complexity: "O(n log n) Time",
    skeleton: "sort(intervals by start); for(iv: intervals) if(out.empty() || out.back()[1]<iv[0]) out.push(iv); else merge;",
    problems: ["Merge Intervals", "Insert Interval", "Meeting Rooms II", "Non-overlapping Intervals"],
  },
  {
    name: "6. Top-K / Two Heaps",
    clues: "Kth largest/smallest, K most frequent, running median of stream",
    complexity: "O(n log K)",
    skeleton: "priority_queue<int, vector<int>, greater<int>> minH; for(x:nums){ minH.push(x); if(minH.size()>k) minH.pop(); }",
    problems: ["Kth Largest Element in an Array", "Top K Frequent Elements", "Find Median from Data Stream", "Task Scheduler"],
  },
  {
    name: "7. Graphs (BFS / Topological Sort / Dijkstra)",
    clues: "Shortest path unweighted (BFS), weighted non-neg (Dijkstra), prerequisites/DAG order (Kahn's Topo)",
    complexity: "O(V + E) or O(E log V)",
    skeleton: "queue q; push indegree==0; while(!q.empty()){ u=q.front(); for(v:adj[u]) if(--indeg[v]==0) q.push(v); }",
    problems: ["Course Schedule I & II", "Number of Islands", "Rotting Oranges", "Network Delay Time (Dijkstra)"],
  },
  {
    name: "8. Dynamic Programming (0/1 Knapsack, LIS, Grid)",
    clues: "Count ways, min/max cost with overlapping subproblems; choices (take/skip)",
    complexity: "O(n * W) or O(n²)",
    skeleton: "dp[i][w] = max(dp[i-1][w], val[i] + dp[i-1][w-wt[i]]);",
    problems: ["House Robber", "Coin Change", "Longest Increasing Subsequence", "Edit Distance", "Partition Equal Subset Sum"],
  },
];

export const CS_CORE_QA: { topic: string; q: string; a: string }[] = [
  { topic: "OS", q: "Process vs Thread?", a: "A process has its own isolated address space & resources (heavyweight context switch). Threads share heap/code inside a process, keeping only separate stack & registers (lightweight)." },
  { topic: "OS", q: "4 Coffman Conditions for Deadlock?", a: "Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait. Break any one (e.g., lock ordering breaks Circular Wait) to prevent deadlock." },
  { topic: "OS", q: "Paging vs Virtual Memory & Thrashing?", a: "Paging maps non-contiguous physical frames via page tables. Thrashing occurs when active working set > RAM, spending more time swapping pages than executing." },
  { topic: "DBMS", q: "ACID Properties?", a: "Atomicity (all-or-nothing), Consistency (valid invariants), Isolation (concurrent txns don't corrupt state via locks/MVCC), Durability (survives crash via WAL)." },
  { topic: "DBMS", q: "B+ Tree Indexing & Why Databases Use It?", a: "Balanced multi-way tree where all data pointers live in sorted linked leaf nodes—giving O(log N) lookup and ultra-fast range scans with high disk-block fanout." },
  { topic: "CN", q: "What happens when you type ascensions.in in browser?", a: "DNS resolves domain -> IP -> TCP 3-way handshake (SYN, SYN-ACK, ACK) -> TLS handshake -> HTTP GET -> server returns HTML -> browser renders DOM/CSS." },
  { topic: "CN", q: "TCP vs UDP?", a: "TCP is connection-oriented, reliable, ordered, congestion-controlled (HTTP/DB). UDP is connectionless, faster, no retransmission (video calls, DNS, gaming)." },
  { topic: "OOPS", q: "Compile-time vs Runtime Polymorphism?", a: "Compile-time = method overloading. Runtime = method overriding resolved dynamically via vtable/dynamic dispatch using base reference." },
];

export const DSA_REFERRAL_SCRIPTS: { title: string; body: string }[] = [
  {
    title: "Cold Referral DM (Software Engineer / Senior)",
    body: "Hi [Name], hope you're doing well! I noticed you work on the [Team/Backend] team at [Company]. I'm a CS undergrad/grad who built [1-line project with metric, e.g., real-time Redis app handling 1k req/s] and solved 250+ DSA problems. If there are any open [SDE Intern / SDE-1] roles matching Job ID [ID], would you be open to referring me? Attached resume link: [URL]. Either way, appreciate your time!",
  },
  {
    title: "Alumni Referral Message (Highest Reply Rate)",
    body: "Hi [Name], fellow [College Name] alum here (Class of [Year]). Seeing your journey into [Company] is super inspiring! I'm applying for [Role + Job ID] and wanted to ask if you'd be comfortable referring me after glancing at my resume: [URL]. Key highlight: [Project/Internship metric]. Thanks a ton!",
  },
  {
    title: "After-OA Polite Recruiter Check-In",
    body: "Hi [Recruiter Name], thank you for sending over the Online Assessment for [Role]! I completed all test cases on [Date] and remain very excited about joining [Company]. Let me know if you need any extra portfolio/project context ahead of technical interviews. Best, [Your Name].",
  },
  {
    title: "Resume ATS Bullet Formula (Zero-Internship Template)",
    body: "Engineered a [System Name] using [Next.js / Node / Redis / PostgreSQL], reducing [latency/API cost] by [X%] across [Y] concurrent users — [Live Link].",
  },
];

// ------------------ KIT 3: FOCUS RESET DATA ------------------
export const FOCUS_MISSIONS: { phase: string; day: number; mission: string }[] = [
  { phase: "Phase 1: Friction", day: 1, mission: "Audit exact daily screen time & move Reels/YT/X into a hidden 3rd-page folder." },
  { phase: "Phase 1: Friction", day: 2, mission: "Turn OFF all non-human push notifications (keep only calls & DMs from close family)." },
  { phase: "Phase 1: Friction", day: 3, mission: "Put phone charger OUTSIDE your bedroom—use a ₹150 physical/desk alarm." },
  { phase: "Phase 1: Friction", day: 4, mission: "Enable Grayscale display mode after 9:00 PM (kills color-dopamine loops)." },
  { phase: "Phase 1: Friction", day: 5, mission: "No-Scroll First 45 Mins: Complete morning hydration + first 25m focus block before touching social apps." },
  { phase: "Phase 1: Friction", day: 6, mission: "Set strict 20-min/day App Timers on Instagram & YouTube." },
  { phase: "Phase 1: Friction", day: 7, mission: "Sunday Screen Audit: Compare Day 7 weekly screen time vs Day 1 baseline." },
  { phase: "Phase 2: Rewire", day: 8, mission: "Complete 2x 50-minute uninterrupted study/work blocks with phone in another room." },
  { phase: "Phase 2: Rewire", day: 10, mission: "Practice Urge Surfing: Next time you crave Reels, stare at the wall / breathe 90s instead." },
  { phase: "Phase 2: Rewire", day: 14, mission: "2-Week Check-in: Clean study desk, clear 50 unread digital clutter tabs." },
  { phase: "Phase 3: Lock-In", day: 21, mission: "3 Hours of Deep Work before 1 PM without opening any feed." },
  { phase: "Phase 3: Lock-In", day: 30, mission: "Full 30-Day Graduation: Lock in your permanent screen rules & celebrate reclaimed hours." },
];

// ------------------ KIT 4: CREATOR & DEAL KIT DATA ------------------
export const CREATOR_SCRIPTS: { cat: string; title: string; body: string }[] = [
  {
    cat: "Brand Sponsor",
    title: "Cold Email / DM to SaaS or EdTech Brand",
    body: "Hey [Brand/Name]! Loved your recent [product/feature]. I create short-form videos for [Audience, e.g. Indian CS/NEET students] averaging [X]k views/Reel. I noticed a gap where a 45-sec walkthrough showing how [Product] solves [exact pain] could drive high-intent signups for you. Can I send over a quick 2-line concept & my rates?",
  },
  {
    cat: "Freelance Client",
    title: "Video Editor / Designer High-Ticket Pitch",
    body: "Hey [Creator Name], your content hooks are solid—watched your Reel on [Topic]. I noticed [1 subtle improvement: pacing in the first 3 seconds / dynamic captions] that could push retention +20%. I edited a free 15-sec sample of your clip so you can see the style—want me to send it over?",
  },
  {
    cat: "Objection",
    title: "Reply to 'Your Rate Is Too High / Budget Is Tight'",
    body: "Totally understand working within a fixed campaign budget! Instead of lowering my base rate, we can adjust scope: e.g., [1 Reel + 1 Story Link instead of a 2-Reel + exclusivity package] at ₹[Lower Option], OR lock in a 3-Reel retainer at ₹[Retainer Rate] which brings the per-video cost down 20%. Which works better for you?",
  },
  {
    cat: "Objection",
    title: "Reply to 'We Only Do Barter / Free Product Right Now'",
    body: "Appreciate you reaching out! While your product looks solid, my sponsored slots are reserved for paid partnerships since production + distribution takes full studio hours. If budget opens up next month (starting at ₹[Rate]), happy to slot you in—or we can start with a small paid test Reel + affiliate link!",
  },
  {
    cat: "Follow-up",
    title: "Polite 4-Day Follow-Up (Closes 40% of Deals)",
    body: "Hey [Name], bumping this up once in case it got buried! Still have a slot open this week to shoot that [Product] Reel while [trend/exam season] is peaking. Let me know if you'd like to move forward.",
  },
];

export const VIRAL_HOOKS: { angle: string; hook: string }[] = [
  { angle: "Pain Point", hook: "\"You don't lack discipline—you're just trying to solve a 2026 problem with [broken method].\"" },
  { angle: "Pain Point", hook: "\"Stop doing [common mistake] if you want to hit [specific result] before [deadline].\"" },
  { angle: "Curiosity", hook: "\"I tested [X] for 30 days so you don't have to—here's the exact system that worked.\"" },
  { angle: "Curiosity", hook: "\"The weird 2-minute rule that fixed my [focus / scores / client outreach] overnight.\"" },
  { angle: "Contrarian", hook: "\"Unpopular opinion: [Popular advice] is why 90% of people stay stuck at [level].\"" },
  { angle: "Step-by-Step", hook: "\"Save this: The exact 3-step blueprint to go from [0] to [Outcome] in 30 days.\"" },
  { angle: "Transformation", hook: "\"Day 1 vs Day 30 after replacing [bad habit] with [1 simple daily system].\"" },
  { angle: "Social Proof", hook: "\"How [Number]+ students/creators are fixing [Pain] in under 10 minutes a day.\"" },
];
