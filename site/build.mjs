/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Builds the SShield page (server.json's site, or canonical.site once set) into
// site/dist/: index.html in English, ar/index.html in Arabic, the page for
// products at products/ and ar/products/, the waitlist
// for the planned paid terms at waitlist/ and ar/waitlist/ with its answers
// (thanks, check, busy, confirmed, leaving, left, gone; site/worker/waitlist.mjs
// sends the reader to them or serves them), 404.html with both, a web app
// manifest per language, sitemap.xml with each page's lastmod, robots.txt,
// llms.txt and the IndexNow key file (every absolute address on server.json's canonical.site,
// never workers.dev: indexedOrigin), and site/public/ copied as it is. The link preview
// cards and icons in site/public/ are drawn by site/scripts/og.mjs. Node 24, no packages; the pages run one
// same-origin script, /page.js, which only closes an open menu, and work
// whole without it. The home page is one ink surface, parted by space and
// hairlines (owner, 2026-12-17): the hero, where the capture is docked in a
// drawn Sadim window with pins on its three parts and the notes under it, the
// measured numbers in a grid of hairlines (site/numbers.mjs) with the week's
// runs drawn as a chart, the warning and Settings, each a row, the privacy
// line in large type, and every way to get SShield as a full-width row. Each
// section, page head, answer page and the 404 has one original drawing
// (site/art.mjs), the sections' at section scale. The inner pages open on the
// same ink, with their heading, then sit on the page's own colour. Parts
// arrive once as they come into view, the hero shows SShield working once,
// and a menu opens from its button in 150 ms (styles.css, "Motion"). The
// pictures are cropped captures of SShield in Sadim (SHOTS, below).
// Run: node site/build.mjs [outDir]
//
// .github/workflows/shield-site-deploy.yml runs it, then
// `wrangler deploy --config site/wrangler.toml`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { art } from "./art.mjs";
import { scene, sceneCss } from "./scenes.mjs";
import { CARD, ICON_FILES, INK, card } from "./cards.mjs";
import {
  COMPANY,
  COMPANY_LOGO,
  COMPANY_ORG_ID,
  GITHUB_ORG,
  INDEXNOW_KEY,
  OPERATOR,
  SECURITY_CONTACT,
  SETTINGS,
  canonicalOrigin,
} from "../lib/hosts.mjs";
import { EMAIL, LANGUAGE_NAMES, LINKS, content } from "./content.mjs";
import { back, esc, icon, more, words } from "./html.mjs";
import { MEASURED, NUMBERS, formatDay, formatNumber } from "./numbers.mjs";
import { waitlistForm } from "./waitlist-form.mjs";
import { FEATURES, TOKEN_SLOT } from "./worker/waitlist.mjs";

const here = dirname(fileURLToPath(import.meta.url));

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

// The names the company and SShield are searched by (owner, 2026-12-18): the
// company is Saqr Tech, صقر تك, also Saqr Corp and SaqrCorp (its GitHub
// organisation and its domain); SShield is always written in Latin letters.
const COMPANY_NAMES = [OPERATOR.ar, "Saqr Corp", "SaqrCorp"];
export const PRODUCT_NAMES = ["SShield ad blocker", "SShield Extended"];

// Saqr Tech's own page for SShield, in each language: the one sameAs a
// product node has, so search engines read the two sites as one product.
export const companyPage = lang => new URL(`${lang}/products/sshield/`, COMPANY).href;

// Every node a Saqr Tech site writes names the company as its publisher by
// the company site's @id, with its name and address (owner, 2026-12-18).
const PUBLISHER = { "@id": ORG_ID, name: OPERATOR.en, url: COMPANY };

// Saqr Tech as the one node every Saqr Tech site writes: the company site's
// @id, url and logo (SaqrCorp/saqrcorp.github.io src/lib/seo.ts siteNodes), so
// search engines read one company behind all of them. sameAs is the GitHub
// organisation only: Saqr Tech has no social accounts (owner, 2026-12-15).
function organization() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: OPERATOR.en,
    alternateName: COMPANY_NAMES,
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
    alternateName: PRODUCT_NAMES,
    url: absolute(t.path),
    description: t.meta.description,
    inLanguage: t.lang,
    publisher: PUBLISHER,
  };
}

// SShield as software: it runs in a browser on the device (docs/SHIELD.md),
// built into Sadim, whose download page offers Windows and Linux builds. Its
// description is the page's, in the page's language; sameAs is Saqr Tech's
// page for it, the page's language first. No
// Offer node: a price of 0 is how search results come to call a product free,
// and no Saqr Tech page says that (owner, 2026-12-16; AGENTS.md, "Copy").
function software(t) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${absolute(t.path)}#software`,
    name: "SShield",
    alternateName: PRODUCT_NAMES,
    description: t.meta.description,
    url: absolute(t.path),
    image: absolute(card(t.lang, "home").file),
    applicationCategory: "SecurityApplication",
    operatingSystem: "Windows, Linux",
    inLanguage: t.lang,
    license: LINKS.licence,
    sameAs: [t.lang, t.lang == "en" ? "ar" : "en"].map(companyPage),
    publisher: PUBLISHER,
  };
}

// An inner page: the page, and the way back to the main page.
function innerPage(t, path, title, crumb) {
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
        { "@type": "ListItem", position: 2, name: crumb, item: url },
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
    scenes: true,
  }
) {
  const { meta, path, otherPath, enPath, noindex, kind = "home", graph = [], scenes = false } = where;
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
<link rel="stylesheet" href="/styles.css">${scenes ? `\n<link rel="stylesheet" href="/scenes-${t.lang}.css">` : ""}${jsonLd(graph)}
<script src="/page.js" defer></script>
</head>`;
}

// The wordmark (brand/sshield-logo.svg), drawn in the page: its word takes
// the text colour, so one drawing is white on the ink header and ink or white
// in the footer by the scheme, and the page asks for no logo file.
const LOGO = readFileSync(join(here, "..", "brand", "sshield-logo.svg"), "utf8")
  .trim()
  .replace(/\s*\n\s*/g, "")
  .replace('aria-label="SShield logo"', 'aria-label="SShield" width="145" height="44"')
  .replace('fill="#FFFFFF"', 'fill="currentColor"')
  .replace(/ d="([^"]+)"/g, (_, d) => ` d="${relative(d)}"`);

// The wordmark's outlines are straight lines between whole points, written
// absolute. The page writes each point from the one before (m and l), which
// draws the same shape in fewer bytes.
function relative(d) {
  let out = "";
  let at = [0, 0];
  let start = at;
  for (const [, cmd, pts] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (cmd == "Z") {
      out += "z";
      at = start;
      continue;
    }
    for (const pt of pts.trim().split(/\s+/).filter(Boolean)) {
      const [x, y] = pt.split(",").map(Number);
      const step = `${x - at[0]} ${y - at[1]}`.replace(/ -/g, "-");
      out += cmd == "M" ? `m${step}` : `${/^-/.test(step) ? "" : " "}${step}`;
      at = [x, y];
      if (cmd == "M") start = at;
    }
    if (cmd == "M") out += "l";
  }
  return out.replace(/l /g, "l").replace(/^m/, "M");
}

function logo(cls = "brand-logo") {
  return LOGO.replace("<svg ", `<svg class="${cls}" `);
}

// The wordmark in white, for SShield's ink: the header and the first screen
// are ink in both schemes (owner, 2026-12-17).
const inkLogo = () => logo();

// The language menu (owner, 2026-12-16): a globe and the page's language by
// name, opening on both languages, each written in its own; the page's own is
// marked. A <details>, so it opens without script; /page.js only closes it on
// an outside click, a link or Escape. In the header's end and the footer.
// paths: this page's address in each language.
function langMenu(t, paths, cls = "") {
  const items = Object.entries(LANGUAGE_NAMES)
    .map(([lang, name]) =>
      lang == t.lang
        ? `<a class="menu-item" href="${paths[lang]}" lang="${lang}" aria-current="true">${esc(name)}</a>`
        : `<a class="menu-item" href="${paths[lang]}" hreflang="${lang}" lang="${lang}">${esc(name)}</a>`
    )
    .join("");
  return `<details class="menu lang-menu${cls ? ` ${cls}` : ""}" data-menu>
      <summary class="tool" aria-label="${esc(t.language)}: ${esc(LANGUAGE_NAMES[t.lang])}">${icon("globe")}<span>${esc(LANGUAGE_NAMES[t.lang])}</span></summary>
      <div class="menu-list">${items}</div>
    </details>`;
}

// home: the main page's path when this page is another one, so the nav's
// links lead back to its sections; the last leads to the page for products.
// On a phone the sections go behind the menu button, and the way to get
// SShield stays beside it. The header is ink, with the white wordmark and no
// line beside it (owner, 2026-12-17).
function header(t, other, { home = "", otherPath = other.path, here = t.path } = {}) {
  const n = t.nav;
  const links = [
    [`${home}#lists`, n.lists],
    [`${home}#danger`, n.danger],
    [`${home}#privacy`, n.privacy],
    [t.use.path, n.use],
  ]
    .map(([href, label]) => `<a href="${href}"${href == here ? ' aria-current="page"' : ""}>${esc(label)}</a>`)
    .join("\n      ");
  return `<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="top ink">
  <div class="wrap bar">
    <a class="brand" href="${t.path}">${inkLogo()}</a>
    <nav class="nav" aria-label="${esc(n.label)}">
      ${links}
    </nav>
    <div class="tools">
    ${langMenu(t, { [t.lang]: here, [other.lang]: otherPath })}
    <a class="tool tool-get" href="${t.hero.primaryHref}">${esc(n.get)}</a>
    <details class="menu nav-menu" data-menu>
      <summary class="tool" aria-label="${esc(n.menu)}">${icon("menu")}</summary>
      <div class="menu-list">
      ${links.replaceAll("<a href=", '<a class="menu-item" href=')}
      </div>
    </details>
    </div>
  </div>
</header>`;
}

// The pictures: captures of Sadim beta 153.9.0.1b2 on Linux at twice the
// drawn size, cropped to the one part a section talks about so its words stay
// readable on a phone (owner, 2026-12-17), in the page's language and in each
// theme (the dark one under prefers-color-scheme). panel: the site panel on a
// real site, timeanddate.com's home page as served on 2026-12-17, after
// SShield blocked its 2 ads and 2 trackers, under the mark it opens from (the
// rest of the toolbar strip is painted over in the toolbar's colour, so no
// cut-off address shows), cut off above Firefox's Tracking protection row,
// which is not SShield's (owner, 2026-12-17); warning: Sadim's dangerous-site page for
// a host on the phishing list, without the address bar; settings: SShield's
// section in Settings. The warning looks the same in both themes, so it has
// one file a size. Each was taken on a 2x display (Xvfb, Sadim's
// devPixelsPerPx 2) with the live signed bundle and cropped with Pillow to
// WebP; the warning's host is a listed one, mapped to this machine, and is
// cropped out. width and height are the drawn size per language; the files are that and
// twice that. The panel is drawn larger than half its capture, so its fine
// file is the capture itself (hidpi), and its 1x is cut down from it (Pillow,
// Lanczos) and encoded with ffmpeg's libwebp (picture preset, quality 50). The
// light Settings files are lossless WebP whose near-identical colours (no two
// channels more than 5 apart) were merged by Pillow's quantizer, to keep the
// home pages inside their budget with the section drawings. A new
// capture keeps these sizes or changes them here.
export const SHOTS = {
  panel: { en: [480, 375], ar: [480, 382], hidpi: 804 },
  warning: { en: [390, 265], ar: [390, 265], themes: ["light"] },
  settings: { en: [455, 312], ar: [455, 382] },
};

const SHOT_FILE = { panel: "shield", warning: "warn", settings: "prefs" };

/** A picture's file: its name, language, theme and pixel width. */
export const shotFile = (name, lang, theme, width) => `/shots/${SHOT_FILE[name]}-${lang}-${theme}-${width}.webp`;

const themes = name => SHOTS[name].themes ?? ["light", "dark"];

/** The width of a picture's fine file, for screens of twice the density. */
const fine = name => SHOTS[name].hidpi ?? SHOTS[name].en[0] * 2;

/** Every file a picture has: each of its themes at 1x and 2x. */
export const shotFiles = (name, lang) => {
  const [w] = SHOTS[name][lang];
  return themes(name).flatMap(theme => [shotFile(name, lang, theme, w), shotFile(name, lang, theme, fine(name))]);
};

function shot(name, lang, alt, { priority = false } = {}) {
  const [w, h] = SHOTS[name][lang];
  const set = theme => `${shotFile(name, lang, theme, w)} 1x, ${shotFile(name, lang, theme, fine(name))} 2x`;
  const dark = themes(name).includes("dark")
    ? `\n          <source media="(prefers-color-scheme: dark)" srcset="${set("dark")}" width="${w}" height="${h}">`
    : "";
  return `<picture class="shot shot-${name}">${dark}
          <img src="${shotFile(name, lang, "light", w)}" srcset="${set("light")}" alt="${esc(alt)}" width="${w}" height="${h}"${priority ? ' fetchpriority="high"' : ' loading="lazy"'}>
        </picture>`;
}

// The hero (owner, 2026-12-16): the one outcome headline, standing alone with
// no small label over it (the header's logo names SShield), one line on what
// SShield is, then at once the gold button, with no line under it (task first,
// AGENTS.md: nothing to read between the line and the button; its arrow says
// it leaves the page for Sadim's download page). Beside them, on SShield's ink
// (owner, 2026-12-17), SShield at work: the real panel, large, docked in a
// drawn Sadim window where it opens, its own toolbar strip and count joining
// the window's toolbar, over the page it covers (2026-12-18); three pins on
// the window and three notes under it say what each part is (the page, the
// count on the mark, the panel). The pins and notes count in CSS, so the
// first screen holds no digits. No version, date or count here. The text and
// the button never wait for motion (task first), and the capture and the
// drawn window show at once. Around them SShield does its job once, beat by
// beat (styles.css, "Motion"): the page's two ad slots are struck, its two
// trackers arrive and are struck, matching the counts in the panel, and each
// pin arrives with its note; it rests by 3.9 s and plays again only when the
// hero comes back into view.
function hero(t) {
  const h = t.hero;
  return `<section class="hero ink" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <h1 id="hero-title">${esc(h.title)}</h1>
      <p class="hero-line">${esc(h.line)}</p>
      <a class="btn btn-gold" href="${h.primaryHref}"><span>${esc(h.primary)}</span>${icon("arrow-up-right", "flip go-up")}</a>
    </div>
    <div class="hero-shot">
      <div class="stage">
        ${art("window", "stage-back")}
        <div class="stage-shot">
          ${shot("panel", t.lang, t.browser.label, { priority: true })}
        </div>
        ${[3, 9, 11].map((n, i) => `<span class="pin pin-${i + 1} s${n}" aria-hidden="true"></span>`).join("")}
      </div>
      <ol class="notes">
        ${t.browser.steps.map((step, i) => `<li class="s${[4, 10, 12][i]}">${esc(step)}</li>`).join("\n        ")}
      </ol>
    </div>
  </div>
</section>`;
}

// Arabic copy writes Arabic-Indic digits (owner, 2026-12-15).
const numeral = (n, lang) => formatNumber(n, lang).padStart(2, formatNumber(0, lang));

// A section's opening: its heading and words, and beside them, at section
// scale, the scene that shows the section's idea by itself (site/scenes.mjs).
// The heading, then the words, arrive as it comes into view, and the scene
// plays once when it is nearly all in view (page.js).
const sectionHead = (id, title, lead, picture) => `<div class="section-head has-art">
      <h2 id="${id}" data-reveal="1">${esc(title)}</h2>
      ${lead ? `<p class="lead" data-reveal="2">${esc(lead)}</p>` : ""}
      ${picture}
    </div>`;

// A scene in the page's language, with what a screen reader reads for it.
const sceneOf = (t, name, cls) => scene(name, t.lang, { title: t.scenes[name], pause: t.scenes.pause, play: t.scenes.play, again: t.scenes.again }, cls);

// The week's publishing runs (site/numbers.json), drawn in the week's cell
// (2026-12-18): each run a bar at its time in the week, the rules it added
// above the line and the rules it removed below it, on one scale, over a
// hairline at each midnight. It says nothing the label does not, and turns
// with the page in Arabic (styles.css, .chart).
function weekChart(t) {
  const { from, to, runs } = MEASURED.week;
  const [width, height, bar] = [280, 64, 5];
  const start = Date.parse(from);
  const span = Date.parse(to) - start;
  const most = key => Math.max(...runs.map(run => run[key]));
  const scale = (height - 2) / (most("added") + most("removed"));
  const base = 1 + most("added") * scale;
  const x = time => +(((time - start) / span) * (width - bar)).toFixed(1);
  // A run of a handful of rules still shows as a sliver; a side with no rules
  // draws no bar.
  const tall = n => Math.max(1, n * scale);
  const days = [];
  for (let day = Math.ceil(start / 86_400_000) * 86_400_000; day < start + span; day += 86_400_000) days.push(`M${+(x(day) + bar / 2).toFixed(1)} 0V${height}`);
  const bars = runs
    .map(run => {
      const at = x(Date.parse(run.at));
      const up = run.added > 0 ? `<rect class="up" x="${at}" y="${+(base - tall(run.added)).toFixed(1)}" width="${bar}" height="${+tall(run.added).toFixed(1)}"/>` : "";
      const down = run.removed > 0 ? `<rect class="down" x="${at}" y="${+base.toFixed(1)}" width="${bar}" height="${+tall(run.removed).toFixed(1)}"/>` : "";
      return up + down;
    })
    .join("");
  const label = fill(t.lists.chart, { runs: formatNumber(runs.length, t.lang), added: formatNumber(most("added"), t.lang), removed: formatNumber(most("removed"), t.lang) });
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}" focusable="false"><path class="day" d="${days.join("")}"/><path class="base" d="M0 ${+base.toFixed(1)}H${width}"/>${bars}</svg>`;
}

// The measured numbers (site/numbers.mjs), one a cell in a grid of
// hairlines: the number in large type, what it counts, the week's runs drawn
// under this week's number, and where and when it was counted, as a link (a
// week counted across a publishing cutover links each earlier publisher's
// runs too). A number of zero is left out there.
function figures(t) {
  const l = t.lists;
  const day = iso => formatDay(iso, t.lang);
  const from = new Date(MEASURED.week.from);
  const to = new Date(MEASURED.week.to);
  const sameMonth = from.getUTCMonth() == to.getUTCMonth() && from.getUTCFullYear() == to.getUTCFullYear();
  const start = sameMonth ? formatNumber(from.getUTCDate(), t.lang) : day(MEASURED.week.from);
  const source = n => (n.id == "week" ? fill(MEASURED.week.first ? l.sources.weekFirst : l.sources.week, { from: start, to: day(n.at) }) : fill(l.sources.manifest, { date: day(n.at) }));
  const cells = NUMBERS.map(
    (n, i) => `<li class="figure" data-reveal="${i + 1}">
        <p class="figure-n"><data value="${n.value}">${formatNumber(n.value, t.lang)}</data></p>
        <p class="figure-text">${esc(l.items[n.id])}</p>${n.id == "week" ? `\n        ${weekChart(t)}` : ""}
        ${n.source ? `<a class="figure-source" href="${esc(n.source)}">${esc(source(n))}</a>` : `<span class="figure-source">${esc(source(n))}</span>`}
      </li>`
  ).join("\n      ");
  return `<section class="section" id="lists" aria-labelledby="lists-title">
  <div class="wrap">
    ${sectionHead("lists-title", l.title, l.lead, sceneOf(t, "lists", "sec-sn"))}
    <ul class="figures">
      ${cells}
    </ul>
    ${words(l.link)}
  </div>
</section>`;
}

// The warning, then Settings, each a row: its action heading and words, its
// scene under them and a capture of SShield at work beside, straight on the
// surface with a hairline between them (owner, 2026-12-17: one surface, no
// boxes). The warning's scene follows a link to the warning that stands in for
// the page, beside the real warning; Settings' scene parts one page into
// Standard and Strict, beside Settings. On a phone each comes under its words.
function pair(t) {
  const part = (key, name, picture) => `<article class="part part-${key}" id="${key}" aria-labelledby="${key}-title">
      <h2 id="${key}-title" data-reveal="1">${esc(t[key].title)}</h2>
      <p class="lead" data-reveal="2">${esc(t[key].text)}</p>
      ${sceneOf(t, name, "part-sn")}
      <div class="part-shot" data-reveal="3">
        ${picture}
      </div>
    </article>`;
  return `<div class="section">
  <div class="wrap pair">
    ${part("danger", "warning", shot("warning", t.lang, t.danger.label))}
    ${part("settings", "levels", shot("settings", t.lang, t.settings.label))}
  </div>
</div>`;
}

// The privacy line in large type across the page, and its words under it.
function privacy(t) {
  const p = t.privacy;
  return `<section class="section privacy" id="privacy" aria-labelledby="privacy-title">
  <div class="wrap">
    <div class="privacy-head">
      <h2 id="privacy-title" data-reveal="1">${esc(p.title)}</h2>
      ${art("device", "privacy-art")}
    </div>
    <div class="privacy-words">
      <p class="lead" data-reveal="1">${esc(p.text)}</p>
      <p class="note" data-reveal="2">${esc(p.note)}</p>
    </div>
  </div>
</section>`;
}

// Text with the licence's name kept whole and left to right, so it neither
// breaks at its hyphen nor turns around in Arabic.
const withLicence = text => esc(text).replace("MPL-2.0", '<span class="nobr" dir="ltr">MPL-2.0</span>');

// Every way to get SShield, as full-width rows of large type, each equal:
// its name, one line at the row's end and an arrow. Sadim's download leaves
// the page, so its arrow points out; the products page is on this site.
function getRows(t) {
  const g = t.get;
  const where = {
    sadim: [t.hero.primaryHref, "arrow-up-right"],
    products: [t.use.path, "arrow-right"],
    code: [LINKS.repo, "arrow-up-right"],
  };
  const rows = g.rows
    .map((r, i) => {
      const [href, arrow] = where[r.id];
      return `<li data-reveal="${i + 2}"><a class="row" href="${href}">${art(`way-${r.id}`, "row-art")}<span class="row-name">${esc(r.name)}</span><span class="row-text">${withLicence(r.text)}</span>${icon(arrow, `flip row-arrow ${arrow == "arrow-right" ? "go" : "go-up"}`)}</a></li>`;
    })
    .join("\n      ");
  return `<section class="section get" id="get" aria-labelledby="get-title">
  <div class="wrap">
    <h2 id="get-title" data-reveal="1">${esc(g.title)}</h2>
    <ul class="rows">
      ${rows}
    </ul>
  </div>
</section>`;
}

// An inner page's opening, on SShield's ink with the header: its one H1 and
// its lead, nothing above the heading.
function pageHead(id, title, lead, drawing) {
  return `<section class="page-head ink" aria-labelledby="${id}">
  <div class="wrap page-head-grid">
    <div>
      <h1 id="${id}" class="${id}">${esc(title)}</h1>
      ${lead ? `<p class="lead">${esc(lead)}</p>` : ""}
    </div>
    ${art(drawing, "head-art")}
  </div>
</section>`;
}

// The page for products: three ways to use SShield's lists, numbered as the
// home page's steps are: the code, the badge with its HTML, and the contract
// with the waitlist for the paid terms as a plain link.
function use(t) {
  const u = t.use;
  const badgeHtml = `<a href="${absolute("/")}"><img src="${absolute(u.file)}" alt="${u.alt}" width="${u.width}" height="${u.height}"></a>`;
  const step = (i, key, body) => `<li class="step" data-reveal="${i}">
        <span class="step-n" aria-hidden="true">${numeral(i, t.lang)}</span>
        <h2>${esc(u.steps[key].title)}</h2>
        <p>${withLicence(u.steps[key].text)}</p>
        ${body}
      </li>`;
  return `${pageHead("use-title", u.title, u.lead, "stage")}
<section class="section use">
  <div class="wrap">
    <ol class="steps">
      ${step(1, "code", `<ul class="links"><li>${more(LINKS.licence, u.code)}</li></ul>`)}
      ${step(
        2,
        "badge",
        `<div class="badge-demo">
          <img src="${u.file}" alt="${esc(u.alt)}" width="${u.width}" height="${u.height}">
          <details class="snippet">
            <summary>${esc(u.snippet)}</summary>
            <pre dir="ltr" lang="en" tabindex="0"><code>${esc(badgeHtml)}</code></pre>
          </details>
        </div>
        <ul class="links"><li>${more(LINKS.trademark, u.badgeRules)}</li></ul>`
      )}
      ${step(3, "contract", `<ul class="links"><li>${more(LINKS.commercial, u.commercial)}</li><li>${more(t.waitlist.path, u.waitlist)}</li></ul>`)}
      ${step(4, "surfaces", `<p class="step-note">${esc(u.steps.surfaces.note)}</p><ul class="links"><li>${more(LINKS.profiles, u.profiles)}</li></ul>`)}
    </ol>
  </div>
</section>`;
}

export function productsPage(lang) {
  const t = content[lang];
  const other = content[lang == "en" ? "ar" : "en"];
  const where = {
    meta: t.use.meta,
    path: t.use.path,
    otherPath: other.use.path,
    enPath: content.en.use.path,
    graph: [organization(), website(t), ...innerPage(t, t.use.path, t.use.meta.title, t.use.crumb)],
  };
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other, where)}
<body>
${header(t, other, { home: t.path, otherPath: other.use.path, here: t.use.path })}
<main id="main" tabindex="-1">
${use(t)}
</main>
${footer(t, other, other.use.path, t.use.path)}
</body>
</html>
`;
}

// A short footer (owner, 2026-12-16: under 0.6 of a phone screen): the
// wordmark, SShield's links, help, the other Saqr Tech products (the one place
// they appear), then the copyright and the language menu. No sentence about
// who makes SShield: the company's name is in the title and the copyright
// (owner, 2026-12-17).
// otherPath: this page in the other language.
function footer(t, other, otherPath = other.path, here = t.path) {
  const f = t.footer;
  const list = items => `<ul class="foot-links">${items.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join("")}</ul>`;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-about">
      <a class="brand" href="${t.path}">${logo()}</a>
    </div>
    <nav aria-labelledby="project-title">
      <p class="foot-title" id="project-title">${esc(f.project)}</p>
      ${list([
        [t.hero.primaryHref, t.nav.get],
        [`${t.path}#privacy`, f.privacy],
        [LINKS.security, f.security],
        [LINKS.email, f.contact],
      ])}
    </nav>
    <nav aria-labelledby="help-title">
      <p class="foot-title" id="help-title">${esc(f.help.title)}</p>
      ${list([
        [f.help.centre.href, f.help.centre.label],
        [f.help.community.href, f.help.community.label],
        [f.help.feedback.href, f.help.feedback.label],
      ])}
    </nav>
    <nav aria-labelledby="family-title">
      <p class="foot-title" id="family-title">${esc(f.family)}</p>
      ${list([
        [f.company.href, f.company.label],
        [f.sadim.href, f.sadim.label],
        [f.wasl.href, f.wasl.label],
        [f.nour.href, f.nour.label],
        [f.icons.href, f.icons.label],
      ])}
    </nav>
  </div>
  <div class="wrap foot-bar">
    <p>${esc(f.copyright)}</p>
    ${langMenu(t, { [t.lang]: here, [other.lang]: otherPath }, "foot-lang")}
  </div>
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
<main id="main" tabindex="-1" class="ink">
${hero(t)}
${figures(t)}
${pair(t)}
${privacy(t)}
${getRows(t)}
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
  return `${pageHead("waitlist-title", w.title, w.lead, "waitlist")}
<section class="section wl" aria-labelledby="join-title">
  <div class="wrap">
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
    graph: [organization(), website(t), ...innerPage(t, t.waitlist.path, t.waitlist.meta.title, t.waitlist.crumb)],
  };
  return `<!doctype html>
<html lang="${t.lang}" dir="${t.dir}">
${head(t, other, where)}
<body>
${header(t, other, { home: t.path, otherPath: other.waitlist.path, here: t.waitlist.path })}
<main id="main" tabindex="-1">
${waitlist(t)}
</main>
${footer(t, other, other.waitlist.path, t.waitlist.path)}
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
${header(t, other, { home: t.path, otherPath: statePath(other, state), here: statePath(t, state) })}
<main id="main" tabindex="-1">
<section class="page-head ink wl-state" aria-labelledby="state-title">
  <div class="wrap">
    <div class="state">
      ${art(STATE_ART[state], "state-art")}
      <h1 id="state-title">${esc(s[state].title)}</h1>
      <p class="lead">${text}</p>
      ${
        state == "leaving"
          ? `<form class="wl-leave" method="post" action="/waitlist/leave?t=${TOKEN_SLOT}"><button class="btn btn-gold" type="submit"><span>${esc(s.leaving.button)}</span></button></form>\n      `
          : ""
      }${back(t.waitlist.path, s.back)}
    </div>
  </div>
</section>
</main>
${footer(t, other, statePath(other, state), statePath(t, state))}
</body>
</html>
`;
}

// Each answer's drawing (site/art.mjs): the email sent, every feature ticked,
// the field to fix, a moment's wait, the email going, the link broken.
const STATE_ART = { thanks: "mail", confirmed: "done", check: "fix", busy: "wait", leaving: "leave", left: "leave", gone: "gone" };

export const WAITLIST_STATES = ["thanks", "check", "busy", "confirmed", "leaving", "left", "gone"];

export function notFound() {
  const block = t => `<section class="nf" lang="${t.lang}" dir="${t.dir}">
    <h1>${esc(t.notFound.title)}</h1>
    <p>${esc(t.notFound.text)}</p>
    <a class="btn btn-ink" href="${t.path}"><span>${esc(t.notFound.back)}</span>${icon("arrow-right", "flip go")}</a>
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
  ${art("lost", "nf-art")}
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
  { kind: "products", paths: [content.en.use.path, content.ar.use.path] },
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
 * Each page's lastmod: the day its sources last changed. The same sources give
 * the same day on every build, so the daily rebuild moves a date only when the
 * page did.
 */
export function lastmods(source = sourceDay()) {
  const day = DAY.test(source ?? "") ? source : "";
  return { home: day, products: day, waitlist: day };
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

// /llms.txt (llmstxt.org): what SShield is, in plain words, for a reader
// that is a language model: the name and the names it is searched by, the
// home page's description, what it does, its pages on this host and Saqr
// Tech's page for it, one block for each language. Every address is on the
// canonical host or the company's site.
export function llmsTxt() {
  const pages = t => [
    [t.meta.title, t.path, t.meta.description],
    [t.use.meta.title, t.use.path, t.use.meta.description],
    [t.waitlist.meta.title, t.waitlist.path, t.waitlist.meta.description],
  ];
  const block = (t, top) => {
    const l = t.llms;
    return [
      `${top} ${t.meta.title}`,
      "",
      `> ${t.meta.description}`,
      "",
      l.about,
      "",
      `${l.names}: ${PRODUCT_NAMES.join(t.lang == "ar" ? "، " : ", ")}.`,
      "",
      `## ${l.pages}`,
      "",
      ...pages(t).map(([title, path, text]) => `- [${title}](${absolute(path)}): ${text}`),
      `- [${l.company}](${companyPage(t.lang)})`,
      `- [${t.footer.company.label}](${t.footer.company.href})`,
      `- [${t.footer.code}](${LINKS.repo})`,
      `- ${t.lists.link}`,
    ].join("\n");
  };
  return `${block(content.en, "#")}\n\n${block(content.ar, "##")}\n`;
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
    `Policy: ${LINKS.securityPolicy}`,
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

// source: the page sources' last day (sourceDay), read from git when left out.
export async function build(out = join(here, "dist"), { source = sourceDay() } = {}) {
  const put = (file, text) => writeFile(join(out, file), checkIndexed(file, text));
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "ar"), { recursive: true });
  await cp(join(here, "public"), out, { recursive: true });
  // The stylesheet is sent without its notes and its line breaks: they are
  // for whoever edits it, and they weigh about a third of it.
  const styles = join(out, "styles.css");
  await writeFile(styles, (await readFile(styles, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, " ").trim() + "\n");
  // The logos come from the repository's brand/ folder, the one copy of them.
  await mkdir(join(out, "brand"), { recursive: true });
  for (const file of ["sshield-icon.svg", "sshield-logo.svg", "sshield-logo-light.svg"]) {
    await cp(join(here, "..", "brand", file), join(out, "brand", file));
  }
  // Each home page's scenes, in its language (site/scenes.mjs).
  for (const lang of ["en", "ar"]) await writeFile(join(out, `scenes-${lang}.css`), sceneCss(lang));
  await put("index.html", page("en"));
  await put(join("ar", "index.html"), page("ar"));
  for (const lang of ["en", "ar"]) {
    const dir = content[lang].use.path;
    await mkdir(join(out, dir), { recursive: true });
    await put(join(dir, "index.html"), productsPage(lang));
  }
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
  await put("sitemap.xml", sitemap(lastmods(source)));
  await put("robots.txt", robots());
  await writeFile(join(out, "llms.txt"), llmsTxt());
  await writeFile(join(out, INDEXNOW_KEY_FILE), INDEXNOW_KEY);
  await mkdir(join(out, ".well-known"), { recursive: true });
  await put(join(".well-known", "security.txt"), securityTxt());
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`site/build.mjs: wrote ${out}`);
}
