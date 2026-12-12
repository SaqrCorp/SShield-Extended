/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Builds the SShield page (https://secure.sshield.workers.dev/) into
// site/dist/: index.html in English, ar/index.html in Arabic, 404.html with
// both, and site/public/ copied as it is. Node 24, no packages, no script on
// any page. Run: node site/build.mjs [outDir]
//
// .github/workflows/shield-site-deploy.yml runs it, then
// `wrangler deploy --config site/wrangler.toml`.

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CODE, LINKS, SITE, content } from "./content.mjs";
import { ICONS } from "./icons.mjs";

const here = dirname(fileURLToPath(import.meta.url));

export function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function icon(name, cls = "") {
  const body = ICONS[name];
  if (!body) {
    throw new Error(`site/build.mjs: no icon "${name}" in site/icons.mjs`);
  }
  return `<svg class="icon${cls ? ` ${cls}` : ""}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${body}</svg>`;
}

const absolute = path => new URL(path, SITE).href;

function head(t, other) {
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.meta.title)}</title>
<meta name="description" content="${esc(t.meta.description)}">
<link rel="canonical" href="${absolute(t.path)}">
<link rel="alternate" hreflang="${t.lang}" href="${absolute(t.path)}">
<link rel="alternate" hreflang="${other.lang}" href="${absolute(other.path)}">
<link rel="alternate" hreflang="x-default" href="${absolute(content.en.path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SShield">
<meta property="og:title" content="${esc(t.meta.title)}">
<meta property="og:description" content="${esc(t.meta.description)}">
<meta property="og:url" content="${absolute(t.path)}">
<meta property="og:locale" content="${t.lang == "ar" ? "ar_EG" : "en_US"}">
<meta property="og:image" content="${absolute("/og.png")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="600">
<meta property="og:image:alt" content="SShield">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14171D">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/brand/sshield-icon.svg" type="image/svg+xml">
<link rel="preload" href="${t.lang == "ar" ? "/fonts/plex-arabic-400.woff2" : "/fonts/inter.woff2"}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
</head>`;
}

function header(t, other) {
  const n = t.nav;
  return `<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${t.path}"><img class="brand-logo" src="/brand/sshield-logo.svg" alt="SShield" width="145" height="44"></a>
    <nav class="nav" aria-label="SShield">
      <a href="#what">${esc(n.what)}</a>
      <a href="#how">${esc(n.how)}</a>
      <a href="#developers">${esc(n.developers)}</a>
      <a href="#use">${esc(n.use)}</a>
    </nav>
    <a class="lang" href="${other.path}" hreflang="${other.lang}" lang="${other.lang}">${icon("languages")}<span>${esc(t.switchLabel)}</span></a>
  </div>
</header>`;
}

function hero(t) {
  const h = t.hero;
  return `<section class="hero band-ink">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <p class="eyebrow">${esc(h.eyebrow)}</p>
      <h1>${esc(h.title)}</h1>
      <p class="lead">${esc(h.lead)}</p>
      <div class="actions">
        <a class="btn btn-gold" href="${LINKS.repo}">${icon("code-xml")}<span>${esc(h.primary)}</span></a>
        <a class="btn btn-line" href="${LINKS.manifest}"><span>${esc(h.secondary)}</span>${icon("arrow-up-right", "flip")}</a>
      </div>
      <p class="live"><span class="dot" aria-hidden="true"></span>${esc(h.live)}</p>
    </div>
    <div class="check-card">
      <p class="check-title">${icon("signature")}<span>${esc(h.cardTitle)}</span></p>
      <ul class="checks">
        ${h.checks.map(c => `<li>${icon("check")}<span>${esc(c)}</span></li>`).join("\n        ")}
      </ul>
    </div>
  </div>
</section>
<section class="facts-band" aria-label="${esc(t.what.title)}">
  <dl class="wrap facts">
    ${t.facts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("\n    ")}
  </dl>
</section>`;
}

function sectionHead(title, lead, id) {
  return `<div class="section-head">
      <h2${id ? ` id="${id}-title"` : ""}>${esc(title)}</h2>
      ${lead ? `<p>${esc(lead)}</p>` : ""}
    </div>`;
}

function cards(items, cls = "cards") {
  return `<ul class="${cls}">
      ${items
        .map(
          i => `<li class="card">
        <span class="card-icon">${icon(i.icon)}</span>
        <h3>${esc(i.title)}</h3>
        <p>${esc(i.text)}</p>
      </li>`
        )
        .join("\n      ")}
    </ul>`;
}

function body(t) {
  const d = t.developers;
  const u = t.use;
  const b = t.badge;
  const r = t.roadmap;
  const badgeHtml = `<a href="${SITE}"><img src="${absolute(b.file)}" alt="${b.alt}" width="${b.width}" height="${b.height}"></a>`;
  return `<section class="section" id="what" aria-labelledby="what-title">
  <div class="wrap">
    ${sectionHead(t.what.title, t.what.lead, "what")}
    ${cards(t.what.items, "cards cards-4")}
  </div>
</section>

<section class="section band-muted" aria-labelledby="arabic-title">
  <div class="wrap split">
    ${sectionHead(t.arabic.title, t.arabic.lead, "arabic")}
    ${cards(t.arabic.items, "rows")}
  </div>
</section>

<section class="section" id="how" aria-labelledby="how-title">
  <div class="wrap">
    ${sectionHead(t.how.title, t.how.lead, "how")}
    <ol class="steps">
      ${t.how.steps
        .map(
          (s, i) => `<li class="step">
        <span class="step-top"><span class="step-n">${i + 1}</span>${icon(s.icon)}</span>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </li>`
        )
        .join("\n      ")}
    </ol>
  </div>
</section>

<section class="section band-muted" aria-labelledby="privacy-title">
  <div class="wrap">
    ${sectionHead(t.privacy.title, "", "privacy")}
    ${cards(t.privacy.items, "cards cards-3")}
  </div>
</section>

<section class="section band-ink" id="developers" aria-labelledby="developers-title">
  <div class="wrap split">
    <div>
      ${sectionHead(d.title, d.lead, "developers")}
      <a class="arrow-link" href="${LINKS.rules}">${icon("book-open")}<span>${esc(d.link)}</span>${icon("arrow-right", "flip")}</a>
    </div>
    <figure class="code">
      <figcaption>${esc(d.codeLabel)}</figcaption>
      <pre dir="ltr" lang="en"><code>${esc(CODE)}</code></pre>
    </figure>
  </div>
</section>

<section class="section" id="use" aria-labelledby="use-title">
  <div class="wrap">
    ${sectionHead(u.title, u.lead, "use")}
    <ul class="plans">
      ${u.plans
        .map(
          p => `<li class="plan${p.primary ? " plan-main" : ""}">
        <p class="plan-tag">${esc(p.tag)}</p>
        <h3>${esc(p.name)}</h3>
        <p class="plan-price">${esc(p.price)}</p>
        <ul class="plan-items">
          ${p.items.map(i => `<li>${icon("check")}<span>${esc(i)}</span></li>`).join("\n          ")}
        </ul>
        <a class="btn ${p.primary ? "btn-ink" : "btn-quiet"}" href="${LINKS[p.href]}"><span>${esc(p.cta)}</span>${icon("arrow-right", "flip")}</a>
      </li>`
        )
        .join("\n      ")}
    </ul>
  </div>
</section>

<section class="section band-muted" aria-labelledby="badge-title">
  <div class="wrap split">
    <div>
      ${sectionHead(b.title, b.lead, "badge")}
      <a class="arrow-link" href="${LINKS.trademark}">${icon("badge-check")}<span>${esc(b.rules)}</span>${icon("arrow-right", "flip")}</a>
    </div>
    <div class="badge-demo">
      <img src="${b.file}" alt="${esc(b.alt)}" width="${b.width}" height="${b.height}">
      <pre dir="ltr" lang="en"><code>${esc(badgeHtml)}</code></pre>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="roadmap-title">
  <div class="wrap">
    ${sectionHead(r.title, r.lead, "roadmap")}
    <ul class="roadmap">
      ${r.items
        .map(
          i => `<li class="road road-${i.state}">
        <p class="road-state">${i.state == "now" ? '<span class="dot" aria-hidden="true"></span>' : icon("radar")}<span>${esc(i.state == "now" ? r.now : r.planned)}</span></p>
        <h3>${esc(i.title)}</h3>
        <p>${esc(i.text)}</p>
      </li>`
        )
        .join("\n      ")}
    </ul>
    <a class="arrow-link" href="${LINKS.roadmap}">${icon("book-open")}<span>${esc(r.link)}</span>${icon("arrow-right", "flip")}</a>
  </div>
</section>`;
}

function footer(t) {
  const f = t.footer;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="brand" href="${t.path}"><img class="brand-logo" src="/brand/sshield-logo.svg" alt="SShield" width="145" height="44"></a>
      <p>${esc(f.made)}</p>
    </div>
    <ul class="foot-links">
      <li><a href="${LINKS.repo}">${icon("code-xml")}<span>${esc(f.code)}</span></a></li>
      <li><a href="${LINKS.security}">${icon("lock-keyhole")}<span>${esc(f.security)}</span></a></li>
      <li><a href="${LINKS.trademark}">${icon("badge-check")}<span>${esc(f.trademark)}</span></a></li>
      <li><a href="${LINKS.commercial}">${icon("book-open")}<span>${esc(f.commercial)}</span></a></li>
      <li><a href="${LINKS.email}">${icon("mail")}<span>${esc(f.contact)}</span></a></li>
    </ul>
  </div>
  <div class="wrap foot-end"><p>${esc(f.copyright)}</p></div>
</footer>`;
}

export function page(lang) {
  const t = content[lang];
  const other = content[lang == "en" ? "ar" : "en"];
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other)}
<body>
${header(t, other)}
<main id="main" tabindex="-1">
${hero(t)}
${body(t)}
</main>
${footer(t)}
</body>
</html>
`;
}

export function notFound() {
  const block = t => `<section class="nf" lang="${t.lang}" dir="${t.dir}">
    <h1>${esc(t.notFound.title)}</h1>
    <p>${esc(t.notFound.text)}</p>
    <a class="btn btn-ink" href="${t.path}"><span>${esc(t.notFound.back)}</span>${icon("arrow-right", "flip")}</a>
  </section>`;
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(content.ar.notFound.title)} | ${esc(content.en.notFound.title)}</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/brand/sshield-icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<main class="wrap nf-wrap">
  <a class="brand" href="/"><picture><source srcset="/brand/sshield-logo.svg" media="(prefers-color-scheme: dark)"><img class="brand-logo" src="/brand/sshield-logo-light.svg" alt="SShield" width="145" height="44"></picture></a>
  ${block(content.ar)}
  ${block(content.en)}
</main>
</body>
</html>
`;
}

export async function build(out = join(here, "dist")) {
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "ar"), { recursive: true });
  await cp(join(here, "public"), out, { recursive: true });
  // The logos come from the repository's brand/ folder, the one copy of them.
  await mkdir(join(out, "brand"), { recursive: true });
  for (const file of ["sshield-icon.svg", "sshield-logo.svg", "sshield-logo-light.svg"]) {
    await cp(join(here, "..", "brand", file), join(out, "brand", file));
  }
  await writeFile(join(out, "index.html"), page("en"));
  await writeFile(join(out, "ar", "index.html"), page("ar"));
  await writeFile(join(out, "404.html"), notFound());
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`site/build.mjs: wrote ${out}`);
}
