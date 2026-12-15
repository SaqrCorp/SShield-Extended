/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Draws the link preview cards (site/cards.mjs CARDS, 1200x630) and the site
// icons (ICON_FILES) into site/public/, from brand/sshield-logo.svg,
// brand/sshield-icon.svg and the page's own fonts, in a headless Chromium.
// The page build (site/build.mjs) needs no packages, so the PNGs are drawn by
// hand and committed: run this after a change to a card's words, the fonts or
// the brand files, look at every PNG, and commit them.
//
//   (cd crawler && npm ci)          # playwright-core, the crawler's one package
//   npx playwright-core install chromium
//   node site/scripts/og.mjs [--social /path/to/social.png]
//
// PLAYWRIGHT_CORE_FROM=/some/dir/package.json resolves playwright-core from
// another folder instead. pngquant and optipng, when installed, shrink the
// files; without them the PNGs are written as Chromium draws them.
// --social also draws a 1280x640 picture for the repository's social preview
// on GitHub (set by hand in the repository settings, not committed).

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { CARD, CARDS, ICON_FILES, INK } from "../cards.mjs";
import { content } from "../content.mjs";
import { esc } from "../html.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(site, "..");
const publicDir = join(site, "public");
const url = path => pathToFileURL(path).href;

const require = createRequire(process.env.PLAYWRIGHT_CORE_FROM ?? join(root, "crawler", "package.json"));
const { chromium } = require("playwright-core");

// The page's palette (site/public/styles.css): ink, gold, and the dark
// scheme's text tiers and hairline.
const COLOURS = { ink: INK, gold: "#daa842", text: "#f3f3ef", muted: "#aab1bc", line: "#3a414c" };

const fontFaces = `
@font-face { font-family: "Inter"; font-weight: 100 900; src: url("${url(join(publicDir, "fonts", "inter.woff2"))}") format("woff2"); }
@font-face { font-family: "IBM Plex Sans Arabic"; font-weight: 400; src: url("${url(join(publicDir, "fonts", "plex-arabic-400.woff2"))}") format("woff2"); }
@font-face { font-family: "IBM Plex Sans Arabic"; font-weight: 600; src: url("${url(join(publicDir, "fonts", "plex-arabic-600.woff2"))}") format("woff2"); }`;

const lockup = url(join(root, "brand", "sshield-logo.svg"));
const mark = url(join(root, "brand", "sshield-icon.svg"));

function document(body, { width, height, lang = "en", dir = "ltr", background = COLOURS.ink, css = "" }) {
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<style>
${fontFaces}
* { box-sizing: border-box; margin: 0; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: ${background}; }
body { font-family: "Inter", "IBM Plex Sans Arabic", sans-serif; color: ${COLOURS.text}; -webkit-font-smoothing: antialiased; }
${css}
</style>
</head>
<body>${body}</body>
</html>`;
}

// Key content stays inside the middle 1080x566: 96 px from the sides and 72 px
// from the top and bottom leave room to spare.
const cardCss = `
.card { width: 100%; height: 100%; padding: 72px 96px; display: flex; flex-direction: column; justify-content: space-between; }
.lockup { display: block; height: 64px; width: auto; align-self: flex-start; }
.main { display: flex; flex-direction: column; gap: 20px; }
.eyebrow { font-size: 26px; font-weight: 600; color: ${COLOURS.gold}; }
h1 { font-size: 64px; font-weight: 650; line-height: 1.12; letter-spacing: -0.02em; text-wrap: balance; max-width: 1000px; }
.sub { font-size: 30px; line-height: 1.3; color: ${COLOURS.muted}; }
.foot { display: flex; justify-content: space-between; gap: 24px; padding-top: 22px; border-top: 1px solid ${COLOURS.line}; font-size: 22px; color: ${COLOURS.muted}; }
:lang(ar) h1 { font-weight: 600; letter-spacing: 0; line-height: 1.4; }
:lang(ar) .sub { line-height: 1.5; }
`;

function cardHtml(c) {
  return document(
    `<div class="card">
  <img class="lockup" src="${lockup}" alt="">
  <div class="main">
    ${c.eyebrow ? `<p class="eyebrow">${esc(c.eyebrow)}</p>` : ""}
    <h1>${esc(c.headline)}</h1>
    ${c.sub ? `<p class="sub">${esc(c.sub)}</p>` : ""}
  </div>
  <div class="foot"><span>${esc(c.foot)}</span><span>${esc(c.company)}</span></div>
</div>`,
    { ...CARD, lang: c.lang, dir: c.dir, css: cardCss }
  );
}

// The GitHub social preview: both languages on one picture, 1280x640.
function socialHtml() {
  const { en, ar } = content;
  return document(
    `<div class="card">
  <img class="lockup" src="${lockup}" alt="">
  <div class="main">
    <h1 lang="en" dir="ltr">${esc(en.hero.line)}</h1>
    <h1 lang="ar" dir="rtl">${esc(ar.hero.line)}</h1>
  </div>
  <div class="foot"><span>${esc(en.hero.eyebrow)}</span><span>${esc(en.footer.company.label)} · <bdi lang="ar">${esc(ar.footer.company.label)}</bdi></span></div>
</div>`,
    {
      width: 1280,
      height: 640,
      css: `${cardCss}
.card { padding: 72px 100px; align-items: center; text-align: center; }
.lockup { align-self: center; }
.main { align-items: center; gap: 28px; }
h1 { font-size: 56px; }
h1:lang(ar) { line-height: 1.3; }
.foot { width: 100%; }`,
    }
  );
}

// inset: the share of the side the mark takes.
function iconHtml({ size, opaque, maskable }) {
  const inset = maskable ? 0.56 : opaque ? 0.7 : 1;
  const side = Math.round(size * inset);
  return document(`<div class="i"><img src="${mark}" alt="" width="${side}" height="${side}"></div>`, {
    width: size,
    height: size,
    background: opaque ? INK : "transparent",
    css: `.i { width: ${size}px; height: ${size}px; display: grid; place-items: center; } img { display: block; object-fit: contain; }`,
  });
}

const has = tool => {
  try {
    execFileSync(tool, ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
const PNGQUANT = has("pngquant");
const OPTIPNG = has("optipng");

function shrink(file) {
  if (PNGQUANT) execFileSync("pngquant", ["--force", "--skip-if-larger", "--strip", "--quality", "80-98", "--speed", "1", "--ext", ".png", file]);
  if (OPTIPNG) execFileSync("optipng", ["-quiet", "-o5", "-strip", "all", file]);
}

// A .ico that holds PNGs, which every browser since Internet Explorer 9 reads.
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, at);
    head.writeUInt8(size >= 256 ? 0 : size, at + 1);
    head.writeUInt8(0, at + 2);
    head.writeUInt8(0, at + 3);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map(p => p.data)]);
}

const work = mkdtempSync(join(tmpdir(), "sshield-og-"));
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function draw(html, width, height, out, { transparent = false } = {}) {
  const file = join(work, "page.html");
  writeFileSync(file, html);
  await page.setViewportSize({ width, height });
  await page.goto(url(file));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0));
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out, type: "png", omitBackground: transparent, clip: { x: 0, y: 0, width, height } });
  shrink(out);
  console.log(`${out.replace(`${root}/`, "")}: ${width}x${height}, ${statSync(out).size} bytes`);
}

try {
  for (const c of CARDS) await draw(cardHtml(c), CARD.width, CARD.height, join(publicDir, c.file));
  for (const icon of Object.values(ICON_FILES)) {
    if (icon.sizes) continue;
    await draw(iconHtml(icon), icon.size, icon.size, join(publicDir, icon.file), { transparent: !icon.opaque });
  }
  const pngs = [];
  for (const size of ICON_FILES.ico.sizes) {
    const out = join(work, `ico-${size}.png`);
    await draw(iconHtml({ size }), size, size, out, { transparent: true });
    pngs.push({ size, data: readFileSync(out) });
  }
  writeFileSync(join(publicDir, ICON_FILES.ico.file), ico(pngs));
  console.log(`site/public${ICON_FILES.ico.file}: ${ICON_FILES.ico.sizes.join(", ")} px`);
  const social = process.argv.indexOf("--social");
  if (social > 0 && process.argv[social + 1]) await draw(socialHtml(), 1280, 640, process.argv[social + 1]);
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
