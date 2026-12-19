import fs from "fs";
import path from "path";

export interface KitAssetItem {
  id: string;
  kit: "neet-kit" | "dsa-kit" | "focus-reset" | "creator-deal-kit";
  folder: "neet" | "dsa" | "focus" | "creator";
  file: string;
  title: string;
  category: string;
  caption: string;
  credit: string;
}

export const KIT_ASSETS_DIR = path.resolve(process.cwd(), "server", "kit-assets");

export const KIT_ASSETS: KitAssetItem[] = [
  // ==================== NEET 650+ (8 visuals) ====================
  {
    id: "neet-nephron",
    kit: "neet-kit",
    folder: "neet",
    file: "nephron.png",
    title: "1. Human Nephron — Filtration & Counter-Current Anatomy",
    category: "Zoology · Excretory",
    caption: "PCT: 70-80% electrolytes + 100% glucose/AA. Descending limb: H2O permeable ONLY. Ascending limb: NaCl permeable ONLY (impermeable to H2O). DCT/CD: ADH & Aldosterone regulate final concentration (~1200 mOsmol/L).",
    credit: "Source: Wikimedia Commons (CC BY 3.0) — Kidney_Nephron.png",
  },
  {
    id: "neet-heart",
    kit: "neet-kit",
    folder: "neet",
    file: "heart.png",
    title: "2. Human Heart — Chambers, Valves & Great Vessels",
    category: "Zoology · Circulation",
    caption: "Right side pumps deoxygenated blood to lungs (pulmonary artery). Left ventricle has the thickest muscular wall to pump oxygenated blood to the entire body via aorta. Tricuspid (right AV) & Bicuspid/Mitral (left AV).",
    credit: "Source: Wikimedia Commons (CC BY-SA 3.0) — Diagram_of_the_human_heart_(cropped).svg",
  },
  {
    id: "neet-sarcomere",
    kit: "neet-kit",
    folder: "neet",
    file: "sarcomere.png",
    title: "3. Sarcomere Structure — Sliding Filament Theory",
    category: "Zoology · Locomotion",
    caption: "NCERT Trap: A-band length NEVER shortens during muscle contraction. I-band, H-zone, and Z-to-Z distance (Sarcomere) all SHORTEN as thin actin slides over thick myosin.",
    credit: "Source: Wikimedia Commons (CC BY-SA 3.0) — Sarcomere.svg",
  },
  {
    id: "neet-kranz",
    kit: "neet-kit",
    folder: "neet",
    file: "kranz.png",
    title: "4. C4 Kranz Anatomy & Hatch-Slack Separation",
    category: "Botany · Photosynthesis",
    caption: "Key — A: Mesophyll cell (PEPcase, NO RuBisCO) | B: Chloroplast | C: Vascular bundle | D: Bundle sheath cell (RuBisCO, NO PEPcase) | E: Stoma | F: Phloem. Steps: 1: CO2 fixation -> OAA (4C), 2: Malate transfer, 3: Calvin cycle, 4: Pyruvate return (30 ATP/glucose).",
    credit: "Source: Wikimedia Commons (CC BY-SA 4.0) — C4_Plant_Anatomy.svg",
  },
  {
    id: "neet-ecg",
    kit: "neet-kit",
    folder: "neet",
    file: "ecg.png",
    title: "5. Standard ECG Waveform (P, QRS, T Intervals)",
    category: "Zoology · Circulation",
    caption: "P wave = Atrial depolarisation. QRS complex = Ventricular depolarisation (contraction begins just after Q). T wave = Ventricular repolarisation (end of T marks end of systole). Counting QRS gives heart rate (~72 bpm).",
    credit: "Source: Wikimedia Commons (Public Domain) — SinusRhythmLabels.svg",
  },
  {
    id: "neet-o2",
    kit: "neet-kit",
    folder: "neet",
    file: "o2-curve.png",
    title: "6. Oxyhaemoglobin Dissociation Curve (Bohr Effect)",
    category: "Zoology · Breathing",
    caption: "Sigmoidal curve. Right shift (dissociation at tissues): High pCO2, High H+ (Low pH), High Temp. Left shift (association at alveoli / foetal Hb): Low pCO2, High pH, Low Temp.",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
  {
    id: "neet-enzyme",
    kit: "neet-kit",
    folder: "neet",
    file: "enzyme-kinetics.png",
    title: "7. Michaelis-Menten Enzyme Inhibition Kinetics",
    category: "Botany/Zoology · Biomolecules",
    caption: "Competitive inhibitor (e.g., Malonate on Succinate Dehydrogenase): Km increases, Vmax stays SAME. Non-competitive inhibitor: Km stays SAME, Vmax decreases.",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
  {
    id: "neet-lcr-pn",
    kit: "neet-kit",
    folder: "neet",
    file: "lcr-pn-curve.png",
    title: "8. Series LCR Resonance & p-n Junction I-V Curve",
    category: "Physics · AC & Semiconductors",
    caption: "At resonance (w0 = 1/sqrt(LC)): XL = XC, Z = R (min), I = V/R (max), cos(phi) = 1. Diode: Forward bias (~0.7V Si / 0.3V Ge) conducts mA; Reverse bias shows uA drift until Zener breakdown.",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },

  // ==================== DSA & PLACEMENT (6 visuals) ====================
  {
    id: "dsa-big-o",
    kit: "dsa-kit",
    folder: "dsa",
    file: "big-o.png",
    title: "1. Big-O Time Complexity Growth Comparison",
    category: "Fundamentals",
    caption: "Always estimate constraint budget first: n <= 20 allows O(2^n); n <= 10^3 allows O(n^2); n <= 10^5 requires O(n log n) or O(n); n <= 10^9 demands O(log n) or O(1).",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
  {
    id: "dsa-trees",
    kit: "dsa-kit",
    folder: "dsa",
    file: "tree-traversals.png",
    title: "2. Binary Tree Traversals — Pre, In, Post & Level Order",
    category: "Trees & Recursion",
    caption: "Inorder traversal of a BST always yields sorted order. Preorder is used to clone/serialize trees. Postorder solves bottom-up DP (height, diameter, LCA). Level Order uses a BFS Queue.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "dsa-bfs-dfs",
    kit: "dsa-kit",
    folder: "dsa",
    file: "bfs-dfs.png",
    title: "3. Graph Traversal — BFS (Queue) vs DFS (Stack)",
    category: "Graphs",
    caption: "Use BFS for shortest path in unweighted graphs & minimum steps. Use DFS for cycle detection, connected components, topological sorting, and backtracking paths.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "dsa-hash",
    kit: "dsa-kit",
    folder: "dsa",
    file: "hash-table.png",
    title: "4. Hash Table & Collision Handling (Chaining)",
    category: "Data Structures",
    caption: "Average O(1) lookup, insert, delete. Collisions are resolved via separate chaining (linked list) or open addressing. Rehash when load factor exceeds 0.75.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "dsa-sys-arch",
    kit: "dsa-kit",
    folder: "dsa",
    file: "system-architecture.png",
    title: "5. Scalable Web System Architecture Blueprint",
    category: "System Design",
    caption: "Standard interview skeleton: Client -> CDN/WAF -> Load Balancer -> Stateless App Servers -> Redis Cache (reads) + Primary DB (writes) + Read Replicas + Message Queue (async jobs).",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "dsa-btree",
    kit: "dsa-kit",
    folder: "dsa",
    file: "btree.png",
    title: "6. B-Tree Database Indexing Structure",
    category: "DBMS & Storage",
    caption: "Databases (PostgreSQL, MySQL InnoDB) use balanced B-Trees/B+Trees so disk reads take O(log n) height (~3-4 page hops for millions of rows).",
    credit: "Source: Wikimedia Commons (CC BY-SA 3.0) — B-tree.svg",
  },

  // ==================== FOCUS & DOPAMINE (4 visuals) ====================
  {
    id: "focus-dopamine",
    kit: "focus-reset",
    folder: "focus",
    file: "dopamine-curve.png",
    title: "1. Dopamine Spike-and-Crash vs Deep Work Baseline",
    category: "Neuroscience",
    caption: "Short-form scrolling causes a fast unnatural dopamine spike followed by a crash BELOW baseline (causing brain fog & craving). Deep effort raises dopamine steadily without the crash.",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
  {
    id: "focus-ultradian",
    kit: "focus-reset",
    folder: "focus",
    file: "ultradian-cycle.png",
    title: "2. Ultradian Rhythm — 90m Sprint + 20m Rest",
    category: "Energy Management",
    caption: "Human brains operate in ~90-minute alertness waves. Schedule 2-3 deep 90m sprints per day separated by 20m of zero-screen recovery (walk, stretch, stare out a window).",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
  {
    id: "focus-habit",
    kit: "focus-reset",
    folder: "focus",
    file: "habit-loop.png",
    title: "3. The Habit Loop — 4 Places to Break Scrolling",
    category: "Behaviour Design",
    caption: "Break any single link in Cue -> Craving -> Response -> Reward and the automatic phone-check reflex collapses. Environment beats willpower every time.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "focus-circadian",
    kit: "focus-reset",
    folder: "focus",
    file: "circadian-timeline.png",
    title: "4. 24-Hour Circadian Focus & Sleep Timeline",
    category: "Sleep & Recovery",
    caption: "Morning sunlight anchors cortisol & melatonin timing. Delay caffeine 90m after waking, cut off by 2 PM, dim screens by 9 PM to lock in deep restorative sleep.",
    credit: "Ascension Protocol Visual Diagram",
  },

  // ==================== CREATOR VAULT (4 visuals) ====================
  {
    id: "creator-lighting",
    kit: "creator-deal-kit",
    folder: "creator",
    file: "three-point-lighting.png",
    title: "1. 3-Point Lighting Setup (Top-Down Studio Map)",
    category: "Production",
    caption: "Place your Key Light (100%) at 45° to the side, Fill Light (30-50%) opposite to soften shadows, and a Rim/Back light behind you to create crisp depth separation from the wall.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "creator-thirds",
    kit: "creator-deal-kit",
    folder: "creator",
    file: "rule-of-thirds.png",
    title: "2. Rule of Thirds for 9:16 Vertical Video",
    category: "Framing",
    caption: "Keep your eyes aligned on the upper horizontal third line. Reserve the lower-middle third for clean, readable animated captions.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "creator-safe-zones",
    kit: "creator-deal-kit",
    folder: "creator",
    file: "safe-zones-9x16.png",
    title: "3. 9:16 Reels & Shorts UI Safe Zones (1080 x 1920)",
    category: "Editing",
    caption: "Never place hooks or captions in the top ~220 px, bottom ~420 px, or right-hand icon rail where Like/Comment/Share buttons cover your text.",
    credit: "Ascension Protocol Visual Diagram",
  },
  {
    id: "creator-retention",
    kit: "creator-deal-kit",
    folder: "creator",
    file: "retention-curve.png",
    title: "4. Short-Form Retention Curve: Viral Hook vs Dead Intro",
    category: "Analytics",
    caption: "Eliminate 'Hey guys welcome back'. A sharp 1.5-second visual + verbal hook prevents the 50% drop-off cliff. Add a pattern interrupt every 6-10 seconds.",
    credit: "Ascension Protocol 300-DPI Analytical Plot",
  },
];

export function getKitAssets(kitSlug: string): KitAssetItem[] {
  return KIT_ASSETS.filter((a) => a.kit === kitSlug);
}

export function getAssetDiskPath(asset: KitAssetItem): string {
  return path.join(KIT_ASSETS_DIR, asset.folder, asset.file);
}

const _b64Cache = new Map<string, string>();
export function getAssetSrc(asset: KitAssetItem, inlineBase64: boolean): string {
  if (!inlineBase64) return `/kit-assets/${asset.folder}/${asset.file}`;
  const key = `${asset.folder}/${asset.file}`;
  const cached = _b64Cache.get(key);
  if (cached) return cached;
  try {
    const raw = fs.readFileSync(getAssetDiskPath(asset));
    const uri = `data:image/png;base64,${raw.toString("base64")}`;
    _b64Cache.set(key, uri);
    return uri;
  } catch {
    return `/kit-assets/${asset.folder}/${asset.file}`;
  }
}
