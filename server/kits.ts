import crypto from "crypto";
import fs from "fs";
import path from "path";
import express, { type Express, type Request } from "express";
import {
  KIT_CATALOG,
  type KitMeta,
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
} from "./kitsData";
import {
  NEET_TRAPS_FULL,
  NEET_HORMONES_ENZYMES_FULL,
  NEET_AR_DRILLS,
  NEET_FORMULA_REAGENTS_FULL,
  NEET_VALUES_FULL,
  NEET_ALL_CHAPTERS_ROI,
} from "./neetVaultData";
import {
  DSA_PATTERNS_FULL,
  CS_CORE_QA_FULL,
  SQL_PATTERNS_FULL,
  DSA_SYS_DESIGN_FULL,
  DSA_STAR_FULL,
  ATS_CHECKLIST_FULL,
  DSA_REFERRAL_FULL,
} from "./dsaVaultData";
import {
  FOCUS_MISSIONS_FULL,
  PHONE_LOCKOUT_FULL,
  REPLACEMENT_MENU_FULL,
  ANTI_DISTRACTION_SCIENCE,
} from "./focusVaultData";
import {
  VIRAL_HOOKS_FULL,
  CREATOR_FRAMEWORKS_FULL,
  CREATOR_SCRIPTS_FULL,
  CREATOR_RETENTION_FULL,
  CREATOR_30DAY_CALENDAR,
} from "./creatorVaultData";
import { getKitAssets, getAssetSrc, KIT_ASSETS_DIR } from "./kitAssets";
import { generateKitCsv, generateKitPdfBuffer } from "./kitsPdf";

function getSigningSecret(): string {
  if (!process.env.RAZORPAY_KEY_SECRET && !process.env.SESSION_SECRET) {
    try {
      const envPath = path.resolve(process.cwd(), ".env");
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
        for (const line of lines) {
          const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
          if (m && (m[1] === "RAZORPAY_KEY_SECRET" || m[1] === "SESSION_SECRET") && !process.env[m[1]]) {
            process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
          }
        }
      }
    } catch {}
  }
  return (
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.SESSION_SECRET ||
    "ascension-kit-signing-key-2026"
  ).trim();
}

export function signKitAccessToken(kitId: string, orderId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${kitId}:${orderId.trim()}`)
    .digest("hex")
    .slice(0, 32);
}

export function verifyKitAccessToken(kitId: string, orderId: string, sig: string): boolean {
  if (!kitId || !orderId || !sig) return false;
  const expected = signKitAccessToken(kitId, orderId);
  const cleanSig = sig.trim();
  if (expected.length !== cleanSig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(cleanSig, "utf8"));
}

export function getKitBySlug(slug: string): KitMeta | undefined {
  return Object.values(KIT_CATALOG).find((k) => k.slug === slug);
}

function getDisplayPricing(req: Request, kit: KitMeta): { sym: string; price: number; anchor: number; currency: "INR" | "USD" } {
  const intlEnabled = (process.env.ENABLE_INTL_USD || "").trim().toLowerCase() === "true";
  const previewCountry = typeof req.query?.country === "string" ? req.query.country.trim().toUpperCase() : "";
  const cfCode = typeof req.headers?.["cf-ipcountry"] === "string" ? req.headers["cf-ipcountry"].trim().toUpperCase() : "";
  const vercelCode = typeof req.headers?.["x-vercel-ip-country"] === "string" ? req.headers["x-vercel-ip-country"].trim().toUpperCase() : "";
  const code = previewCountry || cfCode || vercelCode || "IN";
  const isForeign = code.length === 2 && code !== "IN" && code !== "LO" && code !== "XX";
  const useUsd = intlEnabled && isForeign;
  return {
    sym: useUsd ? "$" : "&#8377;",
    price: useUsd ? kit.priceUsd : kit.priceInr,
    anchor: useUsd ? kit.anchorPriceUsd : kit.anchorPriceInr,
    currency: useUsd ? "USD" : "INR",
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const SHARED_CSS = `
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin:0; font-family:"Inter",-apple-system,BlinkMacSystemFont,sans-serif; background:#191922; color:#F4F4F5; line-height:1.62; -webkit-font-smoothing:antialiased; }
  a { color:#A5B4FC; text-decoration:none; }
  a:hover { color:#C7D2FE; }
  .topbar { position:sticky; top:0; z-index:50; background:rgba(25,25,34,0.94); backdrop-filter:blur(10px); border-bottom:1px solid #353545; }
  .topbar-inner { max-width:1100px; margin:0 auto; padding:12px 18px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .brand { font-size:15px; font-weight:800; color:#F4F4F5; display:flex; align-items:center; gap:8px; }
  .dot { width:8px; height:8px; border-radius:999px; background:#6366F1; }
  .nav { display:flex; align-items:center; gap:16px; font-size:13.5px; font-weight:600; }
  .nav a { color:#D4D4D8; }
  .nav a:hover { color:#FFFFFF; }
  .wrap { max-width:1080px; margin:0 auto; padding:32px 18px 80px; }
  .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#C7D2FE; background:#312E81; border:1px solid #4F46E5; padding:4px 10px; border-radius:999px; }
  h1 { font-size:clamp(28px, 4.5vw, 42px); line-height:1.18; margin:14px 0 12px; letter-spacing:-0.02em; color:#F4F4F5; }
  h2, h3 { color:#F4F4F5; }
  .lead { font-size:16px; color:#E4E4E7; max-width:720px; margin:0 0 22px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:18px; }
  .card { background:#242430; border:1px solid #353545; border-radius:16px; padding:22px; display:flex; flex-direction:column; justify-content:space-between; }
  .card:hover { border-color:#6366F1; }
  .btn { display:inline-block; background:#6366F1; color:#FFFFFF; font-weight:700; font-size:14.5px; padding:12px 20px; border-radius:10px; border:none; cursor:pointer; text-align:center; }
  .btn:hover { background:#818CF8; }
  .btn-sec { display:inline-block; background:#191922; color:#F4F4F5; border:1px solid #4A4A5E; font-weight:600; font-size:13.5px; padding:9px 15px; border-radius:10px; cursor:pointer; text-align:center; }
  .btn-sec:hover { border-color:#A5B4FC; color:#FFFFFF; }
  .price-row { display:flex; align-items:baseline; gap:10px; margin:12px 0 6px; }
  .old { color:#A1A1AA; text-decoration:line-through; font-size:16px; font-weight:600; }
  .new { color:#86EFAC; font-size:30px; font-weight:800; }
  .save { font-size:11.5px; font-weight:800; color:#052E16; background:#86EFAC; padding:3px 8px; border-radius:6px; }
  .pain-box { background:#242430; border:1px solid #7F1D1D; border-left:4px solid #EF4444; border-radius:14px; padding:20px; margin:24px 0; }
  .pain-box h3 { color:#FCA5A5; margin:0 0 10px; font-size:16.5px; }
  .pain-box li { margin-bottom:7px; color:#F4F4F5; font-size:14.5px; }
  .feat-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:14px; margin:18px 0 28px; }
  .feat { background:#242430; border:1px solid #353545; border-radius:14px; padding:16px; }
  .feat b { display:block; color:#C7D2FE; font-size:14.5px; margin-bottom:5px; }
  .feat span { font-size:13.8px; color:#E4E4E7; line-height:1.55; }
  .prog-track { height:10px; background:#191922; border:1px solid #353545; border-radius:999px; overflow:hidden; margin:8px 0 14px; }
  .prog-fill { height:100%; background:#6366F1; width:0%; transition:width 0.25s ease; }
  .checkout-box { background:#242430; border:1.5px solid #6366F1; border-radius:16px; padding:22px; margin:28px 0; max-width:540px; }
  input, select, textarea { width:100%; padding:11px 13px; border-radius:10px; border:1px solid #4A4A5E; background:#191922; color:#F4F4F5; font-size:15px; margin-bottom:10px; }
  input:focus, select:focus, textarea:focus { outline:none; border-color:#818CF8; }
  .err { color:#FCA5A5; font-size:13.5px; min-height:18px; margin-bottom:8px; }
  .unlock-banner { display:none; background:#1E2A25; border:1.5px solid #22C55E; border-radius:16px; padding:22px; margin:20px 0; }
  details { background:#242430; border:1px solid #353545; border-radius:12px; padding:14px 18px; margin-bottom:10px; }
  summary { font-weight:700; cursor:pointer; color:#F4F4F5; font-size:14.5px; }
  table { width:100%; border-collapse:collapse; background:#242430; border:1px solid #353545; border-radius:12px; overflow:hidden; margin:14px 0 28px; }
  th, td { text-align:left; padding:11px 14px; border-bottom:1px solid #353545; font-size:13.8px; color:#F4F4F5; }
  th { background:#191922; color:#C7D2FE; font-size:12px; text-transform:uppercase; letter-spacing:0.04em; }
  footer { margin-top:48px; padding-top:20px; border-top:1px solid #353545; text-align:center; font-size:13.5px; color:#D4D4D8; display:flex; flex-wrap:wrap; justify-content:center; gap:14px; }
  @media (max-width:640px) { .nav a:not(.keep) { display:none; } .wrap { padding:22px 14px 64px; } .grid { grid-template-columns:1fr; } }
  @media print {
    @page { size: A4; margin: 14mm; }
    .no-print { display:none !important; }
    body { background:#fff !important; color:#111 !important; }
    .card, .feat, table { border:1px solid #cbd5e1 !important; background:#fff !important; color:#111 !important; break-inside:avoid; }
    .feat b, h1, h2, h3 { color:#0f172a !important; }
    .feat span, .lead { color:#334155 !important; }
    th { background:#f1f5f9 !important; color:#0f172a !important; }
    .badge { border-color:#94a3b8 !important; color:#0f172a !important; background:#f8fafc !important; }
  }
`;

const FOOTER_HTML = `
  <footer>
    <span>&copy; 2026 Ascension Protocol</span>
    <span>&middot;</span>
    <a href="mailto:support@ascensions.in">support@ascensions.in</a>
    <span>&middot;</span>
    <a href="/contact">Contact</a>
    <span>&middot;</span>
    <a href="/privacy">Privacy</a>
    <span>&middot;</span>
    <a href="/terms">Terms</a>
    <span>&middot;</span>
    <a href="/refund">Refund Policy</a>
  </footer>
`;

const DELIVERY_STRIP_HTML = `
  <div class="feat-grid" style="margin:20px 0 32px;">
    <div class="feat" style="border-color:rgba(74,222,128,0.35);"><b>1. Official A4 PDF Handbook</b><span>Opens natively in 1 tap on Android, iPhone, WhatsApp, Windows &amp; Mac—zero extra apps.</span></div>
    <div class="feat" style="border-color:rgba(56,189,248,0.35);"><b>2. Offline Interactive HTML App</b><span>Self-contained file for your laptop—run timers, calculators &amp; search 100% offline forever.</span></div>
    <div class="feat"><b>3. Raw CSV Data Pack</b><span>Clean spreadsheets ready to import into Excel, Google Sheets, Notion, or Anki.</span></div>
    <div class="feat"><b>4. Permanent Interactive Web Vault</b><span>Bookmarkable browser vault with active-recall flashcards, CRM &amp; JSON backup sync.</span></div>
  </div>
`;

export function renderKitsHub(req: Request): string {
  const kits = Object.values(KIT_CATALOG);
  const cards = kits
    .map((k) => {
      const p = getDisplayPricing(req, k);
      const pct = Math.round((1 - p.price / p.anchor) * 100);
      return `
        <div class="card">
          <div>
            <span class="badge">${escapeHtml(k.badge)}</span>
            <h2 style="margin:12px 0 6px;font-size:21px;">${escapeHtml(k.name)}</h2>
            <p style="color:#94A3B8;font-size:13.5px;margin:0 0 12px;">${escapeHtml(k.tagline)}</p>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#4ADE80;margin-bottom:8px;">EVERYTHING INCLUDED INSIDE:</div>
            <ul style="padding-left:18px;margin:0 0 18px;color:#CBD5E1;font-size:13px;line-height:1.55;">
              ${k.features.map((f) => `<li style="margin-bottom:5px;"><b>${escapeHtml(f.title)}:</b> <span style="color:#94A3B8;">${escapeHtml(f.desc)}</span></li>`).join("")}
            </ul>
          </div>
          <div>
            <div class="price-row">
              <span class="old">${p.sym}${p.anchor}</span>
              <span class="new" style="font-size:26px;">${p.sym}${p.price}</span>
              <span class="save">SAVE ${pct}% · 4 FORMATS INCLUDED</span>
            </div>
            <p style="font-size:12px;color:#94A3B8;margin:0 0 14px;">${escapeHtml(k.roiNote)}</p>
            <a href="/${k.slug}" class="btn" style="display:block;width:100%;">See Sample &amp; Unlock for ${p.sym}${p.price} &rarr;</a>
          </div>
        </div>`;
    })
    .join("");

  const previewCountry = typeof req.query?.country === "string" ? req.query.country.trim().toUpperCase() : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ascension Store — Interactive PDF Kits &amp; Solo Leveling Notion OS Templates</title>
  <meta name="description" content="Practical problem-first digital toolkits (NEET 650+ NCERT Traps, DSA Patterns, 30-Day Focus Reset, Creator Deal Kit) plus Solo Leveling Notion OS templates." />
  <link rel="canonical" href="https://ascensions.in/kits" />
  <style>${SHARED_CSS}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a href="/kits" class="brand"><span class="dot"></span> ASCENSION DIGITAL STORE</a>
      <nav class="nav">
        <a href="#kits-sec">Pro Kits (4)</a>
        <a href="#notion-sec">Notion OS (6)</a>
        <a href="/neet-kit">NEET Kit</a>
        <a href="/dsa-kit">DSA Kit</a>
        <a href="/templates" class="keep">Full Notion Store &rarr;</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
    <span class="badge">SOLVE REAL PROBLEMS · OWN OFFLINE FOREVER</span>
    <h1>Practical Digital Kits &amp; Notion Systems Built for Measurable Results.</h1>
    <p class="lead">Choose <b>Problem-First Kits</b> (instant A4 PDF + Offline HTML + CSV + Interactive Tools with zero Notion needed) or <b>Solo Leveling Notion OS</b> dashboards—all on one page.</p>
    ${DELIVERY_STRIP_HTML}

    <div id="kits-sec" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:10px;margin:10px 0 18px;">
      <div>
        <span class="badge" style="color:#4ADE80;border-color:rgba(74,222,128,0.4);">CATEGORY B · ZERO NOTION REQUIRED</span>
        <h2 style="margin:8px 0 4px;font-size:26px;">Problem-First Interactive Kits + PDF Handbooks</h2>
        <p style="margin:0;color:#94A3B8;font-size:14px;">Every feature included is listed below. Tap any kit to see real sample traps, scripts, and unlock instantly.</p>
      </div>
      <a href="#notion-sec" class="btn-sec">Jump to Notion OS Templates &darr;</a>
    </div>
    <div class="grid" style="margin-bottom:48px;">${cards}</div>

    <div id="notion-sec" style="padding-top:24px;border-top:1px solid rgba(255,255,255,0.08);">
      <span class="badge">CATEGORY A · 100% NATIVE NOTION OS</span>
      <h2 style="margin:8px 0 4px;font-size:26px;">Solo Leveling Rank-S Notion OS Templates (6 Editions)</h2>
      <p style="margin:0 0 20px;color:#94A3B8;font-size:14px;">Works on Free Notion forever. Click any edition to inspect screenshots &amp; unlock on <a href="/templates">ascensions.in/templates</a>.</p>
      <div class="grid" id="hubNotionGrid"></div>
    </div>
    ${FOOTER_HTML}
  </main>
  <script>
    var pc = ${JSON.stringify(previewCountry)};
    fetch("/api/templates/catalog" + (pc ? ("?country=" + encodeURIComponent(pc)) : ""))
      .then(function(r){ return r.json(); })
      .then(function(data){
        var sym = data.symbol || "\u20B9";
        var grid = document.getElementById("hubNotionGrid");
        (data.templates || []).forEach(function(t){
          var price = t.price || t.priceInr;
          var anchor = t.anchorPrice || t.anchorPriceInr;
          var div = document.createElement("div");
          div.className = "card";
          div.innerHTML =
            '<div><span class="badge">' + (t.tag || 'NOTION OS') + '</span>' +
            '<h3 style="margin:10px 0 4px;font-size:19px;">' + t.name + '</h3>' +
            '<p style="color:#94A3B8;font-size:13px;margin:0 0 10px;">' + t.subtitle + '</p>' +
            '<ul style="padding-left:18px;margin:0 0 14px;color:#CBD5E1;font-size:13px;">' +
              (t.highlights || []).map(function(h){ return '<li style="margin-bottom:4px;">' + h + '</li>'; }).join('') +
            '</ul></div>' +
            '<div><div class="price-row"><span class="old">' + sym + anchor + '</span><span class="new" style="font-size:24px;">' + sym + price + '</span><span class="save">FREE NOTION</span></div>' +
            '<a href="/templates#systems" class="btn-sec" style="display:block;width:100%;margin-top:8px;">See Inside &amp; Unlock (' + sym + price + ') &rarr;</a></div>';
          grid.appendChild(div);
        });
      });
  </script>
</body>
</html>`;
}

function getKitGalleryShots(slug: string): { src: string; label: string }[] {
  const map: Record<string, { src: string; label: string }[]> = {
    "neet-kit": [
      { src: "/previews/kits/neet-kit/1.png", label: "91-Page PDF Cover" },
      { src: "/previews/kits/neet-kit/2.png", label: "Trap vs Fact Cards" },
      { src: "/previews/kits/neet-kit/3.png", label: "Nephron & Heart Plate" },
      { src: "/previews/kits/neet-kit/4.png", label: "Hormones & Enzymes" },
      { src: "/previews/kits/neet-kit/5.png", label: "O2 & Enzyme Plots" },
      { src: "/previews/kits/neet-kit/web.png", label: "Interactive Web Vault" },
      { src: "/previews/kits/neet-kit/csv.png", label: "Raw CSV (228 Rows)" },
    ],
    "dsa-kit": [
      { src: "/previews/kits/dsa-kit/1.png", label: "28-Page PDF Cover" },
      { src: "/previews/kits/dsa-kit/2.png", label: "Big-O & Trees Plate" },
      { src: "/previews/kits/dsa-kit/3.png", label: "BFS/DFS & Hash Table" },
      { src: "/previews/kits/dsa-kit/4.png", label: "20 DSA Patterns Table" },
      { src: "/previews/kits/dsa-kit/5.png", label: "Sys Design & B-Tree" },
      { src: "/previews/kits/dsa-kit/web.png", label: "Interactive Web Vault" },
      { src: "/previews/kits/dsa-kit/csv.png", label: "Raw CSV (75 Rows)" },
    ],
    "focus-reset": [
      { src: "/previews/kits/focus-reset/1.png", label: "19-Page PDF Cover" },
      { src: "/previews/kits/focus-reset/2.png", label: "Dopamine & Ultradian" },
      { src: "/previews/kits/focus-reset/3.png", label: "Habit Loop & Sleep" },
      { src: "/previews/kits/focus-reset/4.png", label: "30-Day Missions Table" },
      { src: "/previews/kits/focus-reset/5.png", label: "Lockout Playbook" },
      { src: "/previews/kits/focus-reset/web.png", label: "Interactive Web Vault" },
      { src: "/previews/kits/focus-reset/csv.png", label: "Raw CSV (45 Rows)" },
    ],
    "creator-deal-kit": [
      { src: "/previews/kits/creator-deal-kit/1.png", label: "19-Page PDF Cover" },
      { src: "/previews/kits/creator-deal-kit/2.png", label: "Lighting & Thirds" },
      { src: "/previews/kits/creator-deal-kit/3.png", label: "Safe Zones & Retention" },
      { src: "/previews/kits/creator-deal-kit/4.png", label: "60 Viral Hooks Table" },
      { src: "/previews/kits/creator-deal-kit/5.png", label: "Script Frameworks" },
      { src: "/previews/kits/creator-deal-kit/web.png", label: "Interactive Web Vault" },
      { src: "/previews/kits/creator-deal-kit/csv.png", label: "Raw CSV (89 Rows)" },
    ],
  };
  return map[slug] || [];
}

function renderKitLanding(req: Request, kit: KitMeta): string {
  const p = getDisplayPricing(req, kit);
  const pct = Math.round((1 - p.price / p.anchor) * 100);
  const previewCountry = typeof req.query?.country === "string" ? req.query.country.trim().toUpperCase() : "";
  const shots = getKitGalleryShots(kit.slug);
  const mainShot = shots[0]?.src || "";
  const otherKits = Object.values(KIT_CATALOG).filter((k) => k.slug !== kit.slug);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(kit.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(kit.seoDescription)}" />
  <meta name="keywords" content="${escapeHtml(kit.seoKeywords)}" />
  <link rel="canonical" href="https://ascensions.in/${kit.slug}" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    ${SHARED_CSS}
    .pdp-crumbs { font-size: 12.5px; color: #94A3B8; margin: 4px 0 18px; display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
    .pdp-crumbs a { color: #7DD3FC; text-decoration:none; }
    .pdp-crumbs a:hover { text-decoration:underline; }
    .pdp-hero { display:grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.05fr) 330px; gap: 24px; align-items: start; margin-bottom: 34px; }
    .pdp-gallery { display:grid; grid-template-columns: 74px minmax(0, 1fr); gap: 12px; align-items:start; }
    .pdp-thumbs { display:flex; flex-direction:column; gap:10px; }
    .pdp-thumb { background:#fff; border:2px solid #1E293B; border-radius:8px; padding:3px; cursor:pointer; overflow:hidden; transition:border-color .15s, transform .15s; }
    .pdp-thumb img { width:100%; height:72px; object-fit:cover; object-position:top; display:block; border-radius:4px; }
    .pdp-thumb.active, .pdp-thumb:hover { border-color:#38BDF8; transform:translateY(-1px); }
    .pdp-stage { background:#FFFFFF; border:1px solid #334155; border-radius:14px; padding:10px; cursor:zoom-in; position:relative; }
    .pdp-stage img { width:100%; max-height:540px; object-fit:contain; display:block; border-radius:8px; }
    .pdp-stage-cap { position:absolute; bottom:14px; left:50%; transform:translateX(-50%); background:rgba(15,23,42,.86); color:#F8FAFC; font-size:11.5px; font-weight:700; padding:4px 12px; border-radius:999px; white-space:nowrap; }
    .pdp-buybox { position:sticky; top:76px; background:#242430; border:1.5px solid #6366F1; border-radius:16px; padding:20px; box-shadow:0 12px 32px rgba(0,0,0,.28); }
    .pdp-meta-strip { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 16px; }
    .pdp-meta-pill { font-size:11.5px; font-weight:700; color:#E2E8F0; background:#1E293B; border:1px solid #334155; padding:5px 10px; border-radius:8px; }
    .pdp-bullets { margin:0; padding-left:18px; color:#E2E8F0; font-size:14px; line-height:1.58; }
    .pdp-bullets li { margin-bottom:7px; }
    .look-inside-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:14px; margin:14px 0 32px; }
    .look-card { background:#0B1220; border:1px solid #1E293B; border-radius:12px; padding:10px; cursor:zoom-in; }
    .look-card img { width:100%; height:230px; object-fit:cover; object-position:top; background:#fff; border-radius:8px; display:block; }
    .look-card b { display:block; margin-top:8px; font-size:12.5px; color:#7DD3FC; text-align:center; }
    .mobile-buybar { display:none; }
    @media (max-width: 1024px) {
      .pdp-hero { grid-template-columns: 1fr; }
      .pdp-buybox { position:static; }
      .pdp-gallery { grid-template-columns: 1fr; }
      .pdp-thumbs { flex-direction:row; overflow-x:auto; order:2; }
      .pdp-thumb { min-width:68px; flex:0 0 68px; }
      .pdp-thumb img { height:62px; }
      .pdp-stage { order:1; }
    }
    @media (max-width: 680px) {
      body { padding-bottom: 76px; }
      .mobile-buybar { display:flex; position:fixed; left:0; right:0; bottom:0; z-index:999; background:#0B1220; border-top:1px solid #334155; padding:10px 14px; align-items:center; justify-content:space-between; gap:12px; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a href="/templates" class="brand"><span class="dot"></span> ASCENSION STORE</a>
      <nav class="nav">
        <a href="/templates">All Kits &amp; Store</a>
        <a href="/kits">Compare Kits</a>
        <a href="#checkout" class="keep" style="color:#4ADE80;font-weight:800;">Buy ${p.sym}${p.price}</a>
      </nav>
    </div>
  </header>

  <main class="wrap">
    <div class="unlock-banner" id="unlockBanner">
      <span class="badge" style="color:#4ADE80;border-color:#4ADE80;">PAYMENT VERIFIED · KIT UNLOCKED</span>
      <h2 style="margin:10px 0 6px;">Your ${escapeHtml(kit.shortName)} is Ready!</h2>
      <p style="color:#CBD5E1;margin:0 0 14px;">Bookmark this link or download the offline PDF directly—we also emailed both from <b>support@ascensions.in</b>.</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <a id="unlockPdfBtn" href="#" class="btn" style="display:none;">Download PDF Handbook (Phone + Laptop) &darr;</a>
        <a id="unlockBtn" href="#" class="btn-sec">Open Interactive Web Kit &rarr;</a>
      </div>
    </div>

    <div class="pdp-crumbs">
      <a href="/templates">Store</a> <span>/</span>
      <a href="/templates#kits-top">Problem-First Kits</a> <span>/</span>
      <span style="color:#CBD5E1;">${escapeHtml(kit.shortName)}</span>
    </div>

    <section class="pdp-hero">
      <div class="pdp-gallery">
        <div class="pdp-thumbs">
          ${shots.map((s, idx) => `
            <button type="button" class="pdp-thumb ${idx === 0 ? "active" : ""}" onclick="setPdpMain(${idx}, this)" title="${escapeHtml(s.label)}">
              <img src="${s.src}" alt="${escapeHtml(s.label)}" />
            </button>
          `).join("")}
        </div>
        <div class="pdp-stage" onclick="openPdpZoom()">
          <img id="pdpMainImg" src="${mainShot}" alt="${escapeHtml(kit.name)}" />
          <div class="pdp-stage-cap" id="pdpMainCap">${escapeHtml(shots[0]?.label || "Click to zoom")} · Click to zoom</div>
        </div>
      </div>

      <div>
        <span class="badge">${escapeHtml(kit.badge)}</span>
        <h1 style="font-size:28px;line-height:1.22;margin:10px 0 8px;">${escapeHtml(kit.name)}</h1>
        <p style="font-size:15px;color:#7DD3FC;font-weight:600;margin:0 0 6px;">${escapeHtml(kit.problemHeadline)}</p>
        <p style="font-size:13.5px;color:#94A3B8;margin:0 0 12px;">${escapeHtml(kit.tagline)} · ${escapeHtml(kit.audience)}</p>

        <div class="pdp-meta-strip">
          <span class="pdp-meta-pill">4-in-1 Bundle</span>
          <span class="pdp-meta-pill">A4 Print-Ready PDF</span>
          <span class="pdp-meta-pill">Interactive Web Vault</span>
          <span class="pdp-meta-pill">Offline HTML + CSV</span>
        </div>

        <h3 style="font-size:15px;margin:14px 0 8px;color:#F8FAFC;">About this kit</h3>
        <ul class="pdp-bullets">
          ${kit.features.slice(0, 5).map((f) => `<li><b>${escapeHtml(f.title)}:</b> ${escapeHtml(f.desc)}</li>`).join("")}
        </ul>
      </div>

      <aside class="pdp-buybox" id="checkout">
        <span class="badge" style="color:#4ADE80;border-color:rgba(74,222,128,0.4);margin-bottom:8px;">INSTANT ACCESS · ONE-TIME</span>
        <div class="price-row" style="margin:6px 0 4px;">
          <span class="old">${p.sym}${p.anchor}</span>
          <span class="new">${p.sym}${p.price}</span>
          <span class="save">-${pct}%</span>
        </div>
        <p style="font-size:12.5px;color:#94A3B8;margin:0 0 14px;">${escapeHtml(kit.roiNote)}</p>

        <label for="buyerEmail" style="font-size:12px;font-weight:700;color:#CBD5E1;display:block;margin-bottom:6px;">Delivery email (instant link + backup):</label>
        <input id="buyerEmail" type="email" placeholder="you@gmail.com" style="margin-bottom:10px;" />
        <div class="err" id="errMsg"></div>
        <button id="payBtn" class="btn" style="width:100%;font-size:14.5px;padding:13px;">Buy Now — ${p.sym}${p.price} &rarr;</button>

        <div style="margin-top:14px;padding-top:12px;border-top:1px solid #1E293B;font-size:12px;color:#CBD5E1;display:grid;gap:6px;">
          <div>&#10003; Instant UPI / Card via Razorpay</div>
          <div>&#10003; Emailed from <b>support@ascensions.in</b></div>
          <div>&#10003; Works on Android, iPhone &amp; Laptop</div>
          <div>&#10003; Lifetime ownership &amp; offline PDF</div>
        </div>
      </aside>
    </section>

    <h2 style="margin:12px 0 6px;font-size:24px;">Look Inside — Real Deliverable Screenshots</h2>
    <p style="margin:0 0 8px;color:#94A3B8;font-size:13.5px;">Click any page to inspect the actual PDF handbook pages you receive immediately after checkout.</p>
    <div class="look-inside-row">
      ${shots.map((s) => `
        <div class="look-card" onclick="openPdpZoomSrc('${s.src}', ${JSON.stringify(s.label)})">
          <img src="${s.src}" alt="${escapeHtml(s.label)}" loading="lazy" />
          <b>${escapeHtml(s.label)}</b>
        </div>
      `).join("")}
    </div>

    <div class="pain-box">
      <h3>If This Sounds Familiar, You Need This System:</h3>
      <ul style="padding-left:20px;margin:0;">
        ${kit.painPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
      </ul>
    </div>

    <h2 style="margin:28px 0 10px;font-size:22px;">What's in the Box (4 Full Deliverables Included — Zero Extra Fees)</h2>
    <div class="grid" style="margin-bottom:18px;">
      <div class="card" style="padding:14px;border-color:rgba(56,189,248,0.35);">
        <div>
          <span class="badge" style="margin-bottom:8px;">DELIVERABLE 01 · INTERACTIVE WEB VAULT + OFFLINE HTML</span>
          <img src="/previews/kits/${kit.slug}/web.png" alt="Interactive Web Vault" loading="lazy" style="width:100%;height:200px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid #334155;cursor:zoom-in;margin-bottom:10px;" onclick="openPdpZoomSrc(this.src, 'Interactive Web Vault & Offline HTML App')" />
          <p style="margin:0;font-size:13.2px;color:#CBD5E1;line-height:1.5;">Permanent bookmarked <b>Web App</b> + single-file <b>Offline .html download</b> (runs 100% without internet). Includes live search, instant filters, revealable flashcards/drills, calculators, and automatic browser progress saving + JSON backup sync.</p>
        </div>
      </div>
      <div class="card" style="padding:14px;border-color:rgba(74,222,128,0.35);">
        <div>
          <span class="badge" style="color:#4ADE80;border-color:rgba(74,222,128,0.35);margin-bottom:8px;">DELIVERABLE 02 · RAW CSV SPREADSHEET</span>
          <img src="/previews/kits/${kit.slug}/csv.png" alt="Raw CSV Spreadsheet Preview" loading="lazy" style="width:100%;height:200px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid #334155;cursor:zoom-in;margin-bottom:10px;" onclick="openPdpZoomSrc(this.src, 'Raw CSV Spreadsheet Pack (Excel / Notion / Anki)')" />
          <p style="margin:0;font-size:13.2px;color:#CBD5E1;line-height:1.5;">Clean UTF-8 structured <b>.csv file</b> containing every single row of data inside this kit. Import in 1 click into <b>Microsoft Excel, Google Sheets, Notion databases, or Anki flashcards</b> for sorting, filtering, and custom study plans.</p>
        </div>
      </div>
    </div>
    <div class="feat-grid" style="margin-bottom:28px;">
      <div class="feat"><b>1. Styled A4 PDF Handbook</b><span>Cover page, TOC, color-coded cards, striped tables, real Wikimedia &amp; 300-DPI diagrams. Opens natively on Android, iPhone &amp; Laptop — ready to print or annotate.</span></div>
      <div class="feat"><b>2. Interactive Web Vault</b><span>Bookmark once for lifetime browser access. Live search, subject/topic filters, flashcards, timers, calculators &amp; personal mistake/progress logs.</span></div>
      <div class="feat"><b>3. Offline HTML App</b><span>Download one self-contained .html file to your laptop or phone. Works 100% offline during flights, library sessions, or exam-hall prep.</span></div>
      <div class="feat"><b>4. Raw CSV Spreadsheet</b><span>Open every entry in Excel, Google Sheets, Notion, or Anki so you own the raw structured knowledge base forever.</span></div>
    </div>

    <h2 style="margin:28px 0 10px;font-size:22px;">Why This Beats Free YouTube &amp; Random Notes</h2>
    <div class="grid" style="margin-bottom:28px;">
      <div class="card" style="border-color:rgba(239,68,68,0.28);background:rgba(239,68,68,0.05);">
        <div>
          <span class="badge" style="color:#FCA5A5;border-color:rgba(239,68,68,0.35);">WITHOUT THIS KIT</span>
          <p style="margin:10px 0 0;font-size:14px;color:#E2E8F0;">${escapeHtml(kit.beforeAfter.before)}</p>
        </div>
      </div>
      <div class="card" style="border-color:rgba(74,222,128,0.35);background:rgba(74,222,128,0.05);">
        <div>
          <span class="badge" style="color:#4ADE80;border-color:rgba(74,222,128,0.35);">WITH THIS KIT (${p.sym}${p.price} ONCE)</span>
          <p style="margin:10px 0 0;font-size:14px;color:#E2E8F0;">${escapeHtml(kit.beforeAfter.after)}</p>
        </div>
      </div>
    </div>

    <h2 style="margin:28px 0 10px;font-size:22px;">Everything Unlocked Inside This Kit</h2>
    <div class="feat-grid">
      ${kit.features.map((f) => `<div class="feat"><b>${escapeHtml(f.title)}</b><span>${escapeHtml(f.desc)}</span></div>`).join("")}
    </div>

    <h2 style="margin:34px 0 12px;font-size:22px;">Frequently Asked Questions</h2>
    ${kit.faqs.map((f) => `<details><summary>${escapeHtml(f.q)}</summary><p style="margin:8px 0 0;color:#94A3B8;font-size:14px;">${escapeHtml(f.a)}</p></details>`).join("")}

    <h2 style="margin:34px 0 12px;font-size:22px;">Compare Other Problem-First Kits</h2>
    <div class="feat-grid" style="margin-bottom:24px;">
      ${otherKits.map((ok) => {
        const op = getDisplayPricing(req, ok);
        const oshot = getKitGalleryShots(ok.slug)[0]?.src || "";
        return `
          <a href="/${ok.slug}" class="feat" style="text-decoration:none;display:flex;flex-direction:column;gap:8px;">
            ${oshot ? `<img src="${oshot}" alt="${escapeHtml(ok.shortName)}" loading="lazy" style="width:100%;height:170px;object-fit:cover;object-position:top;background:#fff;border-radius:8px;" />` : ""}
            <b>${escapeHtml(ok.shortName)} — ${op.sym}${op.price}</b>
            <span style="font-size:12.5px;">${escapeHtml(ok.tagline)}</span>
          </a>
        `;
      }).join("")}
    </div>

    ${FOOTER_HTML}
  </main>

  <div class="mobile-buybar">
    <div>
      <div style="font-size:11px;color:#94A3B8;text-decoration:line-through;">${p.sym}${p.anchor}</div>
      <div style="font-size:18px;font-weight:900;color:#4ADE80;line-height:1;">${p.sym}${p.price} <span style="font-size:11px;color:#FBBF24;">(-${pct}%)</span></div>
    </div>
    <a href="#checkout" class="btn" style="padding:10px 18px;font-size:13.5px;">Buy Now &rarr;</a>
  </div>

  <div id="pdpZoom" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.94);z-index:9999;align-items:center;justify-content:center;flex-direction:column;gap:10px;padding:18px;" onclick="this.style.display='none'">
    <div id="pdpZoomCap" style="color:#F8FAFC;font-weight:700;font-size:15px;"></div>
    <img id="pdpZoomImg" src="" alt="" style="max-width:96vw;max-height:84vh;background:#fff;border-radius:10px;padding:6px;" />
    <span style="color:#94A3B8;font-size:12px;">Click anywhere to close</span>
  </div>

  <script>
    var PDP_SHOTS = ${JSON.stringify(shots)};
    var PDP_CUR = 0;
    function setPdpMain(idx, el) {
      PDP_CUR = idx;
      var s = PDP_SHOTS[idx];
      if (!s) return;
      document.getElementById('pdpMainImg').src = s.src;
      document.getElementById('pdpMainCap').textContent = s.label + ' · Click to zoom';
      document.querySelectorAll('.pdp-thumb').forEach(function(b){ b.classList.remove('active'); });
      if (el) el.classList.add('active');
    }
    function openPdpZoom() {
      var s = PDP_SHOTS[PDP_CUR];
      if (s) openPdpZoomSrc(s.src, s.label);
    }
    function openPdpZoomSrc(src, cap) {
      document.getElementById('pdpZoomImg').src = src;
      document.getElementById('pdpZoomCap').textContent = cap || '';
      document.getElementById('pdpZoom').style.display = 'flex';
    }
    var KIT_ID = ${JSON.stringify(kit.id)};
    var PREVIEW_COUNTRY = ${JSON.stringify(previewCountry)};
    document.getElementById("payBtn").addEventListener("click", async function() {
      var errEl = document.getElementById("errMsg");
      errEl.textContent = "";
      var email = document.getElementById("buyerEmail").value.trim();
      if (!email || !email.includes("@")) {
        errEl.textContent = "Please enter a valid email address first.";
        document.getElementById("buyerEmail").focus();
        return;
      }
      if (typeof Razorpay === "undefined") {
        errEl.textContent = "Payment script blocked. Disable ad-blocker or open in Chrome.";
        return;
      }
      var btn = this;
      var orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Opening Razorpay...";
      try {
        var res = await fetch("/api/templates/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: KIT_ID, buyerEmail: email, previewCountry: PREVIEW_COUNTRY })
        });
        var order = await res.json();
        if (!res.ok) {
          errEl.textContent = order.error || "Could not start payment.";
          return;
        }
        var rzp = new Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: "Ascension Protocol",
          description: order.product.name,
          order_id: order.orderId,
          prefill: { email: email },
          theme: { color: "#4ADE80" },
          handler: async function(resp) {
            var vRes = await fetch("/api/templates/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(Object.assign({}, resp, { productId: KIT_ID, buyerEmail: email }))
            });
            var vData = await vRes.json();
            if (vData.success) {
              document.getElementById("unlockBtn").href = vData.notionUrl;
              var pdfBtn = document.getElementById("unlockPdfBtn");
              if (pdfBtn && vData.pdfUrl) { pdfBtn.href = vData.pdfUrl; pdfBtn.style.display = "inline-block"; }
              document.getElementById("unlockBanner").style.display = "block";
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              errEl.textContent = vData.error || "Verification failed.";
            }
          }
        });
        rzp.on("payment.failed", function(resp) {
          errEl.textContent = (resp && resp.error && resp.error.description) || "Payment failed.";
        });
        rzp.open();
      } catch (e) {
        errEl.textContent = "Network error starting checkout.";
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  </script>
</body>
</html>`;
}

// ------------------ V2 INTERACTIVE VAULT RENDERERS ------------------
function renderNeetVault(): string {
  return `
    <div class="card no-print" style="margin-bottom:24px;border-color:#F59E0B;">
      <div>
        <span class="badge" style="color:#FBBF24;border-color:#F59E0B;">ACTIVE-RECALL FLASHCARD DRILL (<span id="fcCount">0</span> MASTERED)</span>
        <h3 id="fcQuestion" style="margin:10px 0 8px;font-size:17px;color:#FCA5A5;"></h3>
        <div id="fcAnswer" style="display:none;background:#050811;border:1px solid #4ADE80;border-radius:10px;padding:12px;color:#BBF7D0;font-size:14px;margin-bottom:10px;"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="btn" onclick="fcReveal()">Reveal NCERT Fact</button>
          <button class="btn-sec" style="border-color:#4ADE80;color:#4ADE80;" onclick="fcNext(true)">Got It (+1) &rarr;</button>
          <button class="btn-sec" onclick="fcNext(false)">Skip / Review Later &rarr;</button>
        </div>
      </div>
    </div>

    <div class="card no-print" style="margin-bottom:24px;">
      <div>
        <span class="badge">650+ SUBJECT MARKS TARGET SPLITTER</span>
        <h3 style="margin:10px 0 8px;font-size:18px;">Target Total: <span id="spTotal" style="color:#4ADE80;">655 / 720</span></h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
          <div><label style="font-size:12px;">Biology (/360)</label><input id="spBio" type="number" max="360" min="0" value="340" oninput="calcSplit()" /></div>
          <div><label style="font-size:12px;">Chemistry (/180)</label><input id="spChem" type="number" max="180" min="0" value="160" oninput="calcSplit()" /></div>
          <div><label style="font-size:12px;">Physics (/180)</label><input id="spPhy" type="number" max="180" min="0" value="155" oninput="calcSplit()" /></div>
        </div>
        <div id="spNote" style="font-size:13px;color:#7DD3FC;"></div>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:14px;" class="no-print">
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button class="btn-sec" onclick="filterTraps('all')">All Traps (${NEET_TRAPS_FULL.length})</button>
        <button class="btn-sec" onclick="filterTraps('Botany')">Botany</button>
        <button class="btn-sec" onclick="filterTraps('Zoology')">Zoology</button>
        <button class="btn-sec" onclick="filterTraps('Organic Chem')">Organic</button>
        <button class="btn-sec" onclick="filterTraps('Inorganic Chem')">Inorganic</button>
        <button class="btn-sec" onclick="filterTraps('Physical Chem')">Physical</button>
        <button class="btn-sec" onclick="filterTraps('Physics')">Physics</button>
        <button class="btn-sec" style="border-color:#F59E0B;color:#FBBF24;" onclick="filterTraps('weak')">Flagged Weak Only</button>
      </div>
      <button class="btn" onclick="window.print()">Print / Save PDF</button>
    </div>

    <input id="trapSearch" placeholder="Search ${NEET_TRAPS_FULL.length} NCERT traps (e.g., RuBisCO, EcoRI, SAN, pO2, sucrose, Cu2+)..." oninput="renderTraps()" class="no-print" />
    <div id="trapsContainer" style="display:grid;gap:12px;margin-bottom:32px;"></div>

    <div class="grid" style="margin-bottom:32px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 01 · SUNDAY MOCK POST-MORTEM</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">720-Mark Diagnostic Analyzer</h2>
          <label>Correct (+4)</label><input id="nmC" type="number" value="142" oninput="calcNeet()" />
          <label>Wrong — Concept Gap (-1)</label><input id="nmWc" type="number" value="10" oninput="calcNeet()" />
          <label>Wrong — Silly / NCERT Wording Trap (-1)</label><input id="nmWs" type="number" value="8" oninput="calcNeet()" />
        </div>
        <div style="background:#050811;border:1px solid #1E293B;border-radius:12px;padding:14px;">
          <div style="font-size:28px;font-weight:900;color:#4ADE80;" id="nmScore">550 / 720</div>
          <div id="nmDiag" style="font-size:13.5px;color:#CBD5E1;margin-top:6px;"></div>
        </div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 02 · 90-DAY SPRINT PLANNER</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Revision Pace Calculator</h2>
          <label>Days Remaining Until Exam</label><input id="nDays" type="number" value="90" min="1" oninput="calcQuota()" />
          <label>Chapters Remaining to Master (out of 98)</label><input id="nChaps" type="number" value="60" min="1" max="98" oninput="calcQuota()" />
        </div>
        <div style="background:#050811;border:1px solid #1E293B;border-radius:12px;padding:14px;" id="nQuotaOut"></div>
      </div>
    </div>

    <div class="card" style="margin-bottom:32px;">
      <div>
        <span class="badge">TOOL 03 · PERSONAL MOCK MISTAKE VAULT</span>
        <h2 style="margin:10px 0 8px;font-size:20px;">Log Your Own Sunday Test Traps</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;" class="no-print">
          <input id="errChap" placeholder="Subject / Chapter (e.g., Chem Bonding)" />
          <input id="errTrap" placeholder="What trap fooled you?" />
          <input id="errFix" placeholder="Correct NCERT rule / formula" />
        </div>
        <button class="btn no-print" style="margin-bottom:14px;" onclick="addNeetErr()">+ Save Personal Mistake</button>
        <div id="myErrList" style="display:grid;gap:10px;"></div>
      </div>
    </div>

    <h2 style="margin:24px 0 10px;">Assertion-Reason &amp; Statement I/II NTA Decoder</h2>
    <div class="feat-grid">
      ${NEET_ASSERTION_RULES.map((r) => `<div class="feat"><b>${escapeHtml(r.title)}</b><span>${escapeHtml(r.rule)}</span></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 10px;">Solved Assertion-Reason Drills (${NEET_AR_DRILLS.length} High-Frequency Traps)</h2>
    <div style="display:grid;gap:12px;margin-bottom:28px;">
      ${NEET_AR_DRILLS.map((d, idx) => `
        <div class="feat">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <span class="badge">DRILL #${idx + 1} · ${escapeHtml(d.subj)}</span>
            <button class="btn-sec no-print" style="padding:4px 10px;font-size:12px;" onclick="var el=document.getElementById('ar_${escapeHtml(d.id)}');el.style.display=el.style.display==='none'?'block':'none';">Reveal Answer</button>
          </div>
          <div style="color:#F8FAFC;font-size:13.5px;margin-bottom:4px;"><b>Assertion (A):</b> ${escapeHtml(d.assertion)}</div>
          <div style="color:#CBD5E1;font-size:13.5px;margin-bottom:6px;"><b>Reason (R):</b> ${escapeHtml(d.reason)}</div>
          <div id="ar_${escapeHtml(d.id)}" style="display:none;background:#050811;border:1px solid #4ADE80;border-radius:8px;padding:10px;color:#BBF7D0;font-size:13px;">
            <b>Answer:</b> ${escapeHtml(d.answer)}<br/><b>Why:</b> ${escapeHtml(d.why)}
          </div>
        </div>
      `).join("")}
    </div>

    <h2 style="margin:24px 0 10px;">Printable High-Yield Physics Formulas &amp; Organic Reagents Sheet (${NEET_FORMULA_REAGENTS_FULL.length})</h2>
    <table>
      <thead><tr><th>Topic</th><th>Rule / Formula / Reagent</th><th>Key Exam Details</th></tr></thead>
      <tbody>
        ${NEET_FORMULA_REAGENTS_FULL.map((f) => `<tr><td><b>${escapeHtml(f.cat)}</b></td><td>${escapeHtml(f.name)}</td><td>${escapeHtml(f.detail)}</td></tr>`).join("")}
      </tbody>
    </table>

    <h2 style="margin:24px 0 10px;">Complete 30-Unit Chapter ROI Mastery Tracker (<span id="roiPct">0%</span> Done)</h2>
    <div class="prog-track"><div class="prog-fill" id="roiBar"></div></div>
    <div class="feat-grid" id="roiGrid"></div>

    <h2 style="margin:24px 0 12px;">Hormones &amp; Enzymes Rapid Exam Table (${NEET_HORMONES_ENZYMES_FULL.length} Entries)</h2>
    <table>
      <thead><tr><th>Category</th><th>Hormone / Enzyme</th><th>Source</th><th>Exam Action &amp; Deficiency</th></tr></thead>
      <tbody>
        ${NEET_HORMONES_ENZYMES_FULL.map((h) => `<tr><td><span class="badge">${escapeHtml(h.cat)}</span></td><td><b>${escapeHtml(h.name)}</b></td><td>${escapeHtml(h.source)}</td><td>${escapeHtml(h.action)}</td></tr>`).join("")}
      </tbody>
    </table>

    <h2 style="margin:24px 0 12px;">NCERT Values, Scientists &amp; Ecology Years Vault (${NEET_VALUES_FULL.length})</h2>
    <div class="feat-grid">
      ${NEET_VALUES_FULL.map((v) => `<div class="feat"><b>${escapeHtml(v.cat)} · ${escapeHtml(v.item)}</b><span>${escapeHtml(v.value)}</span></div>`).join("")}
    </div>

    <script>
      var TRAPS = ${JSON.stringify(NEET_TRAPS_FULL)};
      var ROIS = ${JSON.stringify(NEET_ALL_CHAPTERS_ROI)};
      var activeFilter = 'all';
      var weakSet = JSON.parse(localStorage.getItem('neet_weak_traps') || '{}');
      var roiDone = JSON.parse(localStorage.getItem('neet_roi_done') || '{}');
      var myErrs = JSON.parse(localStorage.getItem('neet_my_errors') || '[]');

      function toggleWeak(id) {
        if (weakSet[id]) delete weakSet[id]; else weakSet[id] = true;
        localStorage.setItem('neet_weak_traps', JSON.stringify(weakSet));
        renderTraps();
      }
      function filterTraps(f) { activeFilter = f; renderTraps(); }
      function renderTraps() {
        var q = (document.getElementById('trapSearch').value || '').toLowerCase();
        var list = TRAPS.filter(function(t) {
          if (activeFilter === 'weak' && !weakSet[t.id]) return false;
          if (activeFilter !== 'all' && activeFilter !== 'weak' && t.subj !== activeFilter) return false;
          if (q && (t.trap + ' ' + t.fact + ' ' + t.chapter).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
        document.getElementById('trapsContainer').innerHTML = list.map(function(t) {
          var isW = !!weakSet[t.id];
          return '<div class="feat" style="border-color:' + (isW ? '#F59E0B' : '#1E293B') + ';">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
              '<span class="badge">' + t.subj + ' · ' + t.chapter + '</span>' +
              '<button class="btn-sec no-print" style="padding:4px 10px;font-size:12px;" onclick="toggleWeak(\\'' + t.id + '\\')">' + (isW ? 'Flagged Weak ★' : 'Flag Weak ☆') + '</button>' +
            '</div>' +
            '<div style="color:#FCA5A5;font-size:13.5px;margin-bottom:4px;"><b>Common Trap:</b> ' + t.trap + '</div>' +
            '<div style="color:#BBF7D0;font-size:13.5px;"><b>Exact NCERT Fact:</b> ' + t.fact + '</div>' +
          '</div>';
        }).join('') || '<p style="color:#94A3B8;">No matching traps.</p>';
      }
      function toggleRoi(id) {
        if (roiDone[id]) delete roiDone[id]; else roiDone[id] = true;
        localStorage.setItem('neet_roi_done', JSON.stringify(roiDone));
        renderRois();
      }
      function renderRois() {
        var cnt = 0;
        document.getElementById('roiGrid').innerHTML = ROIS.map(function(c) {
          var ck = !!roiDone[c.id];
          if (ck) cnt++;
          return '<label class="feat" style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;">' +
            '<input type="checkbox" style="width:18px;height:18px;margin:2px 0 0;" ' + (ck ? 'checked' : '') + ' onchange="toggleRoi(\\'' + c.id + '\\')" />' +
            '<div><b>' + c.tier + ' · ' + c.subj + ' (' + c.avgQ + ')</b><span style="' + (ck ? 'text-decoration:line-through;color:#4ADE80;' : '') + '">' + c.chap + '</span></div></label>';
        }).join('');
        var pct = Math.round((cnt / ROIS.length) * 100);
        document.getElementById('roiPct').textContent = pct + '%';
        document.getElementById('roiBar').style.width = pct + '%';
      }
      function addNeetErr() {
        var ch = document.getElementById('errChap').value.trim();
        var tr = document.getElementById('errTrap').value.trim();
        var fx = document.getElementById('errFix').value.trim();
        if (!ch || !fx) return;
        myErrs.unshift({ id: Date.now(), ch: ch, tr: tr || '-', fx: fx });
        localStorage.setItem('neet_my_errors', JSON.stringify(myErrs));
        document.getElementById('errChap').value = '';
        document.getElementById('errTrap').value = '';
        document.getElementById('errFix').value = '';
        renderMyErrs();
      }
      function delErr(id) {
        myErrs = myErrs.filter(function(e) { return e.id !== id; });
        localStorage.setItem('neet_my_errors', JSON.stringify(myErrs));
        renderMyErrs();
      }
      function renderMyErrs() {
        document.getElementById('myErrList').innerHTML = myErrs.map(function(e) {
          return '<div class="feat" style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">' +
            '<div><b>' + esc(e.ch) + '</b><span style="display:block;color:#FCA5A5;">Mistake: ' + esc(e.tr) + '</span><span style="display:block;color:#BBF7D0;">Fix: ' + esc(e.fx) + '</span></div>' +
            '<button class="btn-sec no-print" style="padding:4px 10px;font-size:12px;" onclick="delErr(' + Number(e.id) + ')">Delete</button></div>';
        }).join('') || '<p style="color:#94A3B8;font-size:13px;">No personal mistakes logged yet—add your Sunday mock errors above.</p>';
      }
      function calcNeet() {
        var c = Math.max(0, +document.getElementById('nmC').value || 0);
        var wc = Math.max(0, +document.getElementById('nmWc').value || 0);
        var ws = Math.max(0, +document.getElementById('nmWs').value || 0);
        var w = wc + ws;
        var score = (c * 4) - w;
        var sillySwing = ws * 5;
        document.getElementById('nmScore').textContent = score + ' / 720';
        document.getElementById('nmDiag').innerHTML = 'Recoverable silly-trap marks: <b style="color:#FBBF24;">+' + sillySwing + ' marks</b> · Next Week Rule: ' + (ws >= wc ? 'Cut wording/silly traps first via Flagged Weak deck.' : 'Lock Tier-A concept gaps first.');
      }
      function calcQuota() {
        var d = Math.max(1, +document.getElementById('nDays').value || 1);
        var ch = Math.max(1, +document.getElementById('nChaps').value || 1);
        var perDay = (ch / (d * 0.6)).toFixed(1);
        document.getElementById('nQuotaOut').innerHTML = '<b>Cycle 1 (Finish in ' + Math.round(d * 0.6) + 'd):</b> ' + perDay + ' chapters/day<br/><b>Cycle 2 &amp; 3 (Final ' + Math.round(d * 0.4) + 'd):</b> Full-syllabus 720 mocks + Weak Traps';
      }
      renderTraps(); renderRois(); renderMyErrs(); calcNeet(); calcQuota();
      var fcIdx = 0, fcMastered = 0;
      function loadFc() {
        var t = TRAPS[fcIdx % TRAPS.length];
        document.getElementById('fcQuestion').textContent = '[' + t.subj + ' · ' + t.chapter + '] Trap: "' + t.trap + '"';
        document.getElementById('fcAnswer').textContent = 'Exact NCERT Fact: ' + t.fact;
        document.getElementById('fcAnswer').style.display = 'none';
      }
      function fcReveal() { document.getElementById('fcAnswer').style.display = 'block'; }
      function fcNext(gotIt) { if (gotIt) { fcMastered++; document.getElementById('fcCount').textContent = fcMastered; } fcIdx++; loadFc(); }
      function calcSplit() {
        var b = Math.min(360, Math.max(0, +document.getElementById('spBio').value || 0));
        var c = Math.min(180, Math.max(0, +document.getElementById('spChem').value || 0));
        var p = Math.min(180, Math.max(0, +document.getElementById('spPhy').value || 0));
        var tot = b + c + p;
        document.getElementById('spTotal').textContent = tot + ' / 720';
        document.getElementById('spNote').textContent = 'Required Accuracy: ~' + Math.round((tot / 720) * 100) + '% · Correct Qs needed: ~' + Math.ceil(tot / 4) + ' of 180';
      }
      loadFc(); calcSplit();
    </script>
  `;
}

function renderDsaVault(): string {
  return `
    <div class="grid no-print" style="margin-bottom:20px;">
      <div class="card" style="border-color:#F59E0B;">
        <div>
          <span class="badge" style="color:#FBBF24;border-color:#F59E0B;">NAME-THAT-PATTERN QUIZ</span>
          <h3 id="dqProb" style="margin:10px 0 6px;font-size:17px;"></h3>
          <div id="dqAns" style="display:none;background:#050811;border:1px solid #4ADE80;border-radius:10px;padding:10px;font-size:13.5px;color:#4ADE80;margin-bottom:10px;"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn" onclick="dqReveal()">Reveal Pattern &amp; Big-O</button>
            <button class="btn-sec" onclick="dqNext()">Next Random Problem &rarr;</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div>
          <span class="badge">45-MIN MOCK INTERVIEW TIMER &amp; RUBRIC</span>
          <div id="ivDisp" style="font-size:34px;font-weight:900;color:#38BDF8;margin:6px 0;">45:00</div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="btn" onclick="startIv()">Start 45m Mock</button>
            <button class="btn-sec" onclick="resetIv()">Reset</button>
          </div>
          <div style="font-size:12.5px;color:#CBD5E1;display:grid;gap:4px;">
            <label><input type="checkbox" style="width:14px;height:14px;margin:0 6px 0 0;" />1. Clarified constraints &amp; edge cases</label>
            <label><input type="checkbox" style="width:14px;height:14px;margin:0 6px 0 0;" />2. Stated brute force + optimal Big-O</label>
            <label><input type="checkbox" style="width:14px;height:14px;margin:0 6px 0 0;" />3. Dry-ran sample input line by line</label>
          </div>
        </div>
      </div>
    </div>

    <div style="background:#0B1220;border:1px solid #1E293B;border-radius:14px;padding:16px;margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <b>DSA Curated Problems Mastery: <span id="dsaProgTxt" style="color:#4ADE80;">0 / 0 (0%)</span></b>
        <button class="btn no-print" onclick="window.print()">Print / Save PDF</button>
      </div>
      <div class="prog-track"><div class="prog-fill" id="dsaProgBar"></div></div>
      <input id="dsaSearch" style="margin:6px 0 0;" placeholder="Search clue across 16 patterns (e.g., Sorted, Subarray, DSU, Dijkstra, DP, Trie)..." oninput="renderDsa()" class="no-print" />
    </div>

    <div id="dsaPatterns" style="display:grid;gap:14px;margin-bottom:32px;"></div>

    <div class="grid" style="margin-bottom:32px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 01 · ATS RESUME SCORER (/100)</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Audit Before Applying — Score: <span id="atsScore" style="color:#4ADE80;">0/100</span></h2>
          <div id="atsList" style="display:grid;gap:6px;"></div>
        </div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 02 · IMPACT BULLET REWRITER</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Convert Weak Bullets into Offer Bullets</h2>
          <label>Strong Verb + What You Built</label><input id="bAct" value="Engineered a real-time collaborative editor" oninput="buildBullet()" />
          <label>Tech Stack</label><input id="bTech" value="Next.js, WebSockets &amp; Redis" oninput="buildBullet()" />
          <label>Quantified Metric / Outcome</label><input id="bMet" value="cutting sync latency by 45% for 500+ concurrent users" oninput="buildBullet()" />
          <div id="bOut" style="background:#050811;border:1px solid #38BDF8;border-radius:10px;padding:12px;font-size:13.5px;margin-bottom:10px;"></div>
          <button class="btn-sec no-print" onclick="copyText('bOut', this)">Copy Rewritten Bullet</button>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:32px;">
      <div>
        <span class="badge">TOOL 03 · JOB &amp; OA APPLICATION TRACKER</span>
        <h2 style="margin:10px 0 8px;font-size:20px;">Track Your Pipeline (Saved Locally)</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;" class="no-print">
          <input id="jComp" placeholder="Company (e.g., Razorpay)" />
          <input id="jRole" placeholder="Role (e.g., SDE Intern)" />
          <select id="jStage"><option>Applied</option><option>OA / Test</option><option>Interview</option><option>Offer</option></select>
        </div>
        <button class="btn no-print" style="margin-bottom:12px;" onclick="addJob()">+ Add Application</button>
        <div id="jobList" style="display:grid;gap:8px;"></div>
      </div>
    </div>

    <h2 style="margin:24px 0 12px;">System Design Mini Case Studies (4 Classic Rounds)</h2>
    <div class="feat-grid">
      ${DSA_SYS_DESIGN_CASES.map((c) => `<div class="feat"><b>${escapeHtml(c.title)}</b><span>${escapeHtml(c.flow)}</span></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 12px;">STAR Behavioral Interview Templates</h2>
    <div class="feat-grid">
      ${DSA_STAR_ANSWERS.map((s) => `<div class="feat"><b>${escapeHtml(s.q)}</b><span>${escapeHtml(s.star)}</span></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 12px;">CS Core &amp; System Design Rapid-Fire Vault (${CS_CORE_QA.length} Q&amp;As)</h2>
    <div class="feat-grid">
      ${CS_CORE_QA.map((item) => `<div class="feat"><b>[${escapeHtml(item.topic)}] ${escapeHtml(item.q)}</b><span>${escapeHtml(item.a)}</span></div>`).join("")}
    </div>

    <h2 style="margin:28px 0 12px;">Cold Referral &amp; ATS Scripts (1-Click Copy)</h2>
    <div style="display:grid;gap:12px;margin-bottom:28px;">
      ${DSA_REFERRAL_SCRIPTS.map((s, idx) => `
        <div class="feat">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <b>${escapeHtml(s.title)}</b>
            <button class="btn-sec no-print" style="padding:5px 12px;font-size:12px;" onclick="copyText('dsa_sc_${idx}', this)">Copy Script</button>
          </div>
          <span id="dsa_sc_${idx}" style="display:block;color:#CBD5E1;white-space:pre-line;">${escapeHtml(s.body)}</span>
        </div>
      `).join("")}
    </div>

    <script>
      var PATTERNS = ${JSON.stringify(DSA_PATTERNS)};
      var ATS_ITEMS = ${JSON.stringify(ATS_CHECKLIST_ITEMS)};
      var dsaDone = JSON.parse(localStorage.getItem('dsa_kit_done') || '{}');
      var atsDone = JSON.parse(localStorage.getItem('dsa_ats_done') || '{}');
      var jobs = JSON.parse(localStorage.getItem('dsa_jobs') || '[]');

      function toggleProb(key) {
        if (dsaDone[key]) delete dsaDone[key]; else dsaDone[key] = true;
        localStorage.setItem('dsa_kit_done', JSON.stringify(dsaDone));
        renderDsa();
      }
      function renderDsa() {
        var q = (document.getElementById('dsaSearch').value || '').toLowerCase();
        var total = 0, solved = 0;
        PATTERNS.forEach(function(p, pi) {
          p.problems.forEach(function(_, idx) { total++; if (dsaDone[pi + '_' + idx]) solved++; });
        });
        var pct = total ? Math.round((solved / total) * 100) : 0;
        document.getElementById('dsaProgTxt').textContent = solved + ' / ' + total + ' (' + pct + '%)';
        document.getElementById('dsaProgBar').style.width = pct + '%';

        var list = PATTERNS.filter(function(p) {
          return !q || (p.name + ' ' + p.clues + ' ' + p.problems.join(' ')).toLowerCase().indexOf(q) !== -1;
        });
        document.getElementById('dsaPatterns').innerHTML = list.map(function(p, pi) {
          var origIdx = PATTERNS.indexOf(p);
          var probsHtml = p.problems.map(function(pr, idx) {
            var key = origIdx + '_' + idx;
            var ck = !!dsaDone[key];
            return '<label style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13.5px;cursor:pointer;">' +
              '<input type="checkbox" style="width:16px;height:16px;margin:0;" ' + (ck ? 'checked' : '') + ' onchange="toggleProb(\\'' + key + '\\')" />' +
              '<span style="' + (ck ? 'text-decoration:line-through;color:#4ADE80;' : 'color:#E2E8F0;') + '">' + pr + '</span></label>';
          }).join('');
          return '<div class="card"><div><span class="badge">' + esc(p.complexity) + '</span><h3 style="margin:10px 0 4px;">' + esc(p.name) + '</h3>' +
            '<p style="color:#7DD3FC;font-size:13.5px;margin:0 0 8px;"><b>Trigger Clues:</b> ' + esc(p.clues) + '</p>' +
            '<pre style="background:#050811;border:1px solid #1E293B;padding:10px;border-radius:10px;overflow-x:auto;font-size:12px;color:#4ADE80;">' + esc(p.skeleton) + '</pre>' +
            probsHtml + '</div></div>';
        }).join('');
      }
      function toggleAts(i) {
        if (atsDone[i]) delete atsDone[i]; else atsDone[i] = true;
        localStorage.setItem('dsa_ats_done', JSON.stringify(atsDone));
        renderAts();
      }
      function renderAts() {
        var score = 0;
        document.getElementById('atsList').innerHTML = ATS_ITEMS.map(function(txt, i) {
          var ck = !!atsDone[i]; if (ck) score += 10;
          return '<label style="display:flex;align-items:flex-start;gap:8px;font-size:13px;cursor:pointer;">' +
            '<input type="checkbox" style="width:16px;height:16px;margin:2px 0 0;" ' + (ck ? 'checked' : '') + ' onchange="toggleAts(' + i + ')" />' +
            '<span style="' + (ck ? 'color:#4ADE80;' : 'color:#CBD5E1;') + '">' + txt + '</span></label>';
        }).join('');
        document.getElementById('atsScore').textContent = Math.min(100, score) + '/100';
      }
      function buildBullet() {
        document.getElementById('bOut').textContent = '• ' + document.getElementById('bAct').value.trim() + ' using ' + document.getElementById('bTech').value.trim() + ', ' + document.getElementById('bMet').value.trim() + '.';
      }
      function addJob() {
        var c = document.getElementById('jComp').value.trim();
        var r = document.getElementById('jRole').value.trim();
        var s = document.getElementById('jStage').value;
        if (!c) return;
        jobs.unshift({ id: Date.now(), c: c, r: r || 'SDE', s: s });
        localStorage.setItem('dsa_jobs', JSON.stringify(jobs));
        document.getElementById('jComp').value = '';
        document.getElementById('jRole').value = '';
        renderJobs();
      }
      function delJob(id) {
        jobs = jobs.filter(function(j) { return j.id !== id; });
        localStorage.setItem('dsa_jobs', JSON.stringify(jobs));
        renderJobs();
      }
      function renderJobs() {
        document.getElementById('jobList').innerHTML = jobs.map(function(j) {
          return '<div class="feat" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
            '<div><b>' + esc(j.c) + ' — ' + esc(j.r) + '</b><span>Stage: ' + esc(j.s) + '</span></div>' +
            '<button class="btn-sec no-print" style="padding:4px 10px;font-size:12px;" onclick="delJob(' + Number(j.id) + ')">Delete</button></div>';
        }).join('') || '<p style="color:#94A3B8;font-size:13px;">No applications tracked yet.</p>';
      }
      function copyText(id, btn) {
        var orig = btn.textContent;
        navigator.clipboard.writeText(document.getElementById(id).textContent);
        btn.textContent = 'Copied!';
        setTimeout(function(){ btn.textContent = orig; }, 1500);
      }
      renderDsa(); renderAts(); buildBullet(); renderJobs();
      var dqIdx = 0, ivTimer = null, ivSec = 2700;
      var dqBank = [];
      PATTERNS.forEach(function(p){ p.problems.forEach(function(pr){ dqBank.push({ pr: pr, name: p.name, comp: p.complexity, clue: p.clues }); }); });
      function dqLoad() {
        var item = dqBank[dqIdx % dqBank.length];
        document.getElementById('dqProb').textContent = 'Problem: "' + item.pr + '"';
        document.getElementById('dqAns').textContent = item.name + ' (' + item.comp + ') — ' + item.clue;
        document.getElementById('dqAns').style.display = 'none';
      }
      function dqReveal() { document.getElementById('dqAns').style.display = 'block'; }
      function dqNext() { dqIdx = Math.floor(Math.random() * dqBank.length); dqLoad(); }
      function startIv() {
        clearInterval(ivTimer);
        ivTimer = setInterval(function(){
          if (ivSec <= 0) { clearInterval(ivTimer); return; }
          ivSec--;
          document.getElementById('ivDisp').textContent = String(Math.floor(ivSec/60)).padStart(2,'0') + ':' + String(ivSec%60).padStart(2,'0');
        }, 1000);
      }
      function resetIv() { clearInterval(ivTimer); ivSec = 2700; document.getElementById('ivDisp').textContent = '45:00'; }
      dqLoad();
    </script>
  `;
}

function renderFocusVault(): string {
  return `
    <div class="grid" style="margin-bottom:28px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 01 · SCROLL OPPORTUNITY-COST AUDIT</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">See What Reels Cost Your Year</h2>
          <label>Daily Reels / Phone Leisure (Hours/Day)</label><input id="fHrs" type="number" step="0.5" value="3.5" oninput="calcFocus()" />
        </div>
        <div id="fAudit" style="background:#050811;border:1px solid #1E293B;border-radius:12px;padding:14px;"></div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 02 · AUDIO FOCUS TIMER &amp; URGE RESCUE</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Deep Work &amp; Craving Breaker (<span id="sessCount" style="color:#38BDF8;">0</span> sessions done)</h2>
          <div id="fTimerDisp" style="font-size:44px;font-weight:900;color:#4ADE80;margin:8px 0;">50:00</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button class="btn" onclick="startF(25)">25m Sprint</button>
            <button class="btn" onclick="startF(50)">50m Deep</button>
            <button class="btn" onclick="startF(90)">90m Exam</button>
            <button class="btn-sec" style="border-color:#F87171;color:#FCA5A5;" onclick="urgeRescue()">About to Scroll (90s)</button>
          </div>
          <p id="fUrgeMsg" style="font-size:13px;color:#CBD5E1;margin-top:10px;"></p>
        </div>
      </div>
    </div>

    <h2 style="margin:24px 0 10px;">Android &amp; iPhone Friction Lockout Setup</h2>
    <div class="feat-grid">
      ${PHONE_LOCKOUT_STEPS.map((p) => `<div class="feat"><b>${escapeHtml(p.platform)}</b><ul style="padding-left:18px;margin:6px 0 0;color:#CBD5E1;font-size:13px;">${p.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 10px;">Zero-Scroll 15-Min Replacement Menu</h2>
    <div class="feat-grid">
      ${REPLACEMENT_MENU.map((m) => `<div class="feat"><b>${escapeHtml(m.trigger)}</b><ul style="padding-left:18px;margin:6px 0 0;color:#CBD5E1;font-size:13px;">${m.swaps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></div>`).join("")}
    </div>

    <div class="card" style="margin-bottom:28px;">
      <div>
        <span class="badge">TOOL 03 · RELAPSE ROOT-CAUSE &amp; TRIGGER ANALYTICS</span>
        <h2 style="margin:10px 0 8px;font-size:20px;">Patch Your #1 Scroll Weakness</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;" class="no-print">
          <select id="rTrig"><option>Boredom / Between Tasks</option><option>Stress / Hard Topic</option><option>Late Night in Bed</option><option>Morning After Waking</option></select>
          <input id="rFix" placeholder="Exact Fix Next Time (e.g., Leave phone outside door)" />
        </div>
        <button class="btn no-print" style="margin-bottom:10px;" onclick="logRelapse()">+ Log Slip-Up &amp; Patch It</button>
        <div id="rStats" style="font-size:13.5px;color:#FBBF24;margin-bottom:10px;"></div>
        <div id="rList" style="display:grid;gap:8px;"></div>
      </div>
    </div>

    <div class="grid" style="margin-bottom:28px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 04 · DAILY STUDY BLOCK PLANNER</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Auto-Schedule 4 Deep Focus Blocks</h2>
          <label>Wake-Up Hour (e.g., 6 for 6 AM)</label><input id="wkHr" type="number" min="4" max="11" value="6" oninput="buildBlocks()" />
          <label>College / Coaching Hours Busy (e.g., 9-16)</label><input id="busyHr" value="9 AM - 3 PM" oninput="buildBlocks()" />
        </div>
        <div id="blockOut" style="background:#050811;border:1px solid #38BDF8;border-radius:12px;padding:12px;font-size:13px;line-height:1.6;"></div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 05 · LOCKSCREEN FOCUS RULE CARD</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Screenshot &amp; Set as Phone Wallpaper</h2>
          <input id="lsR1" value="1. Zero Reels before 1:00 PM" oninput="updLs()" class="no-print" />
          <input id="lsR2" value="2. Phone stays outside bedroom at night" oninput="updLs()" class="no-print" />
          <input id="lsR3" value="3. Finish 2x 50m blocks before checking feeds" oninput="updLs()" class="no-print" />
          <div id="lsCard" style="background:linear-gradient(135deg,#020617,#0F172A);border:1.5px solid #4ADE80;border-radius:14px;padding:18px;text-align:left;"></div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:28px;">
      <div>
        <span class="badge">TOOL 06 · DAILY FOCUS &amp; SLEEP SCORECARD</span>
        <h2 style="margin:10px 0 8px;font-size:20px;">Track Your 7-Day Focus Trend</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;" class="no-print">
          <input id="scStudy" type="number" step="0.5" placeholder="Study Hours (e.g. 6.5)" />
          <input id="scPhone" type="number" placeholder="Reels/Phone Mins (e.g. 25)" />
          <input id="scSleep" type="number" step="0.5" placeholder="Sleep Hours (e.g. 7.5)" />
        </div>
        <button class="btn no-print" style="margin-bottom:10px;" onclick="addScore()">+ Log Today's Scorecard</button>
        <div id="scList" style="display:grid;gap:8px;"></div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <h2 style="margin:0;">Full 30-Day Guided Reset (<span id="fPct">0%</span> Complete)</h2>
      <button class="btn no-print" onclick="window.print()">Print 30-Day Checklist</button>
    </div>
    <div class="prog-track"><div class="prog-fill" id="fBar"></div></div>
    <div id="fMissions" style="display:grid;gap:10px;"></div>

    <script>
      var MISSIONS = ${JSON.stringify(FOCUS_MISSIONS)};
      var fDone = JSON.parse(localStorage.getItem('focus_missions_done') || '{}');
      var fSess = parseInt(localStorage.getItem('focus_sessions_done') || '0', 10) || 0;
      var relapses = JSON.parse(localStorage.getItem('focus_relapses') || '[]');
      var fTimer = null, fSec = 3000;
      document.getElementById('sessCount').textContent = fSess;

      function playChime() {
        try {
          var ctx = new (window.AudioContext || window.webkitAudioContext)();
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = 528;
          o.connect(g); g.connect(ctx.destination);
          o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2); o.stop(ctx.currentTime + 1.2);
        } catch(e) {}
      }
      function calcFocus() {
        var h = Math.max(0, +document.getElementById('fHrs').value || 0);
        var yr = Math.round(h * 365);
        var days = Math.round(yr / 16);
        document.getElementById('fAudit').innerHTML = '<b style="color:#FCA5A5;font-size:20px;">' + yr + ' hours/year lost</b><br/><span style="font-size:13px;color:#CBD5E1;">Equals <b>' + days + ' full waking days</b> scrolling. Cutting just 2h/day reclaims 730 hours this year.</span>';
      }
      function startF(mins) {
        clearInterval(fTimer); fSec = Math.round(mins * 60);
        var isFocus = mins >= 25;
        document.getElementById('fUrgeMsg').textContent = 'Phone face-down. Only 1 task open.';
        fTimer = setInterval(function() {
          fSec--;
          var m = Math.floor(fSec / 60), s = fSec % 60;
          document.getElementById('fTimerDisp').textContent = String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
          if (fSec <= 0) {
            clearInterval(fTimer);
            playChime();
            if (isFocus) { fSess++; localStorage.setItem('focus_sessions_done', String(fSess)); document.getElementById('sessCount').textContent = fSess; }
            document.getElementById('fUrgeMsg').textContent = isFocus ? 'Session Complete! Great deep work.' : '90s Urge passed! Back to focus.';
          }
        }, 1000);
      }
      function urgeRescue() {
        startF(1.5);
        document.getElementById('fUrgeMsg').innerHTML = '<b style="color:#FCA5A5;">STOP — Drink 1 glass of water and take 5 slow breaths for 90 seconds. The Reels craving fades inside 90s.</b>';
      }
      function logRelapse() {
        var tr = document.getElementById('rTrig').value;
        var fx = document.getElementById('rFix').value.trim();
        relapses.unshift({ id: Date.now(), tr: tr, fx: fx || 'Lock phone away during this hour' });
        localStorage.setItem('focus_relapses', JSON.stringify(relapses));
        document.getElementById('rFix').value = '';
        renderRelapses();
      }
      function renderRelapses() {
        var counts = {};
        relapses.forEach(function(r) { counts[r.tr] = (counts[r.tr] || 0) + 1; });
        var top = Object.keys(counts).sort(function(a,b){ return counts[b]-counts[a]; })[0];
        document.getElementById('rStats').textContent = top ? ('#1 Trigger Pattern: ' + top + ' (' + counts[top] + ' times)') : 'No slip-ups logged yet—stay locked in!';
        document.getElementById('rList').innerHTML = relapses.slice(0, 6).map(function(r) {
          return '<div class="feat"><b>' + esc(r.tr) + '</b><span>Patch: ' + esc(r.fx) + '</span></div>';
        }).join('');
      }
      function toggleM(d) {
        if (fDone[d]) delete fDone[d]; else fDone[d] = true;
        localStorage.setItem('focus_missions_done', JSON.stringify(fDone));
        renderM();
      }
      function renderM() {
        var cnt = 0;
        document.getElementById('fMissions').innerHTML = MISSIONS.map(function(m) {
          var ck = !!fDone[m.day]; if (ck) cnt++;
          return '<label class="feat" style="display:flex;align-items:center;gap:12px;cursor:pointer;">' +
            '<input type="checkbox" style="width:18px;height:18px;margin:0;" ' + (ck ? 'checked' : '') + ' onchange="toggleM(' + m.day + ')" />' +
            '<div><b>Day ' + m.day + ' · ' + m.phase + '</b><span style="' + (ck ? 'text-decoration:line-through;color:#4ADE80;' : '') + '">' + m.mission + '</span></div></label>';
        }).join('');
        var pct = Math.round((cnt / MISSIONS.length) * 100);
        document.getElementById('fPct').textContent = pct + '%';
        document.getElementById('fBar').style.width = pct + '%';
      }
      calcFocus(); renderM(); renderRelapses();
      var scLogs = JSON.parse(localStorage.getItem('focus_scorecard') || '[]');
      function buildBlocks() {
        var w = Math.min(11, Math.max(4, +document.getElementById('wkHr').value || 6));
        document.getElementById('blockOut').innerHTML =
          '<b>Block 1 (' + w + ':30–' + (w+1) + ':20):</b> Hardest Topic (No Phone)<br/>' +
          '<b>Block 2 (' + (w+1) + ':30–' + (w+2) + ':20):</b> Problem Practice / PYQs<br/>' +
          '<b>Midday (' + esc(document.getElementById('busyHr').value) + '):</b> Coaching / Classes<br/>' +
          '<b>Block 3 (5:30–6:20 PM):</b> Revision + Active Recall<br/>' +
          '<b>Block 4 (8:00–8:50 PM):</b> Mock Errors &amp; Tomorrow Plan';
      }
      function updLs() {
        document.getElementById('lsCard').innerHTML =
          '<div style="font-size:11px;font-weight:800;color:#4ADE80;letter-spacing:1px;margin-bottom:8px;">LOCKED IN · NON-NEGOTIABLE RULES</div>' +
          '<div style="font-size:14px;font-weight:700;margin-bottom:5px;">' + esc(document.getElementById('lsR1').value) + '</div>' +
          '<div style="font-size:14px;font-weight:700;margin-bottom:5px;">' + esc(document.getElementById('lsR2').value) + '</div>' +
          '<div style="font-size:14px;font-weight:700;">' + esc(document.getElementById('lsR3').value) + '</div>';
      }
      function addScore() {
        var st = +document.getElementById('scStudy').value || 0;
        var ph = +document.getElementById('scPhone').value || 0;
        var sl = +document.getElementById('scSleep').value || 0;
        if (!st && !ph) return;
        scLogs.unshift({ d: new Date().toLocaleDateString(), st: st, ph: ph, sl: sl });
        localStorage.setItem('focus_scorecard', JSON.stringify(scLogs));
        renderScores();
      }
      function renderScores() {
        document.getElementById('scList').innerHTML = scLogs.slice(0, 7).map(function(s) {
          return '<div class="feat"><b>' + esc(s.d) + '</b><span>Study: ' + Number(s.st) + 'h · Phone: ' + Number(s.ph) + 'm · Sleep: ' + Number(s.sl) + 'h</span></div>';
        }).join('') || '<p style="color:#94A3B8;font-size:13px;">Log today above to track your 7-day focus vs phone ratio.</p>';
      }
      buildBlocks(); updLs(); renderScores();
    </script>
  `;
}

function renderCreatorVault(): string {
  return `
    <div class="card" style="margin-bottom:28px;">
      <div>
        <span class="badge">TOOL 01 · CLIENT CRM &amp; ₹50,000/MO REVENUE TRACKER</span>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 4px;">
          <h2 style="margin:0;font-size:20px;">Paid Deals Progress: <span id="crPaidTxt" style="color:#4ADE80;">₹0 / ₹50,000</span></h2>
          <span id="crPipeTxt" style="font-size:13px;color:#7DD3FC;"></span>
        </div>
        <div class="prog-track"><div class="prog-fill" id="crRevBar"></div></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;" class="no-print">
          <input id="dBrand" placeholder="Brand / Client Name" />
          <input id="dAmt" type="number" placeholder="Amount (INR)" />
          <select id="dStage"><option>Pitched</option><option>Negotiating</option><option>Paid</option></select>
        </div>
        <button class="btn no-print" style="margin-bottom:12px;" onclick="addDeal()">+ Add Deal to CRM</button>
        <div id="dealList" style="display:grid;gap:8px;"></div>
      </div>
    </div>

    <div class="grid" style="margin-bottom:28px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 02 · RATE-CARD &amp; PACKAGE CALCULATOR</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Never Undercharge a Brand Again</h2>
          <label>Average Views per Reel / Video</label><input id="crViews" type="number" value="25000" oninput="calcRates()" />
          <label>Niche Multiplier (1 = Broad, 1.5 = Tech/Exam, 2 = Finance)</label><input id="crMult" type="number" step="0.1" value="1.5" oninput="calcRates()" />
        </div>
        <div id="crOut" style="background:#050811;border:1px solid #1E293B;border-radius:12px;padding:14px;"></div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 03 · A4 PDF PROPOSAL &amp; INVOICE GENERATOR</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Export Clean Client Invoices</h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;" class="no-print">
            <input id="invNo" value="INV-2026-01" oninput="updInv()" />
            <input id="invUpi" placeholder="Your UPI ID / Bank" value="ascension@upi" oninput="updInv()" />
          </div>
          <input id="invFrom" value="Ascension Studio" oninput="updInv()" class="no-print" />
          <input id="invTo" value="EdTech Brand Pvt Ltd" oninput="updInv()" class="no-print" />
          <input id="invAmt" value="1 Dedicated Reel + Story Link — ₹15,000" oninput="updInv()" class="no-print" />
        </div>
        <div id="invPrev" style="background:#050811;border:1px solid #38BDF8;border-radius:12px;padding:16px;font-size:13.5px;line-height:1.6;"></div>
        <button class="btn no-print" style="margin-top:10px;" onclick="window.print()">Print / Save A4 PDF</button>
      </div>
    </div>

    <div class="grid" style="margin-bottom:28px;">
      <div class="card">
        <div>
          <span class="badge">TOOL 04 · 1-PAGE BRAND MEDIA KIT GENERATOR</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Send Brands a Clean Media Kit</h2>
          <input id="mkHandle" value="@ascension.creator" oninput="updMk()" class="no-print" />
          <input id="mkNiche" value="Students, Tech &amp; Productivity (India 18–24)" oninput="updMk()" class="no-print" />
          <input id="mkStats" value="450k+ Monthly Views · 8.4% Avg Save Rate · 1 Dedicated Reel: ₹15,000" oninput="updMk()" class="no-print" />
          <div id="mkPrev" style="background:#050811;border:1.5px solid #A855F7;border-radius:12px;padding:16px;font-size:13.5px;line-height:1.6;"></div>
        </div>
      </div>

      <div class="card">
        <div>
          <span class="badge">TOOL 05 · DAILY 10-PITCH OUTREACH TRACKER</span>
          <h2 style="margin:10px 0 8px;font-size:20px;">Outreach Pitches Today: <span id="pToday" style="color:#4ADE80;">0 / 10</span></h2>
          <p style="color:#94A3B8;font-size:13.5px;">10 targeted DMs/emails per day = 300 shots/month. Even a 3% close rate hits ₹50k+/mo.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button class="btn" onclick="addPitch(1)">+1 Pitch Sent</button>
            <button class="btn-sec" onclick="addPitch(-pCount)">Reset Today</button>
          </div>
        </div>
      </div>
    </div>

    <h2 style="margin:24px 0 12px;">6 Complete Short-Form Video Script Frameworks</h2>
    <div class="feat-grid">
      ${CREATOR_SCRIPT_FRAMEWORKS.map((f) => `<div class="feat"><b>${escapeHtml(f.title)}</b><span>${escapeHtml(f.flow)}</span></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 12px;">Copy-Paste Outreach, Closing &amp; Payment Scripts (${CREATOR_SCRIPTS.length})</h2>
    <div style="display:grid;gap:12px;margin-bottom:28px;">
      ${CREATOR_SCRIPTS.map((s, i) => `
        <div class="feat">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <b>[${escapeHtml(s.cat)}] ${escapeHtml(s.title)}</b>
            <button class="btn-sec no-print" style="padding:5px 12px;font-size:12px;" onclick="copyC('cr_sc_${i}', this)">Copy</button>
          </div>
          <span id="cr_sc_${i}" style="display:block;color:#CBD5E1;">${escapeHtml(s.body)}</span>
        </div>
      `).join("")}
    </div>

    <h2 style="margin:24px 0 12px;">High-Retention Viral Hook Formulas (${VIRAL_HOOKS.length})</h2>
    <div class="feat-grid">
      ${VIRAL_HOOKS.map((h) => `<div class="feat"><b>${escapeHtml(h.angle)}</b><span>${escapeHtml(h.hook)}</span></div>`).join("")}
    </div>

    <h2 style="margin:24px 0 12px;">Pre-Publish Video Retention Checklist</h2>
    <div class="feat-grid">
      ${RETENTION_CHECKLIST.map((r, i) => `<div class="feat"><b>Check 0${i + 1}</b><span>${escapeHtml(r)}</span></div>`).join("")}
    </div>

    <script>
      var deals = JSON.parse(localStorage.getItem('creator_deals_crm') || '[]');
      function addDeal() {
        var b = document.getElementById('dBrand').value.trim();
        var a = Math.max(0, +document.getElementById('dAmt').value || 0);
        var s = document.getElementById('dStage').value;
        if (!b || !a) return;
        deals.unshift({ id: Date.now(), b: b, a: a, s: s });
        localStorage.setItem('creator_deals_crm', JSON.stringify(deals));
        document.getElementById('dBrand').value = '';
        document.getElementById('dAmt').value = '';
        renderDeals();
      }
      function markPaid(id) {
        deals = deals.map(function(d){ return d.id === id ? Object.assign({}, d, { s: 'Paid' }) : d; });
        localStorage.setItem('creator_deals_crm', JSON.stringify(deals));
        renderDeals();
      }
      function delDeal(id) {
        deals = deals.filter(function(d){ return d.id !== id; });
        localStorage.setItem('creator_deals_crm', JSON.stringify(deals));
        renderDeals();
      }
      function renderDeals() {
        var paid = 0, pipe = 0;
        deals.forEach(function(d){ if (d.s === 'Paid') paid += d.a; else pipe += d.a; });
        var pct = Math.min(100, Math.round((paid / 50000) * 100));
        document.getElementById('crPaidTxt').textContent = '₹' + paid.toLocaleString('en-IN') + ' / ₹50,000 (' + pct + '%)';
        document.getElementById('crPipeTxt').textContent = 'Open Pipeline: ₹' + pipe.toLocaleString('en-IN');
        document.getElementById('crRevBar').style.width = pct + '%';
        document.getElementById('dealList').innerHTML = deals.map(function(d) {
          return '<div class="feat" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div><b>' + esc(d.b) + ' — ₹' + Number(d.a).toLocaleString('en-IN') + '</b><span>Status: ' + esc(d.s) + '</span></div>' +
            '<div style="display:flex;gap:6px;" class="no-print">' +
              (d.s !== 'Paid' ? '<button class="btn-sec" style="padding:4px 10px;font-size:12px;border-color:#4ADE80;color:#4ADE80;" onclick="markPaid(' + Number(d.id) + ')">Mark Paid</button>' : '') +
              '<button class="btn-sec" style="padding:4px 10px;font-size:12px;" onclick="delDeal(' + Number(d.id) + ')">Delete</button>' +
            '</div></div>';
        }).join('') || '<p style="color:#94A3B8;font-size:13px;">No deals added yet—log your pitches above to track progress toward ₹50,000/mo.</p>';
      }
      function calcRates() {
        var v = Math.max(1000, +document.getElementById('crViews').value || 1000);
        var m = Math.max(1, +document.getElementById('crMult').value || 1);
        var base = Math.round((v / 1000) * 350 * m / 500) * 500;
        var pkg3 = Math.round(base * 2.5);
        document.getElementById('crOut').innerHTML =
          '<div>1 Dedicated Reel: <b style="color:#4ADE80;">₹' + base.toLocaleString('en-IN') + '</b></div>' +
          '<div>3-Reel Retainer Bundle: <b style="color:#38BDF8;">₹' + pkg3.toLocaleString('en-IN') + '</b></div>' +
          '<div>Paid Ads Usage Rights (30d): <b>+35% (+₹' + Math.round(base*0.35).toLocaleString('en-IN') + ')</b></div>';
      }
      function updInv() {
        document.getElementById('invPrev').innerHTML =
          '<b>INVOICE &amp; PROPOSAL #' + esc(document.getElementById('invNo').value) + '</b><br/>' +
          'From: ' + esc(document.getElementById('invFrom').value) + '<br/>' +
          'Bill To: ' + esc(document.getElementById('invTo').value) + '<br/>' +
          'Deliverables &amp; Fee: <b>' + esc(document.getElementById('invAmt').value) + '</b><br/>' +
          'Pay via UPI / Bank: <b>' + esc(document.getElementById('invUpi').value) + '</b><br/>' +
          'Terms: 50% Advance · 50% Before Final Delivery';
      }
      function copyC(id, btn) {
        navigator.clipboard.writeText(document.getElementById(id).textContent);
        btn.textContent = 'Copied!';
        setTimeout(function(){ btn.textContent = 'Copy'; }, 1500);
      }
      renderDeals(); calcRates(); updInv();
      var pCount = parseInt(localStorage.getItem('creator_pitches_today') || '0', 10) || 0;
      function addPitch(delta) {
        pCount = Math.max(0, pCount + delta);
        localStorage.setItem('creator_pitches_today', String(pCount));
        document.getElementById('pToday').textContent = pCount + ' / 10';
      }
      function updMk() {
        document.getElementById('mkPrev').innerHTML =
          '<b style="color:#C084FC;">CREATOR MEDIA KIT — ' + esc(document.getElementById('mkHandle').value) + '</b><br/>' +
          'Audience: ' + esc(document.getElementById('mkNiche').value) + '<br/>' +
          'Performance &amp; Rate: <b>' + esc(document.getElementById('mkStats').value) + '</b><br/>' +
          'Contact: support@ascensions.in';
      }
      addPitch(0); updMk();
    </script>
  `;
}

function renderVisualGallery(kitSlug: string, inlineBase64: boolean): string {
  const assets = getKitAssets(kitSlug);
  if (!assets.length) return "";
  return `
    <section style="margin:34px 0 28px;">
      <h2 style="margin:0 0 8px;">High-Resolution Reference Diagrams (${assets.length} Plates)</h2>
      <p style="color:#94A3B8;font-size:13.5px;margin:0 0 16px;">Click any diagram to zoom full-screen. Real textbook diagrams (CC/Public Domain) + crisp 300-DPI analytical plots.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;">
        ${assets.map((a) => {
          const src = getAssetSrc(a, inlineBase64);
          return `
            <div class="feat" style="padding:14px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;flex-direction:column;align-items:flex-start;gap:5px;">
                <span class="badge" style="white-space:nowrap;">${escapeHtml(a.category)}</span>
                <b style="font-size:14.5px;color:#38BDF8;line-height:1.35;">${escapeHtml(a.title)}</b>
              </div>
              <div style="background:#FFFFFF;border-radius:10px;padding:8px;cursor:zoom-in;" onclick="openKitZoom(this.querySelector('img').src, ${JSON.stringify(a.title)})">
                <img src="${src}" alt="${escapeHtml(a.title)}" loading="lazy" style="width:100%;height:auto;max-height:320px;object-fit:contain;display:block;border-radius:6px;" />
              </div>
              <span style="display:block;color:#E2E8F0;font-size:12.8px;line-height:1.45;">${escapeHtml(a.caption)}</span>
              <span style="display:block;color:#64748B;font-size:11px;font-style:italic;">${escapeHtml(a.credit)}</span>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

function renderExpandedBonusSections(kitSlug: string): string {
  if (kitSlug === "dsa-kit") {
    return `
      <section style="margin:30px 0;">
        <h2 style="margin:0 0 10px;">Expanded DSA &amp; Placement Vault (${DSA_PATTERNS_FULL.length} Patterns · ${CS_CORE_QA_FULL.length} CS Q&amp;As · ${SQL_PATTERNS_FULL.length} SQL Patterns)</h2>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">SQL Interview Query Patterns</h3>
        <table><thead><tr><th>Pattern</th><th>Use Case</th><th>SQL Template</th></tr></thead>
        <tbody>${SQL_PATTERNS_FULL.map((s) => `<tr><td><b>${escapeHtml(s.pattern)}</b></td><td>${escapeHtml(s.use)}</td><td style="font-family:monospace;font-size:12px;">${escapeHtml(s.example)}</td></tr>`).join("")}</tbody></table>

        <h3 style="margin:18px 0 8px;color:#38BDF8;">All ${DSA_SYS_DESIGN_FULL.length} System Design Blueprints</h3>
        <table><thead><tr><th>System</th><th>Scale / Target</th><th>Architecture Flow</th></tr></thead>
        <tbody>${DSA_SYS_DESIGN_FULL.map((d) => `<tr><td><b>${escapeHtml(d.title)}</b></td><td>${escapeHtml(d.scale)}</td><td>${escapeHtml(d.flow)}</td></tr>`).join("")}</tbody></table>

        <h3 style="margin:18px 0 8px;color:#38BDF8;">${DSA_STAR_FULL.length} Ready-to-Speak STAR Behavioural Answers</h3>
        <div class="feat-grid">${DSA_STAR_FULL.map((s) => `<div class="feat"><b>${escapeHtml(s.q)}</b><span>${escapeHtml(s.star)}</span></div>`).join("")}</div>

        <h3 style="margin:18px 0 8px;color:#38BDF8;">${ATS_CHECKLIST_FULL.length}-Point ATS Resume Audit &amp; ${DSA_REFERRAL_FULL.length} Referral Scripts</h3>
        <div class="feat-grid">${DSA_REFERRAL_FULL.map((r) => `<div class="feat"><b>${escapeHtml(r.title)}</b><span style="white-space:pre-line;">${escapeHtml(r.body)}</span></div>`).join("")}</div>
      </section>
    `;
  }
  if (kitSlug === "focus-reset") {
    return `
      <section style="margin:30px 0;">
        <h2 style="margin:0 0 10px;">4-Platform Lockout Playbook &amp; Focus Neuroscience (${ANTI_DISTRACTION_SCIENCE.length} Principles)</h2>
        <div class="feat-grid" style="margin-bottom:20px;">
          ${PHONE_LOCKOUT_FULL.map((p) => `<div class="feat"><b>${escapeHtml(p.platform)}</b><ol style="margin:6px 0 0 18px;padding:0;color:#CBD5E1;font-size:13px;line-height:1.5;">${p.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join("")}</ol></div>`).join("")}
        </div>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">Complete Trigger-Based Urge Replacement Menu</h3>
        <table><thead><tr><th>Trigger</th><th>Duration</th><th>Zero-Scroll Swaps</th></tr></thead>
        <tbody>${REPLACEMENT_MENU_FULL.map((r) => `<tr><td><b>${escapeHtml(r.trigger)}</b></td><td>${escapeHtml(r.duration)}</td><td>${escapeHtml(r.swaps.join(" · "))}</td></tr>`).join("")}</tbody></table>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">Science Behind Deep Focus</h3>
        <div class="feat-grid">${ANTI_DISTRACTION_SCIENCE.map((s) => `<div class="feat"><b>${escapeHtml(s.principle)}</b><span>${escapeHtml(s.action)}</span></div>`).join("")}</div>
      </section>
    `;
  }
  if (kitSlug === "creator-deal-kit") {
    return `
      <section style="margin:30px 0;">
        <h2 style="margin:0 0 10px;">Expanded Viral Vault (${VIRAL_HOOKS_FULL.length} Hooks · ${CREATOR_FRAMEWORKS_FULL.length} Frameworks · 30-Day Calendar)</h2>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">${VIRAL_HOOKS_FULL.length} Viral Opening Hooks by Psychology Angle</h3>
        <table><thead><tr><th>#</th><th>Angle</th><th>Fill-in-the-Blank Hook</th></tr></thead>
        <tbody>${VIRAL_HOOKS_FULL.map((h, i) => `<tr><td>${i + 1}</td><td><span class="badge">${escapeHtml(h.angle)}</span></td><td>${escapeHtml(h.hook)}</td></tr>`).join("")}</tbody></table>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">30-Day Content-Pillar Posting Calendar</h3>
        <table><thead><tr><th>Schedule</th><th>Pillar</th><th>Format</th><th>Primary Goal</th></tr></thead>
        <tbody>${CREATOR_30DAY_CALENDAR.map((c) => `<tr><td><b>${escapeHtml(c.week)}</b></td><td>${escapeHtml(c.pillar)}</td><td>${escapeHtml(c.format)}</td><td>${escapeHtml(c.goal)}</td></tr>`).join("")}</tbody></table>
        <h3 style="margin:18px 0 8px;color:#38BDF8;">${CREATOR_RETENTION_FULL.length}-Point Pre-Publish Retention Audit</h3>
        <div class="feat-grid">${CREATOR_RETENTION_FULL.map((c, i) => `<div class="feat"><b>Check #${i + 1}</b><span>${escapeHtml(c)}</span></div>`).join("")}</div>
      </section>
    `;
  }
  return "";
}

function renderUnlockedKitPage(kit: KitMeta, orderId: string, sig: string, isOfflineExport = false): string {
  let body = "";
  if (kit.id === "kit_neet_650") body = renderNeetVault();
  else if (kit.id === "kit_dsa_150") body = renderDsaVault();
  else if (kit.id === "kit_focus_30") body = renderFocusVault();
  else body = renderCreatorVault();

  body += renderExpandedBonusSections(kit.slug);
  // Note: High-resolution reference diagrams are embedded exclusively inside the downloadable PDF Handbook
  // so the Web Vault & Offline HTML stay ultra-fast with zero broken images.

  const pdfHref = `/kit/${kit.slug}/pdf?order=${encodeURIComponent(orderId)}&sig=${encodeURIComponent(sig)}`;
  const htmlHref = `/kit/${kit.slug}/download?order=${encodeURIComponent(orderId)}&sig=${encodeURIComponent(sig)}`;
  const csvHref = `/kit/${kit.slug}/csv?order=${encodeURIComponent(orderId)}&sig=${encodeURIComponent(sig)}`;

  const downloadBar = isOfflineExport
    ? ""
    : `<div class="card no-print" style="margin:14px 0 24px;border-color:#4ADE80;background:#081612;padding:16px 18px;">
         <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
           <div>
             <b style="color:#4ADE80;font-size:14.5px;display:block;">Download &amp; Own Everything Offline Forever</b>
             <span style="font-size:12.5px;color:#CBD5E1;">PDF opens natively on Android, iPhone &amp; Laptop · Offline HTML runs interactively on Laptop · CSV imports into Excel/Notion</span>
           </div>
           <div style="display:flex;flex-wrap:wrap;gap:8px;">
             <a href="${pdfHref}" class="btn" style="padding:10px 15px;font-size:13px;">Download PDF Handbook &darr;</a>
             <a href="${htmlHref}" class="btn-sec" style="padding:10px 14px;font-size:13px;">Offline HTML (Laptop) &darr;</a>
             <a href="${csvHref}" class="btn-sec" style="padding:10px 14px;font-size:13px;">Raw CSV &darr;</a>
           </div>
         </div>
       </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(kit.name)} — Unlocked Access</title>
  <style>${SHARED_CSS}</style>
  <script>
    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  </script>
</head>
<body>
  <header class="topbar no-print">
    <div class="topbar-inner">
      <a href="/kits" class="brand"><span class="dot"></span> ${escapeHtml(kit.shortName)} · UNLOCKED</a>
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="btn-sec" style="padding:6px 11px;font-size:12px;" onclick="exportKitBackup()">Export Backup</button>
        <label class="btn-sec" style="padding:6px 11px;font-size:12px;margin:0;cursor:pointer;">
          Import Backup<input type="file" accept=".json" style="display:none;" onchange="importKitBackup(event)" />
        </label>
      </div>
    </div>
  </header>
  <main class="wrap">
    <span class="badge">${escapeHtml(kit.badge)} · ORDER ${escapeHtml(orderId)}</span>
    <h1>${escapeHtml(kit.name)}</h1>
    <p class="lead">Bookmark this page for permanent access. Progress saves automatically in your browser—use Export Backup anytime to sync between phone &amp; laptop.</p>
    ${downloadBar}
    ${body}
    ${FOOTER_HTML}
  </main>
  <div id="kitZoomModal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,.92);z-index:9999;align-items:center;justify-content:center;padding:18px;flex-direction:column;gap:12px;" onclick="this.style.display='none'">
    <div id="kitZoomTitle" style="color:#F8FAFC;font-weight:700;font-size:15px;text-align:center;"></div>
    <img id="kitZoomImg" src="" alt="" style="max-width:96vw;max-height:84vh;background:#fff;border-radius:10px;padding:8px;" />
    <span style="color:#94A3B8;font-size:12px;">Click anywhere to close</span>
  </div>
  <script>
    function openKitZoom(src, title) {
      document.getElementById('kitZoomImg').src = src;
      document.getElementById('kitZoomTitle').textContent = title || '';
      document.getElementById('kitZoomModal').style.display = 'flex';
    }
    function exportKitBackup() {
      var data = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && (k.startsWith('neet_') || k.startsWith('dsa_') || k.startsWith('focus_') || k.startsWith('creator_'))) {
          data[k] = localStorage.getItem(k);
        }
      }
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ascension-kit-backup.json';
      a.click();
    }
    function importKitBackup(ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function() {
        try {
          var obj = JSON.parse(String(reader.result || '{}'));
          Object.keys(obj).forEach(function(k) {
            if (typeof obj[k] === 'string') localStorage.setItem(k, obj[k]);
          });
          location.reload();
        } catch(e) { alert('Invalid backup file.'); }
      };
      reader.readAsText(file);
    }
  </script>
</body>
</html>`;
}

export function registerKitRoutes(app: Express) {
  app.use("/kit-assets", express.static(KIT_ASSETS_DIR));
  app.get("/api/kits/catalog", (req, res) => {
    const kits = Object.values(KIT_CATALOG).map((k) => {
      const p = getDisplayPricing(req, k);
      return {
        id: k.id,
        slug: k.slug,
        name: k.name,
        shortName: k.shortName,
        tagline: k.tagline,
        badge: k.badge,
        price: p.price,
        anchorPrice: p.anchor,
        symbol: p.sym === "$" ? "$" : "₹",
        roiNote: k.roiNote,
        features: k.features,
      };
    });
    res.json({ kits });
  });

  app.get("/kits", (req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderKitsHub(req));
  });

  for (const kit of Object.values(KIT_CATALOG)) {
    app.get(`/${kit.slug}`, (req, res) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(renderKitLanding(req, kit));
    });
  }

  app.get("/kit/:slug", (req, res) => {
    const slug = String(req.params.slug || "").trim();
    const kit = getKitBySlug(slug);
    if (!kit) return res.redirect("/kits");
    const orderId = typeof req.query?.order === "string" ? req.query.order.trim() : "";
    const sig = typeof req.query?.sig === "string" ? req.query.sig.trim() : "";
    if (!verifyKitAccessToken(kit.id, orderId, sig)) return res.redirect(`/${kit.slug}`);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderUnlockedKitPage(kit, orderId, sig, false));
  });

  app.get("/kit/:slug/download", (req, res) => {
    const slug = String(req.params.slug || "").trim();
    const kit = getKitBySlug(slug);
    if (!kit) return res.redirect("/kits");
    const orderId = typeof req.query?.order === "string" ? req.query.order.trim() : "";
    const sig = typeof req.query?.sig === "string" ? req.query.sig.trim() : "";
    if (!verifyKitAccessToken(kit.id, orderId, sig)) return res.redirect(`/${kit.slug}`);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${kit.slug}-offline-app.html"`);
    res.send(renderUnlockedKitPage(kit, orderId, sig, true));
  });

  app.get("/kit/:slug/csv", (req, res) => {
    const slug = String(req.params.slug || "").trim();
    const kit = getKitBySlug(slug);
    if (!kit) return res.redirect("/kits");
    const orderId = typeof req.query?.order === "string" ? req.query.order.trim() : "";
    const sig = typeof req.query?.sig === "string" ? req.query.sig.trim() : "";
    if (!verifyKitAccessToken(kit.id, orderId, sig)) return res.redirect(`/${kit.slug}`);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${kit.slug}-data.csv"`);
    res.send(generateKitCsv(kit));
  });

  app.get("/kit/:slug/pdf", async (req, res) => {
    const slug = String(req.params.slug || "").trim();
    const kit = getKitBySlug(slug);
    if (!kit) return res.redirect("/kits");
    const orderId = typeof req.query?.order === "string" ? req.query.order.trim() : "";
    const sig = typeof req.query?.sig === "string" ? req.query.sig.trim() : "";
    if (!verifyKitAccessToken(kit.id, orderId, sig)) return res.redirect(`/${kit.slug}`);
    try {
      const pdfBuf = await generateKitPdfBuffer(kit, orderId);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${kit.slug}-handbook.pdf"`);
      res.send(pdfBuf);
    } catch (err) {
      console.error("[Kits] PDF generation failed:", err);
      res.status(500).send("Could not generate PDF.");
    }
  });
}
