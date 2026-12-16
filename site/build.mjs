/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Builds the SShield page (server.json's site, or canonical.site once set) into
// site/dist/: index.html in English, ar/index.html in Arabic, the waitlist
// for the planned paid terms at waitlist/ and ar/waitlist/ with its answers
// (thanks, check, busy, confirmed, leaving, left, gone; site/worker/waitlist.mjs
// sends the reader to them or serves them), 404.html with both, a web app
// manifest per language, sitemap.xml with each page's lastmod, robots.txt and
// the IndexNow key file (every absolute address on server.json's canonical.site,
// never workers.dev: indexedOrigin), and site/public/ copied as it is. The link preview
// cards and icons in site/public/ are drawn by site/scripts/og.mjs. Node 24, no packages; the pages run one
// same-origin script, /motion.js (which also fills and shows the main page's
// panel from Wasl), and read whole without it. The pictures
// of SShield in a browser are site/pictures.mjs; the numbers come from the
// live signed manifest (site/stats.mjs) and are left out when it cannot be
// verified. Run: node site/build.mjs [outDir]
//
// .github/workflows/shield-site-deploy.yml runs it, then
// `wrangler deploy --config site/wrangler.toml`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CARD, ICON_FILES, INK, card } from "./cards.mjs";
import {
  COMPANY,
  COMPANY_LOGO,
  COMPANY_ORG_ID,
  GITHUB_ORG,
  INDEXNOW_KEY,
  OPERATOR,
  PANEL_LINK_HOSTS,
  SECURITY_CONTACT,
  SETTINGS,
  WASL_PANELS,
  canonicalOrigin,
} from "../lib/hosts.mjs";
import { EMAIL, LINKS, LIVE_MANIFEST, content } from "./content.mjs";
import { back, day, esc, icon, more, num } from "./html.mjs";
import { dangerPicture, prefsPicture } from "./pictures.mjs";
import { fetchStats, sourceLists } from "./stats.mjs";
import { waitlistForm } from "./waitlist-form.mjs";
import { FEATURES, TOKEN_SLOT } from "./worker/waitlist.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const SERVER = JSON.parse(readFileSync(join(here, "..", "server.json"), "utf8"));

// Every address a search engine reads (canonical, og:url, hreflang, JSON-LD,
// the sitemap, robots.txt, security.txt, IndexNow) is on the page's canonical
// host on Saqr Tech's domain, which the forwarder answers. The workers.dev host
// serves the same files, so an address there would split the page in two in
// search: the build refuses a canonical.site that is empty or on workers.dev.
export function indexedOrigin(settings = SETTINGS) {
  const origin = canonicalOrigin("site", settings);
  if (!origin || isWorkersDev(origin)) {
    throw new Error(`site: server.json canonical.site must be the page's address on Saqr Tech's domain, not "${origin}"`);
  }
  return origin;
}

/** Whether an address is on workers.dev, which no indexed address may name. */
export const isWorkersDev = address => /(^|\.)workers\.dev$/i.test(new URL(address).hostname);

const ORIGIN = indexedOrigin();
const absolute = path => new URL(path, ORIGIN).href;

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

// Open Graph's locale for each language, and the other as its alternate.
const OG_LOCALE = { en: "en_US", ar: "ar_AR" };

// The site icons and the language's web app manifest, on every page.
function icons(t) {
  const i = ICON_FILES;
  return `<link rel="icon" href="/brand/sshield-icon.svg" type="image/svg+xml">
<link rel="icon" href="${i.favicon48.file}" sizes="48x48" type="image/png">
<link rel="icon" href="${i.favicon32.file}" sizes="32x32" type="image/png">
<link rel="icon" href="${i.icon192.file}" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${i.apple.file}">
<link rel="manifest" href="${manifestPath(t)}">`;
}

const manifestPath = t => `${t.path}manifest.webmanifest`;

// Structured data, one <script type="application/ld+json"> a page; "<" is
// escaped so no string can close the element.
function jsonLd(graph) {
  if (!graph.length) return "";
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
  return `\n<script type="application/ld+json">${json}</script>`;
}

const ORG_ID = COMPANY_ORG_ID;

// Saqr Tech as the one node every Saqr Tech site writes: the company site's
// @id, url and logo (SaqrCorp/saqrcorp.github.io src/lib/seo.ts siteNodes), so
// search engines read one company behind all of them. sameAs is the GitHub
// organisation only: Saqr Tech has no social accounts (owner, 2026-12-15).
function organization() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: OPERATOR.en,
    alternateName: OPERATOR.ar,
    url: COMPANY,
    logo: { "@type": "ImageObject", url: COMPANY_LOGO.url, width: COMPANY_LOGO.width, height: COMPANY_LOGO.height },
    email: EMAIL,
    sameAs: [GITHUB_ORG],
  };
}

function website(t) {
  return {
    "@type": "WebSite",
    "@id": `${absolute(t.path)}#website`,
    name: "SShield",
    url: absolute(t.path),
    description: t.meta.description,
    inLanguage: t.lang,
    publisher: { "@id": ORG_ID },
  };
}

// SShield as software: it runs in a browser on the device (docs/SHIELD.md),
// built into Sadim, whose download page offers Windows and Linux builds. No
// Offer node: a price of 0 is how search results come to call a product free,
// and no Saqr Tech page says that (owner, 2026-12-16; AGENTS.md, "Copy").
function software(t) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${absolute(t.path)}#software`,
    name: "SShield",
    description: t.meta.description,
    url: absolute(t.path),
    image: absolute(card(t.lang, "home").file),
    applicationCategory: "SecurityApplication",
    operatingSystem: "Windows, Linux",
    inLanguage: t.lang,
    license: LINKS.licence,
    publisher: { "@id": ORG_ID },
  };
}

// An inner page: the page, and the way back to the main page.
function innerPage(t, path, title) {
  const url = absolute(path);
  return [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      inLanguage: t.lang,
      isPartOf: { "@id": `${absolute(t.path)}#website` },
      breadcrumb: { "@id": `${url}#breadcrumb` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "SShield", item: absolute(t.path) },
        { "@type": "ListItem", position: 2, name: t.waitlist.crumb, item: url },
      ],
    },
  ];
}

// where: the page's meta and paths in both languages, its card (site/cards.mjs),
// its structured data, and whether search engines may list it (the waitlist's
// answers are not).
function head(
  t,
  other,
  where = {
    meta: t.meta,
    path: t.path,
    otherPath: other.path,
    enPath: content.en.path,
    graph: [organization(), website(t), software(t)],
  }
) {
  const { meta, path, otherPath, enPath, noindex, kind = "home", graph = [] } = where;
  const c = card(t.lang, kind);
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">${noindex ? `\n<meta name="robots" content="noindex">` : ""}
<link rel="canonical" href="${absolute(path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SShield">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${absolute(path)}">
<meta property="og:locale" content="${OG_LOCALE[t.lang]}">
<meta property="og:locale:alternate" content="${OG_LOCALE[other.lang]}">
<meta property="og:image" content="${absolute(c.file)}">
<meta property="og:image:type" content="${CARD.type}">
<meta property="og:image:width" content="${CARD.width}">
<meta property="og:image:height" content="${CARD.height}">
<meta property="og:image:alt" content="${esc(c.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${absolute(c.file)}">
<meta name="twitter:image:alt" content="${esc(c.alt)}">
<link rel="alternate" hreflang="${t.lang}" href="${absolute(path)}">
<link rel="alternate" hreflang="${other.lang}" href="${absolute(otherPath)}">
<link rel="alternate" hreflang="x-default" href="${absolute(enPath)}">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${INK}" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
${icons(t)}
${(t.lang == "ar" ? ["/fonts/plex-arabic-400.woff2", "/fonts/plex-arabic-600.woff2"] : ["/fonts/inter.woff2"])
  .map(font => `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>`)
  .join("\n")}
<link rel="stylesheet" href="/styles.css">${jsonLd(graph)}
<script src="/motion.js" defer></script>
</head>`;
}

// The wordmark as published: ink on light grounds, white on dark ones.
function logo(cls = "brand-logo") {
  return `<picture><source srcset="/brand/sshield-logo.svg" media="(prefers-color-scheme: dark)"><img class="${cls}" src="/brand/sshield-logo-light.svg" alt="SShield" width="145" height="44"></picture>`;
}

// The header's lockup: the wordmark and its maker, "by Saqr Tech", as
// Saqr Tech's other products name it. One link home, read as "SShield by Saqr
// Tech".
const lockup = t => `${logo()}<span class="endorse">${esc(t.footer.endorsement)}</span>`;

// home: the main page's path when this page is another one, so the nav's
// links lead back to its sections.
function header(t, other, { home = "", otherPath = other.path } = {}) {
  const n = t.nav;
  // In the header the brand link holds the lockup, not the bare wordmark.
  const logo = () => lockup(t);
  return `<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${t.path}">${logo()}</a>
    <nav class="nav" aria-label="${esc(n.label)}">
      <a href="${home}#browser">${esc(n.browser)}</a>
      <a href="${home}#lists">${esc(n.lists)}</a>
      <a href="${home}#privacy">${esc(n.privacy)}</a>
      <a href="${home}#use">${esc(n.use)}</a>
      <a class="nav-get" href="${t.hero.primaryHref}">${esc(n.get)}</a>
    </nav>
    <a class="lang" href="${otherPath}" hreflang="${other.lang}" lang="${other.lang}">${icon("languages")}<span>${esc(t.switchLabel)}</span></a>
  </div>
</header>`;
}

// The panel under the main page's header, written hidden and empty. The owner
// sets its words, link and on or off in Wasl's dashboard; motion.js reads
// data-panels (Wasl's /api/panels, server.json wasl), fills the slots with
// plain text, sets the link only to this page or a host data-hosts names, and
// shows the panel and its close button unless the reader closed this version
// in the last 30 days. Without script, or when Wasl does not answer or lists
// no panel for SShield, nothing shows. The waitlist's own pages have none.
function notice(t) {
  const p = t.waitlist.panel;
  return `<aside class="notice" id="waitlist-panel" aria-label="${esc(p.name)}" data-panels="${esc(WASL_PANELS)}" data-hosts="${esc(PANEL_LINK_HOSTS.join(" "))}" hidden>
  <div class="wrap notice-bar">
    <p class="notice-body"><span class="notice-text"></span> <a class="notice-link" hidden></a></p>
    <button class="notice-close" type="button" aria-label="${esc(p.close)}" hidden>${icon("x")}</button>
  </div>
</aside>`;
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

// The hero's picture: a capture of Sadim in the page's language (the build is
// named under it, site/content.mjs browser.source),
// light theme, on a made-up article at news.example served locally, with
// SShield's button and its panel open after it blocked the page's ad and
// trackers (docs/WEBSITE-RESEARCH.md, "The product as the picture"). Both
// files are WebP; a new capture keeps these sizes or changes them here.
export const CAPTURE = { width: 800, height: 454, file: lang => `/shots/sadim-sshield-${lang}.webp` };

function capture(t) {
  const b = t.browser;
  return `<figure class="capture">
          <img src="${CAPTURE.file(t.lang)}" alt="${esc(b.label)}" width="${CAPTURE.width}" height="${CAPTURE.height}" fetchpriority="high">
          <figcaption>${esc(b.source)}</figcaption>
        </figure>`;
}

// The hero: the name, one line on what it does, then at once the way to get it
// and the source, with what the button opens and where Sadim runs under them,
// and only then the line on privacy (task first, AGENTS.md: nothing to read
// between the line and the button). Then SShield in Sadim. The capture is the
// first scene: it holds on screen while its three captions pass (styles.css,
// "Scenes").
function hero(t, lang, stats) {
  const h = t.hero;
  const b = t.browser;
  const meta = stats ? fill(h.bundle, { date: day(lang, stats.issued) }) : h.fallback;
  const captions = b.steps
    .map((s, i) => `<li class="cap m a-cap${i + 1}"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`)
    .join("\n          ");
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-head">
    <div class="hero-main">
      ${eyebrow(h.eyebrow)}
      <h1 id="hero-title">${esc(h.title)}</h1>
      <p class="hero-line">${esc(h.line)}</p>
    </div>
    <div class="hero-side">
      <div class="actions">
        <a class="btn btn-gold" href="${h.primaryHref}"><span>${esc(h.primary)}</span>${icon("arrow-up-right", "flip")}</a>
        <a class="btn btn-line" href="${LINKS.repo}">${icon("code-xml")}<span>${esc(h.secondary)}</span></a>
      </div>
      <p class="hero-for">${esc(h.platforms)}</p>
      <p class="lead">${esc(h.lead)}</p>
      <p class="hero-meta">${icon("shield-check")}<span>${esc(meta)}</span></p>
    </div>
  </div>
  <div class="scene scene-pin" id="browser" role="group" aria-labelledby="browser-title">
    <div class="wrap scene-grid">
      <div class="captions-col">
        ${eyebrow(b.title, "h2", "browser-title")}
        <ol class="captions">
          ${captions}
        </ol>
      </div>
      <div class="shot m a-lift">
        ${capture(t)}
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
    ${more(LINKS.sources, l.link)}
  </div>
</section>`;
}

function body(t) {
  const u = t.use;
  const p = t.privacy;
  const badgeHtml = `<a href="${absolute("/")}"><img src="${absolute(u.file)}" alt="${u.alt}" width="${u.width}" height="${u.height}"></a>`;
  return `<section class="section statement" id="privacy" aria-labelledby="privacy-title">
  <div class="wrap split split-top">
    <div data-reveal>
      ${eyebrow(p.eyebrow)}
      <h2 id="privacy-title">${esc(p.title)}</h2>
    </div>
    <div data-reveal>
      <p class="lead">${esc(p.text)}</p>
      <p class="note">${esc(p.note)}</p>
      <p class="note">${esc(p.waitlist)}</p>
    </div>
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
        <li>${more(LINKS.commercial, u.commercial)}</li>
        <li>${more(t.waitlist.path, u.waitlist)}</li>
      </ul>
    </div>
    <div class="badge-demo" data-reveal>
      <img src="${u.file}" alt="${esc(u.alt)}" width="${u.width}" height="${u.height}">
      <pre dir="ltr" lang="en" tabindex="0"><code>${esc(badgeHtml)}</code></pre>
    </div>
  </div>
</section>`;
}

// otherPath: this page in the other language, for the last row's switch.
function footer(t, other, otherPath = other.path) {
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
        <li><a href="${t.hero.primaryHref}">${esc(t.nav.get)}</a></li>
        <li><a href="${LINKS.repo}">${esc(f.code)}</a></li>
        <li><a href="${t.waitlist.path}">${esc(t.waitlist.eyebrow)}</a></li>
        <li><a href="${LINKS.security}">${esc(f.security)}</a></li>
        <li><a href="${LINKS.trademark}">${esc(f.trademark)}</a></li>
        <li><a href="${LINKS.commercial}">${esc(f.commercial)}</a></li>
        <li><a href="${t.path}#privacy">${esc(f.privacy)}</a></li>
        <li><a href="${LINKS.email}">${esc(f.contact)}</a></li>
      </ul>
    </nav>
    <nav aria-labelledby="help-title">
      <p class="foot-title" id="help-title">${esc(f.help.title)}</p>
      <ul class="foot-links">
        <li><a href="${esc(f.help.centre.href)}">${esc(f.help.centre.label)}</a></li>
        <li><a href="${esc(f.help.community.href)}">${esc(f.help.community.label)}</a></li>
        <li><a href="${esc(f.help.feedback.href)}">${esc(f.help.feedback.label)}</a></li>
      </ul>
    </nav>
    <nav aria-labelledby="family-title">
      <p class="foot-title" id="family-title">${esc(f.family)}</p>
      <ul class="foot-links">
        <li><a href="${f.company.href}">${esc(f.company.label)}</a></li>
        <li><a href="${esc(f.wasl.href)}">${esc(f.wasl.label)}</a></li>
        <li><a href="${f.nour.href}">${esc(f.nour.label)}</a></li>
        <li><a href="${f.sadim.href}">${esc(f.sadim.label)}</a></li>
        <li><a href="${f.icons.href}">${esc(f.icons.label)}</a></li>
      </ul>
    </nav>
  </div>
  <div class="wrap foot-end">
    <div class="foot-bar">
      <p>${esc(f.copyright)}</p>
      <a class="foot-lang" href="${otherPath}" hreflang="${other.lang}" lang="${other.lang}">${icon("languages")}<span>${esc(t.switchLabel)}</span></a>
    </div>
  </div>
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
${notice(t)}
<main id="main" tabindex="-1">
${hero(t, lang, stats)}
${figures(t, lang, stats)}
${scene(t, "danger", dangerPicture(t))}
${scene(t, "settings", prefsPicture(t, lang, stats), true)}
${lists(t, lang, stats)}
${body(t)}
</main>
${footer(t, other)}
</body>
</html>
`;
}

// The waitlist for the paid terms: the features as checkboxes, the email, and
// what is sent (site/waitlist-form.mjs, which the Worker also writes when a
// post comes back wrong). A plain form post: site/worker/waitlist.mjs answers
// 303 to one of the pages statePage() writes.
function waitlist(t) {
  const w = t.waitlist;
  if (w.features.map(x => x.id).join() != FEATURES.join()) {
    throw new Error("site: the waitlist's features in content.mjs must be waitlist/features.json's, in order");
  }
  return `<section class="section wl" aria-labelledby="waitlist-title">
  <div class="wrap">
    <div class="section-head">
      ${eyebrow(w.eyebrow)}
      <h1 id="waitlist-title">${esc(w.title)}</h1>
      <p class="lead">${esc(w.lead)}</p>
    </div>
    ${waitlistForm(t)}
  </div>
</section>`;
}

const statePath = (t, state) => `${t.waitlist.path}${state}/`;

export function waitlistPage(lang) {
  const t = content[lang];
  const other = content[lang == "en" ? "ar" : "en"];
  const where = {
    meta: t.waitlist.meta,
    path: t.waitlist.path,
    otherPath: other.waitlist.path,
    enPath: content.en.waitlist.path,
    kind: "waitlist",
    graph: [organization(), website(t), ...innerPage(t, t.waitlist.path, t.waitlist.meta.title)],
  };
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other, where)}
<body>
${header(t, other, { home: t.path, otherPath: other.waitlist.path })}
<main id="main" tabindex="-1">
${waitlist(t)}
</main>
${footer(t, other, other.waitlist.path)}
</body>
</html>
`;
}

// One of the waitlist's answers: thanks, check or busy after the form;
// confirmed, leaving, left or gone after an email's link. leaving asks before
// anything is deleted: its one button posts the row's token, which the Worker
// writes into TOKEN_SLOT.
export function statePage(lang, state) {
  const t = content[lang];
  const other = content[lang == "en" ? "ar" : "en"];
  const s = t.waitlist.states;
  const where = {
    meta: { title: `${s[state].title} | SShield`, description: t.waitlist.meta.description },
    path: statePath(t, state),
    otherPath: statePath(other, state),
    enPath: statePath(content.en, state),
    kind: "waitlist",
    noindex: true,
  };
  const text = esc(s[state].text).split("{email}").join(`<a href="${LINKS.email}">${EMAIL}</a>`);
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other, where)}
<body>
${header(t, other, { home: t.path, otherPath: statePath(other, state) })}
<main id="main" tabindex="-1">
<section class="section wl-state" aria-labelledby="state-title">
  <div class="wrap">
    <div class="nf">
      ${["check", "busy", "leaving", "gone"].includes(state) ? icon("triangle-exclamation-point", "wl-state-icon is-warn") : icon("shield-check", "wl-state-icon")}
      <h1 id="state-title">${esc(s[state].title)}</h1>
      <p>${text}</p>
      ${
        state == "leaving"
          ? `<form class="wl-leave" method="post" action="/waitlist/leave?t=${TOKEN_SLOT}"><button class="btn btn-gold" type="submit"><span>${esc(s.leaving.button)}</span></button></form>\n      `
          : ""
      }${back(t.waitlist.path, s.back)}
    </div>
  </div>
</section>
</main>
${footer(t, other, statePath(other, state))}
</body>
</html>
`;
}

export const WAITLIST_STATES = ["thanks", "check", "busy", "confirmed", "leaving", "left", "gone"];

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
${icons(content.en)}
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

// The web app manifest of a language: its name, words and direction, and the
// icons from site/cards.mjs on SShield's ink.
export function manifest(lang) {
  const t = content[lang];
  const i = ICON_FILES;
  const png = ({ file, size }, purpose = "any") => ({ src: file, sizes: `${size}x${size}`, type: "image/png", purpose });
  return `${JSON.stringify(
    {
      id: t.path,
      name: "SShield",
      short_name: "SShield",
      description: t.meta.description,
      lang: t.lang,
      dir: t.dir,
      start_url: t.path,
      scope: "/",
      display: "browser",
      background_color: INK,
      theme_color: INK,
      icons: [png(i.icon192), png(i.icon512), png(i.maskable512, "maskable")],
    },
    null,
    2
  )}
`;
}

// The pages search engines may list, each with its other language; kind names
// the page's lastmod (lastmods()).
const INDEXED = [
  { kind: "home", paths: [content.en.path, content.ar.path] },
  { kind: "waitlist", paths: [content.en.waitlist.path, content.ar.waitlist.path] },
];

/** Every address in the sitemap, in its order: what IndexNow is told about. */
export const indexedUrls = () => INDEXED.flatMap(({ paths }) => paths.map(absolute));

// What the pages are made from. site/worker, site/migrations, site/scripts and
// site/wrangler.toml change no page a search engine lists.
export const PAGE_SOURCES = [
  "site",
  ":(exclude)site/worker",
  ":(exclude)site/migrations",
  ":(exclude)site/scripts",
  ":(exclude)site/wrangler.toml",
  "brand",
  "lib/hosts.mjs",
  "server.json",
  "sources.json",
  "waitlist/features.json",
];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The day (UTC) of the last commit on this branch's first-parent line that
 * changed a page source: a merge to main counts on the day it was merged. The
 * deploy checks out the whole history, so this is the change's day and not the
 * checkout's. "" when git cannot say, and the sitemap then leaves lastmod out
 * rather than guess.
 */
export function sourceDay(paths = PAGE_SOURCES, git = execFileSync) {
  try {
    const day = String(
      git("git", ["log", "-1", "--first-parent", "--date=format-local:%Y-%m-%d", "--format=%cd", "--", ...paths], {
        cwd: join(here, ".."),
        encoding: "utf8",
        env: { ...process.env, TZ: "UTC" },
        stdio: ["ignore", "pipe", "ignore"],
      })
    ).trim();
    return DAY.test(day) ? day : "";
  } catch {
    return "";
  }
}

/**
 * Each page's lastmod: the day its sources last changed, and for the main
 * pages, which state the live bundle's numbers and date, the later of that and
 * the day the bundle was issued. The same sources and bundle give the same
 * days on every build, so the daily rebuild moves a date only when the page did.
 */
export function lastmods(stats = null, source = sourceDay()) {
  const later = (...days) => days.filter(day => DAY.test(day ?? "")).sort().at(-1) ?? "";
  return { home: later(source, stats?.issued), waitlist: later(source) };
}

export function sitemap(days = {}) {
  const urls = INDEXED.flatMap(({ kind, paths: [en, ar] }) => {
    const links = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${absolute(en)}"/>`,
      `    <xhtml:link rel="alternate" hreflang="ar" href="${absolute(ar)}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${absolute(en)}"/>`,
    ].join("\n");
    const lastmod = DAY.test(days[kind] ?? "") ? `\n    <lastmod>${days[kind]}</lastmod>` : "";
    return [en, ar].map(path => `  <url>\n    <loc>${absolute(path)}</loc>${lastmod}\n${links}\n  </url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml")}\n`;

// The security contact (RFC 9116): server.json's security address, the
// same one SECURITY.md names, with SECURITY.md as the policy. Renew Expires
// before it passes.
export const SECURITY_TXT_EXPIRES = "2027-12-01T00:00:00.000Z";
export const securityTxt = () =>
  [
    `Contact: mailto:${SECURITY_CONTACT}`,
    `Expires: ${SECURITY_TXT_EXPIRES}`,
    "Preferred-Languages: en, ar",
    `Canonical: ${absolute("/.well-known/security.txt")}`,
    `Policy: ${LINKS.security}`,
    "",
  ].join("\n");

// IndexNow's key file (indexnow.org/documentation): at the host's root, named
// after the key, its body the key and nothing else, served as text/plain by
// its .txt name. It proves the deploy's ping (site/indexnow.mjs) comes from
// whoever runs the host. The key is public by design and not a secret.
if (!/^[A-Za-z0-9-]{8,128}$/.test(INDEXNOW_KEY)) throw new Error("site: server.json indexNow.key must be 8 to 128 letters, digits or dashes");
export const INDEXNOW_KEY_FILE = `/${INDEXNOW_KEY}.txt`;
export const indexNowKeyLocation = () => absolute(INDEXNOW_KEY_FILE);

/**
 * The addresses search engines take as a page's own: canonical, hreflang,
 * og:url and og:image, every address in its JSON-LD, and the sitemap's and
 * robots.txt's addresses. None may be on workers.dev (indexedOrigin).
 */
export function indexedAddresses(text) {
  const found = [];
  for (const [tag] of text.matchAll(/<link [^>]*rel="(?:canonical|alternate)"[^>]*>/g)) found.push(tag.match(/href="([^"]*)"/)[1]);
  for (const [, value] of text.matchAll(/<meta (?:property|name)="(?:og:url|og:image|twitter:image)" content="([^"]*)"/g)) found.push(value);
  for (const [, json] of text.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) {
    found.push(...(JSON.stringify(JSON.parse(json)).match(/https?:\/\/[^"\\\s]+/g) ?? []));
  }
  for (const [, value] of text.matchAll(/<loc>([^<]*)<\/loc>/g)) found.push(value);
  for (const [, value] of text.matchAll(/<xhtml:link [^>]*href="([^"]*)"/g)) found.push(value);
  for (const [, value] of text.matchAll(/^(?:Sitemap|Canonical): (\S+)$/gm)) found.push(value);
  return found.filter(Boolean);
}

function checkIndexed(file, text) {
  const wrong = indexedAddresses(text).filter(address => !URL.canParse(address) || isWorkersDev(address));
  if (wrong.length) throw new Error(`site: ${file} names ${wrong.join(", ")} where search engines read the page's address`);
  return text;
}

// stats: the figures from site/stats.mjs, or null to leave them out (the
// tests build without the network). source: the page sources' last day
// (sourceDay), read from git when left out.
export async function build(out = join(here, "dist"), { stats = null, source = sourceDay() } = {}) {
  const put = (file, text) => writeFile(join(out, file), checkIndexed(file, text));
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "ar"), { recursive: true });
  await cp(join(here, "public"), out, { recursive: true });
  // The logos come from the repository's brand/ folder, the one copy of them.
  await mkdir(join(out, "brand"), { recursive: true });
  for (const file of ["sshield-icon.svg", "sshield-logo.svg", "sshield-logo-light.svg"]) {
    await cp(join(here, "..", "brand", file), join(out, "brand", file));
  }
  await put("index.html", page("en", stats));
  await put(join("ar", "index.html"), page("ar", stats));
  for (const lang of ["en", "ar"]) {
    const dir = content[lang].waitlist.path;
    await mkdir(join(out, dir), { recursive: true });
    await put(join(dir, "index.html"), waitlistPage(lang));
    for (const state of WAITLIST_STATES) {
      await mkdir(join(out, dir, state), { recursive: true });
      await put(join(dir, state, "index.html"), statePage(lang, state));
    }
  }
  await put("404.html", notFound());
  for (const lang of ["en", "ar"]) await writeFile(join(out, manifestPath(content[lang])), manifest(lang));
  await put("sitemap.xml", sitemap(lastmods(stats, source)));
  await put("robots.txt", robots());
  await writeFile(join(out, INDEXNOW_KEY_FILE), INDEXNOW_KEY);
  await mkdir(join(out, ".well-known"), { recursive: true });
  await put(join(".well-known", "security.txt"), securityTxt());
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const stats = await fetchStats(LIVE_MANIFEST);
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined, { stats });
  console.log(`site/build.mjs: wrote ${out}${stats ? `, bundle of ${stats.issued}` : ", without numbers"}`);
}
