import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Express, Request } from "express";
import {
  KIT_CATALOG,
  type KitMeta,
  NEET_TRAPS,
  NEET_ASSERTION_RULES,
  NEET_FORMULA_REAGENTS,
  NEET_VALUES,
  NEET_CHAPTER_ROI,
  DSA_PATTERNS,
  CS_CORE_QA,
  ATS_CHECKLIST_ITEMS,
  DSA_REFERRAL_SCRIPTS,
  FOCUS_MISSIONS,
  PHONE_LOCKOUT_STEPS,
  REPLACEMENT_MENU,
  CREATOR_SCRIPTS,
  VIRAL_HOOKS,
  RETENTION_CHECKLIST,
} from "./kitsData";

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
  body { margin:0; font-family:"Inter",-apple-system,BlinkMacSystemFont,sans-serif; background:#050811; color:#F8FAFC; line-height:1.55; -webkit-font-smoothing:antialiased; }
  a { color:#38BDF8; text-decoration:none; }
  .topbar { position:sticky; top:0; z-index:50; background:rgba(5,8,17,0.88); backdrop-filter:blur(12px); border-bottom:1px solid rgba(255,255,255,0.08); }
  .topbar-inner { max-width:1100px; margin:0 auto; padding:12px 18px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .brand { font-size:15px; font-weight:800; color:#F8FAFC; display:flex; align-items:center; gap:8px; }
  .dot { width:8px; height:8px; border-radius:999px; background:#4ADE80; box-shadow:0 0 10px #4ADE80; }
  .nav { display:flex; align-items:center; gap:16px; font-size:13px; font-weight:600; }
  .nav a { color:#94A3B8; }
  .nav a:hover { color:#fff; }
  .wrap { max-width:1080px; margin:0 auto; padding:32px 18px 80px; }
  .badge { display:inline-block; font-size:11px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#38BDF8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.28); padding:5px 11px; border-radius:999px; }
  h1 { font-size:clamp(28px, 4.5vw, 44px); line-height:1.12; margin:14px 0 12px; letter-spacing:-0.025em; }
  .lead { font-size:16px; color:#CBD5E1; max-width:720px; margin:0 0 22px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:18px; }
  .card { background:#0B1220; border:1px solid rgba(255,255,255,0.09); border-radius:18px; padding:22px; display:flex; flex-direction:column; justify-content:space-between; }
  .card:hover { border-color:#38BDF8; }
  .btn { display:inline-block; background:#4ADE80; color:#050811; font-weight:800; font-size:14px; padding:12px 20px; border-radius:12px; border:none; cursor:pointer; text-align:center; }
  .btn:hover { background:#22C55E; }
  .btn-sec { display:inline-block; background:transparent; color:#E2E8F0; border:1px solid #334155; font-weight:700; font-size:13px; padding:9px 15px; border-radius:10px; cursor:pointer; text-align:center; }
  .btn-sec:hover { border-color:#38BDF8; color:#fff; }
  .price-row { display:flex; align-items:baseline; gap:10px; margin:12px 0 6px; }
  .old { color:#64748B; text-decoration:line-through; font-size:16px; font-weight:700; }
  .new { color:#4ADE80; font-size:30px; font-weight:900; }
  .save { font-size:11px; font-weight:800; color:#4ADE80; background:rgba(74,222,128,0.12); padding:3px 8px; border-radius:6px; }
  .pain-box { background:rgba(239,68,68,0.07); border:1px solid rgba(239,68,68,0.28); border-radius:16px; padding:20px; margin:24px 0; }
  .pain-box h3 { color:#FCA5A5; margin:0 0 10px; font-size:16px; }
  .pain-box li { margin-bottom:6px; color:#E2E8F0; font-size:14px; }
  .feat-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:14px; margin:18px 0 28px; }
  .feat { background:#0B1220; border:1px solid #1E293B; border-radius:14px; padding:16px; }
  .feat b { display:block; color:#7DD3FC; font-size:14.5px; margin-bottom:5px; }
  .feat span { font-size:13.5px; color:#94A3B8; }
  .prog-track { height:10px; background:#050811; border:1px solid #1E293B; border-radius:999px; overflow:hidden; margin:8px 0 14px; }
  .prog-fill { height:100%; background:linear-gradient(90deg, #38BDF8, #4ADE80); width:0%; transition:width 0.25s ease; }
  .checkout-box { background:#0B1220; border:1.5px solid #38BDF8; border-radius:18px; padding:22px; margin:28px 0; max-width:540px; }
  input, select, textarea { width:100%; padding:11px 13px; border-radius:10px; border:1px solid #334155; background:#050811; color:#F8FAFC; font-size:15px; margin-bottom:10px; }
  input:focus, select:focus, textarea:focus { outline:none; border-color:#38BDF8; }
  .err { color:#F87171; font-size:13px; min-height:18px; margin-bottom:8px; }
  .unlock-banner { display:none; background:#081612; border:1.5px solid #4ADE80; border-radius:16px; padding:22px; margin:20px 0; }
  details { background:#0B1220; border:1px solid #1E293B; border-radius:12px; padding:14px 18px; margin-bottom:10px; }
  summary { font-weight:700; cursor:pointer; }
  table { width:100%; border-collapse:collapse; background:#0B1220; border:1px solid #1E293B; border-radius:12px; overflow:hidden; margin:14px 0 28px; }
  th, td { text-align:left; padding:11px 14px; border-bottom:1px solid #1E293B; font-size:13.5px; }
  th { background:#0F172A; color:#7DD3FC; font-size:12px; text-transform:uppercase; }
  footer { margin-top:48px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.08); text-align:center; font-size:13px; color:#94A3B8; display:flex; flex-wrap:wrap; justify-content:center; gap:14px; }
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

function renderKitsHub(req: Request): string {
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
            <p style="color:#94A3B8;font-size:13.5px;margin:0 0 14px;">${escapeHtml(k.tagline)}</p>
            <ul style="padding-left:18px;margin:0 0 18px;color:#CBD5E1;font-size:13.5px;">
              ${k.features.slice(0, 5).map((f) => `<li style="margin-bottom:5px;"><b>${escapeHtml(f.title)}</b></li>`).join("")}
            </ul>
          </div>
          <div>
            <div class="price-row">
              <span class="old">${p.sym}${p.anchor}</span>
              <span class="new" style="font-size:26px;">${p.sym}${p.price}</span>
              <span class="save">SAVE ${pct}% · ONE-TIME</span>
            </div>
            <p style="font-size:12px;color:#94A3B8;margin:0 0 14px;">${escapeHtml(k.roiNote)}</p>
            <a href="/${k.slug}" class="btn" style="display:block;width:100%;">Explore &amp; Unlock for ${p.sym}${p.price} &rarr;</a>
          </div>
        </div>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Problem-Solving Digital Toolkits (NEET, DSA, Focus &amp; Creator Deals) — Ascension</title>
  <meta name="description" content="Practical, problem-first digital toolkits for NEET 650+ NCERT traps, DSA patterns &amp; placements, 30-day phone focus reset, and creator brand deals." />
  <link rel="canonical" href="https://ascensions.in/kits" />
  <style>${SHARED_CSS}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a href="/kits" class="brand"><span class="dot"></span> ASCENSION PRO KITS</a>
      <nav class="nav">
        <a href="/neet-kit">NEET Kit</a>
        <a href="/dsa-kit">DSA Kit</a>
        <a href="/focus-reset">Focus Reset</a>
        <a href="/creator-deal-kit">Creator Kit</a>
        <a href="/templates" class="keep">Notion OS</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
    <span class="badge">SOLVE REAL PROBLEMS · ZERO SUBSCRIPTIONS</span>
    <h1>Practical Digital Kits Built to Fix High-Stakes Bottlenecks.</h1>
    <p class="lead">Not empty planners. Each kit gives you interactive diagnostic tools, copy-paste scripts, curated trap banks, printable A4 cheat sheets, and personal trackers unlocked immediately after checkout.</p>
    <div class="grid">${cards}</div>
    ${FOOTER_HTML}
  </main>
</body>
</html>`;
}

function renderKitLanding(req: Request, kit: KitMeta): string {
  const p = getDisplayPricing(req, kit);
  const pct = Math.round((1 - p.price / p.anchor) * 100);
  const previewCountry = typeof req.query?.country === "string" ? req.query.country.trim().toUpperCase() : "";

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
  <style>${SHARED_CSS}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a href="/kits" class="brand"><span class="dot"></span> ASCENSION PRO KITS</a>
      <nav class="nav">
        <a href="/kits">All Kits</a>
        <a href="/templates">Notion OS</a>
        <a href="#checkout" class="keep" style="color:#4ADE80;font-weight:800;">Unlock ${p.sym}${p.price}</a>
      </nav>
    </div>
  </header>

  <main class="wrap">
    <div class="unlock-banner" id="unlockBanner">
      <span class="badge" style="color:#4ADE80;border-color:#4ADE80;">PAYMENT VERIFIED · KIT UNLOCKED</span>
      <h2 style="margin:10px 0 6px;">Your ${escapeHtml(kit.shortName)} is Ready!</h2>
      <p style="color:#CBD5E1;margin:0 0 14px;">Bookmark this link—we also emailed a permanent copy from <b>support@ascensions.in</b>.</p>
      <a id="unlockBtn" href="#" class="btn">Open Your Interactive Kit Now &rarr;</a>
    </div>

    <span class="badge">${escapeHtml(kit.badge)}</span>
    <h1>${escapeHtml(kit.problemHeadline)}</h1>
    <p class="lead">${escapeHtml(kit.name)} — ${escapeHtml(kit.tagline)}.</p>
    <p style="font-size:13.5px;color:#94A3B8;margin-top:-10px;">${escapeHtml(kit.audience)}</p>

    <div class="pain-box">
      <h3>If This Sounds Familiar, You Need This System:</h3>
      <ul style="padding-left:20px;margin:0;">
        ${kit.painPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
      </ul>
    </div>

    <h2 style="margin:28px 0 10px;font-size:24px;">Everything Unlocked Immediately Inside This Kit</h2>
    <div class="feat-grid">
      ${kit.features.map((f) => `<div class="feat"><b>${escapeHtml(f.title)}</b><span>${escapeHtml(f.desc)}</span></div>`).join("")}
    </div>

    <div class="checkout-box" id="checkout">
      <span class="badge" style="margin-bottom:8px;">INSTANT ACCESS · LIFETIME OWNERSHIP</span>
      <h2 style="margin:4px 0 6px;font-size:22px;">${escapeHtml(kit.name)}</h2>
      <div class="price-row">
        <span class="old">${p.sym}${p.anchor}</span>
        <span class="new">${p.sym}${p.price}</span>
        <span class="save">SAVE ${pct}% · ONE-TIME</span>
      </div>
      <p style="font-size:13px;color:#94A3B8;margin:0 0 14px;">${escapeHtml(kit.roiNote)}</p>
      <label style="font-size:12.5px;font-weight:700;color:#CBD5E1;display:block;margin-bottom:6px;">Enter your email for instant delivery + backup link:</label>
      <input id="buyerEmail" type="email" placeholder="you@gmail.com" />
      <div class="err" id="errMsg"></div>
      <button id="payBtn" class="btn" style="width:100%;font-size:15px;padding:14px;">Unlock Complete Kit Now (${p.sym}${p.price}) &rarr;</button>
      <p style="font-size:12px;color:#94A3B8;margin:10px 0 0;text-align:center;">Instant UPI / Card via Razorpay &middot; Opens on phone &amp; laptop immediately</p>
    </div>

    <h2 style="margin:36px 0 14px;font-size:22px;">Frequently Asked Questions</h2>
    ${kit.faqs.map((f) => `<details><summary>${escapeHtml(f.q)}</summary><p style="margin:8px 0 0;color:#94A3B8;font-size:14px;">${escapeHtml(f.a)}</p></details>`).join("")}
    ${FOOTER_HTML}
  </main>

  <script>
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
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:14px;" class="no-print">
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button class="btn-sec" onclick="filterTraps('all')">All Traps (${NEET_TRAPS.length})</button>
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

    <input id="trapSearch" placeholder="Search ${NEET_TRAPS.length}+ NCERT traps (e.g., RuBisCO, EcoRI, SAN, pO2, sucrose, Cu2+)..." oninput="renderTraps()" class="no-print" />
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

    <h2 style="margin:24px 0 10px;">Printable High-Yield Physics Formulas &amp; Organic Reagents Sheet</h2>
    <table>
      <thead><tr><th>Topic</th><th>Rule / Formula / Reagent</th><th>Key Exam Details</th></tr></thead>
      <tbody>
        ${NEET_FORMULA_REAGENTS.map((f) => `<tr><td><b>${escapeHtml(f.cat)}</b></td><td>${escapeHtml(f.name)}</td><td>${escapeHtml(f.detail)}</td></tr>`).join("")}
      </tbody>
    </table>

    <h2 style="margin:24px 0 10px;">98-Chapter High-ROI Mastery Tracker (<span id="roiPct">0%</span> Done)</h2>
    <div class="prog-track"><div class="prog-fill" id="roiBar"></div></div>
    <div class="feat-grid" id="roiGrid"></div>

    <h2 style="margin:24px 0 12px;">NCERT Values, Scientists &amp; Ecology Years Vault</h2>
    <div class="feat-grid">
      ${NEET_VALUES.map((v) => `<div class="feat"><b>${escapeHtml(v.cat)} · ${escapeHtml(v.item)}</b><span>${escapeHtml(v.value)}</span></div>`).join("")}
    </div>

    <script>
      var TRAPS = ${JSON.stringify(NEET_TRAPS)};
      var ROIS = ${JSON.stringify(NEET_CHAPTER_ROI)};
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
    </script>
  `;
}

function renderDsaVault(): string {
  return `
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
    </script>
  `;
}

function renderUnlockedKitPage(kit: KitMeta, orderId: string): string {
  let body = "";
  if (kit.id === "kit_neet_650") body = renderNeetVault();
  else if (kit.id === "kit_dsa_150") body = renderDsaVault();
  else if (kit.id === "kit_focus_30") body = renderFocusVault();
  else body = renderCreatorVault();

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
    ${body}
    ${FOOTER_HTML}
  </main>
  <script>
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
    if (!kit) {
      return res.redirect("/kits");
    }
    const orderId = typeof req.query?.order === "string" ? req.query.order.trim() : "";
    const sig = typeof req.query?.sig === "string" ? req.query.sig.trim() : "";
    if (!verifyKitAccessToken(kit.id, orderId, sig)) {
      return res.redirect(`/${kit.slug}`);
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderUnlockedKitPage(kit, orderId));
  });
}
