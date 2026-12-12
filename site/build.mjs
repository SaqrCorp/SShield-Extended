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
<script src="/motion.js" defer></script>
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
  <div class="wrap hero-inner">
    <img class="hero-mark" src="/brand/sshield-icon.svg" alt="" width="96" height="96">
    <h1>${esc(h.title)}</h1>
    <p class="lead">${esc(h.lead)}</p>
    <div class="actions">
      <a class="btn btn-gold" href="${LINKS.repo}">${icon("code-xml")}<span>${esc(h.primary)}</span></a>
      <a class="btn btn-line" href="${LINKS.manifest}"><span>${esc(h.secondary)}</span>${icon("arrow-up-right", "flip")}</a>
    </div>
    <p class="live">${esc(h.live)}</p>
    ${demo(t.demo)}
  </div>
</section>`;
}

// The hero's picture: a page where SShield's lists apply. It plays once on
// load (styles.css, Motion); its static styles are the last frame, so a reader
// without motion sees the page with the ads and the tracker already blocked.
function demo(d) {
  const bars = n => Array.from({ length: n }, () => `<span class="bar-line"></span>`).join("");
  const ad = cls => `<div class="slot ${cls}"><div class="ad"><span>${esc(d.ad)}</span></div><p class="gone">${esc(d.blocked)}</p></div>`;
  const [before, after] = d.count.split("{n}");
  return `<figure class="demo" role="img" aria-label="${esc(d.label)}">
      <div class="demo-bar" aria-hidden="true">
        <span class="demo-url" dir="ltr">${esc(d.address)}</span>
        <span class="demo-check">${esc(d.check)}</span>
      </div>
      <div class="demo-page" aria-hidden="true">
        ${ad("slot-banner")}
        <div class="article">${bars(3)}</div>
        ${ad("slot-inline")}
        <div class="article">${bars(2)}</div>
        <div class="slot slot-tracker"><p class="ad tracker" dir="ltr">${esc(d.tracker)}</p><p class="gone">${esc(d.trackerBlocked)}</p></div>
      </div>
      <p class="demo-count" aria-hidden="true">${esc(before)}<span data-count="3">3</span>${esc(after)}</p>
    </figure>`;
}

function sectionHead(title, lead, id) {
  return `<div class="section-head" data-reveal>
      <h2 id="${id}-title">${esc(title)}</h2>
      ${lead ? `<p>${esc(lead)}</p>` : ""}
    </div>`;
}

function rows(items) {
  return `<dl class="rows">
      ${items.map(i => `<div class="row" data-reveal><dt>${esc(i.title)}</dt><dd>${esc(i.text)}</dd></div>`).join("\n      ")}
    </dl>`;
}

function more(href, text) {
  return `<a class="arrow-link" href="${href}"><span>${esc(text)}</span>${icon("arrow-right", "flip")}</a>`;
}

function body(t) {
  const d = t.developers;
  const u = t.use;
  const n = t.next;
  const badgeHtml = `<a href="${SITE}"><img src="${absolute(u.file)}" alt="${u.alt}" width="${u.width}" height="${u.height}"></a>`;
  return `<section class="section" id="what" aria-labelledby="what-title">
  <div class="wrap">
    ${sectionHead(t.what.title, t.what.lead, "what")}
    ${rows(t.what.items)}
  </div>
</section>

<section class="section band-muted statement" aria-labelledby="privacy-title">
  <div class="wrap"><div class="narrow" data-reveal>
    <h2 id="privacy-title">${esc(t.privacy.title)}</h2>
    <p class="lead">${esc(t.privacy.text)}</p>
    <p class="note">${esc(t.privacy.note)}</p>
  </div></div>
</section>

<section class="section" id="how" aria-labelledby="how-title">
  <div class="wrap">
    ${sectionHead(t.how.title, t.how.lead, "how")}
    <ol class="steps">
      ${t.how.steps
        .map(
          (s, i) => `<li class="step" data-reveal>
        <span class="step-n">${String(i + 1).padStart(2, "0")}</span>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </li>`
        )
        .join("\n      ")}
    </ol>
  </div>
</section>

<section class="section band-ink" id="developers" aria-labelledby="developers-title">
  <div class="wrap split">
    <div>
      ${sectionHead(d.title, d.lead, "developers")}
      <p class="checks-title">${esc(d.checksTitle)}</p>
      <ul class="checks" data-reveal>
        ${d.checks.map(c => `<li>${esc(c)}</li>`).join("\n        ")}
      </ul>
      ${more(LINKS.rules, d.link)}
    </div>
    <figure class="code" data-reveal>
      <figcaption>${esc(d.codeLabel)}</figcaption>
      <pre dir="ltr" lang="en"><code>${esc(CODE)}</code></pre>
    </figure>
  </div>
</section>

<section class="section" id="use" aria-labelledby="use-title">
  <div class="wrap split">
    <div>
      ${sectionHead(u.title, u.lead, "use")}
      <p class="note">${esc(u.contract)}</p>
      <ul class="links" data-reveal>
        <li>${more(LINKS.trademark, u.badgeRules)}</li>
        <li>${more(LINKS.licence, u.code)}</li>
        <li>${more(LINKS.commercial, u.draft)}</li>
      </ul>
    </div>
    <div class="badge-demo" data-reveal>
      <img src="${u.file}" alt="${esc(u.alt)}" width="${u.width}" height="${u.height}">
      <pre dir="ltr" lang="en"><code>${esc(badgeHtml)}</code></pre>
    </div>
  </div>
</section>

<section class="section band-muted" aria-labelledby="next-title">
  <div class="wrap">
    ${sectionHead(n.title, n.lead, "next")}
    ${rows(n.items)}
    ${more(LINKS.roadmap, n.link)}
  </div>
</section>`;
}

function footer(t) {
  const f = t.footer;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="brand" href="${t.path}"><img class="brand-logo" src="/brand/sshield-logo.svg" alt="SShield" width="145" height="44"></a>
      <p>${esc(f.made)
        .split("{company}")
        .join(`<a href="${f.company.href}">${esc(f.company.label)}</a>`)}</p>
    </div>
    <ul class="foot-links">
      <li><a href="${LINKS.repo}"><span>${esc(f.code)}</span></a></li>
      <li><a href="${LINKS.security}"><span>${esc(f.security)}</span></a></li>
      <li><a href="${LINKS.trademark}"><span>${esc(f.trademark)}</span></a></li>
      <li><a href="${LINKS.commercial}"><span>${esc(f.commercial)}</span></a></li>
      <li><a href="${LINKS.email}"><span>${esc(f.contact)}</span></a></li>
    </ul>
    <nav class="foot-family" aria-labelledby="family-title">
      <p class="foot-title" id="family-title">${esc(f.family)}</p>
      <ul class="foot-links one">
        <li><a href="${f.company.href}"><span>${esc(f.company.label)}</span></a></li>
        <li><a href="${f.wasl.href}"><span>${esc(f.wasl.label)}</span></a></li>
        <li><a href="${f.nour.href}"><span>${esc(f.nour.label)}</span></a></li>
      </ul>
    </nav>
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
