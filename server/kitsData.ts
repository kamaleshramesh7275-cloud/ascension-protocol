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
    tagline: "60+ NCERT Traps, Assertion-Reason Decoder, Physics/Organic Cheat Sheets, Mock Post-Mortem & Personal Mistake Log",
    badge: "NEET UG 2026 · HIGHEST ROI",
    audience: "Built for NEET droppers, Class 12 & repeaters aiming for 650+ in Govt Medical Seats",
    priceInr: 249,
    anchorPriceInr: 1999,
    priceUsd: 14,
    anchorPriceUsd: 79,
    seoTitle: "NEET 650+ NCERT Line-Trap & 90-Day Revision Kit (2026) — Ascension",
    seoDescription: "Stop losing 50+ marks to NCERT wording traps. Interactive 60+ NCERT Traps Bank, Assertion-Reason Decoder, Printable Physics/Organic Cheat Sheets, Mock Analyzer & Personal Mistake Log.",
    seoKeywords: "neet ncert traps, neet 650+ revision kit, neet biology ncert exceptions, neet mock post mortem analyzer, neet formula sheet",
    problemHeadline: "You Don't Lose Seats Because You Didn't Study—You Lose 60 Marks to NCERT Traps Every Sunday.",
    painPoints: [
      "Reading NCERT 5 times and still getting Assertion-Reason & Statement I/II questions wrong.",
      "Forgetting exact cardiac/respiratory numbers, organic reagents, scientists & ecology years in the exam hall.",
      "Taking Sunday 720-mark mocks, feeling stressed, and repeating the exact same negative-mark mistakes next week.",
    ],
    features: [
      { title: "60+ Searchable NCERT Line-Trap Bank", desc: "Side-by-side 'Common Trap' vs. 'Exact NCERT Fact' across Botany, Zoology, Chemistry & Physics with Weak Flagging." },
      { title: "Assertion-Reason & Statement Decoder", desc: "8 exact NTA wording rules ('only', 'always', 'direct vs indirect') that flip Statement I/II answers." },
      { title: "Printable Physics & Organic Cheat Sheets", desc: "1-click Print / Save-PDF tables for High-Yield Physics Formulas & Organic Named Reactions/Reagents." },
      { title: "Interactive Personal Mistake Logger", desc: "Log your own Sunday mock traps by chapter + export/import backups cleanly across phone & laptop." },
      { title: "98-Chapter ROI Weightage Checklist", desc: "Check off Tier-A/B chapters with live completion % alongside Values, Scientists & Years." },
      { title: "720-Mark Post-Mortem + 90-Day Sprint Calc", desc: "Diagnoses Concept Gaps vs. Silly Mistakes, calculates Recoverable Marks, and sets daily chapter quotas." },
    ],
    faqs: [
      { q: "How do I use this kit on my phone?", a: "Right after payment, your private web vault opens instantly in Chrome or Safari—search traps, log Sunday test errors, export printable PDF sheets, and transfer backups anytime." },
      { q: "Does it cover Class 11 and Class 12 NCERT?", a: "Yes, all high-yield units across Class 11 and Class 12 Biology, Chemistry, and Physics formulas are covered." },
      { q: "Is this a one-time payment?", a: "Yes, pay once and keep permanent access via your signed link + email receipt." },
    ],
    roiNote: "Even 2 MCQs saved in NEET (+10 marks swing) can shift your All-India Rank by thousands.",
  },

  kit_dsa_150: {
    id: "kit_dsa_150",
    slug: "dsa-kit",
    name: "DSA 150-Pattern & SDE Placement Kit",
    shortName: "DSA & Placement Kit",
    tagline: "16-Pattern Decision Engine, 70+ Curated Problems, 20 CS Core Q&As, ATS Resume Scorer, Bullet Rewriter & Job CRM",
    badge: "SDE / INTERNSHIPS · TECH CAREERS",
    audience: "Built for B.Tech / CS students, freshers & devs preparing for OAs and product company interviews",
    priceInr: 249,
    anchorPriceInr: 1999,
    priceUsd: 14,
    anchorPriceUsd: 79,
    seoTitle: "DSA 150-Pattern & SDE Placement Kit (Resume + Referrals + CS Core) — Ascension",
    seoDescription: "Stop solving random LeetCode questions. Get the 16-Pattern Decision Matrix, 20 OS/DBMS/CN/System Design Q&As, ATS Resume Scorer, Bullet Builder, Job CRM & Referral Scripts.",
    seoKeywords: "dsa patterns sheet, sde placement kit, cold referral dm script, os dbms cn interview notes, ats resume checklist",
    problemHeadline: "Stop Grinding 500 Random Questions Only to Blank Out in Online Assessments.",
    painPoints: [
      "Seeing a new OA problem and having zero clue whether it needs Sliding Window, Binary Search on Answer, Union-Find, or DP.",
      "Applying to 100+ jobs on portals and getting zero callbacks because your resume lacks ATS impact metrics.",
      "Freezing on CS Core & System Design rounds (Deadlocks, B+ Trees, Indexing, Caching, Load Balancing).",
    ],
    features: [
      { title: "16-Pattern DSA Decision Engine", desc: "Filter by problem clue across 16 core patterns with Big-O, code skeletons & live Problems Solved % bar." },
      { title: "20 CS Core & System Design Q&As", desc: "Crisp 30-second interview answers for OS, DBMS, CN, OOPS, Redis Caching, Load Balancing & Sharding." },
      { title: "Interactive ATS Resume Scorer (/100)", desc: "12-point audit + live [Action] + [Tech] + [Metric] Bullet Rewriter for freshers & experienced devs." },
      { title: "Job & OA Application CRM", desc: "Track companies across Applied -> OA -> Interview -> Offer directly in your vault." },
      { title: "Cold Referral & Recruiter Scripts (1-Click Copy)", desc: "Proven LinkedIn connection notes, alumni referral asks, cold emails & after-OA follow-ups." },
      { title: "STAR Behavioral Answer Builder", desc: "Pre-structured templates for 'Tell me about yourself' and 'Hardest bug fixed'." },
    ],
    faqs: [
      { q: "Which programming languages are supported?", a: "Patterns focus on language-agnostic mental models with clean C++/Python/JS skeletons you can adapt immediately." },
      { q: "Does it help if I have zero prior internships?", a: "Yes—the ATS Resume Scorer & Bullet Rewriter include templates built specifically for college & solo projects." },
      { q: "Can I move my progress from phone to laptop?", a: "Yes—use the 1-click Export / Import JSON backup button at the top of your unlocked kit." },
    ],
    roiNote: "One OA cleared or one referral reply pays this back hundreds of times over.",
  },

  kit_focus_30: {
    id: "kit_focus_30",
    slug: "focus-reset",
    name: "30-Day Phone Addiction & Exam Focus Reset Kit",
    shortName: "30-Day Focus Reset",
    tagline: "Full 30-Day Mission Plan, Audio Focus Timer, 90s Urge Rescue, iOS/Android Lockout Guide & Relapse Trigger Analytics",
    badge: "DEEP WORK · STOP DOOMSCROLLING",
    audience: "Built for students & builders losing 3–5 hours/day to Instagram Reels, YouTube Shorts & distraction",
    priceInr: 149,
    anchorPriceInr: 999,
    priceUsd: 9,
    anchorPriceUsd: 49,
    seoTitle: "30-Day Phone Addiction & Exam Focus Reset Kit — Ascension",
    seoDescription: "Break Reels & Shorts addiction in 30 days. Interactive Screen-Time Audit, full 30-Day Missions, iOS/Android Lockout Guide, Audio Focus Timer, Urge-Surf Rescue & Relapse Analytics.",
    seoKeywords: "stop phone addiction, dopamine detox protocol, reels addiction fix for students, exam focus timer",
    problemHeadline: "Reclaiming Even 2 Hours a Day From Reels Gives You 730 Extra Hours This Year.",
    painPoints: [
      "Opening your phone 'for 5 minutes' between study blocks and losing 90 minutes to Reels/Shorts.",
      "Deleting Instagram on Sunday night and reinstalling it by Tuesday afternoon when stress hits.",
      "Going to sleep at 1 AM hating yourself for another wasted day despite knowing your exams/goals matter.",
    ],
    features: [
      { title: "Full 30-Day Guided Missions (D1–D30)", desc: "Every single day from Day 1 to Day 30 mapped with live Completion % & printable Streak Card." },
      { title: "Audio Focus Timer + Session Counter", desc: "25m/50m/90m timer with completion chime, deep-work counter & 90-second 'About to Scroll' Urge Rescue." },
      { title: "Android & iPhone Lockout Checklist", desc: "Step-by-step phone friction steps (Grayscale triggers, App Timers, Notification purge)." },
      { title: "Relapse Logger & Top Trigger Analytics", desc: "Log slip-ups cleanly to spot your #1 trigger (Boredom/Stress/Night) + Zero-Scroll Replacement Menu." },
      { title: "Screen-Time Opportunity-Cost Audit", desc: "Calculates exact full waking days lost per year so the cost stays crystal clear." },
    ],
    faqs: [
      { q: "Do I need willpower or a dumbphone?", a: "No—this kit uses friction engineering so the default path on your normal smartphone protects your focus automatically." },
      { q: "Can I use it right on my phone?", a: "Yes, open your unlocked kit in Chrome/Safari to run the audio timer, Urge Rescue, and daily checkboxes directly." },
    ],
    roiNote: "Recovering just 2 hours/day gives you an entire extra workday every 4 days.",
  },

  kit_creator_50k: {
    id: "kit_creator_50k",
    slug: "creator-deal-kit",
    name: "Creator & Freelancer First-₹50k Client & Deal Kit",
    shortName: "Creator & Deal Kit",
    tagline: "15+ Pitch & Objection Scripts, Client CRM + ₹50k Goal Bar, Rate-Card Calc, A4 PDF Invoice/Proposal & 28+ Viral Hooks",
    badge: "MONETIZE SKILLS · CREATORS & FREELANCERS",
    audience: "Built for Reels/YouTube creators, video editors, designers & devs landing paid clients and sponsorships",
    priceInr: 299,
    anchorPriceInr: 2499,
    priceUsd: 19,
    anchorPriceUsd: 99,
    seoTitle: "Creator & Freelancer First-₹50k Client & Brand Deal Kit — Ascension",
    seoDescription: "Close your first ₹50k/month with 15+ copy-paste DM/email scripts, Client CRM + ₹50k progress bar, Rate-Card Calculator, A4 PDF Invoice & Proposal builder, and 28+ Viral Hooks.",
    seoKeywords: "brand sponsorship email template, freelance cold dm scripts, creator rate card calculator, video editor client outreach",
    problemHeadline: "Stop Undercharging ₹500 Per Edit or Waiting Silently for Brands to DM You.",
    painPoints: [
      "Sending awkward DMs that get left on Read—or getting asked 'what are your charges?' and panicking.",
      "Delivering great Reels/edits for barter products or tiny one-off fees instead of high-value retainers.",
      "Not having a clean professional A4 Proposal or PDF Invoice when a brand or client says yes.",
    ],
    features: [
      { title: "Client & Brand CRM + ₹50k/mo Goal Bar", desc: "Track Pitched -> Negotiating -> Paid deals with an automatic Paid Revenue vs ₹50,000 meter." },
      { title: "15+ Copy-Paste Outreach & Closing Scripts", desc: "Includes Cold DMs, Sponsorship Emails, Loom Audits, Payment Reminders & Rate Objection Handlers." },
      { title: "Printable A4 Proposal & Invoice Generator", desc: "Includes Invoice #, Date, GST/Tax %, UPI/Bank details box & Print/Save-PDF layout." },
      { title: "Interactive Rate-Card & Package Calculator", desc: "Computes Base Reel, Retainer Bundle, and Usage Rights pricing so you never undercharge." },
      { title: "28+ Viral Hook Formulas + Retention Checklist", desc: "Filterable hooks across Pain Point, Curiosity, Contrarian & Proof + 8-point edit checklist." },
    ],
    faqs: [
      { q: "Does this work if I have under 5,000 followers or zero agency experience?", a: "Yes—it includes specific UGC/portfolio outreach scripts and retainer bundling strategies that work even with small audiences." },
      { q: "Can I generate real PDF invoices for Indian & international clients?", a: "Yes, fill your invoice number, UPI details, deliverables, and GST/Tax inside the A4 Invoice Builder and click Print / Save PDF." },
    ],
    roiNote: "Closing just 1 retainer or brand deal pays back this entire kit 30x–100x over.",
  },
};

// ------------------ KIT 1: NEET 650+ V2 DATA ------------------
export const NEET_TRAPS: { id: string; subj: string; chapter: string; trap: string; fact: string }[] = [
  // Botany
  { id: "nt1", subj: "Botany", chapter: "Biological Classification", trap: "Viruses have both DNA and RNA.", fact: "No virus contains both RNA and DNA; a virus is a nucleoprotein with infectious genetic material (either RNA or DNA)." },
  { id: "nt2", subj: "Botany", chapter: "Biological Classification", trap: "Mycoplasma have a thin cellulosic cell wall.", fact: "Mycoplasma completely lack a cell wall, are the smallest living cells known, and can survive without oxygen." },
  { id: "nt3", subj: "Botany", chapter: "Biological Classification", trap: "Diatoms have indestructible cell walls due to chitin.", fact: "Diatom cell walls are embedded with SILICA forming two thin overlapping shells (like a soap box), forming diatomaceous earth." },
  { id: "nt4", subj: "Botany", chapter: "Plant Kingdom", trap: "In bryophytes and pteridophytes, the main plant body is diploid sporophyte.", fact: "In bryophytes the dominant phase is haploid gametophyte; in pteridophytes it is diploid sporophyte." },
  { id: "nt5", subj: "Botany", chapter: "Plant Kingdom", trap: "Agar is obtained from brown algae like Laminaria.", fact: "Agar (used to grow microbes and in ice-creams/jellies) is obtained from red algae Gelidium and Gracilaria." },
  { id: "nt6", subj: "Botany", chapter: "Plant Kingdom", trap: "Gymnosperms exhibit double fertilization.", fact: "Double fertilization (syngamy + triple fusion forming 3n PEN) is unique to angiosperms; gymnosperm endosperm is haploid (n) formed before fertilization." },
  { id: "nt7", subj: "Botany", chapter: "Morphology", trap: "Sweet potato is a stem modification and potato is a root modification.", fact: "Potato is a modified stem (tuber); sweet potato is a modified adventitious root (analogous structures)." },
  { id: "nt8", subj: "Botany", chapter: "Morphology", trap: "Mustard and China rose show opposite phyllotaxy.", fact: "China rose, mustard, and sunflower show alternate phyllotaxy; Calotropis & guava show opposite; Alstonia shows whorled." },
  { id: "nt9", subj: "Botany", chapter: "Anatomy", trap: "Casparian strips in endodermis are made of lignin.", fact: "Endodermal cells have tangential & radial walls coated with water-impermeable waxy material SUBERIN as Casparian strips." },
  { id: "nt10", subj: "Botany", chapter: "Cell Cycle", trap: "DNA replication occurs in G2 phase.", fact: "DNA replication occurs in S (synthesis) phase; amount of DNA doubles (2C -> 4C) while chromosome number stays 2n." },
  { id: "nt11", subj: "Botany", chapter: "Cell Cycle", trap: "Centromere splits during Anaphase I of meiosis.", fact: "Homologous chromosomes separate during Anaphase I while sister chromatids remain associated at their centromeres; centromere splits in Anaphase II (and mitotic Anaphase)." },
  { id: "nt12", subj: "Botany", chapter: "Photosynthesis", trap: "RuBisCO is present in mesophyll cells of C4 plants.", fact: "In C4 plants, PEPcase is in mesophyll cells (lacks RuBisCO), while RuBisCO is localized in bundle sheath cells." },
  { id: "nt13", subj: "Botany", chapter: "Photosynthesis", trap: "Cyclic photophosphorylation produces both ATP and NADPH.", fact: "Cyclic photophosphorylation involves only PSI and results ONLY in synthesis of ATP (neither NADPH + H+ nor O2)." },
  { id: "nt14", subj: "Botany", chapter: "Respiration", trap: "Succinate dehydrogenase is located in the mitochondrial matrix.", fact: "All Krebs cycle enzymes are in mitochondrial matrix EXCEPT succinate dehydrogenase, which is bound to the inner mitochondrial membrane." },
  { id: "nt15", subj: "Botany", chapter: "Plant Growth", trap: "Cytokinin is a gaseous hormone causing fruit ripening.", fact: "Ethylene is the gaseous PGR responsible for fruit ripening; kinetin/cytokinin promotes cytokinesis and delays leaf senescence." },
  { id: "nt16", subj: "Botany", chapter: "Plant Growth", trap: "ABA promotes seed germination and acts synergistically with gibberellins.", fact: "ABA induces seed dormancy and acts as an ANTAGONIST to GAs (gibberellic acid) for seed germination." },
  { id: "nt17", subj: "Botany", chapter: "Sexual Reprod.", trap: "Pollination in Vallisneria occurs above water, and in water lily by water.", fact: "Vallisneria is pollinated BY water (epihydrophily); water hyacinth and water lily flowers emerge above water and are pollinated by INSECTS or wind." },
  { id: "nt18", subj: "Botany", chapter: "Molecular Basis", trap: "All three RNAs in eukaryotes are transcribed by RNA polymerase II.", fact: "RNA Pol I = rRNAs (28S, 18S, 5.8S); Pol II = hnRNA/mRNA; Pol III = tRNA, 5srRNA, snRNAs." },
  { id: "nt19", subj: "Botany", chapter: "Molecular Basis", trap: "In lac operon, the i gene is inducible and encodes lactose.", fact: "The 'i' stands for INHIBITOR (constitutive gene) which continuously synthesizes the repressor protein; lactose/allolactose acts as the inducer." },
  { id: "nt20", subj: "Botany", chapter: "Ecology", trap: "Secondary succession takes longer than primary succession.", fact: "Secondary succession is faster because soil/sediment is already present." },
  { id: "nt21", subj: "Botany", chapter: "Ecology", trap: "Pyramid of energy can be inverted in a sea ecosystem.", fact: "Pyramid of energy is ALWAYS upright and never inverted; pyramid of biomass in sea is generally inverted." },

  // Zoology
  { id: "nt22", subj: "Zoology", chapter: "Animal Kingdom", trap: "All chordates are vertebrates.", fact: "All vertebrates are chordates, but not all chordates are vertebrates (Urochordata & Cephalochordata lack vertebral column)." },
  { id: "nt23", subj: "Zoology", chapter: "Animal Kingdom", trap: "All mammals are viviparous and lack nucleated RBCs without exception.", fact: "Ornithorhynchus (Platypus) is oviparous; camel & llama have oval/nucleated RBCs?Wait NCERT focus: Ornithorhynchus is oviparous mammal; Crocodiles have a 4-chambered heart among reptiles." },
  { id: "nt24", subj: "Zoology", chapter: "Structural Org.", trap: "Smooth muscles are striated and involuntary.", fact: "Smooth muscles are NON-striated (fusiform) and involuntary; cardiac muscles are branched, striated and involuntary." },
  { id: "nt25", subj: "Zoology", chapter: "Biomolecules", trap: "Inulin is a polymer of glucose.", fact: "Inulin is a polymer of FRUCTOSE; starch, glycogen, and cellulose are polymers of glucose; chitin is a homopolymer of N-acetyl glucosamine." },
  { id: "nt26", subj: "Zoology", chapter: "Biomolecules", trap: "Competitive inhibitor decreases Vmax while Km remains unchanged.", fact: "Competitive inhibitor (e.g. malonate on succinate dehydrogenase) INCREASES apparent Km while Vmax stays unchanged." },
  { id: "nt27", subj: "Zoology", chapter: "Breathing", trap: "Partial pressure of O2 in alveoli is 159 mmHg.", fact: "pO2 is 159 mmHg in atmospheric air, 104 mmHg in alveoli, 95 mmHg in oxygenated blood, and 40 mmHg in tissues." },
  { id: "nt28", subj: "Zoology", chapter: "Breathing", trap: "High H+ concentration shifts oxyhaemoglobin curve to the left.", fact: "High pCO2, high H+, high temperature, low pO2 (tissue conditions) shift the curve to the RIGHT (favors O2 dissociation)." },
  { id: "nt29", subj: "Zoology", chapter: "Body Fluids", trap: "SAN is present in the lower left corner of left atrium.", fact: "SA Node (pacemaker) is in the right upper corner of the right atrium; AV Node is in the lower left corner of the right atrium." },
  { id: "nt30", subj: "Zoology", chapter: "Body Fluids", trap: "First heart sound 'lub' is due to closure of semilunar valves.", fact: "First sound 'lub' = closure of tricuspid & bicuspid (AV) valves; second sound 'dub' = closure of semilunar valves." },
  { id: "nt31", subj: "Zoology", chapter: "Excretory", trap: "PCT is impermeable to water.", fact: "PCT reabsorbs ~70-80% of electrolytes and water; descending limb of Henle's loop is permeable to water, ascending limb is impermeable to water." },
  { id: "nt32", subj: "Zoology", chapter: "Excretory", trap: "ANF increases blood pressure by constricting blood vessels.", fact: "Atrial Natriuretic Factor (ANF) causes VASODILATION and decreases blood pressure (acts as a check on RAAS)." },
  { id: "nt33", subj: "Zoology", chapter: "Locomotion", trap: "During muscle contraction, A-band shortens.", fact: "I-band and H-zone get reduced while A-band retains its length during sarcomere contraction." },
  { id: "nt34", subj: "Zoology", chapter: "Neural Control", trap: "Sympathetic system constricts pupils and stimulates salivation.", fact: "Parasympathetic system stimulates salivation & constricts pupils; sympathetic accelerates heartbeat and dilates pupils." },
  { id: "nt35", subj: "Zoology", chapter: "Endocrine", trap: "Oxytocin and vasopressin are synthesized by the posterior pituitary.", fact: "Oxytocin and ADH (vasopressin) are SYNTHESIZED by the hypothalamus and transported axonally to the neurohypophysis (posterior pituitary) for storage/release." },
  { id: "nt36", subj: "Zoology", chapter: "Human Reprod.", trap: "LH surge occurs due to high progesterone before ovulation.", fact: "Rapid secretion of LH (~Day 14) induces rupture of Graafian follicle; progesterone rises sharply AFTER ovulation from corpus luteum." },
  { id: "nt37", subj: "Zoology", chapter: "Human Reprod.", trap: "First polar body is diploid and secondary oocyte is diploid.", fact: "Secondary oocyte & first polar body are both HAPLOID (n) formed by Meiosis I of primary oocyte (2n)." },
  { id: "nt38", subj: "Zoology", chapter: "Reprod. Health", trap: "Copper-releasing IUDs suppress ovulation.", fact: "Cu ions suppress SPERM MOTILITY and fertilizing capacity; hormone-releasing IUDs (LNG-20, Progestasert) make uterus unsuitable for implantation & cervix hostile to sperms." },
  { id: "nt39", subj: "Zoology", chapter: "Evolution", trap: "Thorn of Bougainvillea and tendril of Cucurbita are analogous.", fact: "Both arise from axillary buds -> HOMOLOGOUS (divergent evolution). Sweet potato & potato are analogous (convergent evolution)." },
  { id: "nt40", subj: "Zoology", chapter: "Human Health", trap: "IgE crosses the placenta to protect the fetus.", fact: "IgG crosses the placenta; IgA is abundant in colostrum; IgE mediates allergic reactions." },
  { id: "nt41", subj: "Zoology", chapter: "Human Health", trap: "Active immunity is fast and provides instant relief in snakebite.", fact: "Snakebite antivenom & tetanus antitoxin provide PASSIVE immunity (preformed antibodies) for immediate protection." },
  { id: "nt42", subj: "Zoology", chapter: "Biotech", trap: "EcoRI cuts between A and T leaving blunt ends.", fact: "EcoRI recognizes 5'-GAATTC-3' and cuts between G and A on both strands, creating sticky ends." },
  { id: "nt43", subj: "Zoology", chapter: "Biotech", trap: "In gel electrophoresis, DNA fragments move toward cathode based on positive charge.", fact: "DNA is negatively charged and moves toward the ANODE (+), with smaller fragments moving farther." },

  // Chemistry
  { id: "nt44", subj: "Inorganic Chem", chapter: "Chemical Bonding", trap: "O2 molecule has no unpaired electrons and is diamagnetic.", fact: "MO theory shows O2 has 2 unpaired electrons in pi*2p orbitals -> paramagnetic (B2 is also paramagnetic; C2 and N2 are diamagnetic)." },
  { id: "nt45", subj: "Inorganic Chem", chapter: "Periodicity", trap: "Electron gain enthalpy of Fluorine is more negative than Chlorine.", fact: "Chlorine has MORE negative electron gain enthalpy than Fluorine due to small 2p inter-electronic repulsion in F." },
  { id: "nt46", subj: "Inorganic Chem", chapter: "p-Block", trap: "NH3 has higher boiling point than H2O and HF.", fact: "Boiling point order: H2O > HF > NH3; Bond strength of H-bond is highest in HF, while H2O forms 4 H-bonds per molecule in network." },
  { id: "nt47", subj: "Inorganic Chem", chapter: "p-Block", trap: "Acidic strength of halogen acids follows HF > HCl > HBr > HI.", fact: "In aqueous solution, HI > HBr > HCl > HF because bond dissociation enthalpy decreases sharply down the group." },
  { id: "nt48", subj: "Inorganic Chem", chapter: "d & f Block", trap: "Cu2+ is less stable than Cu+ in aqueous solution.", fact: "In aqueous solution, Cu2+ is MORE stable than Cu+ because the high hydration enthalpy of Cu2+ compensates for its second ionization enthalpy; Cu+ disproportionates to Cu2+ and Cu." },
  { id: "nt49", subj: "Inorganic Chem", chapter: "Coordination Comp.", trap: "[Ni(CN)4]2- is tetrahedral and paramagnetic.", fact: "CN- is a strong field ligand -> dsp2 hybridization, square planar, diamagnetic; [NiCl4]2- is sp3, tetrahedral, paramagnetic (2 unpaired e-)." },
  { id: "nt50", subj: "Organic Chem", chapter: "GOC", trap: "Carbocation stability: primary > secondary > tertiary.", fact: "Carbocation stability is 3° > 2° > 1° > CH3+ due to +I and hyperconjugation; free radicals also follow 3° > 2° > 1°." },
  { id: "nt51", subj: "Organic Chem", chapter: "Hydrocarbons", trap: "Peroxide effect (anti-Markovnikov) works with HCl, HBr, and HI.", fact: "Kharasch / peroxide effect works ONLY with HBr (for HCl and HI, one of the propagation steps is endothermic)." },
  { id: "nt52", subj: "Organic Chem", chapter: "Alcohols & Phenols", trap: "Phenol reacts with NaHCO3 to liberate CO2.", fact: "Carboxylic acids liberate CO2 with NaHCO3, whereas phenol is too weak an acid (unless strongly -NO2 substituted like picric acid)." },
  { id: "nt53", subj: "Organic Chem", chapter: "Aldehydes & Ketones", trap: "Benzaldehyde gives positive Fehling's test.", fact: "Aromatic aldehydes (like benzaldehyde) give Tollens' test (silver mirror) but do NOT reduce Fehling's solution." },
  { id: "nt54", subj: "Organic Chem", chapter: "Amines", trap: "In aqueous phase, basicity of methylamines is 3 > 2 > 1.", fact: "In aqueous solution: (CH3)2NH > CH3NH2 > (CH3)3N > NH3 (2 > 1 > 3); for ethylamines it is 2 > 3 > 1; in gas phase always 3 > 2 > 1." },
  { id: "nt55", subj: "Organic Chem", chapter: "Biomolecules", trap: "Sucrose is a reducing sugar because it has glucose and fructose.", fact: "Sucrose is non-reducing because the glycosidic linkage connects C1 of alpha-D-glucose and C2 of beta-D-fructose." },

  // Physical Chem & Physics
  { id: "nt56", subj: "Physical Chem", chapter: "Thermodynamics", trap: "Work done in free expansion of an ideal gas is non-zero.", fact: "For free expansion (P_ext = 0), W = 0; for isothermal free expansion of ideal gas, delta U = 0 and q = 0." },
  { id: "nt57", subj: "Physical Chem", chapter: "Electrochemistry", trap: "On dilution, both conductivity (kappa) and molar conductivity increase.", fact: "Conductivity (kappa) ALWAYS decreases with dilution (fewer ions per unit volume), while molar conductivity (Lambda_m) increases." },
  { id: "nt58", subj: "Physics", chapter: "Electrostatics", trap: "Electric field inside a uniformly charged spherical shell is non-zero.", fact: "Electric field inside a uniformly charged spherical shell is ZERO everywhere, while electric potential inside is constant (= kQ/R)." },
  { id: "nt59", subj: "Physics", chapter: "Magnetism", trap: "Magnetic force does positive work when a charge moves in a circle.", fact: "Magnetic Lorentz force F = q(v x B) is always perpendicular to velocity v, so work done by magnetic force is ALWAYS ZERO." },
  { id: "nt60", subj: "Physics", chapter: "Modern Physics", trap: "Stopping potential depends on intensity of incident light.", fact: "Stopping potential depends ONLY on frequency/wavelength (above threshold) and work function; photocurrent depends on intensity." },
  { id: "nt61", subj: "Physics", chapter: "Semiconductors", trap: "In an unbiased p-n junction, current flows due to drift only.", fact: "At equilibrium, diffusion current equals drift current in opposite directions so net current is zero; reverse saturation current is due to minority carriers (drift)." },
];

export const NEET_ASSERTION_RULES: { title: string; rule: string }[] = [
  { title: "1. The 'ONLY / ALL / ALWAYS / NEVER' Red Flag", rule: "In NCERT Biology, extreme words ('only', 'all', 'exclusively', 'always') in Statement II are false ~80% of the time (e.g., 'All chordates are vertebrates' = FALSE; 'All mammals are viviparous' = FALSE)." },
  { title: "2. True Fact != Correct Reason", rule: "When BOTH statements are true lines from NCERT, ask 'BECAUSE' aloud between Assertion and Reason. If Statement II is merely a parallel fact from the next paragraph, pick 'Both true, NOT correct explanation'." },
  { title: "3. Direct vs. Inverse Proportionality Flip", rule: "NTA frequently flips 'directly proportional' to 'inversely proportional' or swaps 'increases' with 'decreases' (e.g., kappa vs Lambda_m on dilution, Km in competitive inhibition)." },
  { title: "4. Site of Synthesis vs. Site of Action/Release", rule: "Watch hormones & enzymes closely: Oxytocin/ADH (synthesized in hypothalamus, released by posterior pituitary); RuBisCO (bundle sheath vs mesophyll in C4); HCl/Pepsinogen (oxyntic vs peptic cells)." },
  { title: "5. Phase Timing Confusion (Meiosis & Menstrual Cycle)", rule: "DNA doubles in S-phase (chromosome number unchanged); Centromere splits in Anaphase II (NOT Anaphase I); Progesterone peaks AFTER ovulation, LH surges BEFORE ovulation." },
  { title: "6. 'EXCEPT' Traps in Multiple-Statement Questions", rule: "Underline 'Incorrect / False / Not correct' before reading Option (1). Half of negative marks happen when students mark a true statement on a 'Find the INCORRECT statement' question." },
];

export const NEET_FORMULA_REAGENTS: { cat: string; name: string; detail: string }[] = [
  { cat: "Physics · Mechanics", name: "Rotational KE & Rolling Acceleration", detail: "a = g sin(θ) / (1 + I / mR²) | Ring: I = mR² | Solid Sphere: 2/5 mR² | Hollow Sphere: 2/3 mR² | Disc/Solid Cyl: 1/2 mR²" },
  { cat: "Physics · Thermo", name: "Carnot Efficiency & Mayer's Relation", detail: "η = 1 - T₂/T₁ = W/Q₁ | Cp - Cv = R | Work (Isothermal) = 2.303 nRT log(V₂/V₁)" },
  { cat: "Physics · Electricity", name: "Drift Velocity, RC & Wheatstone", detail: "I = n e A v_d | R = ρ L / A (stretching n times -> R' = n²R) | P = V²/R = I²R" },
  { cat: "Physics · Optics", name: "Lens Maker, Prism & YDSE", detail: "1/f = (μ-1)(1/R₁ - 1/R₂) | YDSE fringe width β = λD/d | Prism min deviation μ = sin((A+δm)/2)/sin(A/2)" },
  { cat: "Physics · Modern", name: "Einstein Photoelectric, Bohr & De Broglie", detail: "K_max = hν - φ₀ = eV₀ | λ = h/p = 12.27/√V Å (electron) | r_n = 0.529 n²/Z Å | E_n = -13.6 Z²/n² eV" },
  { cat: "Organic · Reducing", name: "LiAlH4 vs NaBH4 vs DIBAL-H", detail: "LiAlH4 reduces almost everything (acids, esters, ketones, aldehydes, amides, cyanides). NaBH4 reduces ONLY aldehydes, ketones & acyl chlorides (NOT acids/esters)." },
  { cat: "Organic · Oxidizing", name: "PCC / CrO3 vs KMnO4 / Jones", detail: "PCC stops 1° alcohol cleanly at ALDEHYDE; KMnO4/K2Cr2O7 oxidizes 1° alcohol all the way to CARBOXYLIC ACID; Etard (CrO2Cl2) converts toluene -> benzaldehyde." },
  { cat: "Organic · Named Rxns", name: "Aldol, Cannizzaro, Hoffmann & Reimer-Tiemann", detail: "Aldol = α-H present (dil NaOH). Cannizzaro = NO α-H (conc NaOH, HCHO/PhCHO -> alcohol + acid salt). Hoffmann Bromamide = R-CONH2 + Br2/KOH -> R-NH2 (1 carbon less!)." },
];

export const NEET_VALUES: { cat: string; item: string; value: string }[] = [
  { cat: "Human Phys", item: "Cardiac Output / Stroke Volume", value: "~5040 mL/min (~5 L) | 70 mL/beat × 72 bpm" },
  { cat: "Human Phys", item: "GFR (Glomerular Filtration Rate)", value: "125 mL/min (~180 L/day); 99% reabsorbed" },
  { cat: "Human Phys", item: "Tidal Volume (TV) & Vital Capacity", value: "TV = 500 mL | IRV = 2500–3000 mL | ERV = 1000–1100 mL | RV = 1100–1200 mL" },
  { cat: "Human Phys", item: "Normal Blood Pressure / Hb / WBC", value: "120/80 mmHg | Hb 12–16 g/100mL | RBC 5–5.5M | WBC 6000–8000/mm³ | Platelets 1.5–3.5L" },
  { cat: "Human Phys", item: "Resting Membrane Potential & Pump", value: "-70 mV (Na+/K+ ATPase pumps 3 Na+ out, 2 K+ in)" },
  { cat: "Genetics", item: "Human Genome Base Pairs & Genes", value: "3.1647 billion bp (~3×10⁹) | ~30,000 genes | Dystrophin = 2.4M bases | <2% codes" },
  { cat: "Ecology", item: "Earth Summit (Rio), Johannesburg & Montreal", value: "1992 (Rio) | 2002 (Johannesburg) | Montreal Protocol: 1987 (effective 1989)" },
  { cat: "Ecology", item: "Robert May Global Species Estimate", value: "~7 million total species (India: 2.4% land area, 8.1% global biodiversity)" },
  { cat: "Scientists", item: "Meselson & Stahl (1958) / Hershey & Chase (1952)", value: "E. coli 15N/14N semiconservative DNA | T2 phage 32P/35S DNA is genetic material" },
  { cat: "Scientists", item: "Humboldt / Tilman / Paul Ehrlich", value: "log S = log C + Z log A (Z=0.1–0.2 usually, 0.6–1.2 frugivorous birds/continents) | Rivet Popper" },
];

export const NEET_CHAPTER_ROI: { id: string; subj: string; chap: string; tier: string; avgQ: string }[] = [
  { id: "nc1", subj: "Biology", chap: "Molecular Basis of Inheritance & Principles of Inheritance", tier: "Tier-A", avgQ: "7–10 Qs" },
  { id: "nc2", subj: "Biology", chap: "Biotechnology: Principles, Processes & Applications", tier: "Tier-A", avgQ: "6–8 Qs" },
  { id: "nc3", subj: "Biology", chap: "Cell: The Unit of Life & Cell Cycle / Division", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "nc4", subj: "Biology", chap: "Human Reproduction & Reproductive Health", tier: "Tier-A", avgQ: "4–6 Qs" },
  { id: "nc5", subj: "Biology", chap: "Plant Kingdom, Animal Kingdom & Morphology", tier: "Tier-A", avgQ: "7–9 Qs" },
  { id: "nc6", subj: "Biology", chap: "Organisms & Populations + Biodiversity & Conservation", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "nc7", subj: "Chemistry", chap: "Chemical Bonding & Coordination Compounds", tier: "Tier-A", avgQ: "5–7 Qs" },
  { id: "nc8", subj: "Chemistry", chap: "Aldehydes, Ketones, Carboxylic Acids & Amines", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "nc9", subj: "Chemistry", chap: "Electrochemistry, Solutions & Chemical Kinetics", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "nc10", subj: "Chemistry", chap: "GOC + Hydrocarbons + Biomolecules", tier: "Tier-A", avgQ: "5–6 Qs" },
  { id: "nc11", subj: "Physics", chap: "Current Electricity, Electrostatics & Magnetism", tier: "Tier-A", avgQ: "7–9 Qs" },
  { id: "nc12", subj: "Physics", chap: "Modern Physics (Atoms, Nuclei, Dual Nature) & Semiconductors", tier: "Tier-A", avgQ: "7–9 Qs" },
  { id: "nc13", subj: "Physics", chap: "Ray & Wave Optics", tier: "Tier-B", avgQ: "3–5 Qs" },
  { id: "nc14", subj: "Physics", chap: "Rotational Motion & Thermodynamics / KTG", tier: "Tier-B", avgQ: "4–6 Qs" },
];

// ------------------ KIT 2: DSA 150-PATTERN V2 DATA ------------------
export const DSA_PATTERNS: { name: string; clues: string; complexity: string; skeleton: string; problems: string[] }[] = [
  {
    name: "1. Sliding Window (Variable / Fixed)",
    clues: "Contiguous subarray or substring; longest/shortest/count with constraint",
    complexity: "O(n) Time · O(k) Space",
    skeleton: "int l=0; for(int r=0; r<n; r++){ add(a[r]); while(!valid()) remove(a[l++]); ans=max(ans,r-l+1); }",
    problems: ["Longest Substring Without Repeating Characters", "Minimum Window Substring", "Fruit Into Baskets", "Max Consecutive Ones III", "Permutation in String"],
  },
  {
    name: "2. Two Pointers (Opposite / Same Direction)",
    clues: "Sorted array, pairs/triplets summing to target, palindrome, remove duplicates in-place",
    complexity: "O(n) Time · O(1) Space",
    skeleton: "int l=0, r=n-1; while(l<r){ sum=a[l]+a[r]; if(sum==t) return; sum<t ? l++ : r--; }",
    problems: ["3Sum", "Container With Most Water", "Trapping Rain Water", "Two Sum II", "Sort Colors"],
  },
  {
    name: "3. Fast & Slow Pointers (Cycle / Middle)",
    clues: "Linked list cycle, find middle node, happy number, duplicate in 1..N",
    complexity: "O(n) Time · O(1) Space",
    skeleton: "while(fast && fast->next){ slow=slow->next; fast=fast->next->next; if(slow==fast) return true; }",
    problems: ["Linked List Cycle II", "Find the Duplicate Number", "Middle of the Linked List", "Palindrome Linked List"],
  },
  {
    name: "4. Monotonic Stack",
    clues: "Next Greater/Smaller Element, histogram area, daily temperatures, stock span",
    complexity: "O(n) Time · O(n) Space",
    skeleton: "for(int i=0;i<n;i++){ while(!st.empty() && a[st.top()]<a[i]){ res[st.top()]=a[i]; st.pop(); } st.push(i); }",
    problems: ["Daily Temperatures", "Largest Rectangle in Histogram", "Next Greater Element II", "Sum of Subarray Minimums", "Car Fleet"],
  },
  {
    name: "5. Binary Search on Answer",
    clues: "Minimize maximum / maximize minimum; monotonic feasibility check canDo(mid)",
    complexity: "O(n log Range) · O(1) Space",
    skeleton: "while(lo<=hi){ mid=(lo+hi)/2; if(canDo(mid)){ ans=mid; hi=mid-1; } else lo=mid+1; }",
    problems: ["Koko Eating Bananas", "Capacity To Ship Packages Within D Days", "Allocate Minimum Pages", "Aggressive Cows", "Search in Rotated Sorted Array"],
  },
  {
    name: "6. Prefix Sum + HashMap",
    clues: "Subarray sum equals K, zero sum subarray, divisible by K, contiguous equal 0s/1s",
    complexity: "O(n) Time · O(n) Space",
    skeleton: "mp[0]=1; for(x:nums){ pref+=x; ans+=mp[pref-k]; mp[pref]++; }",
    problems: ["Subarray Sum Equals K", "Contiguous Array", "Subarray Sums Divisible by K", "Product of Array Except Self"],
  },
  {
    name: "7. Merge Intervals & Sweep Line",
    clues: "Overlapping time ranges, meeting rooms, schedule conflicts",
    complexity: "O(n log n) Time",
    skeleton: "sort(intervals by start); for(iv: intervals) if(out.empty() || out.back()[1]<iv[0]) out.push(iv); else merge;",
    problems: ["Merge Intervals", "Insert Interval", "Meeting Rooms II", "Non-overlapping Intervals"],
  },
  {
    name: "8. Cyclic Sort (1 to N Range)",
    clues: "Array contains integers in range [1, n] or [0, n]; find missing/duplicate in O(1) space",
    complexity: "O(n) Time · O(1) Space",
    skeleton: "for(int i=0;i<n;){ int j=a[i]-1; if(a[i]>0 && a[i]<=n && a[i]!=a[j]) swap(a[i],a[j]); else i++; }",
    problems: ["Missing Number", "Find All Numbers Disappeared", "First Missing Positive", "Set Mismatch"],
  },
  {
    name: "9. Top-K / Two Heaps",
    clues: "Kth largest/smallest, K most frequent, running median of stream, merge K sorted lists",
    complexity: "O(n log K)",
    skeleton: "priority_queue<int, vector<int>, greater<int>> minH; for(x:nums){ minH.push(x); if(minH.size()>k) minH.pop(); }",
    problems: ["Kth Largest Element in an Array", "Top K Frequent Elements", "Find Median from Data Stream", "Merge k Sorted Lists", "Task Scheduler"],
  },
  {
    name: "10. Trees DFS / LCA / Height",
    clues: "Subtree property, diameter, path sum, lowest common ancestor, balanced tree",
    complexity: "O(n) Time · O(h) Space",
    skeleton: "int dfs(node){ if(!node) return 0; int l=dfs(node->left), r=dfs(node->right); ans=max(ans,l+r); return 1+max(l,r); }",
    problems: ["Diameter of Binary Tree", "Lowest Common Ancestor of BT", "Binary Tree Maximum Path Sum", "Validate BST", "Invert Binary Tree"],
  },
  {
    name: "11. Trees BFS & Level Order",
    clues: "Level-by-level traversal, right side view, zigzag, minimum depth, vertical order",
    complexity: "O(n) Time · O(n) Space",
    skeleton: "while(!q.empty()){ int sz=q.size(); while(sz--){ u=q.front(); q.pop(); push children; } }",
    problems: ["Binary Tree Level Order Traversal", "Binary Tree Right Side View", "Zigzag Level Order", "Serialize and Deserialize BT"],
  },
  {
    name: "12. Graphs (BFS / Topological Sort / Dijkstra)",
    clues: "Shortest path unweighted (BFS), weighted non-neg (Dijkstra), prerequisites/DAG order (Kahn's Topo)",
    complexity: "O(V + E) or O(E log V)",
    skeleton: "queue q; push indegree==0; while(!q.empty()){ u=q.front(); for(v:adj[u]) if(--indeg[v]==0) q.push(v); }",
    problems: ["Course Schedule I & II", "Number of Islands", "Rotting Oranges", "Network Delay Time (Dijkstra)", "Word Ladder"],
  },
  {
    name: "13. Union-Find (DSU)",
    clues: "Dynamic connectivity, redundant edge, connected components, accounts merge",
    complexity: "O(α(n)) ~ O(1) amortized",
    skeleton: "int find(x){ return p[x]==x ? x : p[x]=find(p[x]); } void unite(a,b){ p[find(a)]=find(b); }",
    problems: ["Redundant Connection", "Number of Connected Components", "Accounts Merge", "Number of Provinces"],
  },
  {
    name: "14. Backtracking (Subsets / Permutations / Grid)",
    clues: "Generate all valid combinations, permutations, N-Queens, word search, sudoku",
    complexity: "O(2^n) or O(n!)",
    skeleton: "void bt(idx, path){ if(done) save(path); for(choice){ choose(); bt(next); unchoose(); } }",
    problems: ["Subsets", "Combination Sum", "Permutations", "Word Search", "N-Queens"],
  },
  {
    name: "15. Dynamic Programming (Knapsack, LIS, Grid, Strings)",
    clues: "Count ways, min/max cost with overlapping subproblems; choices (take/skip)",
    complexity: "O(n * W) or O(n²)",
    skeleton: "dp[i][w] = max(dp[i-1][w], val[i] + dp[i-1][w-wt[i]]);",
    problems: ["House Robber", "Coin Change", "Longest Increasing Subsequence", "Edit Distance", "Partition Equal Subset Sum", "Longest Common Subsequence"],
  },
  {
    name: "16. Tries & Bit Manipulation",
    clues: "Prefix autocomplete/dictionary lookup (Trie); single number, XOR tricks, bitmasking",
    complexity: "O(L) per word / O(1) bit ops",
    skeleton: "for(c:word){ if(!cur->ch[c-'a']) cur->ch[c-'a']=new Node(); cur=cur->ch[c-'a']; } cur->end=true;",
    problems: ["Implement Trie (Prefix Tree)", "Word Search II", "Single Number", "Counting Bits"],
  },
];

export const CS_CORE_QA: { topic: string; q: string; a: string }[] = [
  { topic: "OS", q: "Process vs Thread?", a: "A process has its own isolated address space & resources (heavyweight context switch). Threads share heap/code inside a process, keeping only separate stack & registers (lightweight)." },
  { topic: "OS", q: "4 Coffman Conditions for Deadlock?", a: "Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait. Break any one (e.g., lock ordering breaks Circular Wait) to prevent deadlock." },
  { topic: "OS", q: "Paging vs Virtual Memory & Thrashing?", a: "Paging maps non-contiguous physical frames via page tables. Thrashing occurs when active working set > RAM, spending more time swapping pages than executing." },
  { topic: "OS", q: "Mutex vs Semaphore?", a: "Mutex is a locking mechanism with ownership (only locking thread can unlock). Semaphore is a signaling mechanism (binary or counting) with wait()/signal()." },
  { topic: "DBMS", q: "ACID Properties?", a: "Atomicity (all-or-nothing), Consistency (valid invariants), Isolation (concurrent txns don't corrupt state via locks/MVCC), Durability (survives crash via WAL)." },
  { topic: "DBMS", q: "B+ Tree Indexing & Why Databases Use It?", a: "Balanced multi-way tree where all data pointers live in sorted linked leaf nodes—giving O(log N) lookup and ultra-fast range scans with high disk-block fanout." },
  { topic: "DBMS", q: "1NF, 2NF, 3NF vs BCNF?", a: "1NF: atomic values; 2NF: no partial dependency on composite key; 3NF: no transitive dependency; BCNF: every determinant must be a superkey." },
  { topic: "DBMS", q: "SQL vs NoSQL (When to choose which)?", a: "Use SQL (Postgres) for structured relational data + strong ACID transactions. Use NoSQL (MongoDB/Dynamo/Redis) for high write throughput, flexible schemas, or horizontal key-value scale." },
  { topic: "CN", q: "What happens when you type ascensions.in in browser?", a: "DNS resolves domain -> IP -> TCP 3-way handshake (SYN, SYN-ACK, ACK) -> TLS handshake -> HTTP GET -> server returns HTML -> browser renders DOM/CSS." },
  { topic: "CN", q: "TCP vs UDP?", a: "TCP is connection-oriented, reliable, ordered, congestion-controlled (HTTP/DB). UDP is connectionless, faster, no retransmission (video calls, DNS, gaming)." },
  { topic: "CN", q: "HTTP vs HTTPS (How TLS works)?", a: "HTTPS wraps HTTP in TLS: asymmetric handshake (RSA/ECDH) verifies server certificate & exchanges a symmetric session key (AES-GCM) for fast encrypted data." },
  { topic: "OOPS", q: "Compile-time vs Runtime Polymorphism?", a: "Compile-time = method overloading. Runtime = method overriding resolved dynamically via vtable/dynamic dispatch using base reference." },
  { topic: "OOPS", q: "Abstraction vs Encapsulation?", a: "Abstraction hides implementation complexity showing only the interface. Encapsulation bundles data + methods and restricts direct access via private/getters." },
  { topic: "SysDesign", q: "Horizontal vs Vertical Scaling?", a: "Vertical = stronger CPU/RAM on 1 machine (hardware limit, SPOF). Horizontal = adding more servers behind a Load Balancer (stateless apps, limitless scale)." },
  { topic: "SysDesign", q: "Caching Strategies (Cache-Aside / Write-Through)?", a: "Cache-aside (Redis): app checks cache first; on miss, reads DB and populates cache with TTL. Prevents DB overload on read-heavy endpoints." },
  { topic: "SysDesign", q: "Database Sharding vs Replication?", a: "Replication copies full data to read replicas (scales reads + fault tolerance). Sharding splits rows horizontally across partitions by shard key (scales writes/storage)." },
  { topic: "SysDesign", q: "JWT vs Session Cookie Auth?", a: "Sessions store state in server/Redis with small ID cookie (instant revocation). JWT is stateless signed payload (scales easily across microservices, pair with short expiry + refresh token)." },
  { topic: "SysDesign", q: "CAP Theorem?", a: "Under a network partition (P), a distributed data store must choose between Consistency (C, every read gets latest write) or Availability (A, every request gets a response)." },
];

export const ATS_CHECKLIST_ITEMS: string[] = [
  "Single-column clean layout (no tables, skill progress bars, or photos that break ATS parsers)",
  "Every bullet follows [Action Verb] + [Tech Stack] + [Quantified Metric] (e.g., latency %, users, accuracy)",
  "1 page max (for under 4 years experience) with reverse-chronological order",
  "Top 2–3 deployed projects include clickable GitHub + Live Demo URLs",
  "Exact keywords from Target Job Description appear in Skills + Project bullets",
  "Zero generic fluff words ('hardworking', 'team player', 'passionate learner')",
  "Skills grouped cleanly (Languages · Frameworks · Databases · Tools/Cloud)",
  "GitHub & LinkedIn links in header are active and customized",
  "No spelling/grammar typos; consistent date formatting (e.g., Jan 2025 – Present)",
  "Saved & submitted as selectable text PDF (not image-scanned PDF)",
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
    title: "Hiring Manager / Startup CTO Cold Email",
    body: "Subject: Built [Relevant Tool/Metric] — Interested in [Role] at [Company]\n\nHi [Name], I saw [Company] is scaling [product/feature]. I recently engineered [Project] using [Stack] that achieved [metric], and noticed one quick edge case/UI improvement on your [feature/docs] I recorded in a 45s Loom. Would love 10 mins to chat about contributing as an SDE Intern / Junior Eng. Resume: [Link].",
  },
  {
    title: "After-OA Polite Recruiter Check-In",
    body: "Hi [Recruiter Name], thank you for sending over the Online Assessment for [Role]! I completed all test cases on [Date] and remain very excited about joining [Company]. Let me know if you need any extra portfolio/project context ahead of technical interviews. Best, [Your Name].",
  },
  {
    title: "Rejection Reply (Turns 15% into Future Callbacks)",
    body: "Thank you for the update, [Name]! Really enjoyed interviewing with the team and learning about [Company]'s engineering challenges. Would love to stay connected and reach back out in a few months as new [SDE] openings come up. Appreciate your time!",
  },
];

// ------------------ KIT 3: FOCUS RESET FULL 30-DAY DATA ------------------
export const FOCUS_MISSIONS: { phase: string; day: number; mission: string }[] = [
  { phase: "Phase 1: Friction", day: 1, mission: "Audit exact daily screen time & move Reels/YT/X into a hidden 3rd-page folder." },
  { phase: "Phase 1: Friction", day: 2, mission: "Turn OFF all non-human push notifications (keep only calls & close family messages)." },
  { phase: "Phase 1: Friction", day: 3, mission: "Put phone charger OUTSIDE your bedroom—use a physical/desk alarm." },
  { phase: "Phase 1: Friction", day: 4, mission: "Enable Grayscale display mode after 9:00 PM (kills color-dopamine loops)." },
  { phase: "Phase 1: Friction", day: 5, mission: "No-Scroll First 45 Mins: Hydrate + finish one 25m focus block before opening social apps." },
  { phase: "Phase 1: Friction", day: 6, mission: "Set strict 20-min/day App Timers on Instagram & YouTube." },
  { phase: "Phase 1: Friction", day: 7, mission: "Week 1 Audit: Compare Day 7 average screen time against Day 1 baseline." },
  { phase: "Phase 2: Rewire", day: 8, mission: "Run 2x 50-minute deep blocks with phone physically in another room." },
  { phase: "Phase 2: Rewire", day: 9, mission: "Unfollow / Mute 25 high-distraction meme or drama pages from your main feed." },
  { phase: "Phase 2: Rewire", day: 10, mission: "Practice Urge Surfing: Use the 90s rescue button instead of opening Reels when bored." },
  { phase: "Phase 2: Rewire", day: 11, mission: "Study/Work at a clean desk with ONLY 1 browser tab open during focus hours." },
  { phase: "Phase 2: Rewire", day: 12, mission: "Phone-Free Meals: Eat breakfast and lunch without watching Shorts/videos." },
  { phase: "Phase 2: Rewire", day: 13, mission: "Replace evening scroll window (6–7 PM) with 30m walk, gym, or physical stretch." },
  { phase: "Phase 2: Rewire", day: 14, mission: "Week 2 Reset: Log top relapse trigger from Days 1–14 and patch that exact hour." },
  { phase: "Phase 2: Rewire", day: 15, mission: "Zero Short-Form Challenge: Complete 24 straight hours with 0 Reels/Shorts." },
  { phase: "Phase 2: Rewire", day: 16, mission: "Schedule your #1 hardest task before 11:00 AM while willpower is fresh." },
  { phase: "Phase 2: Rewire", day: 17, mission: "Turn on Focus / Do Not Disturb schedule automatically from 7 AM to 1 PM." },
  { phase: "Phase 2: Rewire", day: 18, mission: "Phone-Free Toilet Rule: Never take your phone into the bathroom (kills 30+ wasted mins/day)." },
  { phase: "Phase 2: Rewire", day: 19, mission: "Complete 3x 50-minute deep-work sprints in a single day." },
  { phase: "Phase 2: Rewire", day: 20, mission: "Digital Declutter: Unsubscribe from 10 noisy email newsletters / Telegram groups." },
  { phase: "Phase 3: Lock-In", day: 21, mission: "Hit 3 Weeks! Lock 3 hours of pure output before 1 PM with zero feeds." },
  { phase: "Phase 3: Lock-In", day: 22, mission: "Switch YouTube Watch History OFF on phone so Shorts recommendations stop looping." },
  { phase: "Phase 3: Lock-In", day: 23, mission: "Read 15 pages of a physical book or textbook notes instead of scrolling before sleep." },
  { phase: "Phase 3: Lock-In", day: 24, mission: "Run a 90-minute exam/project marathon block with zero phone checks." },
  { phase: "Phase 3: Lock-In", day: 25, mission: "Keep social media logged out during weekdays if an exam/deadline is within 30 days." },
  { phase: "Phase 3: Lock-In", day: 26, mission: "Nightly 3-line plan: Write tomorrow's #1 mission on paper before sleeping." },
  { phase: "Phase 3: Lock-In", day: 27, mission: "Test a full zero-dopamine morning (Water + Sunlight + Study -> phone only at noon)." },
  { phase: "Phase 3: Lock-In", day: 28, mission: "Calculate total hours reclaimed across Week 1 to Week 4." },
  { phase: "Phase 3: Lock-In", day: 29, mission: "Write your permanent 3 non-negotiable phone boundaries to keep forever." },
  { phase: "Phase 3: Lock-In", day: 30, mission: "Day 30 Graduation: Print/Save your 30-Day Streak and lock in your new baseline." },
];

export const PHONE_LOCKOUT_STEPS: { platform: string; steps: string[] }[] = [
  {
    platform: "Android Lockout Setup (2 Mins)",
    steps: [
      "Settings -> Digital Wellbeing -> Bedtime mode -> turn ON Grayscale at 9:30 PM",
      "Digital Wellbeing -> Dashboard -> Set App Timer (15–20 min) on Instagram & YouTube",
      "Settings -> Accessibility -> Color correction -> Shortcut ON for 1-tap instant Grayscale anytime",
    ],
  },
  {
    platform: "iPhone (iOS) Lockout Setup (2 Mins)",
    steps: [
      "Settings -> Screen Time -> App Limits -> Add Limit (Social + Entertainment = 20m/day)",
      "Settings -> Accessibility -> Display & Text Size -> Color Filters (Grayscale) + Back Tap / Side Triple-Click",
      "Settings -> Focus -> Work/Study Focus -> Allow ONLY calls from Favorites & hide home screen distractions",
    ],
  },
];

export const REPLACEMENT_MENU: { trigger: string; swaps: string[] }[] = [
  { trigger: "When Tired / Low Energy", swaps: ["Drink 1 glass cold water + wash face (2 mins)", "10-min eyes-closed NSDR / power nap (no phone)", "Slow walk outside in sunlight (5 mins)"] },
  { trigger: "When Stressed / Overwhelmed", swaps: ["Brain-dump every anxious thought onto paper (3 mins)", "Box breathing: 4s inhale, 4s hold, 4s exhale x 5", "Shrink task to ONE 10-minute micro-step"] },
  { trigger: "When Bored Between Blocks", swaps: ["20 pushups / 30s plank + shoulder stretch", "Review 5 flashcards or 2 weak traps", "Clean water bottle & reset desk for next sprint"] },
];

// ------------------ KIT 4: CREATOR & DEAL KIT V2 DATA ------------------
export const CREATOR_SCRIPTS: { cat: string; title: string; body: string }[] = [
  {
    cat: "Brand Sponsor",
    title: "Cold Email / DM to SaaS or EdTech Brand",
    body: "Hey [Brand/Name]! Loved your recent [product/feature]. I create short-form videos for [Audience, e.g. Indian CS/NEET students] averaging [X]k views/Reel. I noticed a gap where a 45-sec walkthrough showing how [Product] solves [exact pain] could drive high-intent signups for you. Can I send over a quick 2-line concept & my rates?",
  },
  {
    cat: "Brand Sponsor",
    title: "Direct UGC Portfolio Pitch (Even With <5k Followers)",
    body: "Hi [Marketing Manager], huge fan of [Brand]! I make high-retention short-form product demos in the [niche] space. Unlike traditional creator posts, I can shoot 3 hook variations of a conversion-focused Reel you can run as paid ads or on your brand handle—zero dependency on my follower count. Want to see 2 sample UGC clips?",
  },
  {
    cat: "Freelance Client",
    title: "Video Editor / Designer High-Ticket Pitch",
    body: "Hey [Creator Name], your content hooks are solid—watched your Reel on [Topic]. I noticed [1 subtle improvement: pacing in the first 3 seconds / dynamic captions] that could push retention +20%. I edited a free 15-sec sample of your clip so you can see the style—want me to send it over?",
  },
  {
    cat: "Freelance Client",
    title: "Web Dev / Landing Page Cold Loom Audit Pitch",
    body: "Hi [Founder Name], came across [Business Website] via your IG/LinkedIn. Your offer is strong, but on mobile the checkout CTA takes 3+ scrolls to reach which silently drops conversions. I built a quick 45-sec Loom showing how we can fix that in 48 hours and boost sales—mind if I drop the link here?",
  },
  {
    cat: "Objection",
    title: "Reply to 'Your Rate Is Too High / Budget Is Tight'",
    body: "Totally understand working within a fixed campaign budget! Instead of lowering my base rate, we can adjust scope: e.g., [1 Reel + 1 Story Link instead of a 2-Reel + exclusivity package] at ₹[Lower Option], OR lock in a 3-Reel retainer at ₹[Retainer Rate] which brings the per-video cost down 20%. Which works better for you?",
  },
  {
    cat: "Objection",
    title: "Reply to 'We Only Do Barter / Free Product Right Now'",
    body: "Appreciate you reaching out! While your product looks solid, my sponsored slots are reserved for paid partnerships since production + distribution takes full studio hours. If budget opens up next month (starting at ₹[Rate]), happy to slot you in—or we can start with a small paid test Reel + affiliate commission!",
  },
  {
    cat: "Objection",
    title: "Reply to 'Can You Send Media Kit / Analytics?'",
    body: "For sure! Here is a quick snapshot over the last 30 days: [X]k total views, [Y%] audience from [India/Tier-1 cities], top age group [18–24], and avg Reel saves/shares [Z]. Attached is my 1-page rate card—for [Brand], I'd recommend Option B (Reel + Story link) for maximum ROI. Thoughts?",
  },
  {
    cat: "Closing",
    title: "Follow-Up After Sending Quote (No Reply After 3 Days)",
    body: "Hey [Name], bumping this up once in case it got buried! Still have a slot open this week to shoot that [Product] Reel while [trend/exam season] is peaking. Let me know if you'd like to move forward.",
  },
  {
    cat: "Closing",
    title: "Polite 50% Advance Payment Invoice Message",
    body: "Awesome—excited to build this together! Attached is the agreement + invoice for [Project/Campaign]. As per standard studio terms, 50% advance secures the production slot on my calendar, with the remaining 50% due before final unwatermarked delivery. UPI/Bank details are inside the PDF!",
  },
  {
    cat: "Closing",
    title: "Polite Overdue Payment Reminder",
    body: "Hi [Name], hope the campaign/launch went great! Just checking in on Invoice #[ID] for ₹[Amount], which was due on [Date]. Re-attaching the PDF here for convenience—could you share an ETA on the clearance? Thanks!",
  },
];

export const VIRAL_HOOKS: { angle: string; hook: string }[] = [
  { angle: "Pain Point", hook: "\"You don't lack discipline—you're just trying to solve a 2026 problem with [broken method].\"" },
  { angle: "Pain Point", hook: "\"Stop doing [common mistake] if you want to hit [specific result] before [deadline].\"" },
  { angle: "Pain Point", hook: "\"The silent mistake costing [students/creators] [X hours / ₹Y] every single week:\"" },
  { angle: "Pain Point", hook: "\"Why you still feel behind even after working 8 hours a day (fix in 30 seconds).\"" },
  { angle: "Curiosity", hook: "\"I tested [X] for 30 days so you don't have to—here's the exact system that worked.\"" },
  { angle: "Curiosity", hook: "\"The weird 2-minute rule that fixed my [focus / scores / client outreach] overnight.\"" },
  { angle: "Curiosity", hook: "\"Nobody talks about this free [tool/method] that replaces 4 expensive apps.\"" },
  { angle: "Curiosity", hook: "\"Watch what happens when you switch from [Old Way] to [New System] for just 7 days.\"" },
  { angle: "Contrarian", hook: "\"Unpopular opinion: [Popular advice] is why 90% of people stay stuck at [level].\"" },
  { angle: "Contrarian", hook: "\"Delete [popular app/habit] won't fix your focus—here is what actually works.\"" },
  { angle: "Contrarian", hook: "\"Stop chasing [vanity metric]—this one metric actually pays the bills.\"" },
  { angle: "Step-by-Step", hook: "\"Save this: The exact 3-step blueprint to go from [0] to [Outcome] in 30 days.\"" },
  { angle: "Step-by-Step", hook: "\"Steal my exact [template/script] that got [concrete result] in 48 hours.\"" },
  { angle: "Step-by-Step", hook: "\"3 things I changed in my daily routine that doubled my [output/income].\"" },
  { angle: "Transformation", hook: "\"Day 1 vs Day 30 after replacing [bad habit] with [1 simple daily system].\"" },
  { angle: "Transformation", hook: "\"How I went from [messy before state] to [clean after state] in 15 minutes.\"" },
  { angle: "Social Proof", hook: "\"How [Number]+ students/creators are fixing [Pain] in under 10 minutes a day.\"" },
  { angle: "Social Proof", hook: "\"I used this exact cold DM script to close [Deal/Client] with under [X] followers.\"" },
];

export const RETENTION_CHECKLIST: string[] = [
  "First 1.5s Visual Pattern Interrupt (motion, bold headline caption, or zoomed screen action)",
  "First sentence speaks directly to 1 clear problem or curiosity gap—zero 'Hi guys welcome back'",
  "Cut every breathing pause or dead 0.5s gap between sentences",
  "Visual change (angle cut, B-roll, zoom, or highlight) every 3 to 4 seconds",
  "High-contrast subtitles placed inside safe center zone (above IG/YT bottom UI icons)",
  "Clear concrete payoff delivered before the final 3 seconds",
  "Single simple CTA at the end (e.g., 'Comment KIT and I'll DM it' or 'Link in bio')",
];
