import PDFDocument from "pdfkit";
import {
  type KitMeta,
  NEET_TRAPS,
  NEET_ASSERTION_RULES,
  NEET_FORMULA_REAGENTS,
  NEET_HORMONES_ENZYMES,
  NEET_VALUES,
  NEET_CHAPTER_ROI,
  DSA_PATTERNS,
  CS_CORE_QA,
  ATS_CHECKLIST_ITEMS,
  DSA_REFERRAL_SCRIPTS,
  DSA_SYS_DESIGN_CASES,
  DSA_STAR_ANSWERS,
  FOCUS_MISSIONS,
  PHONE_LOCKOUT_STEPS,
  REPLACEMENT_MENU,
  CREATOR_SCRIPTS,
  CREATOR_SCRIPT_FRAMEWORKS,
  VIRAL_HOOKS,
  RETENTION_CHECKLIST,
} from "./kitsData";

function pdfSafe(str: string): string {
  return String(str || "")
    .replace(/₹/g, "Rs.")
    .replace(/→|&rarr;/g, "->")
    .replace(/×/g, "x")
    .replace(/α/g, "alpha")
    .replace(/β/g, "beta")
    .replace(/δ/g, "delta")
    .replace(/Δ/g, "Delta")
    .replace(/η/g, "eta")
    .replace(/λ/g, "lambda")
    .replace(/μ/g, "mu")
    .replace(/ν/g, "nu")
    .replace(/ρ/g, "rho")
    .replace(/φ/g, "phi")
    .replace(/θ/g, "theta")
    .replace(/°/g, " deg")
    .replace(/—|–/g, "-")
    .replace(/·/g, "|")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\n]/g, "");
}

function csvCell(str: string): string {
  const clean = String(str || "").replace(/"/g, '""');
  return `"${clean}"`;
}

export function generateKitCsv(kit: KitMeta): string {
  if (kit.id === "kit_neet_650") {
    const header = ["ID", "Subject", "Chapter", "Common Trap", "Exact NCERT Fact"].map(csvCell).join(",");
    const rows = NEET_TRAPS.map((t) => [t.id, t.subj, t.chapter, t.trap, t.fact].map(csvCell).join(","));
    return [header, ...rows].join("\r\n");
  }
  if (kit.id === "kit_dsa_150") {
    const header = ["Pattern", "Complexity", "Trigger Clues", "Problems", "Skeleton"].map(csvCell).join(",");
    const rows = DSA_PATTERNS.map((p) =>
      [p.name, p.complexity, p.clues, p.problems.join(" | "), p.skeleton].map(csvCell).join(",")
    );
    return [header, ...rows].join("\r\n");
  }
  if (kit.id === "kit_focus_30") {
    const header = ["Day", "Phase", "Daily Mission"].map(csvCell).join(",");
    const rows = FOCUS_MISSIONS.map((m) => [String(m.day), m.phase, m.mission].map(csvCell).join(","));
    return [header, ...rows].join("\r\n");
  }
  const header = ["Category", "Title / Angle", "Content"].map(csvCell).join(",");
  const rows = [
    ...CREATOR_SCRIPTS.map((s) => ["Script: " + s.cat, s.title, s.body].map(csvCell).join(",")),
    ...VIRAL_HOOKS.map((h) => ["Viral Hook", h.angle, h.hook].map(csvCell).join(",")),
  ];
  return [header, ...rows].join("\r\n");
}

export async function generateKitPdfBuffer(kit: KitMeta, orderId: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 42, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const addHeader = (title: string, subtitle: string) => {
      doc.font("Helvetica-Bold").fontSize(19).fillColor("#0F172A").text(pdfSafe(title));
      doc.moveDown(0.25);
      doc.font("Helvetica").fontSize(10).fillColor("#475569").text(pdfSafe(subtitle));
      doc.moveDown(0.5);
      doc.moveTo(42, doc.y).lineTo(553, doc.y).strokeColor("#CBD5E1").stroke();
      doc.moveDown(0.8);
    };

    const addSectionTitle = (txt: string) => {
      if (doc.y > 740) doc.addPage();
      doc.moveDown(0.4);
      doc.font("Helvetica-Bold").fontSize(13).fillColor("#0369A1").text(pdfSafe(txt));
      doc.moveDown(0.3);
    };

    const addItem = (heading: string, body: string, sub?: string) => {
      if (doc.y > 730) doc.addPage();
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#0F172A").text(pdfSafe(heading));
      if (sub) {
        doc.font("Helvetica-Oblique").fontSize(9.5).fillColor("#B91C1C").text(pdfSafe(sub));
      }
      doc.font("Helvetica").fontSize(9.5).fillColor("#1E293B").text(pdfSafe(body));
      doc.moveDown(0.45);
    };

    addHeader(
      kit.name,
      `Ascension Protocol | Licensed Order: ${orderId} | Support: support@ascensions.in`
    );

    if (kit.id === "kit_neet_650") {
      addSectionTitle("1. Assertion-Reason & Statement I/II NTA Rules");
      NEET_ASSERTION_RULES.forEach((r) => addItem(r.title, r.rule));

      addSectionTitle("2. High-Yield Physics Formulas & Organic Reagents");
      NEET_FORMULA_REAGENTS.forEach((f) => addItem(`${f.cat} | ${f.name}`, f.detail));

      addSectionTitle("3. Hormones & Enzymes Rapid Table");
      NEET_HORMONES_ENZYMES.forEach((h) => addItem(`${h.name} (${h.source})`, h.action));

      addSectionTitle("4. NCERT Values, Scientists & Years");
      NEET_VALUES.forEach((v) => addItem(`${v.cat}: ${v.item}`, v.value));

      addSectionTitle("5. 98-Chapter ROI Priority Matrix");
      NEET_CHAPTER_ROI.forEach((c) => addItem(`${c.tier} | ${c.subj} (${c.avgQ})`, c.chap));

      addSectionTitle(`6. Complete ${NEET_TRAPS.length} NCERT Line-Traps Bank`);
      NEET_TRAPS.forEach((t, idx) =>
        addItem(`${idx + 1}. [${t.subj} - ${t.chapter}]`, `Exact NCERT Fact: ${t.fact}`, `Common Trap: ${t.trap}`)
      );
    } else if (kit.id === "kit_dsa_150") {
      addSectionTitle("1. 16 Core DSA Patterns & Code Skeletons");
      DSA_PATTERNS.forEach((p) =>
        addItem(
          `${p.name} (${p.complexity})`,
          `Skeleton: ${p.skeleton}\nProblems: ${p.problems.join(", ")}`,
          `Clues: ${p.clues}`
        )
      );

      addSectionTitle("2. System Design Mini Case Studies");
      DSA_SYS_DESIGN_CASES.forEach((c) => addItem(c.title, c.flow));

      addSectionTitle(`3. CS Core Rapid-Fire Q&As (${CS_CORE_QA.length})`);
      CS_CORE_QA.forEach((q) => addItem(`[${q.topic}] ${q.q}`, q.a));

      addSectionTitle("4. ATS Resume Checklist (100-Point Audit)");
      ATS_CHECKLIST_ITEMS.forEach((a, i) => addItem(`[ ] Check ${i + 1}`, a));

      addSectionTitle("5. Behavioral STAR Frameworks & Outreach Scripts");
      DSA_STAR_ANSWERS.forEach((s) => addItem(s.q, s.star));
      DSA_REFERRAL_SCRIPTS.forEach((s) => addItem(s.title, s.body));
    } else if (kit.id === "kit_focus_30") {
      addSectionTitle("1. Android & iPhone Lockout Checklist");
      PHONE_LOCKOUT_STEPS.forEach((p) => addItem(p.platform, p.steps.map((s) => `- ${s}`).join("\n")));

      addSectionTitle("2. Zero-Scroll 15-Minute Replacement Menu");
      REPLACEMENT_MENU.forEach((m) => addItem(m.trigger, m.swaps.map((s) => `- ${s}`).join("\n")));

      addSectionTitle("3. Complete 30-Day Guided Focus Reset Checklist");
      FOCUS_MISSIONS.forEach((m) => addItem(`[ ] Day ${m.day} (${m.phase})`, m.mission));
    } else {
      addSectionTitle("1. 14 Copy-Paste Outreach, Objection & Negotiation Scripts");
      CREATOR_SCRIPTS.forEach((s) => addItem(`[${s.cat}] ${s.title}`, s.body));

      addSectionTitle("2. 6 Short-Form Video Script Frameworks");
      CREATOR_SCRIPT_FRAMEWORKS.forEach((f) => addItem(f.title, f.flow));

      addSectionTitle(`3. ${VIRAL_HOOKS.length} High-Retention Viral Hook Formulas`);
      VIRAL_HOOKS.forEach((h, i) => addItem(`${i + 1}. [${h.angle}]`, h.hook));

      addSectionTitle("4. Pre-Publish Retention Editing Checklist");
      RETENTION_CHECKLIST.forEach((r, i) => addItem(`[ ] Check ${i + 1}`, r));
    }

    doc.end();
  });
}
