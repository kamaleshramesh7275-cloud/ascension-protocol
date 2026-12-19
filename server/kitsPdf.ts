import PDFDocument from 'pdfkit';
import {
  KitMeta,
  NEET_ASSERTION_RULES,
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
} from './kitsData';
import {
  NEET_TRAPS_FULL,
  NEET_HORMONES_ENZYMES_FULL,
  NEET_AR_DRILLS,
  NEET_FORMULA_REAGENTS_FULL,
  NEET_VALUES_FULL,
  NEET_ALL_CHAPTERS_ROI,
} from './neetVaultData';
import { drawNeetDiagramsInPdf } from './neetDiagrams';

function csvCell(val: string | number): string {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * Normalizes Unicode symbols into clean ASCII / WinAnsi characters
 * supported by PDFKit built-in Helvetica fonts.
 */
function pdfSafe(val: string | number): string {
  return String(val ?? '')
    .replace(/₹/g, 'Rs.')
    .replace(/→|➜|⇒/g, '->')
    .replace(/←/g, '<-')
    .replace(/↔/g, '<->')
    .replace(/×/g, 'x')
    .replace(/°/g, ' deg')
    .replace(/µ|μ/g, 'u')
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/γ/g, 'gamma')
    .replace(/Δ/g, 'Delta')
    .replace(/δ/g, 'delta')
    .replace(/π/g, 'pi')
    .replace(/κ/g, 'kappa')
    .replace(/λ/g, 'lambda')
    .replace(/θ/g, 'theta')
    .replace(/ϕ|φ/g, 'phi')
    .replace(/η/g, 'eta')
    .replace(/ν/g, 'nu')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/±/g, '+/-')
    .replace(/–|—/g, '-')
    .replace(/’|‘/g, "'")
    .replace(/“|”/g, '"')
    .replace(/•/g, '*')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .trim();
}

export function generateKitCsv(kit: KitMeta): string {
  const rows: string[][] = [];
  if (kit.slug === 'neet-kit') {
    rows.push(['Type', 'Subject / Category', 'Chapter / Topic', 'Trap / Question / Metric', 'Actual NCERT Fact / Detail']);
    for (const t of NEET_TRAPS_FULL) {
      rows.push(['NCERT Trap', t.subj, t.chapter, t.trap, t.fact]);
    }
    for (const h of NEET_HORMONES_ENZYMES_FULL) {
      rows.push(['Hormone/Enzyme', h.cat, h.name, h.source, h.action]);
    }
    for (const c of NEET_ALL_CHAPTERS_ROI) {
      rows.push(['Chapter ROI', c.subj, c.chap, c.tier, c.avgQ]);
    }
  } else if (kit.slug === 'dsa-kit') {
    rows.push(['Type', 'Title / Topic', 'Key Rule / Pattern', 'Time / Details', 'Extra']);
    for (const p of DSA_PATTERNS) {
      rows.push(['DSA Pattern', p.name, p.clues, p.complexity, p.problems.join('; ')]);
    }
    for (const q of CS_CORE_QA) {
      rows.push(['CS Core Q&A', q.topic, q.q, q.a, '']);
    }
    for (const s of DSA_STAR_ANSWERS) {
      rows.push(['STAR Behavioural', s.q, s.star, '', '']);
    }
  } else if (kit.slug === 'focus-kit') {
    rows.push(['Type', 'Category / Day', 'Title / Step', 'Detail', 'Notes']);
    for (const m of FOCUS_MISSIONS) {
      rows.push([`Day ${m.day}`, m.phase, m.mission, '', '']);
    }
    for (const r of REPLACEMENT_MENU) {
      rows.push(['Urge Replacement', r.trigger, r.swaps.join('; '), 'Zero-scrolling swap', '']);
    }
  } else if (kit.slug === 'creator-kit') {
    rows.push(['Type', 'Niche / Category', 'Hook / Step', 'Body / Script', 'CTA']);
    for (const h of VIRAL_HOOKS) {
      rows.push(['Viral Hook', h.angle, h.hook, '', '']);
    }
    for (const s of CREATOR_SCRIPTS) {
      rows.push(['Reel Script', s.cat, s.title, s.body, '']);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function generateKitPdfBuffer(kit: KitMeta, orderId: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 42,
      size: 'A4',
      bufferPages: true,
      info: {
        Title: pdfSafe(`${kit.name} — Complete Edition`),
        Author: 'Ascension Protocol (ascensions.in)',
        Subject: pdfSafe(kit.tagline),
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const margin = 42;
    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const contentW = pageW - margin * 2; // 511.28 pt
    const bottomLimit = pageH - 54;

    const ensureSpace = (neededHeight: number, onNewPage?: () => void) => {
      if (doc.y + neededHeight > bottomLimit) {
        doc.addPage();
        doc.y = 66;
        if (onNewPage) onNewPage();
      }
    };

    const drawCover = (badgeText: string, subtitle: string, highlights: string[]) => {
      doc.rect(0, 0, pageW, pageH).fill('#0F172A');
      doc.rect(0, 0, 14, pageH).fill('#38BDF8');

      doc.roundedRect(margin + 8, 72, 220, 26, 4).fill('#1E293B');
      doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(10).text(pdfSafe(badgeText), margin + 18, 80);

      doc.fillColor('#F8FAFC').font('Helvetica-Bold').fontSize(28).text(pdfSafe(kit.name), margin + 8, 128, {
        width: contentW - 16,
      });
      doc.moveDown(0.5);
      doc.fillColor('#94A3B8').font('Helvetica').fontSize(13).text(pdfSafe(subtitle), margin + 8, doc.y, {
        width: contentW - 16,
        lineGap: 4,
      });

      // Highlights box
      const boxY = 290;
      doc.roundedRect(margin + 8, boxY, contentW - 16, 260, 10).fillAndStroke('#1E293B', '#334155');
      doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(12).text('WHAT IS INSIDE THIS HANDBOOK', margin + 26, boxY + 22);
      let hy = boxY + 50;
      for (const h of highlights) {
        doc.circle(margin + 32, hy + 5, 3).fill('#38BDF8');
        doc.fillColor('#E2E8F0').font('Helvetica').fontSize(11).text(pdfSafe(h), margin + 46, hy, {
          width: contentW - 76,
        });
        hy = doc.y + 10;
      }

      // Footer on cover
      doc.roundedRect(margin + 8, pageH - 135, contentW - 16, 72, 8).fill('#020617');
      doc.fillColor('#CBD5E1').font('Helvetica-Bold').fontSize(10).text(`Licensed Order ID: ${pdfSafe(orderId)}`, margin + 24, pageH - 116);
      doc.fillColor('#64748B').font('Helvetica').fontSize(9.5).text(
        'Ascension Protocol Digital Vault | https://ascensions.in | support@ascensions.in',
        margin + 24,
        pageH - 94
      );
    };

    const drawSectionBanner = (numLabel: string, title: string, desc: string, accent = '#0EA5E9') => {
      ensureSpace(74);
      const y = doc.y;
      doc.roundedRect(margin, y, contentW, 56, 6).fill('#0F172A');
      doc.rect(margin, y, 6, 56).fill(accent);
      doc.fillColor(accent).font('Helvetica-Bold').fontSize(9).text(pdfSafe(numLabel), margin + 16, y + 10);
      doc.fillColor('#F8FAFC').font('Helvetica-Bold').fontSize(14).text(pdfSafe(title), margin + 16, y + 23);
      doc.fillColor('#94A3B8').font('Helvetica').fontSize(8.5).text(pdfSafe(desc), margin + 16, y + 41, { width: contentW - 28 });
      doc.y = y + 66;
    };

    const drawStripedTable = (
      headers: { label: string; width: number }[],
      rows: string[][],
      headerColor = '#1E293B'
    ) => {
      const padX = 6;
      const padY = 5;

      const drawHeaderRow = () => {
        const y = doc.y;
        const h = 22;
        doc.rect(margin, y, contentW, h).fill(headerColor);
        let x = margin;
        for (const col of headers) {
          doc.fillColor('#F8FAFC').font('Helvetica-Bold').fontSize(8.5).text(pdfSafe(col.label), x + padX, y + 7, {
            width: col.width - padX * 2,
          });
          x += col.width;
        }
        doc.y = y + h;
      };

      ensureSpace(50);
      drawHeaderRow();

      rows.forEach((row, idx) => {
        // Compute max cell height
        doc.font('Helvetica').fontSize(8.2);
        let maxH = 18;
        for (let i = 0; i < headers.length; i++) {
          const cellH = doc.heightOfString(pdfSafe(row[i] ?? ''), {
            width: headers[i].width - padX * 2,
          });
          if (cellH + padY * 2 > maxH) maxH = cellH + padY * 2;
        }

        ensureSpace(maxH + 4, drawHeaderRow);
        const y = doc.y;
        doc.rect(margin, y, contentW, maxH).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
        doc.rect(margin, y, contentW, maxH).lineWidth(0.4).stroke('#CBD5E1');

        let x = margin;
        for (let i = 0; i < headers.length; i++) {
          doc.fillColor(i === 0 ? '#0F172A' : '#334155')
            .font(i === 0 || i === 1 ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8.2)
            .text(pdfSafe(row[i] ?? ''), x + padX, y + padY, {
              width: headers[i].width - padX * 2,
            });
          x += headers[i].width;
        }
        doc.y = y + maxH;
      });
      doc.y += 10;
    };

    // ==================== 1. NEET 650+ HANDBOOK ====================
    if (kit.slug === 'neet-kit') {
      drawCover(
        'NEET UG 650+ NCERT RANKER EDITION',
        'Complete Last-30-Day Trap Eliminator, Rapid Revision Tables, Assertion-Reason Drills & Vector Diagrams (Class 11 & 12 PCB)',
        [
          `${NEET_TRAPS_FULL.length} Verified NCERT Trap Lines vs Actual Facts (Botany, Zoology, Chemistry, Physics)`,
          `${NEET_HORMONES_ENZYMES_FULL.length} Hormones & Enzymes Master Exam Table (Source + Action + Disorder)`,
          '6 High-Yield Vector Diagrams (Nephron, Sarcomere, O2 Curve, Enzymes, C4 Kranz, ECG, LCR/p-n)',
          '6-Rule Assertion-Reason Framework + 8 Solved NEET A/R Drills',
          '14 Physics Formula & Organic Reagent Sheets + 12 Ecology/Values Tables',
          'Complete 30-Unit Chapter ROI Matrix across Class 11 & 12 PCB',
        ]
      );

      // Page 2: TOC + Assertion-Reason
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('HANDBOOK MAP', 'Table of Contents & Revision Protocol', 'Use this 15-minute daily loop for maximum negative-marking elimination.', '#38BDF8');

      const tocItems = [
        ['Section 1', '6-Rule Assertion-Reason Framework & 8 Solved Drills', 'Eliminate A/R confusion'],
        ['Section 2', `${NEET_TRAPS_FULL.length} NCERT Trap Lines vs Actual Facts (PCB)`, 'Botany, Zoology, Chem, Physics'],
        ['Section 3', `${NEET_HORMONES_ENZYMES_FULL.length} Hormones & Enzymes Rapid Exam Table`, 'Endocrine, GI, Biotech, DNA'],
        ['Section 4', '6 High-Yield Vector Diagrams', 'Visual last-day revision'],
        ['Section 5', '14 Physics Formulas, Organic Reagents & Trends', 'PCC, LiAlH4, Named Rxns, LCR'],
        ['Section 6', '12 High-Yield Numbers, Scientists & Ecology Data', 'HGP, GFR, Biodiversity, Acts'],
        ['Section 7', '30-Unit Full Chapter ROI Matrix (Class 11 & 12)', 'Tier-A & Tier-B weightage'],
      ];
      drawStripedTable(
        [
          { label: 'Part', width: 75 },
          { label: 'Section Title', width: 290 },
          { label: 'Focus', width: contentW - 365 },
        ],
        tocItems,
        '#0F172A'
      );

      drawSectionBanner('SECTION 1', 'Assertion-Reason 6-Rule Framework & Solved Drills', 'Never lose +4/-1 marks on A/R statements again.', '#8B5CF6');
      NEET_ASSERTION_RULES.forEach((rule, idx) => {
        ensureSpace(26);
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9).text(`${idx + 1}. ${pdfSafe(rule.title)}: ${pdfSafe(rule.rule)}`, margin + 6, doc.y, { width: contentW - 12 });
        doc.y += 4;
      });
      doc.y += 8;

      NEET_AR_DRILLS.forEach((d, idx) => {
        const aTxt = `A: ${pdfSafe(d.assertion)}`;
        const rTxt = `R: ${pdfSafe(d.reason)}`;
        const ansTxt = `Ans: ${pdfSafe(d.answer)} | Why: ${pdfSafe(d.why)}`;
        doc.font('Helvetica').fontSize(8.5);
        const h =
          doc.heightOfString(aTxt, { width: contentW - 24 }) +
          doc.heightOfString(rTxt, { width: contentW - 24 }) +
          doc.heightOfString(ansTxt, { width: contentW - 24 }) +
          34;
        ensureSpace(h + 8);
        const y = doc.y;
        doc.roundedRect(margin, y, contentW, h, 5).fillAndStroke('#F8FAFC', '#CBD5E1');
        doc.fillColor('#6D28D9').font('Helvetica-Bold').fontSize(8.5).text(`DRILL #${idx + 1} [${pdfSafe(d.subj)}]`, margin + 10, y + 8);
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.5).text(aTxt, margin + 10, y + 21, { width: contentW - 20 });
        doc.fillColor('#334155').font('Helvetica').fontSize(8.5).text(rTxt, margin + 10, doc.y + 2, { width: contentW - 20 });
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(8.2).text(ansTxt, margin + 10, doc.y + 3, { width: contentW - 20 });
        doc.y = y + h + 8;
      });

      // Section 2: 163 NCERT Traps
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 2', `NCERT Trap Lines (${NEET_TRAPS_FULL.length} Verified Traps)`, 'Red = Common Student Misconception | Green = Exact NCERT Line.', '#EF4444');

      NEET_TRAPS_FULL.forEach((t, idx) => {
        const header = `#${idx + 1}  ${pdfSafe(t.subj).toUpperCase()}  |  ${pdfSafe(t.chapter)}`;
        const trapLine = `TRAP: ${pdfSafe(t.trap)}`;
        const factLine = `NCERT FACT: ${pdfSafe(t.fact)}`;
        doc.font('Helvetica').fontSize(8.8);
        const trapH = doc.heightOfString(trapLine, { width: contentW - 28 });
        const factH = doc.heightOfString(factLine, { width: contentW - 28 });
        const cardH = 26 + trapH + factH + 16;

        ensureSpace(cardH + 8);
        const y = doc.y;
        doc.roundedRect(margin, y, contentW, cardH, 6).fillAndStroke('#FFFFFF', '#CBD5E1');
        // Top strip
        doc.roundedRect(margin, y, contentW, 20, 4).fill('#F1F5F9');
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.2).text(header, margin + 10, y + 6, { width: contentW - 20 });

        // Trap box
        const ty = y + 24;
        doc.rect(margin + 8, ty, 3, trapH + 2).fill('#EF4444');
        doc.fillColor('#B91C1C').font('Helvetica-Bold').fontSize(8.6).text(trapLine, margin + 16, ty, { width: contentW - 28 });

        // Fact box
        const fy = ty + trapH + 6;
        doc.rect(margin + 8, fy, 3, factH + 2).fill('#10B981');
        doc.fillColor('#065F46').font('Helvetica').fontSize(8.6).text(factLine, margin + 16, fy, { width: contentW - 28 });

        doc.y = y + cardH + 7;
      });

      // Section 3: Hormones & Enzymes
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 3', `Hormones & Enzymes Rapid Exam Table (${NEET_HORMONES_ENZYMES_FULL.length} Entries)`, 'Endocrine, GI Tract, Digestive, Replication, Transcription & Biotech.', '#10B981');
      drawStripedTable(
        [
          { label: 'Category', width: 78 },
          { label: 'Hormone / Enzyme', width: 118 },
          { label: 'Source / Gland', width: 115 },
          { label: 'Primary Action & Disorder', width: contentW - 311 },
        ],
        NEET_HORMONES_ENZYMES_FULL.map((h) => [h.cat, h.name, h.source, h.action]),
        '#065F46'
      );

      // Section 4: Vector Diagrams
      drawNeetDiagramsInPdf(doc);

      // Section 5: Formulas & Reagents
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 5', 'Physics Formulas, Organic Reagents & Inorganic Trends', 'High-frequency problem solving shortcuts and named reactions.', '#F59E0B');
      drawStripedTable(
        [
          { label: 'Category', width: 95 },
          { label: 'Topic / Reagent', width: 140 },
          { label: 'Exact Formula / Reaction Rule', width: contentW - 235 },
        ],
        NEET_FORMULA_REAGENTS_FULL.map((f) => [f.cat, f.name, f.detail]),
        '#92400E'
      );

      // Section 6: Values & Scientists
      drawSectionBanner('SECTION 6', 'High-Yield Numbers, Scientists & Ecology Data', 'Exact NCERT numericals, years, and ecological laws.', '#0284C7');
      drawStripedTable(
        [
          { label: 'Domain', width: 78 },
          { label: 'Item / Experiment', width: 155 },
          { label: 'Exact NCERT Value / Fact', width: contentW - 233 },
        ],
        NEET_VALUES_FULL.map((v) => [v.cat, v.item, v.value]),
        '#075985'
      );

      // Section 7: Full Chapter ROI Matrix
      drawSectionBanner('SECTION 7', 'Complete 30-Unit Chapter ROI Matrix (Class 11 & 12)', 'Prioritize Tier-A units first for maximum score jump.', '#1E293B');
      drawStripedTable(
        [
          { label: 'Subject', width: 75 },
          { label: 'NCERT Unit / Chapters', width: 295 },
          { label: 'Tier', width: 65 },
          { label: 'Avg Qs', width: contentW - 435 },
        ],
        NEET_ALL_CHAPTERS_ROI.map((c) => [c.subj, c.chap, c.tier, c.avgQ]),
        '#0F172A'
      );
    } else if (kit.slug === 'dsa-kit') {
      drawCover(
        'FAANG & PRODUCT PLACEMENT EDITION',
        '15 Coding Patterns, 10 CS Core Questions, System Design Cases, STAR Behavioural Answers & Cold Referral Templates',
        [
          `${DSA_PATTERNS.length} Core DSA Patterns with Triggers & Time Complexities`,
          `${CS_CORE_QA.length} Rapid CS Core Q&As (OS, DBMS, Networks, OOP)`,
          `${DSA_SYS_DESIGN_CASES.length} High-Frequency System Design Case Studies`,
          `${ATS_CHECKLIST_ITEMS.length} ATS Resume Optimization Checks`,
          `${DSA_STAR_ANSWERS.length} Ready-to-Speak STAR Behavioural Answers + Referral Scripts`,
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', '15 Core DSA Coding Patterns', 'Identify the pattern in 60 seconds from problem constraints.', '#38BDF8');
      drawStripedTable(
        [
          { label: 'Pattern', width: 110 },
          { label: 'Trigger Clues', width: 165 },
          { label: 'Complexity', width: 70 },
          { label: 'Must-Solve Problems', width: contentW - 345 },
        ],
        DSA_PATTERNS.map((p) => [p.name, p.clues, p.complexity, p.problems.join(', ')]),
        '#0F172A'
      );
      drawSectionBanner('SECTION 2', 'CS Core Rapid Q&A + System Design', 'OS, DBMS, Networks & Scalable Architecture.', '#8B5CF6');
      drawStripedTable(
        [
          { label: 'Topic', width: 85 },
          { label: 'Question', width: 170 },
          { label: 'Crisp Interview Answer', width: contentW - 255 },
        ],
        CS_CORE_QA.map((q) => [q.topic, q.q, q.a]),
        '#4C1D95'
      );
      drawStripedTable(
        [
          { label: 'System', width: 145 },
          { label: 'Architecture Flow', width: contentW - 145 },
        ],
        DSA_SYS_DESIGN_CASES.map((s) => [s.title, s.flow]),
        '#0F172A'
      );
      drawSectionBanner('SECTION 3', 'ATS Checklist & Cold Referral Scripts', 'Fix resume parsing & convert LinkedIn cold DMs.', '#10B981');
      ATS_CHECKLIST_ITEMS.forEach((item, i) => {
        ensureSpace(22);
        doc.fillColor('#0F172A').font('Helvetica').fontSize(9).text(`[ ] ${i + 1}. ${pdfSafe(item)}`, margin + 8, doc.y, { width: contentW - 16 });
        doc.y += 4;
      });
      doc.y += 8;
      DSA_REFERRAL_SCRIPTS.forEach((s) => {
        ensureSpace(50);
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(9.5).text(pdfSafe(s.title), margin + 8, doc.y);
        doc.fillColor('#334155').font('Helvetica').fontSize(8.8).text(pdfSafe(s.body), margin + 8, doc.y + 2, { width: contentW - 16 });
        doc.y += 8;
      });
    } else if (kit.slug === 'focus-kit') {
      drawCover(
        '7-DAY DOPAMINE DETOX & FOCUS PROTOCOL',
        'Structured Daily Missions, Phone Lockout Protocol & Zero-Scroll Replacement Menu',
        [
          '7-Day Progressive Focus Reset Missions (10m -> 90m Deep Work)',
          '6-Step Phone Lockout Environment Protocol',
          'Urge Replacement Menu (zero-scrolling swaps)',
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', '7-Day Focus Reset Missions', 'Follow one mission per day without breaking the chain.', '#38BDF8');
      drawStripedTable(
        [
          { label: 'Day', width: 45 },
          { label: 'Phase', width: 115 },
          { label: 'Daily Mission', width: contentW - 160 },
        ],
        FOCUS_MISSIONS.map((m) => [`Day ${m.day}`, m.phase, m.mission]),
        '#0F172A'
      );
      drawSectionBanner('SECTION 2', 'Phone Lockout Protocol & Urge Replacement Menu', 'Remove friction from focus and add friction to distractions.', '#10B981');
      PHONE_LOCKOUT_STEPS.forEach((s) => {
        ensureSpace(36);
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(9.5).text(pdfSafe(s.platform), margin + 8, doc.y);
        s.steps.forEach((st, idx) => {
          ensureSpace(18);
          doc.fillColor('#0F172A').font('Helvetica').fontSize(8.8).text(`${idx + 1}. ${pdfSafe(st)}`, margin + 14, doc.y + 2, { width: contentW - 24 });
        });
        doc.y += 6;
      });
      doc.y += 8;
      drawStripedTable(
        [
          { label: 'Trigger', width: 155 },
          { label: 'Zero-Scroll Replacement Swaps', width: contentW - 155 },
        ],
        REPLACEMENT_MENU.map((r) => [r.trigger, r.swaps.join(' | ')]),
        '#065F46'
      );
    } else if (kit.slug === 'creator-kit') {
      drawCover(
        'CREATOR REELS & SHORTS SCRIPT VAULT',
        '30 Viral Hooks, Script Frameworks, Ready-to-Film Scripts & 12-Point Retention Audit',
        [
          `${VIRAL_HOOKS.length} Plug-and-Play Viral Opening Hooks`,
          `${CREATOR_SCRIPT_FRAMEWORKS.length} High-Retention Script Frameworks`,
          `${CREATOR_SCRIPTS.length} Complete Niche Scripts`,
          `${RETENTION_CHECKLIST.length}-Point Pre-Publish Retention Checklist`,
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', '30 Viral Opening Hooks', 'Stop the scroll in the first 1.5 seconds.', '#EC4899');
      VIRAL_HOOKS.forEach((h, i) => {
        ensureSpace(20);
        doc.fillColor('#0F172A').font('Helvetica').fontSize(9).text(`${i + 1}. [${pdfSafe(h.angle)}] ${pdfSafe(h.hook)}`, margin + 8, doc.y, { width: contentW - 16 });
        doc.y += 3;
      });
      doc.y += 8;
      drawSectionBanner('SECTION 2', 'Ready-to-Film Scripts & Retention Checklist', 'Hook -> Value -> Loop -> CTA.', '#8B5CF6');
      drawStripedTable(
        [
          { label: 'Category', width: 85 },
          { label: 'Title', width: 130 },
          { label: 'Full Script', width: contentW - 215 },
        ],
        CREATOR_SCRIPTS.map((s) => [s.cat, s.title, s.body]),
        '#4C1D95'
      );
      RETENTION_CHECKLIST.forEach((c, i) => {
        ensureSpace(20);
        doc.fillColor('#0F172A').font('Helvetica').fontSize(9).text(`[ ] ${i + 1}. ${pdfSafe(c)}`, margin + 8, doc.y, { width: contentW - 16 });
        doc.y += 3;
      });
    }

    // Stamp running header & footer on every page except cover (page 0)
    const range = doc.bufferedPageRange();
    const totalPages = range.count;
    for (let i = 1; i < totalPages; i++) {
      doc.switchToPage(i);
      doc.save();
      // Header line
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text(
        pdfSafe(`${kit.name} — Ascension Protocol`),
        margin,
        24,
        { width: contentW / 2 }
      );
      doc.fillColor('#64748B').font('Helvetica').fontSize(8).text(
        pdfSafe(`Order: ${orderId}`),
        margin + contentW / 2,
        24,
        { width: contentW / 2, align: 'right' }
      );
      doc.moveTo(margin, 38).lineTo(pageW - margin, 38).lineWidth(0.5).stroke('#CBD5E1');

      // Footer line
      doc.moveTo(margin, pageH - 36).lineTo(pageW - margin, pageH - 36).lineWidth(0.5).stroke('#CBD5E1');
      doc.fillColor('#64748B').font('Helvetica').fontSize(8).text(
        'https://ascensions.in | support@ascensions.in',
        margin,
        pageH - 28,
        { width: contentW / 2 }
      );
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8).text(
        `Page ${i + 1} of ${totalPages}`,
        margin + contentW / 2,
        pageH - 28,
        { width: contentW / 2, align: 'right' }
      );
      doc.restore();
    }

    doc.end();
  });
}
