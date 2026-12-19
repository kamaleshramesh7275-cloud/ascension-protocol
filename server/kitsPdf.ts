import fs from 'fs';
import PDFDocument from 'pdfkit';
import {
  KitMeta,
  NEET_ASSERTION_RULES,
} from './kitsData';
import {
  NEET_TRAPS_FULL,
  NEET_HORMONES_ENZYMES_FULL,
  NEET_AR_DRILLS,
  NEET_FORMULA_REAGENTS_FULL,
  NEET_VALUES_FULL,
  NEET_ALL_CHAPTERS_ROI,
} from './neetVaultData';
import {
  DSA_PATTERNS_FULL,
  CS_CORE_QA_FULL,
  SQL_PATTERNS_FULL,
  DSA_SYS_DESIGN_FULL,
  DSA_STAR_FULL,
  ATS_CHECKLIST_FULL,
  DSA_REFERRAL_FULL,
} from './dsaVaultData';
import {
  FOCUS_MISSIONS_FULL,
  PHONE_LOCKOUT_FULL,
  REPLACEMENT_MENU_FULL,
  ANTI_DISTRACTION_SCIENCE,
} from './focusVaultData';
import {
  VIRAL_HOOKS_FULL,
  CREATOR_FRAMEWORKS_FULL,
  CREATOR_SCRIPTS_FULL,
  CREATOR_RETENTION_FULL,
  CREATOR_30DAY_CALENDAR,
} from './creatorVaultData';
import { getKitAssets, getAssetDiskPath, type KitAssetItem } from './kitAssets';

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
    .replace(/ω/g, 'w')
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
    rows.push(['Type', 'Title / Topic', 'Clue / Question', 'Complexity / Answer', 'Details / Problems']);
    for (const p of DSA_PATTERNS_FULL) {
      rows.push(['DSA Pattern', p.name, p.clues, p.complexity, `${p.skeleton} | ${p.problems.join('; ')}`]);
    }
    for (const q of CS_CORE_QA_FULL) {
      rows.push(['CS Core Q&A', q.topic, q.q, q.a, '']);
    }
    for (const s of SQL_PATTERNS_FULL) {
      rows.push(['SQL Pattern', s.pattern, s.use, s.example, '']);
    }
    for (const d of DSA_SYS_DESIGN_FULL) {
      rows.push(['System Design', d.title, d.scale, d.flow, '']);
    }
    for (const s of DSA_STAR_FULL) {
      rows.push(['STAR Behavioural', s.q, s.star, '', '']);
    }
  } else if (kit.slug === 'focus-reset') {
    rows.push(['Type', 'Phase / Trigger', 'Title / Duration', 'Exact Task / Swap', 'Why It Works']);
    for (const m of FOCUS_MISSIONS_FULL) {
      rows.push([`Day ${m.day}`, m.phase, `${m.title} (${m.targetMins}m)`, m.task, m.why]);
    }
    for (const r of REPLACEMENT_MENU_FULL) {
      rows.push(['Urge Replacement', r.trigger, r.duration, r.swaps.join('; '), 'Zero-scrolling swap']);
    }
    for (const s of ANTI_DISTRACTION_SCIENCE) {
      rows.push(['Focus Science', s.principle, '', s.action, '']);
    }
  } else if (kit.slug === 'creator-deal-kit') {
    rows.push(['Type', 'Angle / Category', 'Hook / Title', 'Body / Structure', 'Goal / Notes']);
    for (const h of VIRAL_HOOKS_FULL) {
      rows.push(['Viral Hook', h.angle, h.hook, '', '']);
    }
    for (const f of CREATOR_FRAMEWORKS_FULL) {
      rows.push(['Framework', f.name, f.bestFor, f.structure, '']);
    }
    for (const s of CREATOR_SCRIPTS_FULL) {
      rows.push(['Reel Script', s.cat, s.title, s.body, '']);
    }
    for (const c of CREATOR_30DAY_CALENDAR) {
      rows.push(['30-Day Plan', c.week, c.pillar, c.format, c.goal]);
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
        Title: pdfSafe(`${kit.name} — Complete Visual Edition`),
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

      doc.roundedRect(margin + 8, 72, 240, 26, 4).fill('#1E293B');
      doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(10).text(pdfSafe(badgeText), margin + 18, 80);

      doc.fillColor('#F8FAFC').font('Helvetica-Bold').fontSize(27).text(pdfSafe(kit.name), margin + 8, 128, {
        width: contentW - 16,
      });
      doc.moveDown(0.5);
      doc.fillColor('#94A3B8').font('Helvetica').fontSize(12.5).text(pdfSafe(subtitle), margin + 8, doc.y, {
        width: contentW - 16,
        lineGap: 4,
      });

      // Highlights box
      const boxY = 290;
      doc.roundedRect(margin + 8, boxY, contentW - 16, 285, 10).fillAndStroke('#1E293B', '#334155');
      doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(12).text('WHAT IS INSIDE THIS HANDBOOK', margin + 26, boxY + 22);
      let hy = boxY + 50;
      for (const h of highlights) {
        doc.circle(margin + 32, hy + 5, 3).fill('#38BDF8');
        doc.fillColor('#E2E8F0').font('Helvetica').fontSize(10.8).text(pdfSafe(h), margin + 46, hy, {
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
          doc.fillColor('#F8FAFC').font('Helvetica-Bold').fontSize(8.4).text(pdfSafe(col.label), x + padX, y + 7, {
            width: col.width - padX * 2,
          });
          x += col.width;
        }
        doc.y = y + h;
      };

      ensureSpace(50);
      drawHeaderRow();

      rows.forEach((row, idx) => {
        doc.font('Helvetica').fontSize(8.0);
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
            .fontSize(8.0)
            .text(pdfSafe(row[i] ?? ''), x + padX, y + padY, {
              width: headers[i].width - padX * 2,
            });
          x += headers[i].width;
        }
        doc.y = y + maxH;
      });
      doc.y += 10;
    };

    const drawEmbeddedVisuals = (assets: KitAssetItem[]) => {
      if (!assets.length) return;
      doc.addPage();
      doc.y = 66;
      drawSectionBanner(
        'VISUAL DIAGRAMS',
        `High-Resolution Reference Diagrams (${assets.length} Plates)`,
        'Real textbook diagrams (CC/Public Domain) + crisp 300-DPI analytical plots.',
        '#0EA5E9'
      );

      assets.forEach((asset, idx) => {
        const diskPath = getAssetDiskPath(asset);
        if (!fs.existsSync(diskPath)) return;

        // Place 2 visual cards per page comfortably (~310pt each)
        const cardH = 318;
        const imgBoxH = 224;
        if (idx > 0 && doc.y + cardH > bottomLimit) {
          doc.addPage();
          doc.y = 66;
        }
        const y = doc.y;
        doc.roundedRect(margin, y, contentW, cardH, 8).fillAndStroke('#FFFFFF', '#CBD5E1');
        // Title strip
        doc.roundedRect(margin, y, contentW, 24, 6).fill('#0F172A');
        doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(9.2).text(pdfSafe(asset.title), margin + 12, y + 7, { width: contentW - 130 });
        doc.fillColor('#94A3B8').font('Helvetica').fontSize(7.8).text(pdfSafe(asset.category), margin + contentW - 125, y + 8, { width: 115, align: 'right' });

        // Image area
        try {
          doc.image(diskPath, margin + 14, y + 30, {
            fit: [contentW - 28, imgBoxH],
            align: 'center',
            valign: 'center',
          });
        } catch {}

        // Caption & Credit
        const capY = y + 30 + imgBoxH + 6;
        doc.moveTo(margin + 12, capY - 2).lineTo(margin + contentW - 12, capY - 2).lineWidth(0.5).stroke('#E2E8F0');
        doc.fillColor('#1E293B').font('Helvetica').fontSize(7.8).text(pdfSafe(asset.caption), margin + 12, capY + 2, { width: contentW - 24 });
        doc.fillColor('#64748B').font('Helvetica-Oblique').fontSize(7.0).text(pdfSafe(asset.credit), margin + 12, y + cardH - 13, { width: contentW - 24 });

        doc.y = y + cardH + 14;
      });
    };

    // ==================== 1. NEET 650+ HANDBOOK ====================
    if (kit.slug === 'neet-kit') {
      const assets = getKitAssets('neet-kit');
      drawCover(
        'NEET UG 650+ NCERT RANKER EDITION',
        'Complete Last-30-Day Trap Eliminator, Rapid Revision Tables, Assertion-Reason Drills & Real Textbook Diagrams (Class 11 & 12 PCB)',
        [
          `${NEET_TRAPS_FULL.length} Verified NCERT Trap Lines vs Actual Facts (Botany, Zoology, Chemistry, Physics)`,
          `${NEET_HORMONES_ENZYMES_FULL.length} Hormones & Enzymes Master Exam Table (Source + Action + Disorder)`,
          `${assets.length} Real Textbook Diagrams & 300-DPI Analytical Plots (Nephron, Heart, Sarcomere, Kranz, ECG, O2, Enzymes, LCR/p-n)`,
          `6-Rule Assertion-Reason Framework + ${NEET_AR_DRILLS.length} Solved NEET A/R Drills`,
          `${NEET_FORMULA_REAGENTS_FULL.length} Physics Formula & Organic Reagent Sheets + ${NEET_VALUES_FULL.length} Ecology/Values Tables`,
          `Complete ${NEET_ALL_CHAPTERS_ROI.length}-Unit Chapter ROI Matrix across Class 11 & 12 PCB`,
        ]
      );

      doc.addPage();
      doc.y = 66;
      drawSectionBanner('HANDBOOK MAP', 'Table of Contents & Revision Protocol', 'Use this 15-minute daily loop for maximum negative-marking elimination.', '#38BDF8');
      drawStripedTable(
        [
          { label: 'Part', width: 75 },
          { label: 'Section Title', width: 290 },
          { label: 'Focus', width: contentW - 365 },
        ],
        [
          ['Section 1', `6-Rule Assertion-Reason Framework & ${NEET_AR_DRILLS.length} Solved Drills`, 'Eliminate A/R confusion'],
          ['Section 2', `${NEET_TRAPS_FULL.length} NCERT Trap Lines vs Actual Facts (PCB)`, 'Botany, Zoology, Chem, Physics'],
          ['Section 3', `${NEET_HORMONES_ENZYMES_FULL.length} Hormones & Enzymes Rapid Exam Table`, 'Endocrine, GI, Biotech, DNA'],
          ['Section 4', `${assets.length} Real Textbook Diagrams & 300-DPI Plots`, 'Visual last-day revision'],
          ['Section 5', `${NEET_FORMULA_REAGENTS_FULL.length} Physics Formulas, Organic Reagents & Trends`, 'PCC, LiAlH4, Named Rxns, LCR'],
          ['Section 6', `${NEET_VALUES_FULL.length} High-Yield Numbers, Scientists & Ecology Data`, 'HGP, GFR, Biodiversity, Acts'],
          ['Section 7', `${NEET_ALL_CHAPTERS_ROI.length}-Unit Full Chapter ROI Matrix (Class 11 & 12)`, 'Tier-A & Tier-B weightage'],
        ],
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
        doc.roundedRect(margin, y, contentW, 20, 4).fill('#F1F5F9');
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8.2).text(header, margin + 10, y + 6, { width: contentW - 20 });
        const ty = y + 24;
        doc.rect(margin + 8, ty, 3, trapH + 2).fill('#EF4444');
        doc.fillColor('#B91C1C').font('Helvetica-Bold').fontSize(8.6).text(trapLine, margin + 16, ty, { width: contentW - 28 });
        const fy = ty + trapH + 6;
        doc.rect(margin + 8, fy, 3, factH + 2).fill('#10B981');
        doc.fillColor('#065F46').font('Helvetica').fontSize(8.6).text(factLine, margin + 16, fy, { width: contentW - 28 });
        doc.y = y + cardH + 7;
      });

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

      drawEmbeddedVisuals(assets);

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

      drawSectionBanner('SECTION 7', `Complete ${NEET_ALL_CHAPTERS_ROI.length}-Unit Chapter ROI Matrix (Class 11 & 12)`, 'Prioritize Tier-A units first for maximum score jump.', '#1E293B');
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
      const assets = getKitAssets('dsa-kit');
      drawCover(
        'FAANG & PRODUCT PLACEMENT EDITION',
        '20 Coding Patterns, 28 CS Core Q&As, 8 SQL Patterns, 10 System Design Blueprints, STAR Answers & 6 High-Res Technical Diagrams',
        [
          `${DSA_PATTERNS_FULL.length} Core DSA Patterns with Triggers, Skeletons & 80+ Must-Solve Problems`,
          `${CS_CORE_QA_FULL.length} Rapid CS Core Q&As (OS, DBMS, Networks, OOP)`,
          `${SQL_PATTERNS_FULL.length} High-Frequency SQL Interview Query Patterns`,
          `${DSA_SYS_DESIGN_FULL.length} Scalable System Design Blueprints + ${DSA_STAR_FULL.length} STAR Answers`,
          `${assets.length} Visual Architecture & Data-Structure Diagrams (Big-O, Trees, BFS/DFS, Hash, SysArch, B-Tree)`,
          `${ATS_CHECKLIST_FULL.length}-Point ATS Resume Audit + ${DSA_REFERRAL_FULL.length} Cold Referral DM/Email Scripts`,
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', `${DSA_PATTERNS_FULL.length} Core DSA Coding Patterns`, 'Identify the right pattern in 60 seconds from problem constraints.', '#38BDF8');
      drawStripedTable(
        [
          { label: 'Pattern', width: 105 },
          { label: 'Trigger Clues', width: 140 },
          { label: 'Complexity', width: 66 },
          { label: 'Core Skeleton & Must-Solve Problems', width: contentW - 311 },
        ],
        DSA_PATTERNS_FULL.map((p) => [p.name, p.clues, p.complexity, `${p.skeleton} | Problems: ${p.problems.join(', ')}`]),
        '#0F172A'
      );

      drawEmbeddedVisuals(assets);

      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 2', `CS Core Rapid Q&A (${CS_CORE_QA_FULL.length} Questions)`, 'OS, DBMS, Computer Networks & OOP.', '#8B5CF6');
      drawStripedTable(
        [
          { label: 'Topic', width: 55 },
          { label: 'Question', width: 160 },
          { label: 'Crisp Interview Answer', width: contentW - 215 },
        ],
        CS_CORE_QA_FULL.map((q) => [q.topic, q.q, q.a]),
        '#4C1D95'
      );

      drawSectionBanner('SECTION 3', `SQL Query Patterns (${SQL_PATTERNS_FULL.length} Must-Knows)`, 'Window functions, anti-joins, duplicates & CTEs.', '#0284C7');
      drawStripedTable(
        [
          { label: 'Pattern', width: 115 },
          { label: 'Use Case', width: 105 },
          { label: 'SQL Query Template', width: contentW - 220 },
        ],
        SQL_PATTERNS_FULL.map((s) => [s.pattern, s.use, s.example]),
        '#075985'
      );

      drawSectionBanner('SECTION 4', `System Design Blueprints (${DSA_SYS_DESIGN_FULL.length} Case Studies)`, 'URL Shortener, Rate Limiter, WhatsApp, Instagram, Uber & more.', '#0F172A');
      drawStripedTable(
        [
          { label: 'System', width: 115 },
          { label: 'Scale / SLA', width: 105 },
          { label: 'Key Architecture Flow', width: contentW - 220 },
        ],
        DSA_SYS_DESIGN_FULL.map((s) => [s.title, s.scale, s.flow]),
        '#0F172A'
      );

      drawSectionBanner('SECTION 5', `STAR Behavioural Answers (${DSA_STAR_FULL.length}) & ATS / Referrals`, 'Ready-to-speak answers, resume audit & cold referral templates.', '#10B981');
      drawStripedTable(
        [
          { label: 'Interview Question', width: 155 },
          { label: 'STAR Answer Structure', width: contentW - 155 },
        ],
        DSA_STAR_FULL.map((s) => [s.q, s.star]),
        '#065F46'
      );
      ATS_CHECKLIST_FULL.forEach((item, i) => {
        ensureSpace(20);
        doc.fillColor('#0F172A').font('Helvetica').fontSize(8.8).text(`[ ] ${i + 1}. ${pdfSafe(item)}`, margin + 8, doc.y, { width: contentW - 16 });
        doc.y += 3;
      });
      doc.y += 8;
      DSA_REFERRAL_FULL.forEach((s) => {
        ensureSpace(48);
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(9.2).text(pdfSafe(s.title), margin + 8, doc.y);
        doc.fillColor('#334155').font('Helvetica').fontSize(8.5).text(pdfSafe(s.body), margin + 8, doc.y + 2, { width: contentW - 16 });
        doc.y += 8;
      });
    } else if (kit.slug === 'focus-reset') {
      const assets = getKitAssets('focus-reset');
      drawCover(
        '30-DAY DOPAMINE RESET & FOCUS PROTOCOL',
        'Progressive Daily Missions, 4-Platform Lockout Playbook, Urge-Replacement Menu & Neuroscience Visual Charts',
        [
          `${FOCUS_MISSIONS_FULL.length}-Day Progressive Deep Work Reset (15m -> 180m Deep Focus)`,
          `${assets.length} High-Res Science Visuals (Dopamine Curve, Ultradian Cycle, Habit Loop, Circadian Timeline)`,
          `${PHONE_LOCKOUT_FULL.length}-Platform Lockout Playbook (Android, iOS, Windows, macOS)`,
          `${REPLACEMENT_MENU_FULL.length} Trigger-Based Urge Replacement Menus (Zero-Scroll Swaps)`,
          `${ANTI_DISTRACTION_SCIENCE.length} Core Neuroscience & Habit-Design Principles`,
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', '30-Day Progressive Focus Reset Missions', 'Follow one clear mission per day without breaking the chain.', '#38BDF8');
      drawStripedTable(
        [
          { label: 'Day', width: 42 },
          { label: 'Phase', width: 58 },
          { label: 'Mission & Target', width: 128 },
          { label: 'Exact Daily Task & Why', width: contentW - 228 },
        ],
        FOCUS_MISSIONS_FULL.map((m) => [`Day ${m.day}`, m.phase, `${m.title} (${m.targetMins}m)`, `${m.task} — Why: ${m.why}`]),
        '#0F172A'
      );

      drawEmbeddedVisuals(assets);

      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 2', '4-Platform Phone & Laptop Lockout Playbook', 'Add friction to distractions on Android, iPhone, Windows & macOS.', '#10B981');
      PHONE_LOCKOUT_FULL.forEach((p) => {
        ensureSpace(75);
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(10).text(pdfSafe(p.platform), margin + 8, doc.y);
        p.steps.forEach((st, idx) => {
          ensureSpace(18);
          doc.fillColor('#0F172A').font('Helvetica').fontSize(8.8).text(`${idx + 1}. ${pdfSafe(st)}`, margin + 16, doc.y + 2, { width: contentW - 28 });
        });
        doc.y += 10;
      });

      drawSectionBanner('SECTION 3', 'Urge Replacement Menu & Focus Science', 'Instant zero-scroll swaps when cravings hit.', '#8B5CF6');
      drawStripedTable(
        [
          { label: 'Trigger', width: 130 },
          { label: 'Time', width: 58 },
          { label: 'Zero-Scroll Replacement Swaps', width: contentW - 188 },
        ],
        REPLACEMENT_MENU_FULL.map((r) => [r.trigger, r.duration, r.swaps.join(' | ')]),
        '#4C1D95'
      );
      drawStripedTable(
        [
          { label: 'Scientific Principle', width: 155 },
          { label: 'Practical Action Rule', width: contentW - 155 },
        ],
        ANTI_DISTRACTION_SCIENCE.map((s) => [s.principle, s.action]),
        '#0F172A'
      );
    } else if (kit.slug === 'creator-deal-kit') {
      const assets = getKitAssets('creator-deal-kit');
      drawCover(
        'CREATOR REELS & SHORTS SCRIPT VAULT',
        '60+ Viral Hooks, 6 Script Frameworks, 12 Ready-to-Film Scripts, 30-Day Posting Calendar & 4 Production Visual Guides',
        [
          `${VIRAL_HOOKS_FULL.length} Plug-and-Play Viral Opening Hooks grouped by Psychology`,
          `${assets.length} Visual Production & Analytics Guides (3-Point Lighting, Rule of Thirds, 9:16 Safe Zones, Retention Curve)`,
          `${CREATOR_FRAMEWORKS_FULL.length} High-Retention Script Frameworks + ${CREATOR_SCRIPTS_FULL.length} Full Niche Scripts`,
          `30-Day Content-Pillar Posting Calendar (${CREATOR_30DAY_CALENDAR.length} blocks)`,
          `${CREATOR_RETENTION_FULL.length}-Point Pre-Publish Retention & Audio/Lighting Checklist`,
        ]
      );
      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 1', `${VIRAL_HOOKS_FULL.length} Viral Opening Hooks by Psychological Angle`, 'Stop the scroll in the first 1.5 seconds.', '#EC4899');
      drawStripedTable(
        [
          { label: '#', width: 28 },
          { label: 'Angle', width: 78 },
          { label: 'Fill-in-the-Blank Viral Hook', width: contentW - 106 },
        ],
        VIRAL_HOOKS_FULL.map((h, i) => [String(i + 1), h.angle, h.hook]),
        '#9D174D'
      );

      drawEmbeddedVisuals(assets);

      doc.addPage();
      doc.y = 66;
      drawSectionBanner('SECTION 2', 'High-Retention Script Frameworks & Ready-to-Film Scripts', 'Hook -> Value -> Pattern Interrupt -> CTA.', '#8B5CF6');
      drawStripedTable(
        [
          { label: 'Framework', width: 120 },
          { label: 'Structure', width: 245 },
          { label: 'Best For', width: contentW - 365 },
        ],
        CREATOR_FRAMEWORKS_FULL.map((f) => [f.name, f.structure, f.bestFor]),
        '#4C1D95'
      );
      drawStripedTable(
        [
          { label: 'Niche', width: 85 },
          { label: 'Title', width: 115 },
          { label: 'Full Word-for-Word Script', width: contentW - 200 },
        ],
        CREATOR_SCRIPTS_FULL.map((s) => [s.cat, s.title, s.body]),
        '#0F172A'
      );

      drawSectionBanner('SECTION 3', '30-Day Posting Calendar & Pre-Publish Audit', 'Consistent publishing with zero guesswork.', '#0284C7');
      drawStripedTable(
        [
          { label: 'Schedule', width: 105 },
          { label: 'Content Pillar', width: 125 },
          { label: 'Format', width: 145 },
          { label: 'Goal', width: contentW - 375 },
        ],
        CREATOR_30DAY_CALENDAR.map((c) => [c.week, c.pillar, c.format, c.goal]),
        '#075985'
      );
      CREATOR_RETENTION_FULL.forEach((c, i) => {
        ensureSpace(20);
        doc.fillColor('#0F172A').font('Helvetica').fontSize(8.8).text(`[ ] ${i + 1}. ${pdfSafe(c)}`, margin + 8, doc.y, { width: contentW - 16 });
        doc.y += 3;
      });
    }

    // Stamp running header & footer on every page except cover (page 0)
    const range = doc.bufferedPageRange();
    const totalPages = range.count;
    for (let i = 1; i < totalPages; i++) {
      doc.switchToPage(i);
      doc.save();
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text(
        pdfSafe(`${kit.name} — Ascension Protocol`),
        margin,
        24,
        { width: contentW * 0.72, lineBreak: false }
      );
      doc.fillColor('#64748B').font('Helvetica').fontSize(8).text(
        pdfSafe(`Order: ${orderId}`),
        margin + contentW * 0.72,
        24,
        { width: contentW * 0.28, align: 'right', lineBreak: false }
      );
      doc.moveTo(margin, 38).lineTo(pageW - margin, 38).lineWidth(0.5).stroke('#CBD5E1');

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
