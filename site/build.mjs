/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Builds the SShield page (https://secure.sshield.workers.dev/) into
// site/dist/: index.html in English, ar/index.html in Arabic, 404.html with
// both, and site/public/ copied as it is. Node 24, no packages; the pages run
// one same-origin script, /motion.js, and read whole without it. The pictures
// of SShield in a browser are site/pictures.mjs; the numbers come from the
// live signed manifest (site/stats.mjs) and are left out when it cannot be
// verified. Run: node site/build.mjs [outDir]
//
// .github/workflows/shield-site-deploy.yml runs it, then
// `wrangler deploy --config site/wrangler.toml`.

import { readFileSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CODE, LINKS, LIVE_MANIFEST, SITE, content } from "./content.mjs";
import { esc, icon } from "./html.mjs";
import { dangerPicture, prefsPicture, stagePicture } from "./pictures.mjs";
import { fetchStats, sourceLists } from "./stats.mjs";

export { esc, icon };

const here = dirname(fileURLToPath(import.meta.url));
const SERVER = JSON.parse(readFileSync(join(here, "..", "server.json"), "utf8"));
const BRANDS = JSON.parse(readFileSync(join(here, "..", "crawler", "data", "brands.json"), "utf8")).brands.length;

const absolute = path => new URL(path, SITE).href;

// Numbers and dates in the page's language, with Latin digits in both, as
// the rest of the page writes them.
const locale = lang => (lang == "ar" ? "ar-EG-u-nu-latn" : "en-GB");
const num = (lang, n) => new Intl.NumberFormat(locale(lang)).format(n);
const day = (lang, iso) =>
  new Intl.DateTimeFormat(locale(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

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
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14171d" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/brand/sshield-icon.svg" type="image/svg+xml">
<link rel="preload" href="${t.lang == "ar" ? "/fonts/plex-arabic-600.woff2" : "/fonts/inter.woff2"}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
<script src="/motion.js" defer></script>
</head>`;
}

// The wordmark as published: ink on light grounds, white on dark ones.
function logo(cls = "brand-logo") {
  return `<picture><source srcset="/brand/sshield-logo.svg" media="(prefers-color-scheme: dark)"><img class="${cls}" src="/brand/sshield-logo-light.svg" alt="SShield" width="145" height="44"></picture>`;
}

function header(t, other) {
  const n = t.nav;
  return `<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${t.path}">${logo()}</a>
    <nav class="nav" aria-label="SShield">
      <a href="#browser">${esc(n.browser)}</a>
      <a href="#lists">${esc(n.lists)}</a>
      <a href="#crawler">${esc(n.crawler)}</a>
      <a href="#developers">${esc(n.developers)}</a>
      <a href="#use">${esc(n.use)}</a>
    </nav>
    <a class="lang" href="${other.path}" hreflang="${other.lang}" lang="${other.lang}">${icon("languages")}<span>${esc(t.switchLabel)}</span></a>
  </div>
</header>`;
}

const eyebrow = (text, tag = "p", id = "") =>
  `<${tag} class="eyebrow"${id ? ` id="${id}"` : ""}>${esc(text)}</${tag}>`;

function sectionHead(s, id, { lead = s.lead } = {}) {
  return `<div class="section-head" data-reveal>
      ${s.eyebrow ? eyebrow(s.eyebrow) : ""}
      <h2 id="${id}-title">${esc(s.title)}</h2>
      ${lead ? `<p class="lead">${esc(lead)}</p>` : ""}
    </div>`;
}

function more(href, text) {
  return `<a class="arrow-link" href="${href}"><span>${esc(text)}</span>${icon("arrow-right", "flip")}</a>`;
}

// The hero: the claim, then SShield in a browser. The picture is the first
// scene: it holds on screen while its three captions pass (styles.css,
// "Scenes").
function hero(t, lang, stats) {
  const h = t.hero;
  const b = t.browser;
  const meta = stats ? fill(h.bundle, { date: day(lang, stats.issued), n: num(lang, stats.lists) }) : h.fallback;
  const captions = b.steps
    .map((s, i) => `<li class="cap m a-cap${i + 1}"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`)
    .join("\n          ");
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-head">
    <div class="hero-main">
      ${eyebrow(h.eyebrow)}
      <h1 id="hero-title">${esc(h.title)}</h1>
    </div>
    <div class="hero-side">
      <p class="lead">${esc(h.lead)}</p>
      <div class="actions">
        <a class="btn btn-gold" href="${LINKS.repo}">${icon("code-xml")}<span>${esc(h.primary)}</span></a>
        <a class="btn btn-line" href="${LINKS.manifest}"><span>${esc(h.secondary)}</span>${icon("arrow-up-right", "flip")}</a>
      </div>
      <p class="hero-meta">${icon("shield-check")}<span>${esc(meta)}</span></p>
    </div>
  </div>
  <div class="scene scene-pin" id="browser" aria-labelledby="browser-title">
    <div class="wrap scene-grid">
      <div class="captions-col">
        ${eyebrow(b.title, "h2", "browser-title")}
        <ol class="captions">
          ${captions}
        </ol>
      </div>
      <div class="shot m a-lift">
        <div class="pic-frame">
          ${stagePicture(t)}
        </div>
      </div>
    </div>
  </div>
</section>`;
}

// What the current bundle holds, from the verified manifest.
function figures(t, lang, stats) {
  if (!stats) return "";
  const s = t.stats;
  const items = [
    [stats.blockRules, s.blockRules],
    [stats.dangerous, s.dangerous],
    [stats.lists, s.lists],
    [SERVER.checkHours, s.hours],
  ];
  return `<section class="section figures-section" aria-labelledby="stats-title">
  <div class="wrap">
    ${sectionHead(s, "stats", { lead: "" })}
    <dl class="figures">
      ${items
        .map(([n, label]) => `<div class="figure" data-reveal><dt>${esc(label)}</dt><dd>${num(lang, n)}</dd></div>`)
        .join("\n      ")}
    </dl>
    <p class="note figures-note">${esc(fill(s.note, { date: day(lang, stats.issued) }))}</p>
    ${more(LIVE_MANIFEST, s.link)}
  </div>
</section>`;
}

function scene(t, key, picture, flip = false) {
  const s = t[key];
  return `<section class="section" id="${key}" aria-labelledby="${key}-title">
  <div class="wrap split${flip ? " split-flip" : ""} scene scene-inline">
    <div class="scene-words" data-reveal>
      ${eyebrow(s.eyebrow)}
      <h2 id="${key}-title">${esc(s.title)}</h2>
      <p class="lead">${esc(s.text)}</p>
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
    </div>
    <div class="shot">
      <div class="pic-frame">
        ${picture}
      </div>
    </div>
  </div>
</section>`;
}

// Licence names as sources.json writes them, up to the first note in brackets.
const licenceName = text => text.split(" (")[0];

function lists(t, lang, stats) {
  const l = t.lists;
  const c = l.columns;
  const rows = sourceLists().filter(list => (stats ? list.id in stats.rules : list.id != "crawler-dangerous"));
  const rulesHead = stats ? `<th scope="col" class="num">${esc(c.rules)}</th>` : "";
  const body = rows
    .map(list => {
      const level = list.category == "annoyances" ? l.levels.strict : l.levels.standard;
      const licence = `<bdi dir="ltr" lang="en">${esc(licenceName(list.licence))}</bdi>`;
      return `<tr>
          <th scope="row"><bdi dir="ltr" lang="en" class="l-name">${esc(list.title)}</bdi><span class="l-sub">${licence}</span></th>
          <td>${esc(l.kinds[list.category])}</td>
          <td class="l-level">${esc(level)}</td>
          ${stats ? `<td class="num">${num(lang, stats.rules[list.id])}</td>` : ""}
          <td class="l-lic">${licence}</td>
        </tr>`;
    })
    .join("\n        ");
  return `<section class="section" id="lists" aria-labelledby="lists-title">
  <div class="wrap">
    ${sectionHead(l, "lists")}
    <div class="table-wrap" data-reveal>
      <table class="lists">
        <caption class="vh">${esc(l.caption)}</caption>
        <thead><tr><th scope="col">${esc(c.list)}</th><th scope="col">${esc(c.kind)}</th><th scope="col" class="l-level">${esc(c.level)}</th>${rulesHead}<th scope="col" class="l-lic">${esc(c.licence)}</th></tr></thead>
        <tbody>
        ${body}
        </tbody>
      </table>
    </div>
    <p class="note">${esc(l.note)}</p>
    ${more(LINKS.sources, l.link)}
  </div>
</section>`;
}

function crawler(t, lang, stats) {
  const k = t.crawler;
  const found = stats?.rules["crawler-dangerous"];
  const status = !stats ? "" : found ? fill(k.inBundle, { n: num(lang, found) }) : k.notYet;
  return `<section class="section" id="crawler" aria-labelledby="crawler-title">
  <div class="wrap split split-top">
    <div>
      ${sectionHead(k, "crawler")}
      ${status ? `<p class="status-line" data-reveal>${esc(status)}</p>` : ""}
      ${more(LINKS.detection, k.link)}
    </div>
    <ol class="crawl">
      ${k.steps
        .map(
          (s, i) => `<li class="crawl-step" data-reveal>
        <span class="step-n">${String(i + 1).padStart(2, "0")}</span>
        <h3>${esc(s.title)}</h3>
        <p>${esc(fill(s.text, { brands: num(lang, BRANDS) }))}</p>
      </li>`
        )
        .join("\n      ")}
    </ol>
  </div>
</section>`;
}

function body(t) {
  const d = t.developers;
  const u = t.use;
  const n = t.next;
  const p = t.privacy;
  const badgeHtml = `<a href="${SITE}"><img src="${absolute(u.file)}" alt="${u.alt}" width="${u.width}" height="${u.height}"></a>`;
  return `<section class="section statement" aria-labelledby="privacy-title">
  <div class="wrap split split-top">
    <div data-reveal>
      ${eyebrow(p.eyebrow)}
      <h2 id="privacy-title">${esc(p.title)}</h2>
    </div>
    <div data-reveal>
      <p class="lead">${esc(p.text)}</p>
      <p class="note">${esc(p.note)}</p>
    </div>
  </div>
</section>

<section class="section" id="how" aria-labelledby="how-title">
  <div class="wrap">
    ${sectionHead(t.how, "how")}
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
    ${more(LINKS.workflows, t.how.link)}
  </div>
</section>

<section class="section band-ink" id="developers" aria-labelledby="developers-title">
  <div class="wrap split split-top">
    <div>
      ${sectionHead(d, "developers")}
      <p class="checks-title">${esc(d.checksTitle)}</p>
      <ul class="checks" data-reveal>
        ${d.checks.map(c => `<li>${esc(c)}</li>`).join("\n        ")}
      </ul>
      ${more(LINKS.rules, d.link)}
    </div>
    <figure class="code" data-reveal>
      <figcaption>${esc(d.codeLabel)}</figcaption>
      <pre dir="ltr" lang="en" tabindex="0"><code>${esc(CODE)}</code></pre>
    </figure>
  </div>
</section>

<section class="section" id="use" aria-labelledby="use-title">
  <div class="wrap split split-top">
    <div>
      ${sectionHead(u, "use")}
      <p class="note">${esc(u.contract)}</p>
      <ul class="links" data-reveal>
        <li>${more(LINKS.trademark, u.badgeRules)}</li>
        <li>${more(LINKS.licence, u.code)}</li>
        <li>${more(LINKS.commercial, u.draft)}</li>
      </ul>
    </div>
    <div class="badge-demo" data-reveal>
      <img src="${u.file}" alt="${esc(u.alt)}" width="${u.width}" height="${u.height}">
      <pre dir="ltr" lang="en" tabindex="0"><code>${esc(badgeHtml)}</code></pre>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="next-title">
  <div class="wrap">
    ${sectionHead(n, "next", { lead: "" })}
    <dl class="rows">
      ${n.items.map(i => `<div class="row" data-reveal><dt>${esc(i.title)}</dt><dd>${esc(i.text)}</dd></div>`).join("\n      ")}
    </dl>
    ${more(LINKS.roadmap, n.link)}
  </div>
</section>`;
}

function footer(t) {
  const f = t.footer;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-about">
      <a class="brand" href="${t.path}">${logo()}</a>
      <p>${esc(f.made)
        .split("{company}")
        .join(`<a href="${f.company.href}">${esc(f.company.label)}</a>`)}</p>
    </div>
    <nav aria-labelledby="project-title">
      <p class="foot-title" id="project-title">${esc(f.project)}</p>
      <ul class="foot-links">
        <li><a href="${LINKS.repo}">${esc(f.code)}</a></li>
        <li><a href="${LINKS.security}">${esc(f.security)}</a></li>
        <li><a href="${LINKS.trademark}">${esc(f.trademark)}</a></li>
        <li><a href="${LINKS.commercial}">${esc(f.commercial)}</a></li>
        <li><a href="${LINKS.email}">${esc(f.contact)}</a></li>
      </ul>
    </nav>
    <nav aria-labelledby="family-title">
      <p class="foot-title" id="family-title">${esc(f.family)}</p>
      <ul class="foot-links">
        <li><a href="${f.company.href}">${esc(f.company.label)}</a></li>
        <li><a href="${f.wasl.href}">${esc(f.wasl.label)}</a></li>
        <li><a href="${f.nour.href}">${esc(f.nour.label)}</a></li>
      </ul>
    </nav>
  </div>
  <div class="wrap foot-end"><p>${esc(f.copyright)}</p></div>
</footer>`;
}

export function page(lang, stats = null) {
  const t = content[lang];
  const other = content[lang == "en" ? "ar" : "en"];
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other)}
<body>
${header(t, other)}
<main id="main" tabindex="-1">
${hero(t, lang, stats)}
${figures(t, lang, stats)}
${scene(t, "danger", dangerPicture(t))}
${scene(t, "settings", prefsPicture(t, lang), true)}
${lists(t, lang, stats)}
${crawler(t, lang, stats)}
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
  <a class="brand" href="/">${logo()}</a>
  ${block(content.ar)}
  ${block(content.en)}
</main>
</body>
</html>
`;
}

// stats: the figures from site/stats.mjs, or null to leave them out (the
// tests build without the network).
export async function build(out = join(here, "dist"), { stats = null } = {}) {
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "ar"), { recursive: true });
  await cp(join(here, "public"), out, { recursive: true });
  // The logos come from the repository's brand/ folder, the one copy of them.
  await mkdir(join(out, "brand"), { recursive: true });
  for (const file of ["sshield-icon.svg", "sshield-logo.svg", "sshield-logo-light.svg"]) {
    await cp(join(here, "..", "brand", file), join(out, "brand", file));
  }
  await writeFile(join(out, "index.html"), page("en", stats));
  await writeFile(join(out, "ar", "index.html"), page("ar", stats));
  await writeFile(join(out, "404.html"), notFound());
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const stats = await fetchStats(LIVE_MANIFEST);
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined, { stats });
  console.log(`site/build.mjs: wrote ${out}${stats ? `, bundle of ${stats.issued}` : ", without numbers"}`);
}
