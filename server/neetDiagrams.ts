import type PDFKit from 'pdfkit';

export interface NeetDiagramHtml {
  id: string;
  subject: 'Biology' | 'Chemistry' | 'Physics';
  title: string;
  caption: string;
  svg: string;
}

export const NEET_DIAGRAMS_HTML: NeetDiagramHtml[] = [
  {
    id: 'nephron',
    subject: 'Biology',
    title: '1. Nephron — Filtration, Reabsorption & Counter-Current',
    caption: 'PCT: 70-80% electrolytes + 100% glucose/AA. Descending loop: H2O permeable only. Ascending loop: NaCl permeable only (impermeable to H2O). DCT/CD: ADH & Aldosterone.',
    svg: `<svg viewBox="0 0 640 240" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">NEPHRON: COUNTER-CURRENT &amp; SELECTIVE PERMEABILITY</text>
  <!-- Bowman's Capsule + Glomerulus -->
  <circle cx="85" cy="95" r="32" fill="none" stroke="#f59e0b" stroke-width="3"/>
  <circle cx="85" cy="95" r="18" fill="#ef4444" fill-opacity="0.25" stroke="#ef4444" stroke-width="2"/>
  <text x="52" y="142" fill="#fbbf24" font-size="11" font-family="sans-serif">Glomerulus</text>
  <text x="48" y="155" fill="#94a3b8" font-size="10" font-family="sans-serif">GFR 125 mL/min</text>
  <!-- PCT -->
  <path d="M 117 95 L 220 95" stroke="#38bdf8" stroke-width="6" fill="none"/>
  <text x="148" y="83" fill="#38bdf8" font-size="11" font-weight="bold" font-family="sans-serif">PCT</text>
  <text x="122" y="114" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">70-80% H2O + NaCl</text>
  <text x="122" y="126" fill="#34d399" font-size="9.5" font-family="sans-serif">100% Glucose/AA</text>
  <!-- Loop of Henle -->
  <path d="M 220 95 L 220 195 Q 220 215 245 215 L 295 215 Q 320 215 320 195 L 320 95" stroke="#818cf8" stroke-width="6" fill="none"/>
  <text x="155" y="170" fill="#a5b4fc" font-size="10" font-family="sans-serif">Desc: H2O OUT</text>
  <text x="155" y="182" fill="#f87171" font-size="9.5" font-family="sans-serif">(No NaCl)</text>
  <text x="330" y="165" fill="#34d399" font-size="10" font-family="sans-serif">Asc: NaCl OUT</text>
  <text x="330" y="177" fill="#f87171" font-size="9.5" font-family="sans-serif">(Impermeable H2O)</text>
  <text x="235" y="232" fill="#fbbf24" font-size="10" font-family="sans-serif">Medulla: 1200 mOsmol/L</text>
  <!-- DCT -->
  <path d="M 320 95 L 445 95" stroke="#2dd4bf" stroke-width="6" fill="none"/>
  <text x="368" y="83" fill="#2dd4bf" font-size="11" font-weight="bold" font-family="sans-serif">DCT</text>
  <text x="332" y="114" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">Aldosterone: Na+ reabsorb</text>
  <text x="332" y="126" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">ADH: facultative H2O</text>
  <!-- Collecting Duct -->
  <path d="M 445 95 L 490 95 L 490 215" stroke="#f472b6" stroke-width="7" fill="none"/>
  <text x="502" y="120" fill="#f472b6" font-size="11" font-weight="bold" font-family="sans-serif">Collecting Duct</text>
  <text x="502" y="136" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">Urea out -&gt; interstitium</text>
  <text x="502" y="150" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">ADH -&gt; concentrated urine</text>
  <text x="502" y="164" fill="#34d399" font-size="9.5" font-family="sans-serif">4x concentrated (1200)</text>
</svg>`
  },
  {
    id: 'sarcomere',
    subject: 'Biology',
    title: '2. Sarcomere Contraction — Which Bands Shorten?',
    caption: 'TRAP: A-band NEVER shortens! I-band, H-zone, and Z-to-Z distance (Sarcomere) SHORTEN during contraction.',
    svg: `<svg viewBox="0 0 640 210" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">SARCOMERE: SLIDING FILAMENT BANDS</text>
  <!-- Z-lines -->
  <line x1="70" y1="50" x2="70" y2="155" stroke="#fbbf24" stroke-width="5"/>
  <line x1="570" y1="50" x2="570" y2="155" stroke="#fbbf24" stroke-width="5"/>
  <text x="55" y="43" fill="#fbbf24" font-size="11" font-weight="bold" font-family="sans-serif">Z-line</text>
  <text x="555" y="43" fill="#fbbf24" font-size="11" font-weight="bold" font-family="sans-serif">Z-line</text>
  <!-- Actin (Thin) -->
  <line x1="70" y1="75" x2="250" y2="75" stroke="#38bdf8" stroke-width="4"/>
  <line x1="70" y1="130" x2="250" y2="130" stroke="#38bdf8" stroke-width="4"/>
  <line x1="390" y1="75" x2="570" y2="75" stroke="#38bdf8" stroke-width="4"/>
  <line x1="390" y1="130" x2="570" y2="130" stroke="#38bdf8" stroke-width="4"/>
  <!-- Myosin (Thick) -->
  <rect x="180" y="95" width="280" height="14" rx="4" fill="#ef4444"/>
  <line x1="320" y1="60" x2="320" y2="145" stroke="#94a3b8" stroke-dasharray="4,3" stroke-width="2"/>
  <text x="308" y="54" fill="#94a3b8" font-size="10" font-family="sans-serif">M-line</text>
  <!-- Brackets -->
  <line x1="180" y1="170" x2="460" y2="170" stroke="#f87171" stroke-width="2"/>
  <text x="235" y="185" fill="#f87171" font-size="11" font-weight="bold" font-family="sans-serif">A-band (CONSTANT — Never shortens)</text>
  <line x1="250" y1="145" x2="390" y2="145" stroke="#34d399" stroke-width="2"/>
  <text x="265" y="158" fill="#34d399" font-size="10" font-weight="bold" font-family="sans-serif">H-zone (SHORTENS)</text>
  <text x="95" y="168" fill="#38bdf8" font-size="10" font-weight="bold" font-family="sans-serif">I-band (SHORTENS)</text>
  <text x="475" y="168" fill="#38bdf8" font-size="10" font-weight="bold" font-family="sans-serif">I-band (SHORTENS)</text>
</svg>`
  },
  {
    id: 'o2-curve',
    subject: 'Biology',
    title: '3. Oxyhaemoglobin Dissociation Curve — Bohr Effect',
    caption: 'Sigmoidal curve. Right shift (dissociation at tissues): High pCO2, High H+ (Low pH), High Temp, High 2,3-BPG. Left shift (alveoli): Low pCO2, High pH, Low Temp.',
    svg: `<svg viewBox="0 0 640 230" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">OXYHAEMOGLOBIN DISSOCIATION CURVE (SIGMOID)</text>
  <!-- Axes -->
  <line x1="70" y1="190" x2="370" y2="190" stroke="#94a3b8" stroke-width="2"/>
  <line x1="70" y1="45" x2="70" y2="190" stroke="#94a3b8" stroke-width="2"/>
  <text x="165" y="212" fill="#cbd5e1" font-size="11" font-family="sans-serif">pO2 (mm Hg)</text>
  <text x="15" y="130" fill="#cbd5e1" font-size="11" font-family="sans-serif" transform="rotate(-90 25 130)">% Hb Sat</text>
  <!-- Left shift (green) -->
  <path d="M 70 190 Q 115 65 200 55 L 350 52" stroke="#34d399" stroke-width="2.5" stroke-dasharray="5,4" fill="none"/>
  <!-- Normal (cyan) -->
  <path d="M 70 190 Q 145 95 235 60 L 350 55" stroke="#38bdf8" stroke-width="3" fill="none"/>
  <!-- Right shift (red) -->
  <path d="M 70 190 Q 185 125 275 72 L 350 60" stroke="#f87171" stroke-width="2.5" stroke-dasharray="5,4" fill="none"/>
  <!-- Legend / Rules -->
  <rect x="390" y="48" width="230" height="72" rx="6" fill="#1e293b" stroke="#34d399"/>
  <text x="402" y="67" fill="#34d399" font-size="11" font-weight="bold" font-family="sans-serif">LEFT SHIFT (Alveoli / Foetal Hb)</text>
  <text x="402" y="84" fill="#cbd5e1" font-size="10" font-family="sans-serif">High pO2, Low pCO2, Low H+ (High pH)</text>
  <text x="402" y="100" fill="#cbd5e1" font-size="10" font-family="sans-serif">Low Temp -&gt; Association favoured</text>
  <rect x="390" y="132" width="230" height="72" rx="6" fill="#1e293b" stroke="#f87171"/>
  <text x="402" y="151" fill="#f87171" font-size="11" font-weight="bold" font-family="sans-serif">RIGHT SHIFT (Tissues / Bohr Effect)</text>
  <text x="402" y="168" fill="#cbd5e1" font-size="10" font-family="sans-serif">Low pO2, High pCO2, High H+ (Low pH)</text>
  <text x="402" y="184" fill="#cbd5e1" font-size="10" font-family="sans-serif">High Temp -&gt; O2 Dissociation</text>
</svg>`
  },
  {
    id: 'enzyme-inhibition',
    subject: 'Biology',
    title: '4. Enzyme Kinetics — Competitive vs Non-Competitive Inhibition',
    caption: 'Competitive (e.g., Malonate on Succinate Dehydrogenase): Km INCREASES, Vmax UNCHANGED. Non-competitive: Km UNCHANGED, Vmax DECREASES.',
    svg: `<svg viewBox="0 0 640 220" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">ENZYME INHIBITION: Vmax &amp; Km COMPARISON</text>
  <line x1="70" y1="185" x2="360" y2="185" stroke="#94a3b8" stroke-width="2"/>
  <line x1="70" y1="45" x2="70" y2="185" stroke="#94a3b8" stroke-width="2"/>
  <line x1="70" y1="62" x2="350" y2="62" stroke="#64748b" stroke-dasharray="4,3" stroke-width="1.5"/>
  <text x="38" y="66" fill="#94a3b8" font-size="10" font-family="sans-serif">Vmax</text>
  <text x="180" y="205" fill="#cbd5e1" font-size="11" font-family="sans-serif">Substrate [S]</text>
  <!-- Normal -->
  <path d="M 70 185 Q 110 70 350 65" stroke="#34d399" stroke-width="3" fill="none"/>
  <!-- Competitive (same Vmax, shifted right = higher Km) -->
  <path d="M 70 185 Q 175 88 350 67" stroke="#fbbf24" stroke-width="2.5" fill="none"/>
  <!-- Non-competitive (lower Vmax) -->
  <path d="M 70 185 Q 125 125 350 120" stroke="#f87171" stroke-width="2.5" fill="none"/>
  <!-- Box -->
  <rect x="380" y="52" width="240" height="130" rx="8" fill="#1e293b" stroke="#334155"/>
  <text x="395" y="75" fill="#34d399" font-size="11" font-weight="bold" font-family="sans-serif">Normal Enzyme</text>
  <text x="395" y="92" fill="#cbd5e1" font-size="10" font-family="sans-serif">Km = [S] at Vmax / 2</text>
  <text x="395" y="114" fill="#fbbf24" font-size="11" font-weight="bold" font-family="sans-serif">Competitive (Malonate vs Succinate)</text>
  <text x="395" y="130" fill="#cbd5e1" font-size="10" font-family="sans-serif">Vmax: SAME | Km: INCREASES</text>
  <text x="395" y="152" fill="#f87171" font-size="11" font-weight="bold" font-family="sans-serif">Non-Competitive (Cyanide / Heavy ions)</text>
  <text x="395" y="168" fill="#cbd5e1" font-size="10" font-family="sans-serif">Vmax: DECREASES | Km: SAME</text>
</svg>`
  },
  {
    id: 'c4-kranz',
    subject: 'Biology',
    title: '5. C4 Pathway (Hatch & Slack) — Kranz Anatomy Separation',
    caption: 'Mesophyll lacks RuBisCO (has PEPcase). Bundle sheath lacks PEPcase (has RuBisCO, rich in chloroplasts, thick walls, no intercellular spaces). Zero photorespiration!',
    svg: `<svg viewBox="0 0 640 205" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">C4 KRANZ ANATOMY: SPATIAL SEPARATION</text>
  <rect x="30" y="45" width="265" height="140" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
  <text x="45" y="68" fill="#38bdf8" font-size="12" font-weight="bold" font-family="sans-serif">MESOPHYLL CELL</text>
  <text x="45" y="90" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">1. Primary CO2 acceptor: PEP (3C)</text>
  <text x="45" y="110" fill="#34d399" font-size="10.5" font-weight="bold" font-family="sans-serif">2. Enzyme: PEPcase (NO RuBisCO)</text>
  <text x="45" y="130" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">3. First stable product: OAA (4C)</text>
  <text x="45" y="150" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">4. Converts to Malate/Aspartate (4C)</text>
  <text x="45" y="170" fill="#fbbf24" font-size="10" font-family="sans-serif">Regeneration costs 2 ATP per CO2</text>
  <!-- Arrow -->
  <line x1="298" y1="115" x2="342" y2="115" stroke="#fbbf24" stroke-width="3"/>
  <polygon points="342,109 354,115 342,121" fill="#fbbf24"/>
  <rect x="358" y="45" width="252" height="140" rx="10" fill="#1e293b" stroke="#34d399" stroke-width="2"/>
  <text x="373" y="68" fill="#34d399" font-size="12" font-weight="bold" font-family="sans-serif">BUNDLE SHEATH CELL</text>
  <text x="373" y="90" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">1. Decarboxylation releases CO2</text>
  <text x="373" y="110" fill="#34d399" font-size="10.5" font-weight="bold" font-family="sans-serif">2. Enzyme: RuBisCO (NO PEPcase)</text>
  <text x="373" y="130" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">3. Calvin Cycle (C3) runs here</text>
  <text x="373" y="150" fill="#cbd5e1" font-size="10.5" font-family="sans-serif">4. Pyruvate (3C) returns to Mesophyll</text>
  <text x="373" y="170" fill="#f87171" font-size="10" font-family="sans-serif">Total C4 ATP: 30 ATP per Glucose</text>
</svg>`
  },
  {
    id: 'ecg-cardiac',
    subject: 'Biology',
    title: '6. Standard ECG Waves & Heart Sounds',
    caption: 'P = Atrial depolarisation. QRS = Ventricular depolarisation (contraction starts shortly after Q). T = Ventricular repolarisation (end of T = end of systole). LUB = AV closure; DUB = Semilunar closure.',
    svg: `<svg viewBox="0 0 640 190" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">STANDARD ECG: P-QRS-T WAVEFORM</text>
  <!-- ECG trace -->
  <path d="M 30 120 L 90 120 Q 110 92 130 120 L 170 120 L 182 135 L 198 48 L 214 148 L 228 120 L 270 120 Q 300 84 330 120 L 390 120" stroke="#34d399" stroke-width="3" fill="none"/>
  <text x="104" y="88" fill="#fbbf24" font-size="12" font-weight="bold" font-family="sans-serif">P</text>
  <text x="176" y="152" fill="#cbd5e1" font-size="11" font-family="sans-serif">Q</text>
  <text x="193" y="42" fill="#f87171" font-size="12" font-weight="bold" font-family="sans-serif">R</text>
  <text x="210" y="164" fill="#cbd5e1" font-size="11" font-family="sans-serif">S</text>
  <text x="295" y="82" fill="#38bdf8" font-size="12" font-weight="bold" font-family="sans-serif">T</text>
  <!-- Legend -->
  <text x="410" y="65" fill="#fbbf24" font-size="11" font-weight="bold" font-family="sans-serif">P: Atrial Depolarisation</text>
  <text x="410" y="90" fill="#f87171" font-size="11" font-weight="bold" font-family="sans-serif">QRS: Ventricular Depolarisation</text>
  <text x="410" y="115" fill="#38bdf8" font-size="11" font-weight="bold" font-family="sans-serif">T: Ventricular Repolarisation</text>
  <text x="410" y="142" fill="#cbd5e1" font-size="10" font-family="sans-serif">Count QRS = Heart Rate (72/min)</text>
  <text x="410" y="162" fill="#34d399" font-size="10" font-family="sans-serif">Stroke Vol = 70 mL | CO = 5040 mL</text>
</svg>`
  },
  {
    id: 'physics-lcr-pn',
    subject: 'Physics',
    title: '7. Series LCR Resonance & Forward vs Reverse Bias',
    caption: 'At resonance (f0 = 1/(2pi*sqrt(LC))): XL = XC, Z = R (min), I = V/R (max), Phase = 0, Power factor cos(phi) = 1. Diode: Forward = lower barrier, Reverse = wider depletion.',
    svg: `<svg viewBox="0 0 640 190" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:#0f172a;border-radius:10px;border:1px solid #1e293b">
  <text x="20" y="24" fill="#38bdf8" font-size="13" font-weight="bold" font-family="sans-serif">SERIES LCR RESONANCE &amp; P-N JUNCTION</text>
  <!-- LCR Resonance Curve -->
  <line x1="50" y1="160" x2="290" y2="160" stroke="#94a3b8" stroke-width="2"/>
  <line x1="50" y1="50" x2="50" y2="160" stroke="#94a3b8" stroke-width="2"/>
  <path d="M 60 155 Q 140 148 170 60 Q 200 148 280 155" stroke="#fbbf24" stroke-width="3" fill="none"/>
  <line x1="170" y1="60" x2="170" y2="160" stroke="#34d399" stroke-dasharray="4,3"/>
  <text x="160" y="176" fill="#34d399" font-size="11" font-weight="bold" font-family="sans-serif">f0 (Resonance)</text>
  <text x="65" y="65" fill="#fbbf24" font-size="10.5" font-family="sans-serif">Imax = V/R | Zmin = R</text>
  <!-- p-n summary -->
  <rect x="330" y="45" width="285" height="125" rx="8" fill="#1e293b" stroke="#334155"/>
  <text x="345" y="68" fill="#34d399" font-size="11" font-weight="bold" font-family="sans-serif">Forward Bias (p-&gt;+, n-&gt;-)</text>
  <text x="345" y="85" fill="#cbd5e1" font-size="10" font-family="sans-serif">Depletion width DECREASES, barrier drops</text>
  <text x="345" y="102" fill="#cbd5e1" font-size="10" font-family="sans-serif">Majority carrier diffusion -&gt; mA current</text>
  <text x="345" y="125" fill="#f87171" font-size="11" font-weight="bold" font-family="sans-serif">Reverse Bias (p-&gt;-, n-&gt;+)</text>
  <text x="345" y="142" fill="#cbd5e1" font-size="10" font-family="sans-serif">Depletion width INCREASES, Zener = breakdown</text>
  <text x="345" y="159" fill="#cbd5e1" font-size="10" font-family="sans-serif">Minority drift -&gt; uA leakage current</text>
</svg>`
  }
];

/**
 * Draws crisp vector educational diagrams onto the PDFKit document.
 * Places 2 diagrams per A4 page with clean borders and labels.
 */
export function drawNeetDiagramsInPdf(doc: PDFKit.PDFDocument): void {
  const margin = 42;
  const pageWidth = doc.page.width - margin * 2; // ~511

  const drawCard = (y: number, h: number, title: string, caption: string) => {
    doc.save();
    doc.roundedRect(margin, y, pageWidth, h, 8).fillAndStroke('#0F172A', '#334155');
    doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(11).text(title, margin + 14, y + 12, { width: pageWidth - 28 });
    doc.fillColor('#CBD5E1').font('Helvetica').fontSize(8.5).text(caption, margin + 14, y + h - 34, { width: pageWidth - 28 });
    doc.restore();
  };

  // --- PAGE A: Nephron + Sarcomere ---
  doc.addPage();
  let y = 72;

  // Diagram 1: Nephron
  drawCard(
    y,
    290,
    'DIAGRAM 1: NEPHRON - COUNTER-CURRENT & SELECTIVE PERMEABILITY',
    'Key NCERT Trap: Descending limb = permeable to H2O ONLY (impermeable to electrolytes). Ascending limb = permeable to electrolytes ONLY (impermeable to H2O).'
  );
  // Bowman + Glomerulus
  doc.save();
  doc.circle(margin + 65, y + 115, 24).lineWidth(2.5).stroke('#F59E0B');
  doc.circle(margin + 65, y + 115, 13).fillAndStroke('#7F1D1D', '#EF4444');
  doc.fillColor('#FBBF24').font('Helvetica-Bold').fontSize(8.5).text('Glomerulus', margin + 40, y + 145);
  doc.fillColor('#94A3B8').font('Helvetica').fontSize(7.5).text('GFR 125 mL/min', margin + 35, y + 157);
  // PCT
  doc.moveTo(margin + 89, y + 115).lineTo(margin + 185, y + 115).lineWidth(4).stroke('#38BDF8');
  doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(9).text('PCT', margin + 125, y + 100);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('70-80% H2O + NaCl', margin + 100, y + 124);
  doc.fillColor('#34D399').text('100% Glucose/AA', margin + 100, y + 135);
  // Loop of Henle
  doc.moveTo(margin + 185, y + 115).lineTo(margin + 185, y + 215).lineTo(margin + 275, y + 215).lineTo(margin + 275, y + 115).lineWidth(4).stroke('#818CF8');
  doc.fillColor('#A5B4FC').fontSize(8).text('Desc: H2O OUT', margin + 116, y + 180);
  doc.fillColor('#F87171').fontSize(7.5).text('(No NaCl)', margin + 125, y + 191);
  doc.fillColor('#34D399').fontSize(8).text('Asc: NaCl OUT', margin + 284, y + 178);
  doc.fillColor('#F87171').fontSize(7.5).text('(No H2O)', margin + 284, y + 189);
  doc.fillColor('#FBBF24').fontSize(8).text('Medulla: 1200 mOsmol/L', margin + 185, y + 224);
  // DCT + Collecting Duct
  doc.moveTo(margin + 275, y + 115).lineTo(margin + 380, y + 115).lineWidth(4).stroke('#2DD4BF');
  doc.fillColor('#2DD4BF').font('Helvetica-Bold').fontSize(9).text('DCT', margin + 320, y + 100);
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(7.5).text('Aldosterone: Na+', margin + 285, y + 125);
  doc.moveTo(margin + 380, y + 115).lineTo(margin + 410, y + 115).lineTo(margin + 410, y + 220).lineWidth(5).stroke('#F472B6');
  doc.fillColor('#F472B6').font('Helvetica-Bold').fontSize(8.5).text('Collecting Duct', margin + 420, y + 130);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('ADH -> Concentrated', margin + 420, y + 144);
  doc.fillColor('#34D399').text('4x conc. (1200)', margin + 420, y + 156);
  doc.restore();

  // Diagram 2: Sarcomere
  y += 312;
  drawCard(
    y,
    265,
    'DIAGRAM 2: SARCOMERE CONTRACTION (SLIDING FILAMENT THEORY)',
    'Key NCERT Trap: A-band length NEVER changes during contraction. I-band, H-zone, and Sarcomere (Z to Z) all SHORTEN.'
  );
  doc.save();
  // Z lines
  doc.moveTo(margin + 55, y + 60).lineTo(margin + 55, y + 165).lineWidth(4).stroke('#FBBF24');
  doc.moveTo(margin + 455, y + 60).lineTo(margin + 455, y + 165).lineWidth(4).stroke('#FBBF24');
  doc.fillColor('#FBBF24').font('Helvetica-Bold').fontSize(8.5).text('Z-line', margin + 42, y + 48);
  doc.text('Z-line', margin + 442, y + 48);
  // Thin Actin
  doc.moveTo(margin + 55, y + 85).lineTo(margin + 205, y + 85).lineWidth(3).stroke('#38BDF8');
  doc.moveTo(margin + 55, y + 140).lineTo(margin + 205, y + 140).lineWidth(3).stroke('#38BDF8');
  doc.moveTo(margin + 305, y + 85).lineTo(margin + 455, y + 85).lineWidth(3).stroke('#38BDF8');
  doc.moveTo(margin + 305, y + 140).lineTo(margin + 455, y + 140).lineWidth(3).stroke('#38BDF8');
  // Thick Myosin
  doc.rect(margin + 145, y + 105, 220, 14).fill('#EF4444');
  doc.moveTo(margin + 255, y + 70).lineTo(margin + 255, y + 155).lineWidth(1.5).dash(3, { space: 2 }).stroke('#94A3B8').undash();
  doc.fillColor('#94A3B8').fontSize(8).text('M-line', margin + 242, y + 58);
  // Labels
  doc.moveTo(margin + 145, y + 182).lineTo(margin + 365, y + 182).lineWidth(1.5).stroke('#F87171');
  doc.fillColor('#F87171').font('Helvetica-Bold').fontSize(8.5).text('A-BAND (CONSTANT - Never shortens)', margin + 175, y + 188);
  doc.fillColor('#34D399').fontSize(8).text('H-zone (Shortens)', margin + 220, y + 156);
  doc.fillColor('#38BDF8').fontSize(8).text('I-band (Shortens)', margin + 75, y + 174);
  doc.text('I-band (Shortens)', margin + 375, y + 174);
  doc.restore();

  // --- PAGE B: O2 Curve + Enzyme Kinetics ---
  doc.addPage();
  y = 72;

  drawCard(
    y,
    290,
    'DIAGRAM 3: OXYHAEMOGLOBIN DISSOCIATION CURVE (BOHR EFFECT)',
    'Right Shift (Dissociation at tissues): High pCO2, High H+ (Low pH), High Temp. Left Shift (Alveoli): Low pCO2, High pH, Low Temp.'
  );
  doc.save();
  // Axes
  const ax = margin + 55;
  const ay = y + 215;
  doc.moveTo(ax, y + 60).lineTo(ax, ay).lineTo(ax + 210, ay).lineWidth(2).stroke('#94A3B8');
  doc.fillColor('#CBD5E1').fontSize(8).text('% Hb Sat', ax - 40, y + 125);
  doc.text('pO2 (mm Hg)', ax + 75, ay + 10);
  // Curves (quadratic approx via bezier)
  doc.moveTo(ax, ay).bezierCurveTo(ax + 30, y + 110, ax + 85, y + 70, ax + 195, y + 66).lineWidth(2).dash(4, { space: 3 }).stroke('#34D399').undash();
  doc.moveTo(ax, ay).bezierCurveTo(ax + 55, y + 135, ax + 110, y + 78, ax + 195, y + 70).lineWidth(2.5).stroke('#38BDF8');
  doc.moveTo(ax, ay).bezierCurveTo(ax + 90, y + 160, ax + 145, y + 92, ax + 195, y + 76).lineWidth(2).dash(4, { space: 3 }).stroke('#F87171').undash();
  // Legend Boxes
  doc.roundedRect(margin + 285, y + 58, 210, 74, 5).fillAndStroke('#1E293B', '#34D399');
  doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(8.5).text('LEFT SHIFT (Alveoli / Foetal Hb)', margin + 295, y + 68);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('High pO2, Low pCO2, High pH, Low Temp', margin + 295, y + 84);
  doc.text('Favours O2 + Hb -> Oxyhaemoglobin', margin + 295, y + 98);

  doc.roundedRect(margin + 285, y + 144, 210, 74, 5).fillAndStroke('#1E293B', '#F87171');
  doc.fillColor('#F87171').font('Helvetica-Bold').fontSize(8.5).text('RIGHT SHIFT (Tissues / Bohr Effect)', margin + 295, y + 154);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('Low pO2, High pCO2, Low pH, High Temp', margin + 295, y + 170);
  doc.text('Favours O2 dissociation to tissues', margin + 295, y + 184);
  doc.restore();

  y += 312;
  drawCard(
    y,
    275,
    'DIAGRAM 4: ENZYME INHIBITION + C4 KRANZ ANATOMY',
    'Competitive (Malonate vs Succinate): Km increases, Vmax constant. C4 Kranz: Mesophyll has PEPcase (no RuBisCO); Bundle Sheath has RuBisCO (no PEPcase).'
  );
  doc.save();
  // Mini Enzyme graph on left
  const gx = margin + 45;
  const gy = y + 205;
  doc.moveTo(gx, y + 60).lineTo(gx, gy).lineTo(gx + 175, gy).lineWidth(1.5).stroke('#94A3B8');
  doc.moveTo(gx, y + 75).lineTo(gx + 170, y + 75).dash(3, { space: 2 }).stroke('#64748B').undash();
  doc.fillColor('#94A3B8').fontSize(7.5).text('Vmax', gx - 28, y + 72);
  doc.moveTo(gx, gy).bezierCurveTo(gx + 25, y + 85, gx + 75, y + 78, gx + 165, y + 77).lineWidth(2).stroke('#34D399');
  doc.moveTo(gx, gy).bezierCurveTo(gx + 65, y + 115, gx + 105, y + 84, gx + 165, y + 79).lineWidth(2).stroke('#FBBF24');
  doc.moveTo(gx, gy).bezierCurveTo(gx + 40, y + 145, gx + 95, y + 135, gx + 165, y + 132).lineWidth(2).stroke('#F87171');
  doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(7.5).text('Normal', gx + 15, y + 212);
  doc.fillColor('#FBBF24').text('Comp (Km up)', gx + 58, y + 212);
  doc.fillColor('#F87171').text('Non-Comp (Vmax down)', gx + 122, y + 212);

  // Kranz Anatomy summary on right
  doc.roundedRect(margin + 245, y + 58, 250, 74, 5).fillAndStroke('#1E293B', '#38BDF8');
  doc.fillColor('#38BDF8').font('Helvetica-Bold').fontSize(8.5).text('C4 MESOPHYLL CELL', margin + 255, y + 67);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('Enzyme: PEPcase (NO RuBisCO)', margin + 255, y + 82);
  doc.text('Acceptor: PEP (3C) -> First product: OAA (4C)', margin + 255, y + 95);
  doc.text('ATP for regeneration: 2 ATP / CO2', margin + 255, y + 108);

  doc.roundedRect(margin + 245, y + 142, 250, 74, 5).fillAndStroke('#1E293B', '#34D399');
  doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(8.5).text('C4 BUNDLE SHEATH CELL', margin + 255, y + 151);
  doc.fillColor('#E2E8F0').font('Helvetica').fontSize(7.5).text('Enzyme: RuBisCO (NO PEPcase)', margin + 255, y + 166);
  doc.text('Calvin Cycle runs here (Zero photorespiration)', margin + 255, y + 179);
  doc.text('Total C4 cost: 30 ATP + 12 NADPH per Glucose', margin + 255, y + 192);
  doc.restore();

  // --- PAGE C: ECG + Physics LCR ---
  doc.addPage();
  y = 72;

  drawCard(
    y,
    265,
    'DIAGRAM 5: STANDARD ECG (P-QRS-T) & CARDIAC CYCLE',
    'P = Atrial depolarisation. QRS = Ventricular depolarisation. T = Ventricular repolarisation. Heart Rate = count of QRS complexes per minute.'
  );
  doc.save();
  const ex = margin + 35;
  const ey = y + 155;
  doc.moveTo(ex, ey).lineTo(ex + 50, ey)
    .bezierCurveTo(ex + 65, ey - 28, ex + 75, ey - 28, ex + 90, ey)
    .lineTo(ex + 120, ey).lineTo(ex + 130, ey + 15).lineTo(ex + 144, ey - 72).lineTo(ex + 158, ey + 26).lineTo(ex + 170, ey)
    .lineTo(ex + 205, ey)
    .bezierCurveTo(ex + 225, ey - 34, ex + 245, ey - 34, ex + 265, ey)
    .lineTo(ex + 305, ey)
    .lineWidth(2.5).stroke('#34D399');
  doc.fillColor('#FBBF24').font('Helvetica-Bold').fontSize(9).text('P', ex + 67, ey - 42);
  doc.fillColor('#F87171').text('R', ex + 140, ey - 86);
  doc.fillColor('#38BDF8').text('T', ex + 232, ey - 46);
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(8.5).text('P: Atrial Depolarisation', margin + 365, y + 72);
  doc.text('QRS: Ventricular Depol.', margin + 365, y + 92);
  doc.text('T: Ventricular Repol.', margin + 365, y + 112);
  doc.fillColor('#34D399').text('SV = 70 mL | CO = 5040 mL', margin + 365, y + 138);
  doc.fillColor('#FBBF24').text('LUB = AV closure | DUB = SL', margin + 365, y + 158);
  doc.restore();

  y += 285;
  drawCard(
    y,
    245,
    'DIAGRAM 6: SERIES LCR RESONANCE & P-N JUNCTION DIODE',
    'At Resonance (XL = XC): Impedance Z = R (min), Current I = V/R (max), Phase = 0, Power factor = 1. Forward bias lowers barrier; Reverse widens depletion.'
  );
  doc.save();
  const lx = margin + 45;
  const ly = y + 175;
  doc.moveTo(lx, y + 60).lineTo(lx, ly).lineTo(lx + 185, ly).lineWidth(1.5).stroke('#94A3B8');
  doc.moveTo(lx + 15, ly - 6).bezierCurveTo(lx + 65, ly - 15, lx + 82, y + 72, lx + 92, y + 72)
    .bezierCurveTo(lx + 102, y + 72, lx + 120, ly - 15, lx + 170, ly - 6).lineWidth(2.5).stroke('#FBBF24');
  doc.moveTo(lx + 92, y + 72).lineTo(lx + 92, ly).dash(3, { space: 2 }).stroke('#34D399').undash();
  doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(8.5).text('f0 = 1 / (2pi sqrt(LC))', lx + 45, ly + 8);
  doc.fillColor('#FBBF24').fontSize(8).text('Imax = V/R', lx + 102, y + 75);

  doc.roundedRect(margin + 255, y + 58, 240, 122, 6).fillAndStroke('#1E293B', '#334155');
  doc.fillColor('#34D399').font('Helvetica-Bold').fontSize(8.5).text('FORWARD BIAS (p -> +, n -> -)', margin + 266, y + 68);
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(7.5).text('Depletion layer DECREASES; mA diffusion current', margin + 266, y + 84);
  doc.fillColor('#F87171').font('Helvetica-Bold').fontSize(8.5).text('REVERSE BIAS (p -> -, n -> +)', margin + 266, y + 112);
  doc.fillColor('#CBD5E1').font('Helvetica').fontSize(7.5).text('Depletion layer INCREASES; uA drift current', margin + 266, y + 128);
  doc.fillColor('#38BDF8').text('Zener Diode = Reverse breakdown voltage regulator', margin + 266, y + 146);
  doc.restore();
}
