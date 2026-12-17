/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Builds the SShield page (server.json's site, or canonical.site once set) into
// site/dist/: index.html in English, ar/index.html in Arabic, the page for
// products at products/ and ar/products/, the waitlist
// for the planned paid terms at waitlist/ and ar/waitlist/ with its answers
// (thanks, check, busy, confirmed, leaving, left, gone; site/worker/waitlist.mjs
// sends the reader to them or serves them), 404.html with both, a web app
// manifest per language, sitemap.xml with each page's lastmod, robots.txt and
// the IndexNow key file (every absolute address on server.json's canonical.site,
// never workers.dev: indexedOrigin), and site/public/ copied as it is. The link preview
// cards and icons in site/public/ are drawn by site/scripts/og.mjs. Node 24, no packages; the pages run one
// same-origin script, /page.js, which only closes an open menu, and work
// whole without it. The home page is one ink surface, and one thing on it
// moves: the hero's picture grows to its full size as the page scrolls, in CSS
// only (styles.css, the end; owner, 2026-12-17). The pictures are cropped
// captures of SShield in Sadim (SHOTS, below).
// Run: node site/build.mjs [outDir]
//
// .github/workflows/shield-site-deploy.yml runs it, then
// `wrangler deploy --config site/wrangler.toml`.

import { execFileSync } from "node:child_process";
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
  SECURITY_CONTACT,
  SETTINGS,
  canonicalOrigin,
} from "../lib/hosts.mjs";
import { EMAIL, LANGUAGE_NAMES, LINKS, content } from "./content.mjs";
import { back, esc, icon, more } from "./html.mjs";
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
<script src="/page.js" defer></script>
</head>`;
}

// The wordmark as published: ink on light grounds, white on dark ones.
function logo(cls = "brand-logo") {
  return `<picture><source srcset="/brand/sshield-logo.svg" media="(prefers-color-scheme: dark)"><img class="${cls}" src="/brand/sshield-logo-light.svg" alt="SShield" width="145" height="44"></picture>`;
}

// The wordmark in white, for SShield's ink: the header and the first screen
// are ink in both schemes (owner, 2026-12-17).
const inkLogo = () => `<img class="brand-logo" src="/brand/sshield-logo.svg" alt="SShield" width="145" height="44">`;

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
    [`${home}#browser`, n.browser],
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
// twice that. A new capture keeps these sizes or changes them here.
export const SHOTS = {
  panel: { en: [402, 314], ar: [402, 320] },
  warning: { en: [390, 265], ar: [390, 265], themes: ["light"] },
  settings: { en: [455, 312], ar: [455, 382] },
};

const SHOT_FILE = { panel: "shield", warning: "warn", settings: "prefs" };

/** A picture's file: its name, language, theme and pixel width. */
export const shotFile = (name, lang, theme, width) => `/shots/${SHOT_FILE[name]}-${lang}-${theme}-${width}.webp`;

const themes = name => SHOTS[name].themes ?? ["light", "dark"];

/** Every file a picture has: each of its themes at 1x and 2x. */
export const shotFiles = (name, lang) => {
  const [w] = SHOTS[name][lang];
  return themes(name).flatMap(theme => [shotFile(name, lang, theme, w), shotFile(name, lang, theme, w * 2)]);
};

function shot(name, lang, alt, { priority = false } = {}) {
  const [w, h] = SHOTS[name][lang];
  const set = theme => `${shotFile(name, lang, theme, w)} 1x, ${shotFile(name, lang, theme, w * 2)} 2x`;
  const dark = themes(name).includes("dark")
    ? `\n          <source media="(prefers-color-scheme: dark)" srcset="${set("dark")}" width="${w}" height="${h}">`
    : "";
  return `<picture class="shot shot-${name}">${dark}
          <img src="${shotFile(name, lang, "light", w)}" srcset="${set("light")}" alt="${esc(alt)}" width="${w}" height="${h}"${priority ? ' fetchpriority="high"' : ' loading="lazy"'}>
        </picture>`;
}

// The hero (owner, 2026-12-16): the one outcome headline, standing alone with
// no small label over it (the header's logo names SShield), one line on what
// SShield is, then at once the gold button with what it opens and
// where Sadim runs under it (task first, AGENTS.md: nothing to read between
// the line and the button), and SShield's panel at work beside them, on
// SShield's ink (owner, 2026-12-17). No version, date or count here. The panel
// is the page's one moving thing: it grows from a little smaller to its full
// size over the first part of a scroll, and shows at full size where that
// cannot run (styles.css, the end).
function hero(t) {
  const h = t.hero;
  return `<section class="hero ink" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <h1 id="hero-title">${esc(h.title)}</h1>
      <p class="hero-line">${esc(h.line)}</p>
      <a class="btn btn-gold" href="${h.primaryHref}"><span>${esc(h.primary)}</span>${icon("arrow-up-right", "flip")}</a>
      <p class="hero-for">${esc(h.platforms)}</p>
    </div>
    <div class="hero-shot">
      ${shot("panel", t.lang, t.browser.label, { priority: true })}
    </div>
  </div>
</section>`;
}

// What the hero's picture shows, as three steps a person takes.
function steps(t) {
  const b = t.browser;
  const items = b.steps.map(s => `<li class="step"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("\n      ");
  return `<section class="section" id="browser" aria-labelledby="browser-title">
  <div class="wrap">
    <h2 id="browser-title">${esc(b.title)}</h2>
    <ol class="steps">
      ${items}
    </ol>
  </div>
</section>`;
}

// One part of the page: an action heading and its words beside a picture of
// SShield at work, on the same ink as the rest, with a hairline above and no
// box round the picture (owner, 2026-12-17: one surface).
function band(t, key, picture, { after = "" } = {}) {
  const s = t[key];
  return `<section class="section band" id="${key}" aria-labelledby="${key}-title">
  <div class="wrap band-grid">
    <div class="band-words">
      <h2 id="${key}-title">${esc(s.title)}</h2>
      <p class="lead">${esc(s.text)}</p>
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}${after}
    </div>
    <div class="band-shot">
        ${picture}
    </div>
  </div>
</section>`;
}

function privacy(t) {
  const p = t.privacy;
  return `<section class="section" id="privacy" aria-labelledby="privacy-title">
  <div class="wrap narrow">
    <h2 id="privacy-title">${esc(p.title)}</h2>
    <p class="lead">${esc(p.text)}</p>
    <p class="note">${esc(p.note)}</p>
  </div>
</section>`;
}

// For products: one line on the main page (owner, 2026-12-17), leading to
// their own page.
function useLine(t) {
  return `<section class="section use-line" id="use" aria-label="${esc(t.use.crumb)}">
  <div class="wrap">
    ${more(t.use.path, t.use.line)}
  </div>
</section>`;
}

// The page for products: the licence, the badge and the contract, and the
// waitlist for the paid terms as a plain link.
function use(t) {
  const u = t.use;
  const badgeHtml = `<a href="${absolute("/")}"><img src="${absolute(u.file)}" alt="${u.alt}" width="${u.width}" height="${u.height}"></a>`;
  return `<section class="section use" aria-labelledby="use-title">
  <div class="wrap band-grid">
    <div class="band-words">
      <h1 id="use-title" class="use-title">${esc(u.title)}</h1>
      <p class="lead">${esc(u.lead)}</p>
      <p class="note">${esc(u.contract)}</p>
      <ul class="links">
        <li>${more(LINKS.trademark, u.badgeRules)}</li>
        <li>${more(LINKS.licence, u.code)}</li>
        <li>${more(LINKS.commercial, u.commercial)}</li>
        <li>${more(t.waitlist.path, u.waitlist)}</li>
      </ul>
    </div>
    <div class="badge-demo">
      <img src="${u.file}" alt="${esc(u.alt)}" width="${u.width}" height="${u.height}">
      <details class="snippet">
        <summary>${esc(u.snippet)}</summary>
        <pre dir="ltr" lang="en" tabindex="0"><code>${esc(badgeHtml)}</code></pre>
      </details>
    </div>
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
// wordmark and its maker, SShield's links, help, the other Saqr Tech products
// (the one place they appear), then the copyright and the language menu.
// otherPath: this page in the other language.
function footer(t, other, otherPath = other.path, here = t.path) {
  const f = t.footer;
  const list = items => `<ul class="foot-links">${items.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join("")}</ul>`;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-about">
      <a class="brand" href="${t.path}">${logo()}</a>
      <p>${esc(f.made)
        .split("{company}")
        .join(`<a href="${f.company.href}">${esc(f.company.label)}</a>`)
        .replace("MPL-2.0", '<span class="nobr" dir="ltr">MPL-2.0</span>')}</p>
    </div>
    <nav aria-labelledby="project-title">
      <p class="foot-title" id="project-title">${esc(f.project)}</p>
      ${list([
        [t.hero.primaryHref, t.nav.get],
        [LINKS.repo, f.code],
        [`${t.path}#privacy`, f.privacy],
        [LINKS.security, f.security],
        [LINKS.trademark, f.trademark],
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
${steps(t)}
${band(t, "danger", shot("warning", lang, t.danger.label))}
${band(t, "settings", shot("settings", lang, t.settings.label), { after: `\n      ${more(LINKS.sources, t.settings.link)}` })}
${privacy(t)}
${useLine(t)}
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
${footer(t, other, statePath(other, state), statePath(t, state))}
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

// source: the page sources' last day (sourceDay), read from git when left out.
export async function build(out = join(here, "dist"), { source = sourceDay() } = {}) {
  const put = (file, text) => writeFile(join(out, file), checkIndexed(file, text));
  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, "ar"), { recursive: true });
  await cp(join(here, "public"), out, { recursive: true });
  // The logos come from the repository's brand/ folder, the one copy of them.
  await mkdir(join(out, "brand"), { recursive: true });
  for (const file of ["sshield-icon.svg", "sshield-logo.svg", "sshield-logo-light.svg"]) {
    await cp(join(here, "..", "brand", file), join(out, "brand", file));
  }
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
  await writeFile(join(out, INDEXNOW_KEY_FILE), INDEXNOW_KEY);
  await mkdir(join(out, ".well-known"), { recursive: true });
  await put(join(".well-known", "security.txt"), securityTxt());
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`site/build.mjs: wrote ${out}`);
}
