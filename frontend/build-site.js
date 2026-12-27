// NorthWay Clinics — Phase 1 static site generator.
// Generates a plain HTML/CSS/JS site (no build step needed to host it).
// Run: node build-site.js   -> writes into ./{en,fr}/*.html and ./index.html
// (assets/css, assets/js are hand-maintained, not generated)
//
// Content rules:
// - This file is patient-facing. Internal/engineering notes go in HTML
//   comments or ProjectDocs — never in a visible on-page box.
// - Keep it short. Ledes are a handful of words, not sentences. One idea
//   per card. If you're tempted to add a second sentence, cut the first
//   one instead. See ProjectDocs/Rules.md.

const fs = require("fs");
const path = require("path");

const OUT = __dirname;

// Temporary demo hosting origin (GitHub Pages) — used only for absolute
// og:image/og:url tags so the link looks right when shared during the
// client demo. Set to "" (relative) once a real domain is picked for
// launch, and remove the sitewide noindex meta tag / robots.txt block at
// the same time — see ProjectDocs/Architecture.md §5 and Rules.md.
const BUILD_ID = Date.now().toString(36); // cache-buster so browsers fetch the latest stylesheet after each rebuild
// Pharmacy is paused (clinic-only for now). Flip to true to bring back the
// Pharmacy Services page (+ Long-Term Care section), nav item and home card.
// Note: hero/trust-strip wording is clinic-only; review it when re-enabling.
const SHOW_PHARMACY = false;
// No-show policy details (shown in the scrolling ribbon + Policies page).
// Fee confirmed by the client 2026-12-27. The 24h notice period came from maplecures.ca.
const NO_SHOW_FEE = { en: "$50", fr: "50 $" };
const SITE_ORIGIN = "https://vikramkang.github.io/NorthWayPharmacy";
// Set this to the clinic's live Medeo booking URL before public launch.
const MEDEO_URL = "";

// ---------------------------------------------------------------------
// Chrome strings (nav, footer, buttons) per language
// ---------------------------------------------------------------------
const T = {
  en: {
    dir: "en", htmlLang: "en",
    phone: "+1 647 673 1718",
    badge: "Clinic development in progress",
    nav: [
      ["walk-ins.html", "Walk-Ins"],
      ["clinic-services.html", "Clinic Services"],
      ["infusions.html", "Infusions"],
      ...(SHOW_PHARMACY ? [["pharmacy-services.html", "Pharmacy Services"]] : []),
      ["careers.html", "Careers"],
      ["policies.html", "Policies"],
      ["about.html", "About Us"],
      ["enroll-now.html", "Enroll Now"],
      ["book-appointment.html", "Book an Appointment"]
    ],
    footerHours: "Hours",
    footerHoursLines: ["Mon–Sat: 12:00 pm – 8:00 pm", "Sunday: Closed"],
    footerQuick: "Quick Links",
    footerContact: "Contact",
    footerAddress: "111 Montreal Rd, Cornwall, ON K6H 1B2",
    privacy: "Privacy Policy",
    rights: "NorthWay Clinics. All rights reserved.",
    ribbon: (fee) => `Please note: cancellations with less than 24 hours’ notice, or missed appointments without prior notice, may be subject to a ${fee} no-show fee.`,
    ribbonLink: "View policy", ribbonPause: "Pause", ribbonPlay: "Play", ribbonLabel: "Important notice",
    skip: "Skip to main content"
  },
  fr: {
    dir: "fr", htmlLang: "fr",
    phone: "+1 647 673 1718",
    badge: "Développement de la clinique en cours",
    nav: [
      ["walk-ins.html", "Visites le jour même"],
      ["clinic-services.html", "Nos services"],
      ["infusions.html", "Perfusions"],
      ...(SHOW_PHARMACY ? [["pharmacy-services.html", "Services de la pharmacie"]] : []),
      ["careers.html", "Carrières"],
      ["policies.html", "Politiques"],
      ["about.html", "À propos"],
      ["enroll-now.html", "S'inscrire"],
      ["book-appointment.html", "Prendre rendez-vous"]
    ],
    footerHours: "Heures d'ouverture",
    footerHoursLines: ["Lun–Sam : 12 h – 20 h", "Dimanche : fermé"],
    footerQuick: "Liens rapides",
    footerContact: "Coordonnées",
    footerAddress: "111 Montreal Rd, Cornwall, ON K6H 1B2",
    privacy: "Politique de confidentialité",
    rights: "Cliniques NorthWay. Tous droits réservés.",
    ribbon: (fee) => `Veuillez noter que toute annulation faite moins de 24 heures à l’avance, ou tout rendez-vous manqué sans préavis, peut entraîner des frais de ${fee} pour absence.`,
    ribbonLink: "Voir la politique", ribbonPause: "Pause", ribbonPlay: "Lecture", ribbonLabel: "Avis important",
    skip: "Passer au contenu principal"
  }
};

// ---------------------------------------------------------------------
// Icon set — small hand-drawn line icons (replacing emoji, which render
// inconsistently across platforms/browsers with mismatched colors/styles).
// All stroke-based icons use currentColor so they inherit the badge's own
// accent color (see .icon-badge.b-accent / .b-accent2 in style.css).
// ---------------------------------------------------------------------
const ICONS = {
  stethoscope: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v5.5a3.5 3.5 0 0 0 7 0V3"/><path d="M10.5 12v1.5a4 4 0 0 0 8 0v-1.5"/><circle cx="18.5" cy="16.2" r="2.1"/></svg>`,
  pill: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="6" rx="3" transform="rotate(-45 12 12)"/><line x1="12" y1="6.8" x2="12" y2="17.2" transform="rotate(-45 12 12)"/></svg>`,
  house: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h5v-5h2v5h5v-9"/></svg>`,
  bilingual: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="13" height="9" rx="3"/><rect x="8" y="10" width="13" height="9" rx="3"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><line x1="12" y1="8.2" x2="12" y2="15.8"/><line x1="8.2" y1="12" x2="15.8" y2="12"/></svg>`,
  droplet: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c-3 4-5.2 7-5.2 10a5.2 5.2 0 0 0 10.4 0c0-3-2.2-6-5.2-10z"/></svg>`,
  box: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M3 8v8l9 4 9-4V8"/><path d="M12 12v8"/></svg>`,
  truck: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="8" width="11" height="7.5" rx="1"/><path d="M13.5 11h4l3 3v1.5h-7z"/><circle cx="7" cy="18" r="1.7"/><circle cx="17" cy="18" r="1.7"/></svg>`,
  person: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.3"/><path d="M5 20c1-4.2 4-6.3 7-6.3s6 2.1 7 6.3"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.5l3 2"/></svg>`,
  alarm: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 9.5v4l2.6 1.7"/><path d="M5.5 5.5l-2 2"/><path d="M18.5 5.5l2 2"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" stroke="none"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.8 8.8 0 1 0 10.5 10.5z"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-7.4 7-12.2A7 7 0 0 0 5 8.8C5 13.6 12 21 12 21z"/><circle cx="12" cy="8.8" r="2.3"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" stroke="none"><path d="M6.6 3.3 9.8 3l1.6 4.6-2 1.7a11 11 0 0 0 5.3 5.3l1.7-2 4.6 1.6-.3 3.2a2 2 0 0 1-2.1 1.8A16.4 16.4 0 0 1 4.8 5.4a2 2 0 0 1 1.8-2.1z"/></svg>`
};

// Placeholder logo mark (see ProjectDocs/Rules.md) — a simple generated
// cross-in-rounded-square with an accent dot, used in the header and as
// the favicon (frontend/assets/img/favicon.svg is the same design).
// Replace with the real brand logo once one is supplied.
const LOGO_IMG = (prefix) => `<img class="logo-img" src="${prefix}assets/img/logo.svg" alt="NorthWay Clinics — The Canadian Way to Better Health" width="239" height="88">`;

// ---------------------------------------------------------------------
// Shared markup helpers
// ---------------------------------------------------------------------
function card(icon, badgeClass, title, text, href) {
  const badge = icon ? `<div class="icon-badge ${badgeClass}">${icon}</div>` : "";
  const textHtml = text ? `<p>${text}</p>` : "";
  const inner = `${badge}<h3>${title}</h3>${textHtml}`;
  return href ? `<a class="card" href="${href}">${inner}</a>` : `<div class="card">${inner}</div>`;
}

function navLabel(t, href) {
  const entry = t.nav.find(([h]) => h === href);
  return entry ? entry[1] : href;
}

function layout({ lang, slug, title, metaDesc, body }) {
  const t = T[lang];
  const navLinks = t.nav.map(([href, label]) => {
    const current = href === slug + ".html";
    const isCta = href === "enroll-now.html" || href === "book-appointment.html";
    const classAttr = isCta ? ' class="nav-cta"' : "";
    return `<li><a href="${href}"${classAttr}${current ? ' aria-current="page"' : ""}>${label}</a></li>`;
  }).join("\n            ");

  return `<!DOCTYPE html>
<html lang="${t.htmlLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — NorthWay Clinics</title>
<meta name="description" content="${metaDesc}">
<meta name="robots" content="noindex, nofollow"><!-- temporary demo domain — remove once the real launch domain is live -->
<meta property="og:type" content="website">
<meta property="og:title" content="${title} — NorthWay Clinics">
<meta property="og:description" content="${metaDesc}">
<meta property="og:image" content="${SITE_ORIGIN}/assets/img/home-reception.jpg">
<meta property="og:url" content="${SITE_ORIGIN}/${lang}/${slug}.html">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="icon" type="image/svg+xml" href="../assets/img/favicon.svg">
<link rel="alternate icon" href="../assets/img/favicon-32.png">
<link rel="apple-touch-icon" href="../assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#662B85">
<link rel="stylesheet" href="../assets/css/style.css?v=${BUILD_ID}">
</head>
<body>
<a class="skip-link" href="#main">${t.skip}</a>

<div class="topbar">
  <div class="container">
    <span class="badge" id="site-badge">${t.badge}</span>
    <div style="display:flex; align-items:center; gap:18px;">
      <a href="tel:${t.phone.replace(/[^0-9+]/g, "") || "#"}">${t.phone}</a>
      <span class="lang-toggle"></span>
    </div>
  </div>
</div>

<div class="ribbon" role="region" aria-label="${t.ribbonLabel}">
  <div class="ribbon-viewport">
  <div class="ribbon-track" id="ribbon-track">
    ${[0,1,2,3].map(i => `<span class="ribbon-item"${i ? ' aria-hidden="true"' : ""}>${t.ribbon(NO_SHOW_FEE[lang])} <a href="policies.html#late-cancellation"${i ? ' tabindex="-1"' : ""}>${t.ribbonLink}</a></span>`).join("\n    ")}
  </div>
  </div>
  <button type="button" class="ribbon-pause" id="ribbon-pause" aria-pressed="false" data-pause="${t.ribbonPause}" data-play="${t.ribbonPlay}">${t.ribbonPause}</button>
</div>

<header class="site-header">
  <div class="container header-inner">
    <!-- NorthWay Clinics logo: vector redraw (assets/img/logo.svg, Montserrat outlined to paths) of the client-supplied raster. Swap in the official vector file if one is supplied. -->
    <a class="wordmark" href="index.html">
      ${LOGO_IMG("../")}
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="main-nav">Menu</button>
    <nav class="main-nav" id="main-nav" aria-label="${lang === "en" ? "Main navigation" : "Navigation principale"}">
      <ul>
        ${navLinks}
      </ul>
    </nav>
  </div>
</header>

<main id="main">
${body}
</main>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <h4>${t.footerHours}</h4>
        <ul>${t.footerHoursLines.map(l => `<li>${l}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>${t.footerQuick}</h4>
        <ul>
          <li><a href="enroll-now.html">${lang === "en" ? "Enroll Now" : "S'inscrire"}</a></li>
          <li><a href="book-appointment.html">${navLabel(t, "book-appointment.html")}</a></li>
          <li><a href="walk-ins.html">${navLabel(t, "walk-ins.html")}</a></li>
          <li><a href="clinic-services.html">${navLabel(t, "clinic-services.html")}</a></li>
          <li><a href="infusions.html">${navLabel(t, "infusions.html")}</a></li>
          <li><a href="policies.html">${navLabel(t, "policies.html")}</a></li>
          <li><a href="about.html">${navLabel(t, "about.html")}</a></li>
        </ul>
      </div>
      <div>
        <h4>${t.footerContact}</h4>
        <ul>
          <li>${t.footerAddress}</li>
          <li><a href="tel:${t.phone.replace(/[^0-9+]/g, "") || "#"}">${t.phone}</a></li>
          <li><a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <a href="privacy-policy.html">${t.privacy}</a> &nbsp;·&nbsp; © 2026 ${t.rights}
    </div>
  </div>
</footer>

<script src="../assets/js/config.js"></script>
<script src="../assets/js/main.js"></script>
</body>
</html>
`;
}

function fixLangToggle(html, lang, slug) {
  const otherHref = "../" + (lang === "en" ? "fr" : "en") + "/" + slug + ".html";
  const selfLabel = lang === "en" ? "EN" : "FR";
  const otherLabel = lang === "en" ? "FR" : "EN";
  const block = `<span class="lang-toggle"><a href="#" class="current" aria-current="true">${selfLabel}</a> | <a href="${otherHref}">${otherLabel}</a></span>`;
  return html.replace(/<span class="lang-toggle"><\/span>/, block);
}

function heroSection({ h1, lede, primary, secondary, image }) {
  const text = `<div class="hero-text">
      <h1>${h1}</h1>
      ${lede ? `<p class="lede">${lede}</p>` : ""}
      <div class="btn-row">
        <a class="btn btn-primary" href="${primary.href}">${primary.label}</a>
        <a class="btn btn-secondary" href="${secondary.href}">${secondary.label}</a>
      </div>
    </div>`;
  const media = image
    ? `<div class="hero-media"><div class="photo-frame"><img src="${image.src}" alt="${image.alt}" width="1200" height="900"></div></div>`
    : "";
  return `<section class="hero">
    <div class="container${image ? " hero-grid" : ""}">
      ${text}
      ${media}
    </div>
  </section>`;
}

function infoRow(icon, label, value) {
  return `<div class="info-row"><div class="info-icon">${icon}</div><div><div class="info-label">${label}</div><div class="info-value">${value}</div></div></div>`;
}

function pageHeader(h1, lede) {
  return `<div class="page-header"><div class="container"><h1>${h1}</h1><p class="lede">${lede}</p></div></div>`;
}

// Photography note (see ProjectDocs/Rules.md §1a): these are the client's
// own supplied stock photos (dropped directly into frontend/, now optimized
// and moved into assets/img/ — see memory.md for the resize/compress
// pipeline). Nothing here depicts a real, named NorthWay clinician; they're
// generic/illustrative only.
function photoBand(src, alt) {
  return `<div class="container"><div class="photo-frame photo-band"><img src="${src}" alt="${alt}" loading="lazy" width="1400" height="800"></div></div>`;
}

// ---------------------------------------------------------------------
// Page content — English
// ---------------------------------------------------------------------
const pagesEn = {};

pagesEn.index = {
  title: "Home",
  metaDesc: "Family medicine, walk-in and urgent care, and bilingual care in Cornwall, Ontario.",
  body: `
${heroSection({
  h1: "Cornwall's Family Clinic",
  primary: { href: "careers.html", label: "View Career Opportunities" },
  secondary: { href: "enroll-now.html", label: "Enroll Now" }
})}

<div class="trust-strip">
  <div class="container trust-strip-row">
    <span class="trust-item">${ICONS.person} Physician recruitment in progress</span>
    <span class="trust-item">${ICONS.bilingual} Bilingual: English &amp; French</span>
    <span class="trust-item">${ICONS.stethoscope} Planned clinic services</span>
    <span class="trust-item">${ICONS.pin} Serving Cornwall, ON</span>
  </div>
</div>

<section class="reveal">
  <div class="container">
    <h2>What we offer</h2>
    <div class="card-grid">
      ${card(ICONS.stethoscope,"b-accent", "Family &amp; Walk-In Clinic", null, "clinic-services.html")}
      ${card(ICONS.cross,"b-accent2", "Walk-Ins &amp; Urgent Care", null, "walk-ins.html")}
      ${card(ICONS.droplet,"b-accent", "Iron Infusions", null, "infusions.html")}
      ${SHOW_PHARMACY ? card(ICONS.pill,"b-accent2", "Pharmacy Services", null, "pharmacy-services.html") : ""}
      ${card(ICONS.bilingual,"b-accent2", "Bilingual Service", null, null)}
    </div>
  </div>
</section>

<section class="reveal">
  <div class="container">
    <div class="strip">
      <div class="block"><h3>Hours</h3><p>Mon–Sat: 12 pm – 8 pm<br>Sunday: Closed</p></div>
      <div class="block"><h3>Location</h3><p>111 Montreal Rd, Cornwall, ON K6H 1B2</p></div>
      <div class="block"><h3>Phone</h3><p><a href="tel:+16476731718">+1 647 673 1718</a></p></div>
      <div class="block"><a class="btn btn-primary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Get Directions</a></div>
    </div>
  </div>
</section>

<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>New here?</h2>
      <p>Registering takes about a minute.</p>
      <a class="btn btn-primary" href="enroll-now.html">Enroll Now</a>
    </div>
  </div>
</section>
`
};

pagesEn["enroll-now"] = {
  title: "Enroll Now",
  metaDesc: "Register interest in future NorthWay Clinics services in Cornwall, Ontario.",
  body: `
${pageHeader("Enroll Now", "Pre-opening patient registration interest.")}

<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>Before you submit</h2>
      <p>NorthWay Clinics is under development and physicians are still being recruited. This form records pre-opening registration interest only. It does not confirm service availability, registration or an appointment.</p>
    </div>
    <h2>New Patient Registration</h2>
    <div class="form-note">Takes about a minute. Submit this form to begin registration.</div>
    <form class="stack" id="register-form" novalidate>
      <div class="field"><label for="reg-for">Who is this for?</label><select id="reg-for" name="registeringFor" required><option value="">Select one</option><option value="self">Myself</option><option value="dependent">My child or a dependent</option></select><p class="hint">A parent or guardian must register a child.</p></div>
      <div class="field"><label for="full-name">Full name</label><input type="text" id="full-name" name="fullName" required autocomplete="name"></div>
      <fieldset><legend>Gender</legend><div class="radio-row"><label><input type="radio" name="gender" value="female"> Female</label><label><input type="radio" name="gender" value="male"> Male</label><label><input type="radio" name="gender" value="other"> Other</label></div></fieldset>
      <div class="field"><label for="phone">Phone number</label><input type="tel" id="phone" name="phone" required autocomplete="tel"></div>
      <div class="field"><label for="email">Email address</label><input type="email" id="email" name="email" required autocomplete="email"></div>
      <div class="field"><label for="address">Home address</label><input type="text" id="address" name="address" required autocomplete="street-address"></div>
      <div class="field"><label for="pref-lang">Preferred language</label><select id="pref-lang" name="preferredLanguage"><option value="en">English</option><option value="fr">Français</option></select></div>
      <div class="field consent"><input type="checkbox" id="consent" name="consent" required><label for="consent">You can contact me by phone, email, or text.</label></div>
      <button type="submit" class="btn btn-primary">Submit Registration</button>
      <p class="hint" id="form-error" hidden>Something went wrong. Please call <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
    </form>
    <div class="callout info" id="form-confirmation" hidden><h2>Thank you</h2><p>Your registration request has been submitted. We will contact you about the next step.</p></div>
  </div>
</section>
`
};

pagesEn["book-appointment"] = {
  title: "Book an Appointment",
  metaDesc: "Book an existing-patient appointment with NorthWay Clinics.",
  body: `
${pageHeader("Book an Appointment", "For existing NorthWay patients.")}
<section class="reveal">
  <div class="container">
    <div class="card" style="max-width:620px;" id="medeo-booking">
      <h2>Choose a time with Medeo</h2>
      <p>Before booking, confirm that you are an existing NorthWay patient and have the details needed for your visit.</p>
      ${MEDEO_URL
        ? `<a class="btn btn-primary" href="${MEDEO_URL}" target="_blank" rel="noopener noreferrer">Continue to Medeo Booking</a>`
        : `<a class="btn btn-primary" href="#" aria-disabled="true" onclick="return false;">Medeo Booking — Coming Soon</a>`}
      <p class="hint" style="margin-top:20px;">Medeo availability is not a guarantee of confirmation. NorthWay may contact you if changes are needed.</p>
    </div>
  </div>
</section>
<section class="reveal">
  <div class="container">
    <h2>What to expect</h2>
    <div class="card-grid">
      ${card(ICONS.clock,"b-accent", "1. Choose a suitable time", "Select an available date and time for an existing-patient visit.")}
      ${card(ICONS.person,"b-accent2", "2. Enter your details", "Use accurate contact and identification details in Medeo.")}
      ${card(ICONS.phone,"b-accent", "3. Receive confirmation", "Follow Medeo's confirmation steps. Save the appointment details and arrive at the scheduled time.")}
    </div>
  </div>
</section>
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      <div class="card"><h3>New to NorthWay?</h3><p>Use Enroll Now to submit a new-patient registration request.</p><a class="btn btn-secondary" href="enroll-now.html">Enroll Now</a></div>
      <div class="card"><h3>Need help booking?</h3><p>Call <a href="tel:+16476731718">+1 647 673 1718</a>. For urgent concerns during clinic hours, call or use the walk-in guidance.</p><a class="btn btn-secondary" href="walk-ins.html#urgent-care">Urgent Care Guidance</a></div>
    </div>
    <div class="callout warn" style="margin-top:28px;">
      <h3>Is this an emergency?</h3>
      <p>Do not use this page for urgent or emergency care. Call 911 or go to Cornwall Community Hospital's Emergency Department.</p>
    </div>
  </div>
</section>
`
};

pagesEn["clinic-services"] = {
  title: "Clinic Services",
  metaDesc: "Family physician, walk-in, and urgent care services at NorthWay Clinics.",
  body: `
${pageHeader("Clinic Services", "Family medicine and urgent care.")}
${photoBand("../assets/img/family-physician.jpg", "A family physician checking on a happy baby, held by their smiling parent")}
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.stethoscope}</div>
        <h3>Family Physician Care</h3>
        <p>Check-ups, chronic care, and referrals.</p>
        <p>Physician recruitment in progress</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.cross}</div>
        <h3>Walk-In &amp; Urgent Care</h3>
        <p>Same-day visits. Call to check availability.</p>
        <p><a href="walk-ins.html">Walk-in details</a></p>
      </div>
    </div>

    <div class="callout info" style="margin-top:28px;">
      <h3>What to bring</h3>
      <p>Your health card and current medications.</p>
    </div>

    <div class="btn-row">
      <a class="btn btn-primary" href="enroll-now.html">Enroll Now</a>
      <a class="btn btn-secondary" href="book-appointment.html">Book an Appointment</a>
    </div>
  </div>
</section>
`
};

pagesEn["pharmacy-services"] = {
  title: "Pharmacy Services",
  metaDesc: "Retail dispensing, vaccinations, and compliance packaging at NorthWay Pharmacy.",
  body: `
${pageHeader("Pharmacy Services", "Everything you need, close by.")}
${photoBand("../assets/img/pharmacy-prescription.jpg", "A pharmacist preparing a bilingual prescription pickup")}
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      ${card(ICONS.pill,"b-accent", "Prescriptions", "Filled with a pharmacist consultation.")}
      ${card(ICONS.droplet,"b-accent2", "Vaccinations", "Seasonal and travel shots.")}
      ${card(ICONS.box,"b-accent", "Easy-to-Follow Packaging", "Sorted by date and time.")}
      ${card(ICONS.house,"b-accent2", "Long-Term Care &amp; Retirement Home Services", null, "#long-term-care")}
    </div>

    <p class="hint" style="margin-top:28px;">Need a refill or transfer? Call <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
  </div>
</section>

<section class="reveal" id="long-term-care">
  <div class="container"><h2>Long-Term Care &amp; Retirement Home Services</h2></div>
  ${photoBand("../assets/img/ltc-support.jpg", "A caregiver holding hands with a resident during a home visit")}
  <div class="container">
    <div class="card-grid">
      ${card(ICONS.box,"b-accent", "Easy-to-Follow Packaging", "Organized by resident, date, and time.")}
      ${card(ICONS.truck,"b-accent2", "Scheduled Delivery", "Built around your facility's routine.")}
      ${card(ICONS.person,"b-accent", "One Point of Contact", "A dedicated pharmacist for your team.")}
    </div>
    <div class="callout info" style="margin-top:28px;">
      <h3>Interested in partnering?</h3>
      <p>Contact us at <a href="tel:+16476731718">+1 647 673 1718</a> or <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
    </div>
  </div>
</section>
`
};

pagesEn["walk-ins"] = {
  title: "Walk-Ins",
  metaDesc: "Walk-in and urgent care at NorthWay Clinics in Cornwall, Ontario — same-day visits by appointment. Call to check availability.",
  body: `
${pageHeader("Walk-Ins", "Appointment required for walk-in visits.")}
<section class="reveal">
  <div class="container">
    <div class="info-card">
      <p class="info-intro">Please call first to check same-day availability. Booking ahead is recommended to guarantee your time.</p>
      ${infoRow(ICONS.phone, "Phone", `<a href="tel:+16476731718">+1 647 673 1718</a>`)}
      ${infoRow(ICONS.clock, "Hours", "Monday – Saturday, 12:00 pm – 8:00 pm<br>Closed Sunday")}
      ${infoRow(ICONS.mail, "Email", `<a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>`)}
      ${infoRow(ICONS.pin, "Location", "111 Montreal Rd, Cornwall, ON K6H 1B2")}
      ${infoRow(ICONS.person, "What to bring", "Your health card and current medications")}
      <div class="info-actions"><a class="btn btn-primary" href="book-appointment.html">Book an Appointment</a><a class="btn btn-secondary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Get Directions</a></div>
    </div>
  </div>
</section>

<section class="reveal" id="urgent-care">
  <div class="container">
    <h2>Urgent care guidance</h2>
    <div class="callout warn">
      <h3>Medical emergency?</h3>
      <p><strong>Call 911</strong> or go to Cornwall Community Hospital's Emergency Department.</p>
    </div>

    <div class="card-grid" style="margin-top:28px;">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.alarm}</div>
        <h3>Urgent, during our hours</h3>
        <p>Call <a href="tel:+16476731718">+1 647 673 1718</a> — often same-day.</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.moon}</div>
        <h3>Outside of our hours</h3>
        <p>Call Health811 (8-1-1), any time.</p>
      </div>
    </div>

    <p class="hint" style="margin-top:24px;">Don't email for anything urgent — call instead.</p>
  </div>
</section>
`
};

pagesEn.careers = {
  title: "Careers",
  metaDesc: "Join the NorthWay Clinics team in Cornwall, Ontario. Physicians and clinical staff welcome to apply.",
  body: `
<!-- INTERNAL NOTE: structure modelled on the client's other site (maplecures.ca).
     Roles/offer list are a draft — confirm with the client. Pharmacist roles are
     left out while pharmacy is hidden (SHOW_PHARMACY). -->
${pageHeader("Join the NorthWay Team", "We'd love to connect.")}
<section class="reveal">
  <div class="container">
    <p>We're building a bilingual community clinic that values excellence and compassion. We proudly welcome physicians moving to Ontario.</p>
    <div class="card-grid" style="margin-top:24px;">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.stethoscope}</div>
        <h3>Hiring Physicians</h3>
        <p>Family Physicians / GPs<br>Medical Specialists<br>Locums welcome<br>International Medical Graduates welcome</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.person}</div>
        <h3>What We Offer</h3>
        <p>Flexible scheduling<br>Smooth onboarding for physicians moving to Ontario<br>Collaborative team culture<br>A bilingual, welcoming community</p>
      </div>
    </div>
  </div>
</section>

<section class="reveal" id="apply">
  <div class="container">
    <h2>Application Form</h2>
    <p class="form-note">Or email your resume to <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
    <form class="stack" id="careers-form" novalidate>
      <div class="field"><label for="c-name">Full name</label><input type="text" id="c-name" name="fullName" required autocomplete="name"></div>
      <div class="field"><label for="c-email">Email</label><input type="email" id="c-email" name="email" required autocomplete="email"></div>
      <div class="field"><label for="c-phone">Phone</label><input type="tel" id="c-phone" name="phone" required autocomplete="tel"></div>
      <div class="field">
        <label for="c-pos">Position</label>
        <select id="c-pos" name="position" required>
          <option value="">Select a position</option>
          <option>Family Physician / GP</option>
          <option>Medical Specialist</option>
          <option>Locum</option>
          <option>Other</option>
        </select>
      </div>
      <div class="field">
        <label for="c-type">Position type</label>
        <select id="c-type" name="positionType" required>
          <option value="">Select position type</option>
          <option>Full Time</option>
          <option>Part Time</option>
          <option>Volunteer</option>
        </select>
      </div>
      <div class="field">
        <label for="c-resume">Resume (PDF or Word, up to 5 MB)</label>
        <input type="file" id="c-resume" name="resume" accept=".pdf,.doc,.docx" required>
      </div>
      <div class="field"><label for="c-comments">Additional comments</label><textarea id="c-comments" name="comments" rows="4"></textarea></div>
      <button type="submit" class="btn btn-primary">Submit Application</button>
    </form>
    <div class="callout info" id="careers-confirmation" hidden><h3>Thank you</h3><p>We've received your application and will be in touch if there's a fit.</p></div>
    <div class="callout warn" id="careers-error" hidden><p>Something went wrong. Please try again, or email your resume instead.</p></div>
  </div>
</section>
`
};

pagesEn.infusions = {
  title: "Iron Infusions",
  metaDesc: "Prescribed iron infusions at NorthWay Clinics in Cornwall, Ontario. Your doctor faxes or emails a referral and we call you to book.",
  body: `
<!-- INTERNAL NOTE: Iron infusion service, added 2026-12-27. Modelled on the
     process at idealhealthgroup.ca/ideal-infusions; no copy taken. Still to
     confirm with the client: the two fees, the fax number, who gives the
     infusion (nurse?), and the OHIP/insurance wording. No referral form and
     no online form, on purpose: the doctor sends their own referral by fax or
     email. A referral carries health information (Rules.md §1), so it never
     goes through this website. -->
${pageHeader("Iron Infusions", "By prescription, here in Cornwall.")}
${photoBand("../assets/img/infusions-generated.jpg", "Generated image of a patient receiving infusion care from a clinician")}
<section class="reveal">
  <div class="container">
    <h2>How it works</h2>
    <div class="card-grid">
      ${card(ICONS.stethoscope,"b-accent", "1. Your doctor refers you", "Your doctor faxes or emails us a prescription and referral.")}
      ${card(ICONS.phone,"b-accent2", "2. We call you", "We confirm your prescription, insurance, and fee.")}
      ${card(ICONS.clock,"b-accent", "3. You book", "We book your infusion at a time that suits you.")}
      ${card(ICONS.droplet,"b-accent2", "4. Your infusion", "Bring your health card to your visit.")}
    </div>
    <div class="callout info" style="margin-top:28px;">
      <h3>Language and accessibility</h3>
      <p>English and French service is available. Tell us what support or accommodation you need so we can help you prepare for your visit.</p>
    </div>
  </div>
</section>

<section class="reveal" id="fees">
  <div class="container">
    <h2>Fees</h2>
    <div class="info-card">
      <p class="info-intro">The infusion fee is not covered by OHIP. We give you a receipt for your private insurance.</p>
      ${infoRow(ICONS.droplet, "Monoferric infusion", "[MONOFERRIC FEE]")}
      ${infoRow(ICONS.droplet, "Venofer infusion", "[VENOFER FEE]")}
      ${infoRow(ICONS.pill, "Iron medication", "Filled as a prescription. Your drug plan may cover it.")}
    </div>
  </div>
</section>

<section class="reveal" id="for-doctors">
  <div class="container">
    <h2>For doctors</h2>
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.box}</div>
        <h3>Send a referral</h3>
        <p>Fax the prescription and referral to [FAX NUMBER], or email <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.mail}</div>
        <h3>Questions?</h3>
        <p>Call <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
      </div>
    </div>
  </div>
</section>
`
};

pagesEn.policies = {
  title: "Policies",
  metaDesc: "Clinic policies at NorthWay Clinics: late cancellation and no-show, and our respectful environment policy.",
  body: `
<!-- INTERNAL NOTE: policy wording is a draft based on the client's other site
     (fee/notice) plus generic respectful-environment language. Needs client
     review/approval before launch. See ProjectDocs/Rules.md. -->
${pageHeader("Policies", "Please review before your visit.")}
<section class="reveal" id="late-cancellation">
  <div class="container">
    <h2>Late Cancellation &amp; No-Show</h2>
    <div class="callout warn">
      <p>Cancellations with less than <strong>24 hours’ notice</strong>, or missed appointments without prior notice, may be subject to a <strong>${NO_SHOW_FEE.en} no-show fee</strong>.</p>
    </div>
    <p>We ask for at least 24 hours’ notice to cancel or reschedule, so we can offer your time to another patient. To cancel, call <a href="tel:+16476731718">+1 647 673 1718</a> or email <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
  </div>
</section>

<section class="reveal" id="respectful-environment">
  <div class="container">
    <h2>Respectful Environment</h2>
    <p>Everyone who walks through our doors deserves to feel safe and welcome. We do not tolerate abusive language, threats, harassment, or discrimination toward our staff or other patients.</p>
    <p>Behaviour of this kind may result in being asked to leave, and in the clinic ending the care relationship.</p>
  </div>
</section>
`
};

pagesEn.team = {
  title: "Team",
  metaDesc: "NorthWay Clinics is recruiting physicians and clinicians for its Cornwall clinic.",
  body: `
${pageHeader("Our Team", "Physician and clinician recruitment is in progress.")}
<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>Team profiles will be added after recruitment</h2>
      <p>NorthWay Clinics is developing its Cornwall team. Individual physician and staff profiles will be published only after names, credentials and participation are confirmed.</p>
      <a class="btn btn-primary" href="careers.html">Explore Career Opportunities</a>
    </div>
  </div>
</section>
`
};

pagesEn.about = {
  title: "About Us",
  metaDesc: "About NorthWay Clinics, our team, and how to find us in Cornwall, Ontario.",
  body: `
${pageHeader("About Us", "The people behind NorthWay — and how to find us.")}
<section class="reveal">
  <div class="container hero-grid">
    <div class="hero-text">
      <!-- TODO: replace with the real practice story once provided -->
      <p>Your family doctor, close to home.</p>
      <a class="btn btn-secondary" href="careers.html">View Career Opportunities</a>
    </div>
    <div class="hero-media hero-media--tall">
      <div class="photo-frame">
        <img src="../assets/img/about-stethoscope.jpg" alt="Close-up of a stethoscope, one of the everyday tools our clinicians use" width="900" height="1350">
      </div>
    </div>
  </div>
</section>

<section class="reveal" id="visit-us">
  <div class="container">
    <h2>Visit us</h2>
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.clock}</div>
        <h3>Hours</h3>
        <table class="hours">
          <tr><td>Monday – Saturday</td><td>12:00 pm – 8:00 pm</td></tr>
          <tr><td>Sunday</td><td>Closed</td></tr>
        </table>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.pin}</div>
        <h3>Location</h3>
        <p>111 Montreal Rd, Cornwall, ON K6H 1B2</p>
        <p><a href="#map">See the map</a></p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.phone}</div>
        <h3>Contact</h3>
        <p>Phone: <a href="tel:+16476731718">+1 647 673 1718</a></p>
        <p>Email: <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a></p>
      </div>
    </div>

    <div class="map-block" id="map">
      <h3>How to find us</h3>
      <p>111 Montreal Rd, Cornwall, Ontario K6H 1B2.</p>
      <div class="map-frame">
        <iframe title="Map showing NorthWay Clinics at 111 Montreal Rd, Cornwall, Ontario K6H 1B2" src="https://www.google.com/maps?q=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
      <div class="card" style="margin-top:24px;">
        <h3>Getting here by Cornwall Transit</h3>
        <p>The nearest mapped bus stop is <strong>Montreal Rd. &amp; Lawrence (Port Theatre)</strong>, beside 111 Montreal Road.</p>
        <p>Look for Cornwall Transit <strong>Route 7 — Montreal</strong>. After leaving the stop, proceed along Montreal Road toward the clinic entrance.</p>
        <p>For live stop locations and the latest schedule, use the Cornwall Transit trip planner or Route 7 schedule.</p>
        <div class="btn-row">
          <a class="btn btn-secondary" href="https://waytogo.cornwall.ca/" target="_blank" rel="noopener">Plan a Transit Trip</a>
          <a class="btn btn-secondary" href="https://www.cornwall.ca/en/public-safety-transportation/transit/routes-and-schedules/" target="_blank" rel="noopener">Route 7 Schedule</a>
        </div>
      </div>
      <p class="hint">Tap Get Directions to open turn-by-turn directions from wherever you are.</p>
      <div class="btn-row">
        <a class="btn btn-primary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Get Directions</a>
        <a class="btn btn-secondary" href="https://www.openstreetmap.org/search?query=111%20Montreal%20Rd%2C%20Cornwall%2C%20Ontario%20K6H%201B2" target="_blank" rel="noopener">Open in OpenStreetMap</a>
      </div>
    </div>
  </div>
</section>
`
};

pagesEn["privacy-policy"] = {
  title: "Privacy Policy",
  metaDesc: "Privacy policy for NorthWay Clinics.",
  body: `
<!-- INTERNAL NOTE: this policy must be reviewed and approved by NorthWay's
     compliance officer before the live site launches. Treat this text as a
     starting point, not a final policy. See ProjectDocs/Rules.md. -->
${pageHeader("Privacy Policy", "How we use your information.")}
<section class="reveal">
  <div class="container">
    <h3>What we collect</h3>
    <p>Registration collects your name, gender, phone, email, and address only — no health information.</p>

    <h3>How it's used</h3>
    <p>Staff review it to confirm your registration and book your first visit.</p>

    <h3>Job applications</h3>
    <p>If you apply for a job, we collect the details and resume you submit, only to consider your application.</p>

    <h3>Booking</h3>
    <p>Appointments are booked through Medeo, our scheduling partner.</p>

    <h3>Questions</h3>
    <p>Contact us at <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
  </div>
</section>
`
};

// ---------------------------------------------------------------------
// Page content — French
// ---------------------------------------------------------------------
const pagesFr = {};

pagesFr.index = {
  title: "Accueil",
  metaDesc: "Médecine familiale, soins le jour même et soins bilingues à Cornwall, en Ontario.",
  body: `
${heroSection({
  h1: "La clinique familiale de Cornwall",
  primary: { href: "careers.html", label: "Voir les possibilités de carrière" },
  secondary: { href: "enroll-now.html", label: "S'inscrire" }
})}

<div class="trust-strip">
  <div class="container trust-strip-row">
    <span class="trust-item">${ICONS.person} Recrutement de médecins en cours</span>
    <span class="trust-item">${ICONS.bilingual} Bilingue : français et anglais</span>
    <span class="trust-item">${ICONS.stethoscope} Services prévus</span>
    <span class="trust-item">${ICONS.pin} Au service de Cornwall, ON</span>
  </div>
</div>

<section class="reveal">
  <div class="container">
    <h2>Nos services</h2>
    <div class="card-grid">
      ${card(ICONS.stethoscope,"b-accent", "Clinique familiale et visites le jour même", null, "clinic-services.html")}
      ${card(ICONS.cross,"b-accent2", "Visites le jour même et urgences", null, "walk-ins.html")}
      ${card(ICONS.droplet,"b-accent", "Perfusions de fer", null, "infusions.html")}
      ${SHOW_PHARMACY ? card(ICONS.pill,"b-accent2", "Services de pharmacie", null, "pharmacy-services.html") : ""}
      ${card(ICONS.bilingual,"b-accent2", "Service bilingue", null, null)}
    </div>
  </div>
</section>

<section class="reveal">
  <div class="container">
    <div class="strip">
      <div class="block"><h3>Heures</h3><p>Lun–Sam : 12 h – 20 h<br>Dimanche : fermé</p></div>
      <div class="block"><h3>Emplacement</h3><p>111 Montreal Rd, Cornwall, ON K6H 1B2</p></div>
      <div class="block"><h3>Téléphone</h3><p><a href="tel:+16476731718">+1 647 673 1718</a></p></div>
      <div class="block"><a class="btn btn-primary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Obtenir l'itinéraire</a></div>
    </div>
  </div>
</section>

<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>Nouveau ici?</h2>
      <p>L'inscription prend environ une minute.</p>
      <a class="btn btn-primary" href="enroll-now.html">S'inscrire</a>
    </div>
  </div>
</section>
`
};

pagesFr["enroll-now"] = {
  title: "S'inscrire",
  metaDesc: "Inscrivez-vous comme nouveau patient aux Cliniques NorthWay à Cornwall, en Ontario.",
  body: `
${pageHeader("S'inscrire", "Manifester votre intérêt avant l'ouverture.")}
<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>Avant de soumettre</h2>
      <p>Les Cliniques NorthWay sont en développement et recrutent actuellement des médecins. Ce formulaire enregistre uniquement un intérêt avant l'ouverture. Il ne confirme ni les services, ni l'inscription, ni un rendez-vous.</p>
    </div>
    <h2>Inscription des nouveaux patients</h2>
    <div class="form-note">Environ une minute. Soumettez ce formulaire pour commencer l'inscription.</div>
    <form class="stack" id="register-form" novalidate>
      <div class="field"><label for="reg-for">Pour qui est-ce?</label><select id="reg-for" name="registeringFor" required><option value="">Choisir une option</option><option value="self">Moi-même</option><option value="dependent">Mon enfant ou une personne à charge</option></select><p class="hint">Un parent ou tuteur doit inscrire un enfant.</p></div>
      <div class="field"><label for="full-name">Nom complet</label><input type="text" id="full-name" name="fullName" required autocomplete="name"></div>
      <fieldset><legend>Genre</legend><div class="radio-row"><label><input type="radio" name="gender" value="female"> Femme</label><label><input type="radio" name="gender" value="male"> Homme</label><label><input type="radio" name="gender" value="other"> Autre</label></div></fieldset>
      <div class="field"><label for="phone">Numéro de téléphone</label><input type="tel" id="phone" name="phone" required autocomplete="tel"></div>
      <div class="field"><label for="email">Adresse courriel</label><input type="email" id="email" name="email" required autocomplete="email"></div>
      <div class="field"><label for="address">Adresse résidentielle</label><input type="text" id="address" name="address" required autocomplete="street-address"></div>
      <div class="field"><label for="pref-lang">Langue préférée</label><select id="pref-lang" name="preferredLanguage"><option value="fr">Français</option><option value="en">English</option></select></div>
      <div class="field consent"><input type="checkbox" id="consent" name="consent" required><label for="consent">Vous pouvez me contacter par téléphone, courriel ou texto.</label></div>
      <button type="submit" class="btn btn-primary">Soumettre l'inscription</button>
      <p class="hint" id="form-error" hidden>Une erreur est survenue. Appelez le <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
    </form>
    <div class="callout info" id="form-confirmation" hidden><h2>Merci</h2><p>Votre demande d'inscription a été soumise. Nous communiquerons avec vous pour la prochaine étape.</p></div>
  </div>
</section>
`
};

pagesFr["book-appointment"] = {
  title: "Prendre rendez-vous",
  metaDesc: "Prenez rendez-vous pour les patients actuels des Cliniques NorthWay.",
  body: `
${pageHeader("Prendre rendez-vous", "Pour les patients actuels de NorthWay.")}
<section class="reveal">
  <div class="container">
    <div class="card" style="max-width:620px;" id="medeo-booking">
      <h2>Choisir une heure avec Medeo</h2>
      <p>Avant de réserver, confirmez que vous êtes déjà patient de NorthWay et que vous avez les renseignements nécessaires pour votre visite.</p>
      ${MEDEO_URL
        ? `<a class="btn btn-primary" href="${MEDEO_URL}" target="_blank" rel="noopener noreferrer">Continuer vers Medeo</a>`
        : `<a class="btn btn-primary" href="#" aria-disabled="true" onclick="return false;">Réservation Medeo — bientôt disponible</a>`}
      <p class="hint" style="margin-top:20px;">La disponibilité dans Medeo ne garantit pas une confirmation. NorthWay pourrait communiquer avec vous si des changements sont nécessaires.</p>
    </div>
  </div>
</section>
<section class="reveal">
  <div class="container">
    <h2>À quoi s'attendre</h2>
    <div class="card-grid">
      ${card(ICONS.clock,"b-accent", "1. Choisir une heure", "Sélectionnez une date et une heure disponibles pour une visite de patient existant.")}
      ${card(ICONS.person,"b-accent2", "2. Saisir vos renseignements", "Utilisez des coordonnées et renseignements d'identité exacts dans Medeo.")}
      ${card(ICONS.phone,"b-accent", "3. Recevoir une confirmation", "Suivez les étapes de confirmation de Medeo. Conservez les détails et arrivez à l'heure prévue.")}
    </div>
  </div>
</section>
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      <div class="card"><h3>Nouveau chez NorthWay?</h3><p>Utilisez S'inscrire pour soumettre une demande d'inscription comme nouveau patient.</p><a class="btn btn-secondary" href="enroll-now.html">S'inscrire</a></div>
      <div class="card"><h3>Besoin d'aide pour réserver?</h3><p>Appelez le <a href="tel:+16476731718">+1 647 673 1718</a>. Pour une inquiétude urgente pendant les heures d'ouverture, appelez ou consultez les conseils de visite le jour même.</p><a class="btn btn-secondary" href="walk-ins.html#urgent-care">Conseils pour les soins urgents</a></div>
    </div>
    <div class="callout warn" style="margin-top:28px;">
      <h3>Est-ce une urgence?</h3>
      <p>N'utilisez pas cette page pour des soins urgents ou d'urgence. Appelez le 911 ou rendez-vous au département d'urgence de l'Hôpital communautaire de Cornwall.</p>
    </div>
  </div>
</section>
`
};

pagesFr["clinic-services"] = {
  title: "Services de la clinique",
  metaDesc: "Médecine familiale, visites le jour même et soins urgents aux Cliniques NorthWay.",
  body: `
${pageHeader("Services de la clinique", "Médecine familiale et soins urgents.")}
${photoBand("../assets/img/family-physician.jpg", "Un médecin de famille examine un bébé souriant, tenu par son parent")}
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.stethoscope}</div>
        <h3>Soins de médecine familiale</h3>
        <p>Bilans, gestion des maladies chroniques, orientations.</p>
        <p>Accepte de nouveaux patients</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.cross}</div>
        <h3>Visites le jour même et soins urgents</h3>
        <p>Appelez pour connaître les disponibilités.</p>
        <p><a href="walk-ins.html">Détails des visites le jour même</a></p>
      </div>
    </div>

    <div class="callout info" style="margin-top:28px;">
      <h3>Quoi apporter</h3>
      <p>Votre carte santé et vos médicaments actuels.</p>
    </div>

    <div class="btn-row">
      <a class="btn btn-primary" href="enroll-now.html">S'inscrire</a>
      <a class="btn btn-secondary" href="book-appointment.html">Prendre rendez-vous</a>
    </div>
  </div>
</section>
`
};

pagesFr["pharmacy-services"] = {
  title: "Services de la pharmacie",
  metaDesc: "Distribution de médicaments, vaccinations et emballage de conformité à la Pharmacie NorthWay.",
  body: `
${pageHeader("Services de la pharmacie", "Tout ce qu'il vous faut, juste à côté.")}
${photoBand("../assets/img/pharmacy-prescription.jpg", "Un pharmacien préparant une ordonnance bilingue")}
<section class="reveal">
  <div class="container">
    <div class="card-grid">
      ${card(ICONS.pill,"b-accent", "Ordonnances", "Préparées avec une consultation d'un pharmacien.")}
      ${card(ICONS.droplet,"b-accent2", "Vaccinations", "Saisonnières et de voyage.")}
      ${card(ICONS.box,"b-accent", "Emballage facile à suivre", "Organisé par date et heure.")}
      ${card(ICONS.house,"b-accent2", "Services de soins de longue durée et résidences pour retraités", null, "#long-term-care")}
    </div>

    <p class="hint" style="margin-top:28px;">Besoin d'un renouvellement ou transfert? Appelez le <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
  </div>
</section>

<section class="reveal" id="long-term-care">
  <div class="container"><h2>Services de soins de longue durée et résidences pour retraités</h2></div>
  ${photoBand("../assets/img/ltc-support.jpg", "Une aidante tenant la main d'une résidente lors d'une visite à domicile")}
  <div class="container">
    <div class="card-grid">
      ${card(ICONS.box,"b-accent", "Emballage facile à suivre", "Organisé par résident, date et heure.")}
      ${card(ICONS.truck,"b-accent2", "Livraison planifiée", "Adaptée à la routine de votre établissement.")}
      ${card(ICONS.person,"b-accent", "Un seul point de contact", "Un pharmacien dédié pour votre équipe.")}
    </div>
    <div class="callout info" style="margin-top:28px;">
      <h3>Intéressé par un partenariat?</h3>
      <p>Contactez-nous au <a href="tel:+16476731718">+1 647 673 1718</a> ou à <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
    </div>
  </div>
</section>
`
};

pagesFr["walk-ins"] = {
  title: "Visites le jour même",
  metaDesc: "Visites le jour même et soins urgents aux Cliniques NorthWay à Cornwall, en Ontario — sur rendez-vous, appelez pour connaître les disponibilités.",
  body: `
${pageHeader("Visites le jour même", "Rendez-vous requis pour les visites le jour même.")}
<section class="reveal">
  <div class="container">
    <div class="info-card">
      <p class="info-intro">Veuillez appeler d'abord pour connaître les disponibilités du jour. Réserver à l'avance est recommandé pour garantir votre place.</p>
      ${infoRow(ICONS.phone, "Téléphone", `<a href="tel:+16476731718">+1 647 673 1718</a>`)}
      ${infoRow(ICONS.clock, "Heures", "Lundi – Samedi, 12 h – 20 h<br>Fermé le dimanche")}
      ${infoRow(ICONS.mail, "Courriel", `<a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>`)}
      ${infoRow(ICONS.pin, "Emplacement", "111 Montreal Rd, Cornwall, ON K6H 1B2")}
      ${infoRow(ICONS.person, "Quoi apporter", "Votre carte santé et vos médicaments actuels")}
      <div class="info-actions"><a class="btn btn-primary" href="book-appointment.html">Prendre rendez-vous</a><a class="btn btn-secondary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Obtenir l'itinéraire</a></div>
    </div>
  </div>
</section>

<section class="reveal" id="urgent-care">
  <div class="container">
    <h2>Que faire en cas d'urgence</h2>
    <div class="callout warn">
      <h3>Urgence médicale?</h3>
      <p><strong>Composez le 911</strong> ou rendez-vous aux urgences de l'Hôpital communautaire de Cornwall.</p>
    </div>

    <div class="card-grid" style="margin-top:28px;">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.alarm}</div>
        <h3>Urgent, pendant nos heures</h3>
        <p>Appelez le <a href="tel:+16476731718">+1 647 673 1718</a> — souvent le jour même.</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.moon}</div>
        <h3>En dehors de nos heures</h3>
        <p>Composez Health811 (8-1-1), en tout temps.</p>
      </div>
    </div>

    <p class="hint" style="margin-top:24px;">N'envoyez pas de courriel pour une urgence — appelez-nous.</p>
  </div>
</section>
`
};

pagesFr.careers = {
  title: "Carrières",
  metaDesc: "Joignez-vous à l'équipe des Cliniques NorthWay à Cornwall, en Ontario. Médecins et personnel clinique bienvenus.",
  body: `
<!-- INTERNAL NOTE: structure modelled on the client's other site (maplecures.ca).
     Roles/offer list are a draft — confirm with the client. Pharmacist roles are
     left out while pharmacy is hidden (SHOW_PHARMACY). -->
${pageHeader("Joignez-vous à l'équipe NorthWay", "Nous aimerions faire votre connaissance.")}
<section class="reveal">
  <div class="container">
    <p>Nous bâtissons une clinique communautaire bilingue qui valorise l'excellence et la compassion. Nous accueillons avec plaisir les médecins qui s'installent en Ontario.</p>
    <div class="card-grid" style="margin-top:24px;">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.stethoscope}</div>
        <h3>Médecins recherchés</h3>
        <p>Médecins de famille / omnipraticiens<br>Médecins spécialistes<br>Remplaçants bienvenus<br>Diplômés internationaux en médecine bienvenus</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.person}</div>
        <h3>Ce que nous offrons</h3>
        <p>Horaires flexibles<br>Intégration facilitée pour les médecins qui s'installent en Ontario<br>Culture d'équipe collaborative<br>Une communauté bilingue et accueillante</p>
      </div>
    </div>
  </div>
</section>

<section class="reveal" id="apply">
  <div class="container">
    <h2>Formulaire de candidature</h2>
    <p class="form-note">Ou envoyez votre CV par courriel à <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
    <form class="stack" id="careers-form" novalidate>
      <div class="field"><label for="c-name">Nom complet</label><input type="text" id="c-name" name="fullName" required autocomplete="name"></div>
      <div class="field"><label for="c-email">Courriel</label><input type="email" id="c-email" name="email" required autocomplete="email"></div>
      <div class="field"><label for="c-phone">Téléphone</label><input type="tel" id="c-phone" name="phone" required autocomplete="tel"></div>
      <div class="field">
        <label for="c-pos">Poste</label>
        <select id="c-pos" name="position" required>
          <option value="">Choisir un poste</option>
          <option>Médecin de famille / omnipraticien</option>
          <option>Médecin spécialiste</option>
          <option>Remplaçant</option>
          <option>Autre</option>
        </select>
      </div>
      <div class="field">
        <label for="c-type">Type de poste</label>
        <select id="c-type" name="positionType" required>
          <option value="">Choisir le type de poste</option>
          <option>Temps plein</option>
          <option>Temps partiel</option>
          <option>Bénévole</option>
        </select>
      </div>
      <div class="field">
        <label for="c-resume">CV (PDF ou Word, 5 Mo maximum)</label>
        <input type="file" id="c-resume" name="resume" accept=".pdf,.doc,.docx" required>
      </div>
      <div class="field"><label for="c-comments">Commentaires additionnels</label><textarea id="c-comments" name="comments" rows="4"></textarea></div>
      <button type="submit" class="btn btn-primary">Envoyer la candidature</button>
    </form>
    <div class="callout info" id="careers-confirmation" hidden><h3>Merci</h3><p>Nous avons bien reçu votre candidature et vous contacterons si votre profil correspond.</p></div>
    <div class="callout warn" id="careers-error" hidden><p>Une erreur est survenue. Veuillez réessayer ou envoyer votre CV par courriel.</p></div>
  </div>
</section>
`
};

pagesFr.infusions = {
  title: "Perfusions de fer",
  metaDesc: "Perfusions de fer sur ordonnance aux Cliniques NorthWay à Cornwall, en Ontario. Votre médecin nous envoie une demande par télécopieur ou par courriel, et nous vous appelons.",
  body: `
<!-- INTERNAL NOTE: working French translation, not certified — needs a
     review pass (Rules.md §2). Same open items as the English page. -->
${pageHeader("Perfusions de fer", "Sur ordonnance, ici à Cornwall.")}
${photoBand("../assets/img/infusions-generated.jpg", "Image générée d'une patiente recevant une perfusion auprès d'une clinicienne")}
<section class="reveal">
  <div class="container">
    <h2>Comment ça fonctionne</h2>
    <div class="card-grid">
      ${card(ICONS.stethoscope,"b-accent", "1. Votre médecin vous dirige", "Votre médecin nous envoie une ordonnance et une demande par télécopieur ou par courriel.")}
      ${card(ICONS.phone,"b-accent2", "2. Nous vous appelons", "Nous confirmons l'ordonnance, l'assurance et les frais.")}
      ${card(ICONS.clock,"b-accent", "3. Vous réservez", "Nous fixons votre perfusion au moment qui vous convient.")}
      ${card(ICONS.droplet,"b-accent2", "4. Votre perfusion", "Apportez votre carte santé à votre visite.")}
    </div>
    <div class="callout info" style="margin-top:28px;">
      <h3>Langue et accessibilité</h3>
      <p>Le service est offert en anglais et en français. Indiquez-nous le soutien ou l'adaptation dont vous avez besoin afin que nous puissions vous aider à préparer votre visite.</p>
    </div>
  </div>
</section>

<section class="reveal" id="fees">
  <div class="container">
    <h2>Frais</h2>
    <div class="info-card">
      <p class="info-intro">Les frais de perfusion ne sont pas couverts par l'Assurance-santé de l'Ontario (OHIP). Nous vous remettons un reçu pour votre assurance privée.</p>
      ${infoRow(ICONS.droplet, "Perfusion de Monoferric", "[FRAIS MONOFERRIC]")}
      ${infoRow(ICONS.droplet, "Perfusion de Venofer", "[FRAIS VENOFER]")}
      ${infoRow(ICONS.pill, "Médicament (fer)", "Rempli comme une ordonnance. Votre régime d'assurance médicaments peut le couvrir.")}
    </div>
  </div>
</section>

<section class="reveal" id="for-doctors">
  <div class="container">
    <h2>Pour les médecins</h2>
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.box}</div>
        <h3>Envoyer une demande</h3>
        <p>Télécopiez l'ordonnance et la demande au [NUMÉRO DE TÉLÉCOPIEUR], ou écrivez à <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.mail}</div>
        <h3>Des questions?</h3>
        <p>Appelez le <a href="tel:+16476731718">+1 647 673 1718</a>.</p>
      </div>
    </div>
  </div>
</section>
`
};

pagesFr.policies = {
  title: "Politiques",
  metaDesc: "Politiques des Cliniques NorthWay : annulation tardive et absence, et politique d'un environnement respectueux.",
  body: `
<!-- INTERNAL NOTE: policy wording is a draft based on the client's other site
     (fee/notice) plus generic respectful-environment language. Needs client
     review/approval before launch. See ProjectDocs/Rules.md. -->
${pageHeader("Politiques", "À lire avant votre visite.")}
<section class="reveal" id="late-cancellation">
  <div class="container">
    <h2>Annulation tardive et absence</h2>
    <div class="callout warn">
      <p>Toute annulation faite moins de <strong>24 heures à l’avance</strong>, ou tout rendez-vous manqué sans préavis, peut entraîner des <strong>frais de ${NO_SHOW_FEE.fr} pour absence</strong>.</p>
    </div>
    <p>Nous demandons un préavis d’au moins 24 heures pour annuler ou reporter un rendez-vous, afin de pouvoir offrir votre place à un autre patient. Pour annuler, appelez le <a href="tel:+16476731718">+1 647 673 1718</a> ou écrivez à <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
  </div>
</section>

<section class="reveal" id="respectful-environment">
  <div class="container">
    <h2>Environnement respectueux</h2>
    <p>Toute personne qui franchit nos portes mérite de se sentir en sécurité et la bienvenue. Nous ne tolérons ni propos injurieux, ni menaces, ni harcèlement, ni discrimination envers notre personnel ou les autres patients.</p>
    <p>Un tel comportement peut entraîner une demande de quitter les lieux et la fin de la relation de soins avec la clinique.</p>
  </div>
</section>
`
};

pagesFr.team = {
  title: "Notre équipe",
  metaDesc: "Les Cliniques NorthWay recrutent des médecins et des cliniciens pour leur clinique de Cornwall.",
  body: `
${pageHeader("Notre équipe", "Le recrutement des médecins et des cliniciens est en cours.")}
<section class="reveal">
  <div class="container">
    <div class="callout info">
      <h2>Les profils seront ajoutés après le recrutement</h2>
      <p>Les Cliniques NorthWay constituent leur équipe à Cornwall. Les profils individuels ne seront publiés qu'après confirmation des noms, des titres professionnels et de la participation.</p>
      <a class="btn btn-primary" href="careers.html">Voir les possibilités de carrière</a>
    </div>
  </div>
</section>
`
};

pagesFr.about = {
  title: "À propos de nous",
  metaDesc: "À propos des Cliniques NorthWay, notre équipe, et comment nous trouver à Cornwall, en Ontario.",
  body: `
${pageHeader("À propos de nous", "Les gens derrière NorthWay — et comment nous trouver.")}
<section class="reveal">
  <div class="container hero-grid">
    <div class="hero-text">
      <!-- TODO: replace with the real practice story once provided -->
      <p>Votre médecin de famille, près de chez vous.</p>
      <a class="btn btn-secondary" href="careers.html">Voir les possibilités de carrière</a>
    </div>
    <div class="hero-media hero-media--tall">
      <div class="photo-frame">
        <img src="../assets/img/about-stethoscope.jpg" alt="Gros plan d'un stéthoscope, un outil que nos cliniciens utilisent chaque jour" width="900" height="1350">
      </div>
    </div>
  </div>
</section>

<section class="reveal" id="visit-us">
  <div class="container">
    <h2>Nous visiter</h2>
    <div class="card-grid">
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.clock}</div>
        <h3>Heures d'ouverture</h3>
        <table class="hours">
          <tr><td>Lundi – Samedi</td><td>12 h – 20 h</td></tr>
          <tr><td>Dimanche</td><td>Fermé</td></tr>
        </table>
      </div>
      <div class="card">
        <div class="icon-badge b-accent2">${ICONS.pin}</div>
        <h3>Emplacement</h3>
        <p>111 Montreal Rd, Cornwall, ON K6H 1B2</p>
        <p><a href="#map">Voir la carte</a></p>
      </div>
      <div class="card">
        <div class="icon-badge b-accent">${ICONS.phone}</div>
        <h3>Coordonnées</h3>
        <p>Téléphone : <a href="tel:+16476731718">+1 647 673 1718</a></p>
        <p>Courriel : <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a></p>
      </div>
    </div>

    <div class="map-block" id="map">
      <h3>Comment nous trouver</h3>
      <p>111 Montreal Rd, Cornwall (Ontario) K6H 1B2.</p>
      <div class="map-frame">
        <iframe title="Carte montrant les Cliniques NorthWay au 111 Montreal Rd, Cornwall (Ontario) K6H 1B2" src="https://www.google.com/maps?q=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
      <div class="card" style="margin-top:24px;">
        <h3>Se rendre en transport en commun</h3>
        <p>L'arrêt cartographié le plus près est <strong>Montreal Rd. &amp; Lawrence (Port Theatre)</strong>, à côté du 111 Montreal Road.</p>
        <p>Recherchez l'<strong>itinéraire 7 — Montreal</strong> de Cornwall Transit. Après avoir quitté l'arrêt, continuez sur Montreal Road jusqu'à l'entrée de la clinique.</p>
        <p>Pour les emplacements en direct et les horaires à jour, utilisez le planificateur Cornwall Transit ou l'horaire de l'itinéraire 7.</p>
        <div class="btn-row">
          <a class="btn btn-secondary" href="https://waytogo.cornwall.ca/" target="_blank" rel="noopener">Planifier un trajet</a>
          <a class="btn btn-secondary" href="https://www.cornwall.ca/en/public-safety-transportation/transit/routes-and-schedules/" target="_blank" rel="noopener">Horaire de l'itinéraire 7</a>
        </div>
      </div>
      <p class="hint">Touchez Obtenir l'itinéraire pour ouvrir le guidage depuis votre position.</p>
      <div class="btn-row">
        <a class="btn btn-primary" href="https://www.google.com/maps/dir/?api=1&amp;destination=111+Montreal+Rd,+Cornwall,+Ontario+K6H+1B2" target="_blank" rel="noopener">Obtenir l'itinéraire</a>
        <a class="btn btn-secondary" href="https://www.openstreetmap.org/search?query=111%20Montreal%20Rd%2C%20Cornwall%2C%20Ontario%20K6H%201B2" target="_blank" rel="noopener">Ouvrir dans OpenStreetMap</a>
      </div>
    </div>
  </div>
</section>
`
};

pagesFr["privacy-policy"] = {
  title: "Politique de confidentialité",
  metaDesc: "Politique de confidentialité des Cliniques NorthWay.",
  body: `
<!-- INTERNAL NOTE: this policy must be reviewed and approved by NorthWay's
     compliance officer before the live site launches. Treat this text as a
     starting point, not a final policy. See ProjectDocs/Rules.md. -->
${pageHeader("Politique de confidentialité", "Comment nous utilisons vos renseignements.")}
<section class="reveal">
  <div class="container">
    <h3>Ce que nous recueillons</h3>
    <p>L'inscription recueille votre nom, genre, téléphone, courriel et adresse seulement — aucun renseignement de santé.</p>

    <h3>Utilisation</h3>
    <p>Notre personnel les examine pour confirmer votre inscription et réserver votre première visite.</p>

    <h3>Candidatures</h3>
    <p>Si vous postulez à un emploi, nous recueillons les renseignements et le CV que vous soumettez, uniquement pour étudier votre candidature.</p>

    <h3>Réservation</h3>
    <p>Les rendez-vous sont réservés via Medeo, notre partenaire de planification.</p>

    <h3>Questions</h3>
    <p>Contactez-nous à <a href="mailto:info@northwayclinics.ca">info@northwayclinics.ca</a>.</p>
  </div>
</section>
`
};

// ---------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------
function writeSite() {
  fs.mkdirSync(path.join(OUT, "en"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "fr"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "assets", "css"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "assets", "js"), { recursive: true });

  // Pages that used to live at their own URL but are now sections of another
  // page (see ProjectDocs/memory.md for the history of each merge). Keep a
  // thin meta-refresh redirect at the old filename so any old link/bookmark
  // still lands somewhere useful, instead of a straight 404.
  const RETIRED_REDIRECTS = {
    "register.html": "enroll-now.html",
    "team.html": "careers.html",
    "urgent-care.html": "walk-ins.html#urgent-care",
    "long-term-care.html": "clinic-services.html",
    "pharmacy-services.html": "clinic-services.html",
    "visit-us.html": "about.html#visit-us"
  };

  [["en", pagesEn], ["fr", pagesFr]].forEach(([lang, pages]) => {
    Object.keys(pages).forEach(slug => {
      if (!SHOW_PHARMACY && slug === "pharmacy-services") return; // hidden: stub written below
      const p = pages[slug];
      let html = layout({ lang, slug, title: p.title, metaDesc: p.metaDesc, body: p.body });
      html = fixLangToggle(html, lang, slug);
      fs.writeFileSync(path.join(OUT, lang, slug + ".html"), html);
    });

    const redirects = Object.assign({}, RETIRED_REDIRECTS);
    if (SHOW_PHARMACY) { delete redirects["pharmacy-services.html"]; redirects["long-term-care.html"] = "pharmacy-services.html#long-term-care"; }
    Object.entries(redirects).forEach(([oldFile, newTarget]) => {
      const destSlug = newTarget.split("#")[0];
      const destLabel = navLabel(T[lang], destSlug);
      const linkText = lang === "fr" ? `Continuer vers ${destLabel}` : `Continue to ${destLabel}`;
      fs.writeFileSync(path.join(OUT, lang, oldFile), `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta http-equiv="refresh" content="0; url=${newTarget}">
<title>NorthWay Clinics</title>
</head>
<body>
<p><a href="${newTarget}">${linkText}</a></p>
</body>
</html>
`);
    });
  });

  fs.writeFileSync(path.join(OUT, "index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="refresh" content="0; url=en/index.html">
<title>NorthWay Clinics</title>
</head>
<body>
<p>Redirecting to <a href="en/index.html">NorthWay Clinics</a>…</p>
</body>
</html>
`);

  // Temporary demo domain — block it from being indexed so it never
  // competes with the real launch domain in search results. Remove this
  // file (or loosen it) once a real domain is live — see Rules.md.
  fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nDisallow: /\n`);

  // Custom 404 — GitHub Pages serves this automatically for any unmatched
  // URL. Bilingual since we don't know which language the visitor wanted.
  fs.writeFileSync(path.join(OUT, "404.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page Not Found — NorthWay Clinics</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" type="image/svg+xml" href="assets/img/favicon.svg">
<link rel="stylesheet" href="assets/css/style.css?v=${BUILD_ID}">
</head>
<body>
<div class="page-header">
  <div class="container">
    <div style="margin-bottom:18px;">${LOGO_IMG("")}</div>
    <h1>Page not found</h1>
    <p class="lede">That page doesn't exist — it may have moved.</p>
  </div>
</div>
<main>
  <section>
    <div class="container">
      <div class="btn-row">
        <a class="btn btn-primary" href="en/index.html">Go to homepage (English)</a>
        <a class="btn btn-secondary" href="fr/index.html">Aller à l'accueil (Français)</a>
      </div>
    </div>
  </section>
</main>
</body>
</html>
`);

  const redirectCount = Object.keys(RETIRED_REDIRECTS).length;
  console.log("Wrote", (Object.keys(pagesEn).length + redirectCount) * 2 + 2, "HTML files (+ robots.txt) to", OUT);
}

writeSite();
module.exports = { pagesEn, pagesFr, T };
