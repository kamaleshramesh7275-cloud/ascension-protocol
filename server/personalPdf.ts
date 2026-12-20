import PDFDocument from "pdfkit";
import { type PersonalSystemBundle } from "./personalSystems";

function pdfSafe(val: string | number): string {
  return String(val ?? "")
    .replace(/₹/g, "Rs.")
    .replace(/→|➜|⇒/g, "->")
    .replace(/×/g, "x")
    .replace(/°/g, " deg")
    .replace(/–|—/g, "-")
    .replace(/’|‘/g, "'")
    .replace(/“|”/g, '"')
    .replace(/[^\x20-\x7E\n]/g, " ")
    .trim();
}

export function generatePersonalSystemPdf(bundle: PersonalSystemBundle): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 42,
      size: "A4",
      bufferPages: true,
      info: {
        Title: pdfSafe(`${bundle.profile.clientName} - 120-Day Personal Strength & Growth Blueprint`),
        Author: "Ascension Protocol (ascensions.in)",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const margin = 42;
    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const contentW = pageW - margin * 2;
    const bottomLimit = pageH - 54;
    const p = bundle.profile;

    const ensureSpace = (h: number, onNew?: () => void) => {
      if (doc.y + h > bottomLimit) {
        doc.addPage();
        doc.y = 66;
        if (onNew) onNew();
      }
    };

    const banner = (tag: string, title: string, sub: string, accent = "#6366F1") => {
      ensureSpace(72);
      const y = doc.y;
      doc.roundedRect(margin, y, contentW, 54, 6).fill("#191922");
      doc.rect(margin, y, 6, 54).fill(accent);
      doc.fillColor(accent).font("Helvetica-Bold").fontSize(8.5).text(pdfSafe(tag), margin + 16, y + 9);
      doc.fillColor("#F4F4F5").font("Helvetica-Bold").fontSize(13.5).text(pdfSafe(title), margin + 16, y + 21);
      doc.fillColor("#D4D4D8").font("Helvetica").fontSize(8.2).text(pdfSafe(sub), margin + 16, y + 39, { width: contentW - 28 });
      doc.y = y + 64;
    };

    const table = (headers: { label: string; width: number }[], rows: string[][], hdrBg = "#242430") => {
      const padX = 6, padY = 5;
      const drawHdr = () => {
        const y = doc.y;
        doc.rect(margin, y, contentW, 21).fill(hdrBg);
        let x = margin;
        for (const col of headers) {
          doc.fillColor("#C7D2FE").font("Helvetica-Bold").fontSize(8.0).text(pdfSafe(col.label), x + padX, y + 6, { width: col.width - padX * 2 });
          x += col.width;
        }
        doc.y = y + 21;
      };
      ensureSpace(46);
      drawHdr();
      rows.forEach((row, idx) => {
        doc.font("Helvetica").fontSize(7.9);
        let maxH = 18;
        for (let i = 0; i < headers.length; i++) {
          const ch = doc.heightOfString(pdfSafe(row[i] ?? ""), { width: headers[i].width - padX * 2 });
          if (ch + padY * 2 > maxH) maxH = ch + padY * 2;
        }
        ensureSpace(maxH + 4, drawHdr);
        const y = doc.y;
        doc.rect(margin, y, contentW, maxH).fill(idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC");
        doc.rect(margin, y, contentW, maxH).lineWidth(0.4).stroke("#CBD5E1");
        let x = margin;
        for (let i = 0; i < headers.length; i++) {
          doc.fillColor(i === 0 ? "#0F172A" : "#334155")
            .font(i <= 1 ? "Helvetica-Bold" : "Helvetica")
            .fontSize(7.9)
            .text(pdfSafe(row[i] ?? ""), x + padX, y + padY, { width: headers[i].width - padX * 2 });
          x += headers[i].width;
        }
        doc.y = y + maxH;
      });
      doc.y += 10;
    };

    // COVER PAGE
    doc.rect(0, 0, pageW, pageH).fill("#191922");
    doc.rect(0, 0, 14, pageH).fill("#6366F1");
    doc.roundedRect(margin + 8, 72, 260, 26, 4).fill("#242430");
    doc.fillColor("#A5B4FC").font("Helvetica-Bold").fontSize(10).text("PERSONAL CALIBRATED SYSTEM", margin + 20, 80);

    doc.fillColor("#F4F4F5").font("Helvetica-Bold").fontSize(28).text(
      pdfSafe(`${p.clientName}'s 120-Day Strength & Growth Blueprint`),
      margin + 8, 126, { width: contentW - 16 }
    );
    doc.fillColor("#D4D4D8").font("Helvetica").fontSize(12).text(
      pdfSafe(`Age ${p.age} · ${p.occupation} · ${p.currentWeightKg} kg / ${p.currentHeightCm} cm -> Goal: ${p.targetWeightKg} kg / ${p.targetHeightCm} cm · ${p.equipment} · ${p.dailyMinutes} min/day`),
      margin + 8, doc.y + 12, { width: contentW - 16, lineGap: 4 }
    );

    const boxY = 300;
    doc.roundedRect(margin + 8, boxY, contentW - 16, 220, 10).fillAndStroke("#242430", "#4F46E5");
    doc.fillColor("#86EFAC").font("Helvetica-Bold").fontSize(11.5).text("YOUR IN-APP PERSONAL SYSTEM ACCESS CODE", margin + 26, boxY + 22);
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(26).text(bundle.code, margin + 26, boxY + 46);
    doc.fillColor("#E4E4E7").font("Helvetica").fontSize(10).text(
      "Open Ascension Protocol App -> Tap 'Personal System' (or Settings -> Personal System Access) -> Enter the code above to unlock your live 5-tab system with Workout Timers, Offline Daily Coach, 10-Muscle-Group Library, Nutrition Tracker & Rank Card.",
      margin + 26, boxY + 86, { width: contentW - 56, lineGap: 3 }
    );
    doc.fillColor("#C7D2FE").font("Helvetica-Bold").fontSize(9.5).text(
      pdfSafe(`Daily Fuel Targets: ~${p.dailyKcalTarget} kcal | ${p.dailyProteinTarget}g Protein | ${p.waterTargetLiters}L Water | ${p.sleepTargetHours}h Sleep`),
      margin + 26, boxY + 170
    );

    doc.roundedRect(margin + 8, pageH - 120, contentW - 16, 62, 8).fill("#111118");
    doc.fillColor("#E4E4E7").font("Helvetica-Bold").fontSize(9.5).text(pdfSafe(`Exclusively Prepared for ${p.clientName} (${p.email})`), margin + 22, pageH - 102);
    doc.fillColor("#A1A1AA").font("Helvetica").fontSize(8.8).text("Ascension Protocol | https://ascensions.in | support@ascensions.in", margin + 22, pageH - 82);

    // PAGE 2: ROADMAP + HEIGHT NOTE
    doc.addPage(); doc.y = 66;
    banner("SECTION 1", "Your 120-Day 4-Phase Roadmap", "Safe, steady lean-mass & bodyweight strength progression.", "#6366F1");
    table(
      [
        { label: "Phase", width: 120 },
        { label: "Days", width: 64 },
        { label: "Weight Target", width: 92 },
        { label: "Focus & Unlock Milestone", width: contentW - 276 },
      ],
      bundle.phases.map((ph) => [ph.name, ph.days, ph.targetWeightKg, `${ph.focus} | Goal: ${ph.unlockGoal}`]),
      "#191922"
    );

    doc.roundedRect(margin, doc.y, contentW, 56, 6).fillAndStroke("#EEF2FF", "#6366F1");
    doc.fillColor("#312E81").font("Helvetica-Bold").fontSize(9).text("HONEST HEIGHT & TEEN SAFETY NOTE (AGE 16)", margin + 12, doc.y + 10);
    doc.fillColor("#1E293B").font("Helvetica").fontSize(8.3).text(pdfSafe(p.heightNote), margin + 12, doc.y + 24, { width: contentW - 24 });
    doc.y += 68;

    // WEEKLY SPLIT
    banner("SECTION 2", "6-Day Home Bodyweight Split (30 Min/Day)", "Zero equipment required. Follow 10-min Comeback swap on busy/exam days.", "#10B981");
    for (const d of bundle.weeklySplit) {
      ensureSpace(70);
      doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(10).text(pdfSafe(`${d.dayKey} — ${d.title}`), margin, doc.y);
      doc.fillColor("#475569").font("Helvetica").fontSize(8.2).text(pdfSafe(d.focus), margin, doc.y + 1);
      doc.y += 4;
      if (d.exercises.length) {
        table(
          [
            { label: "Exercise", width: 150 },
            { label: "Sets x Reps", width: 78 },
            { label: "Rest", width: 42 },
            { label: "Form Cue", width: contentW - 270 },
          ],
          d.exercises.map((e) => [e.name, `${e.sets} x ${e.reps}`, `${e.restSec}s`, e.cue]),
          "#065F46"
        );
      } else {
        doc.fillColor("#334155").font("Helvetica").fontSize(8.5).text(pdfSafe(d.warmup.join(" | ")), margin + 6, doc.y);
        doc.y += 10;
      }
    }

    // MUSCLE GROUP PROGRESSION LADDERS
    doc.addPage(); doc.y = 66;
    banner("SECTION 3", "10-Muscle-Group Bodyweight Progression Ladder", "Level up only when all sets feel clean and controlled.", "#0EA5E9");
    table(
      [
        { label: "Muscle Group", width: 88 },
        { label: "Easy -> Hard Progression", width: 255 },
        { label: "Common Mistake -> Fix", width: contentW - 343 },
      ],
      bundle.muscleLadders.map((m) => [
        m.group,
        m.levels.map((l) => `L${l.level} ${l.name} (${l.target})`).join(" | "),
        `Avoid: ${m.mistakeFix.mistake} Fix: ${m.mistakeFix.fix}`,
      ]),
      "#075985"
    );

    // INDIAN NUTRITION PLAN
    doc.addPage(); doc.y = 66;
    banner("SECTION 4", `Indian Home-Food Lean-Gain Plan (~${p.dailyKcalTarget} kcal · ${p.dailyProteinTarget}g Protein)`, "Affordable student meals — Pure Veg & Egg/Non-Veg options.", "#F59E0B");
    table(
      [
        { label: "Time", width: 58 },
        { label: "Meal", width: 92 },
        { label: "Macros", width: 68 },
        { label: "Pure Veg", width: 145 },
        { label: "Egg / Non-Veg", width: contentW - 363 },
      ],
      bundle.mealPlan.map((m) => [m.time, m.label, `${m.kcal}k / ${m.protein}g P`, m.veg, m.egg]),
      "#92400E"
    );

    banner("BONUS", "Homemade Weight-Gain Shakes & Weekly Grocery List", "Zero expensive powders required.", "#8B5CF6");
    bundle.shakeRecipes.forEach((s) => {
      ensureSpace(34);
      doc.fillColor("#4C1D95").font("Helvetica-Bold").fontSize(9.2).text(pdfSafe(`${s.name} (${s.cost} · ${s.macros})`), margin + 6, doc.y);
      doc.fillColor("#334155").font("Helvetica").fontSize(8.4).text(pdfSafe(s.ingredients), margin + 6, doc.y + 1, { width: contentW - 12 });
      doc.y += 6;
    });
    doc.y += 4;
    bundle.groceryList.forEach((g) => {
      ensureSpace(16);
      doc.fillColor("#0F172A").font("Helvetica").fontSize(8.6).text(`[ ] ${pdfSafe(g)}`, margin + 8, doc.y);
      doc.y += 2;
    });
    doc.y += 10;
    banner("DAILY GROWTH CHECKLIST", "Sleep, Vitamin D, Calcium & Posture", "Do these 6 non-negotiables every single day.", "#10B981");
    bundle.growthChecklist.forEach((g) => {
      ensureSpace(16);
      doc.fillColor("#0F172A").font("Helvetica").fontSize(8.8).text(`[ ] ${pdfSafe(g)}`, margin + 8, doc.y);
      doc.y += 2;
    });

    // Stamp headers & footers
    const range = doc.bufferedPageRange();
    const total = range.count;
    for (let i = 1; i < total; i++) {
      doc.switchToPage(i);
      doc.save();
      doc.fillColor("#64748B").font("Helvetica-Bold").fontSize(8).text(
        pdfSafe(`${p.clientName} - 120-Day Personal System (${bundle.code})`),
        margin, 24, { width: contentW * 0.72, lineBreak: false }
      );
      doc.fillColor("#64748B").font("Helvetica").fontSize(8).text(
        "Ascension Protocol",
        margin + contentW * 0.72, 24, { width: contentW * 0.28, align: "right", lineBreak: false }
      );
      doc.moveTo(margin, 38).lineTo(pageW - margin, 38).lineWidth(0.5).stroke("#CBD5E1");
      doc.moveTo(margin, pageH - 36).lineTo(pageW - margin, pageH - 36).lineWidth(0.5).stroke("#CBD5E1");
      doc.fillColor("#64748B").font("Helvetica").fontSize(8).text("ascensions.in | support@ascensions.in", margin, pageH - 28, { width: contentW / 2 });
      doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(8).text(`Page ${i + 1} of ${total}`, margin + contentW / 2, pageH - 28, { width: contentW / 2, align: "right" });
      doc.restore();
    }
    doc.end();
  });
}
