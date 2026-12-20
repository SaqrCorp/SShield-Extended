/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The SShield page (site/): both languages say the same things, the pages load
// nothing from another origin and run only /page.js, the hero is one outcome
// headline with the way to get SShield and a real capture of Sadim with pins
// on its parts and the notes beside it, the lists, the warning and Settings
// each play a scene (site/scenes.mjs) whose markup is its last frame and the
// privacy section has its drawing (site/art.mjs), the page moves in one system
// (arrive, show the product working once, respond) with opacity and transform
// only and never under reduced motion, menus open in 150 ms, controls are
// filled, the
// numbers are measured and each names its source, other products are in the
// footer only, the words follow the house rules and the Arabic glossary and
// digits, focus rings are 2 px, and each page stays inside its budget (owner,
// 2026-12-16 and 2026-12-17).

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { brotliCompressSync, constants } from "node:zlib";
import { INDEXNOW_KEY_FILE, PRODUCT_NAMES, SHOTS, build, companyPage, indexedAddresses, indexedOrigin, indexedUrls, isWorkersDev, lastmods, shotFile, shotFiles, sitemap, sourceDay } from "../site/build.mjs";
import { CARD, CARDS, ICON_FILES, cardLines } from "../site/cards.mjs";
import { GITHUB_ORG, ICONS_SITE, INDEXNOW_KEY, NOUR, SECURITY_CONTACT, SETTINGS, WASL } from "../lib/hosts.mjs";
import { indexNowBody, sitemapEntries } from "../site/indexnow.mjs";
import { LANGUAGE_NAMES, LINKS, SITE, content } from "../site/content.mjs";
import { MEASURED, NUMBERS, formatNumber } from "../site/numbers.mjs";
import { ICONS } from "../site/icons.mjs";
import { ART, art } from "../site/art.mjs";
import { LONG, PALETTE, SCENES, sceneCss, sceneParts } from "../site/scenes.mjs";
import { waitlistForm } from "../site/waitlist-form.mjs";

function shape(value) {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value == "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, shape(value[key])]));
  }
  return typeof value;
}

const out = mkdtempSync(join(tmpdir(), "sshield-site-"));
await build(out);
test.after(() => rmSync(out, { recursive: true, force: true }));
const pages = {
  en: readFileSync(join(out, "index.html"), "utf8"),
  ar: readFileSync(join(out, "ar", "index.html"), "utf8"),
  notFound: readFileSync(join(out, "404.html"), "utf8"),
};
// The page for products that carry SShield's lists, in each language.
const products = {
  en: readFileSync(join(out, "products", "index.html"), "utf8"),
  ar: readFileSync(join(out, "ar", "products", "index.html"), "utf8"),
};
const read = path => readFileSync(join(out, path), "utf8");
const abs = path => new URL(path, SITE).href;

// A PNG's width and height, from its IHDR chunk.
function pngSize(file) {
  const data = readFileSync(file);
  assert.equal(data.toString("latin1", 1, 4), "PNG", file);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

const meta = (html, key) => {
  const found = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)].filter(m => m[1] == key);
  return found.map(m => m[2].replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
};
const jsonLd = html =>
  [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap(m => JSON.parse(m[1])["@graph"]);

test("English and Arabic have the same keys and lists", () => {
  assert.deepEqual(shape(content.ar), shape(content.en));
});

test("every icon in site/icons.mjs is drawn on a page", () => {
  // site/html.mjs throws on a name that is not there, so this finds the unused.
  // The form's error mark is drawn by the Worker when a post comes back wrong.
  const wrong = waitlistForm(content.en, { problems: { email: true } });
  const html = Object.values(pages).join("") + Object.values(products).join("") + read("waitlist/index.html") + read("waitlist/thanks/index.html") + read("waitlist/check/index.html") + wrong;
  for (const [name, body] of Object.entries(ICONS)) assert.ok(html.includes(body), name);
});

test("every drawing in site/art.mjs is on a page, in the Saqr Icons line: 1.75 stroke, square caps (owner, 2026-12-17)", () => {
  const states = ["thanks", "confirmed", "check", "busy", "leaving", "left", "gone"];
  const html = Object.values(pages).join("") + Object.values(products).join("") + read("waitlist/index.html") + states.map(s => read(`waitlist/${s}/index.html`)).join("");
  for (const name of Object.keys(ART)) assert.ok(html.includes(`class="art art-${name}`), name);
  for (const [, svg] of html.matchAll(/(<svg class="art [\s\S]*?<\/svg>)/g)) assert.match(svg, /aria-hidden="true"/);
  const base = cssRules().find(r => r.head == ".art" && !r.at.length);
  assert.equal(base.decls["stroke-width"], "1.75");
  assert.equal(base.decls["stroke-linecap"], "square");
  assert.throws(() => art("nothing"));
});

test("the privacy drawing is at section scale, its line scaling with it, and does not turn in Arabic (owner, 2026-12-17)", () => {
  assert.equal(cssRules().find(r => r.head == ".scene *")?.decls["vector-effect"], "none");
  for (const lang of ["en", "ar"]) {
    const html = pages[lang];
    const svg = html.slice(html.indexOf('id="privacy"')).match(/<svg class="art art-device scene[^"]*"[^>]*>/)?.[0];
    assert.ok(svg, lang);
    assert.ok(Number(svg.match(/ height="(\d+)"/)[1]) >= 240, lang);
    assert.doesNotMatch(svg, /\bturn\b/, lang);
  }
});

// The three scenes (docs/MOTION.md; Karim, 2026-12-19): Lists in the lists
// section, Warning beside the warning and Levels under Settings, in both
// languages, each drawn for its language and scheme, its markup the last frame.
const sceneAt = { lists: "lists", warning: "danger", levels: "settings" };
// A scene's markup: its <div>, which holds its <svg> and, for a long one, its button.
const sceneIn = (html, name) => {
  const start = html.indexOf(`<div class="sn sn-${name}`);
  return start < 0 ? "" : html.slice(start, html.indexOf("</div>", start) + 6);
};

test("the scenes are in both languages, each in its section, read aloud as what they show, and only the two long ones have a pause button", () => {
  assert.deepEqual(Object.keys(SCENES), ["lists", "warning", "levels"]);
  assert.deepEqual(LONG, ["lists", "warning"]);
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    // Each scene once, inside its section, where the drawing was.
    for (const [name, where] of Object.entries(sceneAt)) {
      assert.equal(html.split(`<div class="sn sn-${name}`).length - 1, 1, `${lang} ${name}`);
      const section = html.indexOf(`id="${where}"`);
      const at = html.indexOf(`<div class="sn sn-${name}`);
      const end = html.indexOf(name == "lists" ? "</section>" : "</article>", section);
      assert.ok(section > 0 && at > section && at < end, `${lang} ${name}`);
      const scene = sceneIn(html, name);
      assert.ok(scene.includes(`<svg viewBox="0 0 640 360" width="640" height="360" role="img" focusable="false"><title>${t.scenes[name]}</title>`), `${lang} ${name}`);
      // A long scene has its button, its words in the page's language.
      const button = `<button class="sn-btn" type="button" data-pause="${t.scenes.pause}" data-play="${t.scenes.play}" data-again="${t.scenes.again}">${t.scenes.pause}</button>`;
      assert.equal(scene.includes(button), LONG.includes(name), `${lang} ${name}`);
    }
    assert.equal(html.split('class="sn-btn"').length - 1, LONG.length, lang);
    // Only the home pages load the scenes' styles, in their language.
    assert.ok(html.includes(`<link rel="stylesheet" href="/scenes-${lang}.css">`), lang);
    // Every id on the page is its own.
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, lang);
  }
  for (const html of [products.en, products.ar, read("waitlist/index.html"), pages.notFound]) assert.doesNotMatch(html, /class="sn |scenes-(en|ar)\.css/);
  // What a scene says stays on our lists, as the page does (#80).
  assert.match(content.en.scenes.warning, /our list/);
  assert.match(content.en.scenes.levels, /on our lists/);
  assert.match(content.ar.scenes.warning, /قائمتنا/);
  assert.match(content.ar.scenes.levels, /قوائمنا/);
  assert.doesNotMatch(JSON.stringify([content.en.scenes, content.ar.scenes]), /\b(all|every) (ads|trackers|phishing)|\bblocks? (all|everything)|كل الإعلانات|جميع/i);
});

test("each scene's markup is its last frame: every part ends where it is drawn, at the opacity it is drawn with, so less motion and no script show the whole story", () => {
  for (const name of Object.keys(SCENES)) {
    for (const lang of ["en", "ar"]) {
      const scene = sceneIn(pages[lang], name);
      for (const { id, ks, fin } of sceneParts(name, lang)) {
        const [, end] = ks.at(-1);
        assert.deepEqual({ x: end.x, y: end.y, sx: end.sx, sy: end.sy, r: end.r }, { x: 0, y: 0, sx: 1, sy: 1, r: 0 }, `${lang} ${name} ${id}`);
        const tag = scene.match(new RegExp(`<g id="${SCENES[name].p}${id}"( opacity="([\\d.]+)")?>`));
        assert.ok(tag, `${lang} ${name} ${id}`);
        assert.equal(Number(tag[2] ?? 1), end.o, `${lang} ${name} ${id}`);
        assert.equal(fin.o ?? 1, end.o, `${lang} ${name} ${id}`);
      }
    }
  }
});

test("Arabic is drawn, not turned: every point placed from the other side and every move going the other way, with SShield's mark upright", () => {
  for (const name of Object.keys(SCENES)) {
    const en = sceneParts(name, "en");
    const ar = sceneParts(name, "ar");
    assert.deepEqual(ar.map(p => p.id), en.map(p => p.id), name);
    en.forEach((part, i) => {
      const other = ar[i];
      if (part.o) assert.deepEqual(other.o, [640 - part.o[0], part.o[1]], `${name} ${part.id}`);
      part.ks.forEach(([t, v], k) => {
        const [ta, va] = other.ks[k];
        assert.equal(ta, t, `${name} ${part.id}`);
        assert.ok(Math.abs(va.x + v.x) < 1e-9 && Math.abs(va.r + v.r) < 1e-9 && va.y == v.y && va.sx == v.sx && va.o == v.o, `${name} ${part.id} ${t}`);
      });
    });
    for (const lang of ["en", "ar"]) {
      const scene = sceneIn(pages[lang], name);
      assert.doesNotMatch(scene, /scale\(-1|scaleX\(-1|matrix\(-1/, `${lang} ${name}`);
      // SShield's mark is placed as drawn, never mirrored or turned.
      const uses = [...scene.matchAll(/<use [^>]*>/g)].map(m => m[0]);
      assert.equal(uses.length > 0, name != "levels", `${lang} ${name}`);
      for (const use of uses) assert.match(use, /^<use href="#[lwv]m" x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+"( class="[\w ]+"| fill="#\w+")?\/>$/, `${lang} ${name}: ${use}`);
    }
    assert.notEqual(sceneIn(pages.ar, name), sceneIn(pages.en, name), name);
  }
});

test("the scenes move transform and opacity only, once, under .js for a reader who has not asked for less motion, and the light set is drawn apart from the dark one", () => {
  for (const lang of ["en", "ar"]) {
    const css = read(`scenes-${lang}.css`);
    assert.equal(css, sceneCss(lang));
    assert.doesNotMatch(css, /infinite|alternate|animation-iteration-count|animation-timeline|scroll\(|view\(/, lang);
    // Colours first: the light set, then the dark one under the dark scheme.
    const quiet = css.indexOf("@media (prefers-reduced-motion:no-preference){");
    assert.ok(quiet > 0 && css.indexOf("@media (prefers-color-scheme:dark){") < quiet, lang);
    assert.doesNotMatch(css.slice(0, quiet), /animation|@keyframes|transform/, lang);
    const motion = css.slice(quiet);
    // Every animated part is under .js, and waits until page.js says it is on.
    assert.match(motion, /^@media \(prefers-reduced-motion:no-preference\)\{\.js \.sn:not\(\.is-on\) \*\{animation-play-state:paused!important\}/, lang);
    for (const [, sel] of motion.matchAll(/\}([^{}@]+)\{(?:transform-origin:[^;]+;)?animation:/g)) assert.match(sel, /^\.js #[lwv]\w+$/, `${lang}: ${sel}`);
    for (const [, name, body] of motion.matchAll(/@keyframes ([\w-]+)\{((?:[\d.]+%\{[^{}]*\})+)\}/g)) {
      for (const [, prop] of body.matchAll(/([a-z-]+):/g)) assert.ok(["transform", "opacity", "animation-timing-function"].includes(prop), `${lang} ${name}: ${prop}`);
    }
  }
  // A scene that is still before five seconds needs no pause button; a long
  // one has one (WCAG 2.2.2). Its timeline ends just after it rests, so the
  // button reads Play again, and the next scene starts, as it stops.
  for (const [name, { T }] of Object.entries(SCENES)) {
    const rest = Math.max(...sceneParts(name, "en").map(({ ks, fin }) => (fin.o == 0 ? ks.at(-2)[0] : ks.at(-1)[0])));
    assert.equal(LONG.includes(name), rest > 5000, `${name} rests at ${rest} of ${T} ms`);
    assert.ok(T - rest >= 100 && T - rest <= 200, `${name} rests at ${rest} of ${T} ms`);
  }
  // Each role has a colour in each set, chosen for that set.
  assert.deepEqual(Object.keys(PALETTE.dark), Object.keys(PALETTE.light));
  for (const role of Object.keys(PALETTE.light)) assert.notDeepEqual(PALETTE.light[role], PALETTE.dark[role], role);
  // No style attribute or style element: the page's CSP allows only its own sheets.
  for (const html of [pages.en, pages.ar]) assert.doesNotMatch(html, /\sstyle=|<style/);
});

test("the pages set their language and direction", () => {
  assert.match(pages.en, /<html lang="en" dir="ltr">/);
  assert.match(pages.ar, /<html lang="ar" dir="rtl">/);
  // The page's public address comes from server.json (lib/hosts.mjs).
  assert.ok(pages.en.includes(`hreflang="ar" href="${SITE}ar/"`));
  assert.ok(pages.ar.includes(`hreflang="en" href="${SITE}"`));
});

test("one script, /page.js, and styles, fonts and icons come from the page's own origin", () => {
  for (const [name, html] of Object.entries(pages)) {
    // The 404 page runs nothing; the two pages run only /page.js. Structured
    // data is not run.
    const data = /^<script type="application\/ld\+json">/;
    const scripts = [...html.matchAll(/<script\b[^>]*>[^<]*<\/script>/gi)].map(([tag]) => tag);
    const want = name == "notFound" ? [] : ['<script src="/page.js" defer></script>'];
    assert.deepEqual(scripts.filter(tag => !data.test(tag)), want, name);
    assert.equal((html.match(/<script/gi) ?? []).length, scripts.length, name);
    assert.doesNotMatch(html, /\son[a-z]+=/i, name);
    for (const [link] of html.matchAll(/<link [^>]*>/g)) {
      if (/rel="(canonical|alternate)"/.test(link)) continue;
      const href = link.match(/href="([^"]+)"/)[1];
      assert.ok(href.startsWith("/") && existsSync(join(out, href)), `${name}: ${href}`);
    }
    for (const [, src] of html.matchAll(/<img [^>]*src="([^"]+)"/g)) {
      assert.ok(src.startsWith("/"), `${name}: ${src}`);
      assert.ok(existsSync(join(out, src)), `${name}: ${src}`);
    }
  }
  assert.match(readFileSync(join(out, "_headers"), "utf8"), /script-src 'self';/);
  assert.ok(existsSync(join(out, "page.js")));
  const css = readFileSync(join(out, "styles.css"), "utf8");
  for (const [, url] of css.matchAll(/url\("([^"]+)"\)/g)) {
    assert.ok(url.startsWith("/") && existsSync(join(out, url)), url);
  }
});

test("no waitlist bar and no panel: the pages ask no other origin, and the script closes menus and marks what has come into view (owner, 2026-12-16 and 2026-12-17)", () => {
  for (const path of ["index.html", "ar/index.html", "waitlist/index.html", "ar/waitlist/index.html"]) {
    assert.doesNotMatch(read(path), /class="notice|data-panels/, path);
  }
  assert.match(read("_headers"), /connect-src 'self';/);
  const js = read("page.js");
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|localStorage|innerHTML|animate\(/);
  assert.match(js, /details\[data-menu\]/);
  // A part waits only under .js; it is marked is-in once and not watched
  // again, and without IntersectionObserver everything is in at once.
  assert.match(js, /classList\.add\("js"\)/);
  assert.match(js, /classList\.add\("is-in"\);\s*seen\.unobserve\(entry\.target\)/);
  assert.match(js, /else \{\s*for \(const part of parts\) part\.classList\.add\("is-in"\);/);
  assert.match(js, /is-waiting/);
  assert.doesNotMatch(js, /setInterval|setTimeout|requestAnimationFrame|scroll/);
  // A scene plays when nearly all in view, one at a time, stops off screen or
  // in a hidden tab, and after its end goes back to its start only once wholly
  // out of view, so it plays again when it comes back.
  assert.match(js, /intersectionRatio >= \(short \? 0\.5 : 0\.85\)/);
  assert.match(js, /intersectionRatio < 0\.5/);
  assert.match(js, /if \(!isIntersecting && target\.classList\.contains\("is-done"\)\) restart\(target\)/);
  assert.match(js, /document\.hidden \? null : scenes\.find\(/);
  assert.match(js, /visibilitychange/);
  assert.match(js, /getAnimations\(\{ subtree: true \}\)/);
  assert.match(js, /animation\.currentTime = 0/);
  assert.match(js, /is-held/);
});

test("the language menu: a globe and the language's name in the header's end and the footer, both languages each in its own (owner, 2026-12-16)", () => {
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    const menus = [...html.matchAll(/<details class="menu lang-menu[^"]*" data-menu>([\s\S]*?)<\/details>/g)].map(m => m[1]);
    assert.equal(menus.length, 2, lang);
    const header = html.slice(html.indexOf('<header class="top ink">'), html.indexOf("</header>"));
    const footer = html.slice(html.indexOf("<footer"));
    assert.ok(header.includes(menus[0]) && footer.includes(menus[1]), lang);
    for (const menu of menus) {
      assert.ok(menu.includes(`<span>${LANGUAGE_NAMES[lang]}</span>`), lang);
      assert.ok(menu.includes(`aria-label="${t.language}: ${LANGUAGE_NAMES[lang]}"`), lang);
      assert.ok(menu.includes(`href="${t.path}" lang="${lang}" aria-current="true">${LANGUAGE_NAMES[lang]}</a>`), lang);
      const other = lang == "en" ? "ar" : "en";
      assert.ok(menu.includes(`href="${content[other].path}" hreflang="${other}" lang="${other}">${LANGUAGE_NAMES[other]}</a>`), lang);
      assert.ok(menu.includes(ICONS.globe), lang);
    }
    // The phone's menu button holds the sections.
    assert.match(header, new RegExp(`<details class="menu nav-menu" data-menu>\\s*<summary class="tool" aria-label="${t.nav.menu}">`), lang);
  }
  // The waitlist's menu leads to the waitlist in the other language.
  assert.ok(read("waitlist/index.html").includes(`href="${content.ar.waitlist.path}" hreflang="ar"`));
});

test("each product stands alone: other Saqr Tech products are linked in the footer only (owner, 2026-12-16)", () => {
  for (const lang of ["en", "ar"]) {
    const html = pages[lang];
    const body = html.slice(html.indexOf("<body"), html.indexOf("<footer"));
    for (const host of [WASL, NOUR, ICONS_SITE]) assert.ok(!body.includes(`href="${host}`), `${lang}: ${host}`);
    // Sadim is where SShield runs: its download page, and nothing else of it.
    for (const [, href] of body.matchAll(/href="(https:\/\/[^"]+)"/g)) {
      if (href.startsWith(SETTINGS.sadim)) assert.equal(href, content[lang].hero.primaryHref, `${lang}: ${href}`);
    }
    assert.doesNotMatch(body, /Wasl|Nour|Saqr Icons|وصل|نور|أيقونات صقر/, lang);
  }
});

test("every link to a section has its section", () => {
  for (const lang of ["en", "ar"]) {
    for (const [, id] of pages[lang].matchAll(/href="#([^"]+)"/g)) {
      assert.match(pages[lang], new RegExp(`id="${id}"`), `${lang}: #${id}`);
    }
  }
});

test("the footer links SShield's help, forum and ideas on Saqr Tech Community", () => {
  const community = JSON.parse(readFileSync(new URL("../server.json", import.meta.url), "utf8")).community;
  for (const lang of ["en", "ar"]) {
    const help = content[lang].footer.help;
    const footer = pages[lang].slice(pages[lang].indexOf("<footer"));
    assert.ok(footer.includes(`id="help-title">${help.title}</p>`), lang);
    for (const [key, path] of [["centre", "help/sshield"], ["community", "forum/sshield"], ["feedback", "forum/sshield?kind=idea"]]) {
      assert.equal(help[key].href, `${community}${lang}/${path}`, `${lang} ${key}`);
      assert.ok(footer.includes(`<a href="${help[key].href}">${help[key].label}</a>`), `${lang} ${key}`);
    }
  }
});

test("no page links or names a social account: Saqr Tech has none (owner, 2026-12-15)", () => {
  const settings = JSON.parse(readFileSync(new URL("../server.json", import.meta.url), "utf8"));
  assert.ok(!("x" in settings), "server.json has no x key");
  for (const path of ["index.html", "ar/index.html", "404.html", "waitlist/index.html", "ar/waitlist/index.html", "products/index.html", "ar/products/index.html"]) {
    const html = read(path);
    assert.doesNotMatch(html, /href="https?:\/\/(www\.)?(x|twitter)\.com/i, path);
    assert.doesNotMatch(html, /(?<![\w.+-])@SaqrCorp\b|(x|twitter)\.com\/SaqrCorp/i, path);
    assert.deepEqual(meta(html, "twitter:site"), [], path);
    assert.deepEqual(meta(html, "twitter:creator"), [], path);
    // The company's one sameAs is its GitHub organisation; SShield's is Saqr
    // Tech's page for it, in both languages; no other node has one.
    for (const node of jsonLd(html)) {
      if (node["@type"] == "Organization") assert.deepEqual(node.sameAs, [GITHUB_ORG], path);
      else if (node["@type"] == "SoftwareApplication") {
        assert.deepEqual([...node.sameAs].sort(), [companyPage("ar"), companyPage("en")], path);
      } else assert.ok(!("sameAs" in node), `${path}: ${node["@type"]} has no sameAs`);
    }
  }
});

test("the words keep the house rules", () => {
  const text = JSON.stringify(content) + Object.values(pages).join("") + Object.values(products).join("");
  assert.doesNotMatch(text, /[\u2013\u2014]/, "no en or em dashes");
  assert.doesNotMatch(text, /\b(revolutionary|world-class|next-generation|game-changing|cutting-edge|unparalleled)\b/i);
  // Voice rules for the page: no regional pitch, no claim of a first, no lifeless corporate words, no exclamation marks.
  // The language switch says العربية; that names a language, not a market.
  const copy = JSON.stringify(content, (key, value) => (key == "switchLabel" ? undefined : value));
  assert.doesNotMatch(copy, /\bArab|\bregion|\bMENA\b|عرب|المنطقة/i, "no regional pitch");
  assert.doesNotMatch(copy, /\b(the first|first to|the only)\b/i, "no claim of a first");
  assert.doesNotMatch(copy, /\b(solutions?|seamless(ly)?|robust|empower\w*|leverage|innovative)\b/i);
  assert.doesNotMatch(copy, /[!\u061f]\s*"|!/, "no exclamation marks");
  // docs/VOICE.md: the phrases the page never writes, in either language.
  assert.doesNotMatch(
    copy,
    /\b(seamless(ly)?|empower\w*|unlock\w*|elevat\w*|designed to|built for|crafted for|whether you|at its core|not just|more than just|your way|save time|work smarter|boost\w* productivity|peace of mind|effortless\w*|everything you need|all in one place|like never before|meet [A-Z]|introducing|welcome to|in today's world|powerful|cutting-edge|robust|intuitive|supercharg\w*|harness\w*|leverag\w*|streamlin\w*|transform\w*|journey|dive in|next level|game-changing)\b/i,
    "a phrase docs/VOICE.md rules out"
  );
  assert.doesNotMatch(
    copy,
    /بسلاسة|يمكّن|أطلق العنان|ارتقِ? ب|مصمَّ?م ل|صُمِّم خصيص|سواء كنت|في جوهره|ليس مجرد|بطريقتك|تجربة فريدة|بكل سهولة|كل ما تحتاج|عالم من|اكتشف|(^|[^\p{L}])قويّ?([^\p{L}]|$)/u,
    "a phrase docs/VOICE.md rules out"
  );
  assert.doesNotMatch(copy, /[?\u061f](\s|"|$)/, "no rhetorical questions");
  for (const lang of ["en", "ar"]) {
    for (const title of [content[lang].meta.title, content[lang].waitlist.meta.title, content[lang].use.meta.title]) {
      assert.doesNotMatch(title, /:/, `${lang}: no colon-led title`);
    }
  }
  // An open source tool published by Saqr Tech, stated flatly: never free or
  // costing nothing, never its languages (owner, 2026-12-14 and 2026-12-16).
  assert.doesNotMatch(
    copy,
    /\bfree\b|no cost|costs? nothing|no charge|for nothing|out now|مجان|بلا مقابل|دون مقابل|لا يكلف/i,
    "no price as a selling point"
  );
  assert.doesNotMatch(copy, /bilingual|both languages|two languages|\bEnglish\b|بلغتين|باللغتين|ثنائي اللغة|الإنجليزية/i, "no language support as a selling point");
  assert.doesNotMatch(copy, /\bindependent\b|مستقل/i, "no 'independent'");
  // مصرف (a bank) is not مصر.
  assert.doesNotMatch(copy, /\bEgypt|\bCairo\b|مصر(?!ف)|القاهرة/i, "no nationality lead");
  // Owner, 2026-12-20: the site stops calling SShield open source. The claim
  // was stated flatly here since 2026-12-14, and the release it described is not
  // out yet; the licence text in README, LICENSE and the company's product page
  // is where the obligation lives. So the description says what the product does
  // and no longer what licence it ships under.
  assert.doesNotMatch(content.en.meta.description, /open source/i);
  assert.doesNotMatch(content.ar.meta.description, /مفتوحة? المصدر/);
});

// What a search engine and an AI overview quote (owner, 2026-12-18): the home
// page's title leads with the words people search for and stays under about
// 60 characters; its description, and the first line the page shows under the
// headline, define SShield in one plain sentence, about 150 to 160 characters.
test("the home page's title and description name SShield the way people search for it, in each language", () => {
  const lead = { en: "SShield ad and tracker blocker", ar: "SShield لحظر الإعلانات والمتتبعات" };
  const defines = { en: "SShield is an ad and tracker blocker", ar: "SShield أداةٌ" };
  const company = { en: "Saqr Tech", ar: "صقر تك" };
  for (const lang of ["en", "ar"]) {
    const { meta: m, hero } = content[lang];
    assert.ok(m.title.startsWith(lead[lang]), `${lang}: ${m.title}`);
    assert.ok(m.title.endsWith(`| ${company[lang]}`), `${lang}: ${m.title}`);
    assert.ok([...m.title].length <= 60, `${lang}: ${[...m.title].length} characters`);
    assert.ok(m.description.startsWith(defines[lang]), `${lang}: ${m.description}`);
    assert.ok(m.description.includes(company[lang]) && m.description.includes(lang == "en" ? "Sadim" : "سديم"), lang);
    const length = [...m.description].length;
    assert.ok(length >= 140 && length <= 160, `${lang}: ${length} characters`);
    assert.ok(hero.line.startsWith(defines[lang]), `${lang}: ${hero.line}`);
    for (const text of [m.title, m.description, hero.line]) assert.doesNotMatch(text, /\b(best|first|only|leading|free)\b|مجان|الأفضل|الأول/i, lang);
  }
});

// Google picks a country from links and searches; the pages target languages
// and never a country (owner, 2026-12-18): hreflang is a bare language,
// og:locale the umbrella form, and nothing ties SShield to a place.
test("the pages target a language, never a country or region", () => {
  const files = ["index.html", "ar/index.html", "products/index.html", "ar/products/index.html", "waitlist/index.html", "ar/waitlist/index.html", "sitemap.xml"];
  for (const file of files) {
    const text = read(file);
    for (const [, lang] of text.matchAll(/hreflang="([^"]+)"/g)) assert.ok(["en", "ar", "x-default"].includes(lang), `${file}: ${lang}`);
    assert.doesNotMatch(text, /name="(geo\.[a-z]+|ICBM)"|areaServed|addressCountry|"address"|"PostalAddress"|"Country"/i, file);
    for (const [, locale] of text.matchAll(/property="og:locale(?::alternate)?" content="([^"]+)"/g)) assert.ok(["en_US", "ar_AR"].includes(locale), `${file}: ${locale}`);
    for (const [, lang] of text.matchAll(/<html lang="([^"]+)"/g)) assert.match(lang, /^(en|ar)$/, file);
  }
  assert.doesNotMatch(read("llms.txt"), /Egypt|مصر(?!ف)/);
});

test("/llms.txt says what SShield is, its pages and Saqr Tech's page for it, on the canonical host", () => {
  const text = read("llms.txt");
  assert.ok(text.startsWith(`# ${content.en.meta.title}\n\n> ${content.en.meta.description}\n`));
  assert.equal((text.match(/^# /gm) ?? []).length, 1, "one title");
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    assert.ok(text.includes(`> ${t.meta.description}\n`), lang);
    assert.ok(text.includes(t.llms.about), lang);
    for (const path of [t.path, t.use.path, t.waitlist.path]) assert.ok(text.includes(`](${abs(path)})`), `${lang}: ${path}`);
    assert.ok(text.includes(`[${t.llms.company}](${companyPage(lang)})`), lang);
  }
  for (const name of PRODUCT_NAMES) assert.ok(text.includes(name), name);
  const allowed = [new URL(SITE).origin, new URL(SETTINGS.company).origin, new URL(SETTINGS.github).origin];
  for (const [, url] of text.matchAll(/\]\((https:[^)]+)\)/g)) assert.ok(allowed.includes(new URL(url).origin), url);
  assert.doesNotMatch(text, /workers\.dev/);
  // Crawlers, AI ones included, may read every public page.
  assert.equal(read("robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${abs("/sitemap.xml")}\n`);
});

// A WebP's width and height, from its VP8, VP8L or VP8X chunk.
function webpSize(file) {
  const data = readFileSync(file);
  assert.equal(data.toString("latin1", 0, 4), "RIFF", file);
  assert.equal(data.toString("latin1", 8, 12), "WEBP", file);
  const chunk = data.toString("latin1", 12, 16);
  if (chunk == "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
  if (chunk == "VP8L") {
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  assert.equal(chunk, "VP8X", file);
  return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
}

test("each section has one real capture of Sadim, cropped to what it talks about, in both themes and at 1x and 2x (owner, 2026-12-17)", () => {
  const alts = { panel: "browser", warning: "danger", settings: "settings" };
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    for (const [name, sizes] of Object.entries(SHOTS)) {
      const [w, h] = sizes[lang];
      // Every file exists at the drawn size and twice it (or the capture's own
      // width, sizes.hidpi), in the page's language.
      const files = shotFiles(name, lang);
      assert.ok(files.length == 2 || files.length == 4, `${lang} ${name}`);
      for (const file of files) {
        const width = Number(file.match(/-(\d+)\.webp$/)[1]);
        assert.ok(width == w || width == (sizes.hidpi ?? w * 2), file);
        assert.deepEqual(webpSize(join(out, file)), { width, height: Math.round((h * width) / w) }, file);
      }
      // One picture on the page, its alt saying what it shows.
      const pictures = [...html.matchAll(new RegExp(`<picture class="shot shot-${name}">([\\s\\S]*?)</picture>`, "g"))];
      assert.equal(pictures.length, 1, `${lang} ${name}`);
      const img = pictures[0][1].match(/<img ([^>]*)>/)[1];
      assert.ok(img.includes(`src="${shotFile(name, lang, "light", w)}"`), `${lang} ${name}`);
      assert.ok(img.includes(`alt="${t[alts[name]].label}"`), `${lang} ${name}`);
      assert.ok(img.includes(`width="${w}" height="${h}"`), `${lang} ${name}`);
      if (files.length == 4) assert.ok(pictures[0][1].includes(`media="(prefers-color-scheme: dark)" srcset="${shotFile(name, lang, "dark", w)} 1x`), `${lang} ${name}`);
    }
    // The hero holds the panel and loads it first.
    const start = html.indexOf('<section class="hero ink"');
    const hero = html.slice(start, html.indexOf("</section>", start));
    assert.match(hero, /<picture class="shot shot-panel">[\s\S]*fetchpriority="high"/, lang);
    // No caption naming a build, and no drawn pictures.
    assert.doesNotMatch(html, /Captured from|class="capture"|class="pic |153\.9\.0/, lang);
    // The alt says what the panel shows: SShield's 4 on a real site is 2 ads and
    // 2 trackers, and it names no zero count (owner, 2026-12-16: a zero reads as
    // broken).
    assert.ok(t.browser.label.includes(lang == "en" ? "2 ads and 2 trackers" : "إعلانان ومتتبعان"), lang);
    assert.doesNotMatch(t.browser.label, /\b0\b|٠/, lang);
  }
});

test("the header has the logo alone, on the dark ink with the hero (owner, 2026-12-17)", () => {
  for (const html of [...Object.values(products), pages.en, pages.ar]) {
    assert.match(html, /<header class="top ink">/);
    const header = html.slice(html.indexOf('<header class="top ink">'), html.indexOf("</header>"));
    assert.doesNotMatch(header, /class="endorse|Saqr Tech|صقر تك/);
  }
});

test("the products page: its own address and title, one of the home page's ways to get SShield, with the waitlist once (owner, 2026-12-17)", () => {
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    // The home page names every way to get SShield as equal rows, products
    // one of them, and none of the products page's words.
    const start = html.indexOf('<section class="section get" id="get"');
    assert.ok(start > 0, lang);
    const get = html.slice(start, html.indexOf("</section>", start));
    // Owner, 2026-12-20: the repository row goes with the other repository
    // links, so the ways to get SShield are the browser and a product. The
    // 2026-12-17 decision that made the code row one of them is superseded, and
    // this line is what records that.
    assert.deepEqual([...get.matchAll(/<a class="row" href="([^"]+)"/g)].map(m => m[1]), [t.hero.primaryHref, t.use.path], lang);
    assert.ok(!html.includes(`href="${t.waitlist.path}"`), lang);
    // The products page has the section as its one H1, and the nav marks it.
    const page = products[lang];
    assert.equal((page.match(/<h1\b/g) ?? []).length, 1, lang);
    assert.match(page, /<h1 [^>]*class="use-title"/, lang);
    assert.ok(page.includes(`<title>${t.use.meta.title}</title>`), lang);
    assert.ok(page.includes(`href="${t.use.path}" aria-current="page"`), lang);
    assert.equal(page.split(`href="${t.waitlist.path}"`).length - 1, 1, lang);
  }
});

test("task first: one fixed outcome headline, the line, then the gold button with no line under it, and no spec text in the first screen (owner, 2026-12-16; parent, 2026-12-17)", () => {
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    const start = html.indexOf('<section class="hero ink"');
    const hero = html.slice(start, html.indexOf("</section>", start));
    // One headline, the outcome, written once in the page's words; never the bare name.
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, lang);
    assert.ok(hero.includes(`<h1 id="hero-title">${t.hero.title}</h1>`), lang);
    assert.notEqual(t.hero.title, "SShield", lang);
    // In reading order: the headline, the line, the gold button.
    const at = needle => {
      const i = hero.indexOf(needle);
      assert.ok(i > 0, `${lang}: ${needle}`);
      return i;
    };
    const order = [
      at(`<h1 id="hero-title">`),
      at(`<p class="hero-line">${t.hero.line}</p>`),
      at('class="btn btn-gold"'),
    ];
    assert.deepEqual([...order].sort((a, b) => a - b), order, lang);
    // Between the line and the button there are no words to read.
    const between = hero.slice(order[1], hero.lastIndexOf("<a ", order[2])).replace(/<[^>]+>/g, " ").replace(t.hero.line, "").trim();
    assert.equal(between, "", lang);
    // Nothing to read under the button either: after it, the text column ends.
    const after = hero.slice(hero.indexOf("</a>", order[2]) + 4, hero.indexOf('<div class="hero-shot'));
    assert.equal(after.replace(/<[^>]+>/g, " ").trim(), "", lang);
    assert.equal(t.hero.platforms, undefined, lang);
    // No version, date, count or waitlist in the first screen.
    const words = hero.replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(words, /[0-9\u0660-\u0669]/, lang);
    assert.doesNotMatch(hero, /waitlist|قائمة الانتظار/i, lang);
  }
});

// Every string in a value, walked.
const strings = value =>
  typeof value == "string" ? [value] : value && typeof value == "object" ? Object.values(value).flatMap(strings) : [];

// The words a page shows: its text and its alt, labels and titles, without its
// markup, scripts, styles, code and the runs set left to right.
function pageText(html) {
  const body = html.slice(html.indexOf("<body"));
  const attrs = [...body.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]*)"/g)].map(m => m[1]);
  const text = body
    .replace(/<(script|style|pre|code)\b[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<(bdi|span|a|p)\b[^>]*\bdir="ltr"[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ");
  return [text, ...attrs].join("\n").replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&nbsp;", " ");
}

test("Arabic uses the glossary: المتتبعات for trackers and يحظر for block (owner, 15 December 2026)", () => {
  const arabic = [
    ...strings(content.ar),
    ...["ar/index.html", "ar/products/index.html", "ar/waitlist/index.html"].map(path => pageText(read(path))),
  ].join("\n");
  assert.doesNotMatch(arabic, /أدوات التتبع/, "trackers are المتتبعات");
  assert.doesNotMatch(arabic, /حجب|محجوب/, "block is يحظر, محظور, حظر");
  assert.doesNotMatch(arabic, /متتب\u0651/, "المتتبعات is written without a shadda");
  assert.match(arabic, /المتتبعات/);
  assert.match(arabic, /يحظر/);
});

test("Arabic pages write Arabic-Indic digits outside code, addresses and versions (owner, 15 December 2026)", () => {
  // What keeps Western digits: names that carry them, versions, and addresses.
  const kept = /MPL-2\.0|Ed25519|SHA-256|sha256|\b\d+(\.\d+)+([ab]\d+)?\b|https?:\/\/\S+|[\w.-]+\.(example|dev|com|net|org)\b|\/[\w/.-]*/gi;
  const paths = ["ar/index.html", "ar/products/index.html", "ar/waitlist/index.html", "404.html"];
  for (const kind of ["check", "busy", "thanks", "confirmed", "left", "leaving", "gone"]) {
    const path = `ar/waitlist/${kind}/index.html`;
    if (existsSync(join(out, path))) paths.push(path);
  }
  for (const path of paths) {
    const text = pageText(read(path)).replace(kept, " ");
    const arabic = path == "404.html" ? text.split("\n").filter(line => /\p{Script=Arabic}/u.test(line)).join("\n") : text;
    assert.doesNotMatch(arabic, /[0-9]/, `${path}: ${arabic.match(/.{0,30}[0-9].{0,10}/)?.[0]}`);
  }
  assert.match(pages.ar, /[\u0660-\u0669]/);
});

test("focus rings are 2 px, and only the skip target drops its outline (owner, 15 December 2026)", () => {
  let rings = 0;
  for (const rule of cssRules()) {
    for (const prop of ["outline", "outline-width"]) {
      const value = rule.decls[prop];
      if (value == undefined) continue;
      if (/^(none|0)\b/.test(value)) {
        assert.deepEqual(rule.selectors, ["main:focus"], `${rule.head}: ${prop}: ${value}`);
        continue;
      }
      assert.match(value, /^2px\b/, `${rule.head}: ${prop}: ${value}`);
      rings++;
    }
  }
  assert.ok(rings > 0);
  // main takes focus only as the skip link's target.
  for (const html of [pages.en, pages.ar]) assert.match(html, /<main id="main" tabindex="-1"/);
});

test("each home page loads under 180,000 bytes, every font counted", () => {
  // Text is counted as brotli at quality 11, the way Cloudflare sends it, and
  // fonts and images as they are. Every font the stylesheet declares counts,
  // whether or not the page needs it, so this is an upper bound on a real load.
  const size = path => {
    const data = readFileSync(join(out, path));
    return /\.(html|css|js|svg)$/.test(path)
      ? brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
      : data.length;
  };
  for (const path of ["index.html", "ar/index.html"]) {
    const html = read(path);
    const files = new Set([path]);
    for (const [link] of html.matchAll(/<link [^>]*>/g)) {
      // The stylesheet, the preloaded font and the one icon a browser picks.
      if (/rel="(stylesheet|preload)"|rel="icon"[^>]*image\/svg/.test(link)) files.add(link.match(/href="\/([^"]+)"/)[1]);
    }
    for (const [, src] of html.matchAll(/<(?:img|script) [^>]*src="\/([^"]+)"/g)) files.add(src);
    for (const css of [...files].filter(f => f.endsWith(".css"))) {
      for (const [, url] of read(css).matchAll(/url\("\/([^"]+)"\)/g)) files.add(url);
    }
    const total = [...files].reduce((sum, f) => sum + size(f), 0);
    assert.ok(total < 180_000, `${path}: ${total} bytes from ${[...files].join(", ")}`);
  }
});

// The motion system every Saqr Tech site follows (owner, 2026-12-17; read
// from recorded references, SaqrCorp/saqrcorp.github.io
// docs/research/2026-12-17-motion-references.md): arrive, show the product
// working once, respond, and nothing else.
test("one motion system: parts arrive once on Dust's curve 80 ms apart, nothing scrubs with the scroll, nothing loops, a control answers in 150 ms, all with opacity and transform and never under reduced motion (owner, 2026-12-17)", () => {
  const css = readFileSync(join(out, "styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  // Three keyframes: an arrival, a strike wiped in, a menu opening.
  assert.deepEqual([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]).sort(), ["arrive", "menu-in", "wipe"]);
  for (const name of ["arrive", "menu-in", "wipe"]) {
    const start = css.indexOf(`@keyframes ${name}`);
    const frames = css.slice(start).match(/^@keyframes [\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/)[0];
    for (const [, prop] of frames.matchAll(/([a-z-]+)\s*:/g)) assert.ok(["transform", "translate", "scale", "opacity"].includes(prop), `${name}: ${prop}`);
  }
  // Nothing is tied to the scroll, nothing repeats.
  assert.doesNotMatch(css, /animation-timeline|animation-range|scroll\(|view\(|infinite|alternate|animation-iteration-count/);
  const rules = cssRules();
  const quiet = "@media (prefers-reduced-motion: no-preference)";
  // The tokens: Dust's arrival curve, 500 ms, 80 ms apart, 1rem up; 150 ms answers.
  const root = rules.find(r => r.head == ":root" && !r.at.length).decls;
  assert.equal(root["--ease-out"], "cubic-bezier(0.215, 0.61, 0.355, 1)");
  assert.equal(root["--dur-slow"], "500ms");
  assert.equal(root["--dur-fast"], "150ms");
  assert.equal(root["--stagger"], "80ms");
  assert.equal(root["--rise"], "1rem");
  // Every animation and transition runs only for a reader who has not asked
  // for less motion, on the tokens: arrivals in --dur-slow on --ease-out,
  // answers in --dur-fast; a transition moves opacity or translate only.
  const moving = rules.filter(r => Object.keys(r.decls).some(d => d.startsWith("animation") || d.startsWith("transition")));
  assert.ok(moving.length > 0);
  for (const rule of moving) {
    assert.deepEqual(rule.at, [quiet], rule.head);
    const timing = rule.decls.animation ?? rule.decls.transition;
    if (timing) assert.match(timing, /var\(--dur-(slow|fast)\) var\(--ease-(out|standard)\)/, rule.head);
    if (rule.decls.transition) for (const part of rule.decls.transition.split(",")) assert.match(part.trim(), /^(opacity|translate) /, rule.head);
    if (rule.decls["transition-delay"]) assert.match(rule.decls["transition-delay"], /var\(--stagger\)/, rule.head);
  }
  // A part waits hidden only under .js, so the page is whole without script.
  for (const rule of rules.filter(r => r.decls.opacity == "0")) for (const sel of rule.selectors) assert.match(sel, /^\.js /, sel);
  const reveal = rules.find(r => r.head == ".js [data-reveal]:not(.is-in)");
  assert.deepEqual(reveal.at, [quiet]);
  assert.equal(reveal.decls.translate, "0 var(--rise)");
  // A menu opens from its button in 150 ms and closes at once.
  assert.equal(rules.find(r => r.head == ".menu[open] > .menu-list")?.decls.animation, "menu-in var(--dur-fast) var(--ease-out)");
  // Smooth scrolling to a section only for readers who have not asked for less motion.
  for (const rule of rules.filter(r => r.decls["scroll-behavior"] == "smooth")) assert.deepEqual(rule.at, [quiet], rule.head);
});

test("the hero shows SShield working once, beat by beat, and rests within 5 s, so it needs no pause button; its headline, line and button never move (owner, 2026-12-16 and 2026-12-17)", () => {
  const rules = cssRules();
  const at = Object.fromEntries(rules.filter(r => /^\.s\d+$/.test(r.head)).map(r => [r.head.slice(1), parseInt(r.decls["--at"])]));
  const beats = Object.keys(at).length;
  assert.equal(beats, 12);
  // Each beat is an arrival of 500 ms; the last ends within five seconds.
  assert.ok(Math.max(...Object.values(at)) + 500 <= 5000);
  // Section drawings: every beat done within five seconds too.
  const t = Math.max(...rules.filter(r => /^\.t\d$/.test(r.head)).map(r => Number(r.decls["--t"])));
  assert.ok(80 + t * 160 + 500 <= 5000);
  for (const lang of ["en", "ar"]) {
    const html = pages[lang];
    const start = html.indexOf('<section class="hero ink"');
    const hero = html.slice(start, html.indexOf("</section>", start));
    assert.doesNotMatch(hero, /class="pause"|class="sn-btn"|aria-pressed|<button/, lang);
    // Every beat is in the hero, once.
    for (let n = 1; n <= beats; n++) assert.equal((hero.match(new RegExp(`class="[^"]*\\bs${n}\\b`, "g")) ?? []).length, 1, `${lang} s${n}`);
    // The text column carries no beat and no arrival.
    const text = hero.slice(0, hero.indexOf('<div class="hero-shot'));
    assert.doesNotMatch(text, /data-reveal|class="[^"]*\bs\d+\b/, lang);
  }
  // The hero plays again only when it comes back into view.
  assert.ok(rules.some(r => r.at.length && r.head.startsWith(".hero-shot:not(.is-waiting)")));
});

test("each section's parts arrive in reading order, the same in both languages (owner, 2026-12-17)", () => {
  const order = html => [...html.matchAll(/data-reveal="(\d)"/g)].map(m => m[1]).join("");
  for (const [en, ar] of [[pages.en, pages.ar], [products.en, products.ar]]) {
    assert.ok(order(en).length > 0);
    assert.equal(order(en), order(ar));
  }
  // No value without its delay.
  const delayed = new Set(["1", ...cssRules().filter(r => r.decls["transition-delay"]).map(r => r.head.match(/data-reveal="(\d)"/)[1])]);
  for (const html of [pages.en, products.en]) for (const n of order(html)) assert.ok(delayed.has(n), n);
});

// The Arabic font is cut to the Arabic block (docs/DEPENDENCIES.md); Latin,
// punctuation and the joiners come from Inter, whose range covers them.
test("the Arabic font carries the Arabic block, and no Arabic letter on the pages is outside it", () => {
  const css = read("styles.css");
  const faces = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(m => m[0]).filter(f => f.includes("IBM Plex Sans Arabic"));
  assert.equal(faces.length, 2);
  for (const face of faces) assert.match(face, /unicode-range: U\+0600-06FF, U\+200C-200E, U\+2010-2011;/);
  for (const html of [pages.ar, products.ar]) {
    for (const ch of pageText(html)) {
      const code = ch.codePointAt(0);
      const arabic = (code >= 0x750 && code <= 0x8ff) || (code >= 0xfb50 && code < 0xfeff);
      if (arabic) assert.fail(`U+${code.toString(16).toUpperCase().padStart(4, "0")} (${ch}) is outside the Arabic font`);
    }
  }
});

// Each style rule of styles.css: the at-rules it sits in, its selectors and
// its declarations.
function cssRules() {
  const css = readFileSync(join(out, "styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const found = [];
  const stack = [];
  let prelude = "";
  const declare = () => {
    const decl = prelude.trim();
    prelude = "";
    const top = stack.at(-1);
    if (!top || !decl.includes(":")) return;
    const at = decl.indexOf(":");
    top.decls[decl.slice(0, at).trim()] = decl.slice(at + 1).trim();
  };
  for (const ch of css) {
    if (ch == "{") {
      const head = prelude.trim();
      prelude = "";
      const rule = { head, at: stack.map(r => r.head), selectors: head.split(",").map(s => s.trim().replace(/\s+/g, " ")), decls: {} };
      stack.push(rule);
      if (!head.startsWith("@") && !rule.at.some(h => h.startsWith("@keyframes"))) found.push(rule);
    } else if (ch == "}") {
      declare();
      stack.pop();
    } else if (ch == ";") declare();
    else prelude += ch;
  }
  return found;
}

// WCAG's contrast ratio of two #rrggbb colours.
function contrast(a, b) {
  const lum = hex =>
    [1, 3, 5]
      .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("Arabic keeps its joining and its room: no letter-spacing reaches it, headings at 1.6 and text at 1.7 or more", () => {
  const rules = cssRules();
  const reset = rules.find(r => r.head.startsWith(":lang(ar) :is(") && r.decls["letter-spacing"] == "0");
  assert.ok(reset, "the Arabic letter-spacing reset");
  const covered = new Set(reset.head.slice(":lang(ar) :is(".length, -1).split(",").map(s => s.trim()));
  for (const rule of rules) {
    const spacing = rule.decls["letter-spacing"];
    if (!spacing || /^(0|normal)$/.test(spacing)) continue;
    for (const selector of rule.selectors) assert.ok(covered.has(selector), `${selector} sets letter-spacing: ${spacing} and is not in the Arabic reset`);
  }
  // Nothing italic or uppercase anywhere on the page.
  for (const rule of rules) {
    assert.notEqual(rule.decls["font-style"], "italic", rule.head);
    assert.equal(rule.decls["text-transform"], undefined, rule.head);
  }
  // Every Arabic line height on the page: headings 1.6, the rest 1.7 or more.
  // The pictures of the browser keep the browser's own 1.6.
  const lineHeight = head => Number(rules.find(r => r.head == head)?.decls["line-height"]);
  assert.ok(lineHeight(":lang(ar)") >= 1.7);
  for (const rule of rules) {
    if (!rule.head.startsWith(":lang(ar)") || !rule.decls["line-height"] || rule.head.includes(".pic")) continue;
    const heading = rule.selectors.every(s => /\bh[1-3]$/.test(s));
    assert.ok(Number(rule.decls["line-height"]) >= (heading ? 1.6 : 1.7), `${rule.head}: ${rule.decls["line-height"]}`);
  }
});

test("control edges and the ticked box are 3:1 against the page in both schemes", () => {
  const rules = cssRules();
  const tokens = scheme => {
    const root = rules.find(r => r.head == ":root" && r.at.length == (scheme == "dark" ? 1 : 0) && (scheme == "light" || r.at[0] == "@media (prefers-color-scheme: dark)"));
    return root.decls;
  };
  const light = tokens("light");
  const dark = { ...light, ...tokens("dark") };
  const value = (set, v) => {
    const m = /^var\((--[\w-]+)\)$/.exec(v);
    return m ? value(set, set[m[1]]) : v;
  };
  for (const set of [light, dark]) {
    for (const ground of ["--bg", "--bg-soft"]) {
      const bg = value(set, set[ground]);
      assert.ok(contrast(value(set, set["--control-line"]), bg) >= 3, `--control-line on ${ground}`);
      assert.ok(contrast(value(set, set["--accent-text"]), bg) >= 3, `--accent-text on ${ground}`);
    }
  }
  const decl = (head, prop) => rules.find(r => r.head == head)?.decls[prop] ?? "";
  // A field keeps its edge; buttons, tools and menus are filled, never
  // outlined (owner, 2026-12-16).
  assert.match(decl(".wl-field input", "border") + decl(".wl-field input", "border-color"), /var\(--control-line\)/);
  for (const head of [".tool", ".snippet summary"]) {
    assert.equal(decl(head, "background"), "var(--fill)", head);
    assert.equal(decl(head, "border"), "", head);
  }
  for (const rule of rules) {
    if (!rule.selectors.some(s => /\.(btn|tool|menu|menu-item|nav a)\b/.test(s))) continue;
    for (const prop of ["border", "border-color"]) {
      const value = rule.decls[prop];
      if (value) assert.match(value, /transparent|none/, `${rule.head}: ${prop}: ${value}`);
    }
  }
  assert.equal(decl('.wl-form input[type="checkbox"]', "accent-color"), "var(--accent-text)");
});

test("one gold button a page, and no planning status in the copy", () => {
  const strings = [];
  const walk = v => (typeof v == "string" ? strings.push(v) : v && typeof v == "object" && Object.values(v).forEach(walk));
  walk(content);
  const copy = strings.join("\n");
  assert.doesNotMatch(copy, /\bdraft\b|on sale|once it is built|coming soon|مسودة|للبيع|حين تُبنى/i);
  // No hosting, vendor or engineering detail in the words: the design documents keep it.
  assert.doesNotMatch(copy, /\bCloudflare\b|\bfree (tier|plan)|\bEd25519\b|\bsha256\b|\bcrate\b|\bBrave\b|verifyEnvelope/i);
  for (const path of ["index.html", "ar/index.html", "waitlist/index.html", "ar/waitlist/index.html"]) {
    assert.equal((read(path).match(/class="btn btn-gold/g) ?? []).length, 1, path);
  }
  // The products page's actions are plain links: there is nothing to get there.
  for (const path of ["products/index.html", "ar/products/index.html"]) {
    assert.doesNotMatch(read(path), /class="btn btn-gold/, path);
  }
  const get = cssRules().find(r => r.head == ".tool-get");
  assert.doesNotMatch(JSON.stringify(get.decls), /gold/);
});

test("only measured numbers, each with its source and its date, below the first screen, and never a zero (owner, 2026-12-17)", () => {
  // What the page shows is what was measured: site/numbers.json, summed.
  const ofCategory = category => MEASURED.manifest.lists.filter(l => l.category == category).reduce((n, l) => n + l.rules, 0);
  const week = MEASURED.week.runs.reduce((n, run) => n + run.added + run.removed, 0);
  assert.deepEqual(
    NUMBERS.map(n => [n.id, n.value]),
    [["week", week], ["ads", ofCategory("ads")], ["trackers", ofCategory("trackers")], ["phishing", ofCategory("dangerous")]].filter(([, v]) => v > 0)
  );
  // A number keeps a source when the site has one to show, and the week's
  // figures have none: the words beside them say which runs were counted, and
  // the page does not hand the reader to a workflow to check it.
  for (const n of NUMBERS) assert.ok(n.value > 0 && !Number.isNaN(Date.parse(n.at)), n.id);
  for (const n of NUMBERS.filter(n => n.id != "week")) assert.match(n.source, /^https:\/\//, n.id);
  const weekNumber = NUMBERS.find(n => n.id == "week");
  if (weekNumber) assert.equal(weekNumber.source, null);
  assert.ok(MEASURED.week.from < MEASURED.week.to && Date.parse(MEASURED.week.to) - Date.parse(MEASURED.week.from) == 7 * 86_400_000);
  // The publish workflow's first run loaded the lists and is not counted; the
  // week names it only while it falls in the week, before every run counted.
  const { first } = MEASURED.week;
  if (first) {
    const at = Date.parse(first.at);
    assert.ok(Date.parse(MEASURED.week.from) <= at && at <= Date.parse(MEASURED.week.to), "week.first falls in the week");
    assert.ok(MEASURED.week.runs.every(run => run.id != first.id && Date.parse(run.at) > at), "week.first is not counted");
  }
  for (const lang of ["en", "ar"]) {
    const html = pages[lang];
    const start = html.indexOf('<section class="section" id="lists"');
    assert.ok(start > html.indexOf('<section class="hero ink"'), lang);
    const lists = html.slice(start, html.indexOf("</section>", start));
    // Each number as machine and reader read it, then what it counts, then its source.
    const figures = [...lists.matchAll(/<li class="figure"[^>]*>[\s\S]*?<\/li>/g)].map(m => m[0]);
    assert.equal(figures.length, NUMBERS.length, lang);
    NUMBERS.forEach((n, i) => {
      assert.ok(figures[i].includes(`<data value="${n.value}">${formatNumber(n.value, lang)}</data>`), `${lang} ${n.id}`);
      const source = n.source ? `<a class="figure-source" href="${n.source}">` : `<span class="figure-source">`;
      assert.ok(figures[i].includes(source), `${lang} ${n.id}`);
    });
    // The runs page lists that first run, so while it is in the week the
    // source line says it is not counted.
    if (weekNumber) assert.equal(figures[NUMBERS.indexOf(weekNumber)].includes(content[lang].lists.sources.weekFirst.split("{to}")[1]), Boolean(first), lang);
  }
  for (const html of [pages.en, pages.ar, products.en, products.ar]) {
    assert.doesNotMatch(html, /stats-title|<table|153\.9\.0|\{\w+\}|<data value="0"/);
  }
  assert.ok(!existsSync(new URL("../site/stats.mjs", import.meta.url)), "the page reads no live numbers");
});

test("each page has its own link preview, in its language", () => {
  // The products page shows the main page's card (site/cards.mjs).
  const indexed = {
    "/": ["home", "en"],
    "/ar/": ["home", "ar"],
    "/products/": ["home", "en", "use"],
    "/ar/products/": ["home", "ar", "use"],
    "/waitlist/": ["waitlist", "en", "waitlist"],
    "/ar/waitlist/": ["waitlist", "ar", "waitlist"],
  };
  const titles = new Set();
  for (const [path, [kind, lang, inner]] of Object.entries(indexed)) {
    const html = read(`${path}index.html`);
    const other = lang == "en" ? "ar" : "en";
    const c = CARDS.find(x => x.lang == lang && x.file == `/og/${kind}-${lang}.png`);
    assert.ok(c, path);
    assert.doesNotMatch(html, /name="robots"/, path);
    assert.match(html, new RegExp(`<link rel="canonical" href="${abs(path)}">`), path);
    assert.deepEqual(meta(html, "og:url"), [abs(path)], path);
    assert.deepEqual(meta(html, "og:locale"), [lang == "en" ? "en_US" : "ar_AR"], path);
    assert.deepEqual(meta(html, "og:locale:alternate"), [other == "en" ? "en_US" : "ar_AR"], path);
    assert.deepEqual(meta(html, "og:image"), [abs(c.file)], path);
    assert.deepEqual(meta(html, "twitter:image"), [abs(c.file)], path);
    assert.deepEqual(meta(html, "og:image:width"), [String(CARD.width)], path);
    assert.deepEqual(meta(html, "og:image:height"), [String(CARD.height)], path);
    assert.deepEqual(meta(html, "og:image:type"), ["image/png"], path);
    assert.deepEqual(meta(html, "og:image:alt"), [c.alt], path);
    assert.deepEqual(meta(html, "twitter:image:alt"), [c.alt], path);
    assert.deepEqual(meta(html, "twitter:card"), ["summary_large_image"], path);
    const [title] = meta(html, "og:title");
    assert.deepEqual(meta(html, "twitter:title"), [title], path);
    assert.ok(html.includes(`<title>${title}</title>`), path);
    assert.ok(!titles.has(title), `${path}: a title of its own`);
    titles.add(title);
    assert.deepEqual(meta(html, "twitter:description"), meta(html, "description"), path);
    assert.deepEqual(meta(html, "og:description"), meta(html, "description"), path);
    // Open Graph comes before the stylesheet, early in <head>.
    assert.ok(html.indexOf('property="og:image"') < html.indexOf('rel="stylesheet"'), path);
    // Structured data: the site, its publisher, and SShield on the main pages;
    // the way back on the products page and the waitlist.
    const graph = jsonLd(html);
    const types = graph.map(node => node["@type"]);
    assert.ok(types.includes("WebSite") && types.includes("Organization"), path);
    assert.equal(graph.find(n => n["@type"] == "WebSite").inLanguage, lang, path);
    // Saqr Tech is the one node every Saqr Tech site writes, at the company site's @id.
    assert.deepEqual(graph.find(n => n["@type"] == "Organization"), {
      "@type": "Organization",
      "@id": "https://saqrcorp.tech/#organization",
      name: "Saqr Tech",
      alternateName: ["صقر تك", "Saqr Corp", "SaqrCorp"],
      url: "https://saqrcorp.tech/",
      logo: { "@type": "ImageObject", url: "https://saqrcorp.tech/brand/icon-512.png", width: 512, height: 512 },
      email: SETTINGS.contact,
      sameAs: ["https://github.com/SaqrCorp"],
    }, path);
    const publisher = { "@id": "https://saqrcorp.tech/#organization", name: "Saqr Tech", url: "https://saqrcorp.tech/" };
    for (const node of graph.filter(n => "publisher" in n)) assert.deepEqual(node.publisher, publisher, path);
    assert.deepEqual(graph.find(n => n["@type"] == "WebSite").alternateName, ["SShield ad blocker", "SShield Extended"], path);
    if (!inner) {
      const app = graph.find(n => n["@type"] == "SoftwareApplication");
      assert.equal(app.name, "SShield", path);
      assert.deepEqual(app.alternateName, ["SShield ad blocker", "SShield Extended"], path);
      assert.equal(app.description, content[lang].meta.description, path);
      assert.equal(app.url, abs(path), path);
      assert.equal(app.applicationCategory, "SecurityApplication", path);
      assert.deepEqual(app.sameAs, [`https://saqrcorp.tech/${lang}/products/sshield/`, `https://saqrcorp.tech/${other}/products/sshield/`], path);
      assert.deepEqual(app.publisher, publisher, path);
      // No price, so no search result calls SShield free (owner, 2026-12-16).
      assert.equal(app.offers, undefined, path);
      assert.doesNotMatch(JSON.stringify(graph), /"price"|isAccessibleForFree/, path);
      assert.equal(app.aggregateRating, undefined, "no rating anyone did not give");
    } else {
      const list = graph.find(n => n["@type"] == "BreadcrumbList");
      assert.deepEqual(graph.find(n => n["@type"] == "WebPage").breadcrumb, { "@id": list["@id"] }, path);
      assert.deepEqual(list.itemListElement.map(i => i.name), ["SShield", content[lang][inner].crumb], path);
      const crumbs = list.itemListElement;
      assert.deepEqual(
        crumbs.map(i => i.item),
        [abs(content[lang].path), abs(path)],
        path
      );
    }
    for (const value of JSON.stringify(graph).match(/https:\/\/[^"]+/g)) assert.doesNotMatch(value, /workers\.dev/, `${path}: ${value}`);
  }
  // Each listed page has a description of its own.
  const descriptions = Object.keys(indexed).map(path => meta(read(`${path}index.html`), "description")[0]);
  assert.equal(new Set(descriptions).size, descriptions.length);
  // The waitlist's answers are not listed and show the waitlist's card.
  for (const lang of ["en", "ar"]) {
    const html = read(`${content[lang].waitlist.path}thanks/index.html`);
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.deepEqual(meta(html, "og:image"), [abs(`/og/waitlist-${lang}.png`)]);
  }
});

test("the cards are 1200x630 PNGs under 300 KB whose alt names every line they show", () => {
  for (const c of CARDS) {
    const file = join(out, c.file);
    assert.ok(existsSync(file), c.file);
    assert.deepEqual(pngSize(file), { width: CARD.width, height: CARD.height }, c.file);
    assert.ok(statSync(file).size < 300_000, c.file);
    for (const line of cardLines(c)) assert.ok(c.alt.includes(line.replace(/[.]$/, "")), `${c.file}: ${line}`);
  }
  for (const icon of Object.values(ICON_FILES)) {
    const file = join(out, icon.file);
    assert.ok(existsSync(file), icon.file);
    if (icon.size) assert.deepEqual(pngSize(file), { width: icon.size, height: icon.size }, icon.file);
  }
  // A .ico of PNGs: 16, 32 and 48.
  const ico = readFileSync(join(out, ICON_FILES.ico.file));
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), ICON_FILES.ico.sizes.length);
});

test("the sitemap, robots.txt and manifests name the page's one origin", () => {
  const sitemap = read("sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, ["/", "/ar/", "/products/", "/ar/products/", "/waitlist/", "/ar/waitlist/"].map(abs));
  assert.deepEqual(indexedUrls(), locs);
  // Each entry names both languages and the default, the same three as its pair's, and each page names the same.
  assert.equal((sitemap.match(/<xhtml:link rel="alternate" hreflang="(en|ar|x-default)"/g) ?? []).length, locs.length * 3);
  const alternates = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) =>
    Object.fromEntries([...entry.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(([, lang, href]) => [lang, href]))
  );
  for (const [i, loc] of locs.entries()) {
    const set = alternates[i];
    assert.ok(Object.values(set).includes(loc), `${loc} is among its own alternates`);
    for (const href of [set.en, set.ar]) assert.deepEqual(alternates[locs.indexOf(href)], set, `${loc} and ${href} name each other`);
    const html = read(`${new URL(loc).pathname}index.html`);
    for (const [lang, href] of Object.entries(set)) assert.ok(html.includes(`<link rel="alternate" hreflang="${lang}" href="${href}">`), `${loc}: ${lang}`);
  }
  for (const url of sitemap.match(/https:\/\/[^"<]+/g)) {
    if (!url.includes("sitemaps.org") && !url.includes("w3.org")) assert.ok(url.startsWith(SITE), url);
  }
  assert.match(read("robots.txt"), new RegExp(`^Sitemap: ${abs("/sitemap.xml")}$`, "m"));
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const manifest = JSON.parse(read(`${t.path}manifest.webmanifest`));
    assert.equal(manifest.lang, lang);
    assert.equal(manifest.dir, t.dir);
    assert.equal(manifest.start_url, t.path);
    assert.deepEqual(
      manifest.icons.map(i => `${i.sizes} ${i.purpose}`),
      ["192x192 any", "512x512 any", "512x512 maskable"]
    );
    assert.ok(pages[lang].includes(`<link rel="manifest" href="${t.path}manifest.webmanifest">`), lang);
    assert.ok(pages[lang].includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'), lang);
  }
  assert.match(read("_headers"), /manifest-src 'self'/);
});

test("each sitemap address has a lastmod: the day its sources last changed", () => {
  const entries = sitemapEntries(read("sitemap.xml"));
  const source = sourceDay();
  // Tests run in a git checkout; the day is a commit's, so the same on every build.
  assert.match(source, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(source <= new Date().toISOString().slice(0, 10));
  assert.equal(sourceDay(), source, "stable from one build to the next");
  assert.deepEqual(entries.map(e => e.lastmod), Array(6).fill(source));
  // lastmod comes right after loc, as the sitemap schema orders them.
  assert.equal((read("sitemap.xml").match(/<\/loc>\n    <lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>\n    <xhtml:link/g) ?? []).length, 6);
  // The page's numbers are a committed snapshot (site/numbers.json), so every
  // page moves only with its sources.
  assert.deepEqual(lastmods("2026-12-16"), { home: "2026-12-16", products: "2026-12-16", waitlist: "2026-12-16" });
  // When git cannot say, lastmod is left out rather than guessed.
  const broken = () => {
    throw new Error("not a git repository");
  };
  assert.equal(sourceDay(undefined, broken), "");
  assert.equal(sourceDay(undefined, () => "fatal\n"), "");
  assert.doesNotMatch(sitemap(lastmods("")), /<lastmod>/);
  // The day is read in UTC from the first-parent line, so a merge counts on its own day.
  let asked;
  sourceDay(["site"], (cmd, args, options) => {
    asked = { cmd, args, tz: options.env.TZ };
    return "2026-12-16\n";
  });
  assert.deepEqual(asked, { cmd: "git", args: ["log", "-1", "--first-parent", "--date=format-local:%Y-%m-%d", "--format=%cd", "--", "site"], tz: "UTC" });
});

test("no address a search engine reads names workers.dev: canonical, og:url, hreflang, JSON-LD, the sitemap", () => {
  // The page Worker's own host serves the same files, behind the forwarder.
  assert.match(SETTINGS.site, /\.workers\.dev\/$/);
  assert.equal(indexedOrigin(), new URL(SETTINGS.canonical.site).origin);
  assert.doesNotMatch(SITE, /workers\.dev/);
  const files = ["index.html", "ar/index.html", "products/index.html", "ar/products/index.html", "waitlist/index.html", "ar/waitlist/index.html", "404.html", "sitemap.xml", "robots.txt", ".well-known/security.txt"];
  for (const lang of ["en", "ar"]) for (const state of ["thanks", "check", "busy", "confirmed", "leaving", "left", "gone"]) files.push(`${content[lang].waitlist.path.slice(1)}${state}/index.html`);
  for (const file of files) {
    const text = read(file);
    const found = indexedAddresses(text);
    if (file.endsWith(".html") && file != "404.html") {
      // canonical, three hreflang, og:url, og:image, twitter:image at least.
      assert.ok(found.length >= 7, `${file}: ${found.length}`);
    }
    // The page's own host, and in JSON-LD the schema.org @context, the company's site and its GitHub organisation.
    const allowed = [indexedOrigin(), "https://schema.org", new URL(SETTINGS.company).origin, new URL(SETTINGS.github).origin];
    for (const address of found) {
      assert.ok(allowed.includes(new URL(address).origin), `${file}: ${address}`);
      assert.ok(!isWorkersDev(address), `${file}: ${address}`);
    }
    // The tags themselves, read here without the build's own helper.
    const tags = [
      ...text.matchAll(/<link rel="(?:canonical|alternate)"[^>]*href="([^"]+)"/g),
      ...text.matchAll(/<meta property="og:url" content="([^"]+)"/g),
      ...text.matchAll(/<loc>([^<]+)<\/loc>/g),
      ...text.matchAll(/<xhtml:link [^>]*href="([^"]+)"/g),
    ].map(m => m[1]);
    for (const tag of tags) assert.doesNotMatch(tag, /workers\.dev/i, `${file}: ${tag}`);
    for (const [, json] of text.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) assert.doesNotMatch(json, /workers\.dev/i, file);
  }
  assert.doesNotMatch(read("sitemap.xml"), /workers\.dev/i);
  assert.doesNotMatch(read("robots.txt"), /workers\.dev/i);
  // The build refuses a page origin that is empty or on workers.dev, so no setting can bring one back.
  assert.throws(() => indexedOrigin({ ...SETTINGS, canonical: { ...SETTINGS.canonical, site: "" } }), /canonical\.site/);
  assert.throws(() => indexedOrigin({ ...SETTINGS, canonical: { ...SETTINGS.canonical, site: SETTINGS.site } }), /canonical\.site/);
  assert.throws(() => indexedOrigin({ ...SETTINGS, canonical: { ...SETTINGS.canonical, site: "https://WORKERS.dev/" } }), /canonical\.site/);
  assert.ok(isWorkersDev("https://secure.sshield.workers.dev/ar/"));
  assert.ok(!isWorkersDev("https://sshield.saqrcorp.tech/"));
  assert.ok(!isWorkersDev("https://notworkers.dev.example/"));
  // The helper finds a workers.dev address in each kind of tag.
  const bad = "https://secure.one.workers.dev/";
  for (const text of [
    `<link rel="canonical" href="${bad}">`,
    `<link rel="alternate" hreflang="ar" href="${bad}ar/">`,
    `<meta property="og:url" content="${bad}">`,
    `<script type="application/ld+json">{"@graph":[{"url":"${bad}"}]}</script>`,
    `<url>\n    <loc>${bad}</loc>`,
    `<xhtml:link rel="alternate" hreflang="en" href="${bad}"/>`,
    `Sitemap: ${bad}sitemap.xml\n`,
  ]) {
    assert.ok(indexedAddresses(text).some(isWorkersDev), text);
  }
});

test("IndexNow: the key file is at the root with the key as its whole body, and the ping names the sitemap's addresses", () => {
  assert.match(INDEXNOW_KEY, /^[A-Za-z0-9-]{8,128}$/);
  assert.equal(INDEXNOW_KEY_FILE, `/${INDEXNOW_KEY}.txt`);
  // Served by its .txt name, which static assets send as text/plain.
  assert.equal(readFileSync(join(out, INDEXNOW_KEY_FILE), "utf8"), INDEXNOW_KEY);
  const xml = read("sitemap.xml");
  assert.deepEqual(indexNowBody(xml), {
    host: new URL(SETTINGS.canonical.site).host,
    key: INDEXNOW_KEY,
    keyLocation: `${new URL(SETTINGS.canonical.site).origin}${INDEXNOW_KEY_FILE}`,
    urlList: indexedUrls(),
  });
  assert.equal(indexNowBody(xml).host, "sshield.saqrcorp.tech");
  // The daily rebuild names only the pages whose lastmod is that day, and sends nothing when none is.
  const days = sitemap(lastmods("2026-12-16"));
  assert.deepEqual(indexNowBody(days, { changedOn: "2026-12-16" }).urlList, indexedUrls());
  assert.equal(indexNowBody(days, { changedOn: "2026-12-21" }), null);
  // Never an address on another host.
  assert.throws(() => indexNowBody("<url>\n    <loc>https://secure.one.workers.dev/</loc>\n  </url>"), /is not on/);
  // The deploy pings only on main, after the deploy, never failing it, with curl and no new action.
  const workflow = readFileSync(new URL("../.github/workflows/shield-site-deploy.yml", import.meta.url), "utf8");
  const step = workflow.slice(workflow.indexOf("- name: Tell IndexNow"));
  assert.ok(workflow.indexOf("- name: Deploy") < workflow.indexOf("- name: Tell IndexNow"));
  assert.match(step, /if: steps\.account\.outputs\.deploy == 'true' && github\.ref == 'refs\/heads\/main'/);
  assert.match(step, /continue-on-error: true/);
  assert.match(step, /https:\/\/api\.indexnow\.org\/indexnow/);
  assert.match(step, /node site\/indexnow\.mjs site\/dist\/sitemap\.xml/);
  assert.match(step, /Google does not use IndexNow/);
  assert.doesNotMatch(step, /uses:/);
  assert.match(workflow, /fetch-depth: 0/, "the whole history, for lastmod");
});

test("security.txt names the security contact and has not expired", () => {
  const text = read(".well-known/security.txt");
  assert.ok(text.includes(`Contact: mailto:${SECURITY_CONTACT}\n`));
  const expires = Date.parse(text.match(/^Expires: (.+)$/m)[1]);
  assert.ok(expires > Date.now(), "renew Expires in site/build.mjs");
  assert.ok(expires - Date.now() < 366 * 86400e3, "RFC 9116 asks for under a year");
  assert.ok(text.includes(`Canonical: ${abs("/.well-known/security.txt")}\n`));
});

test("each landmark has its own name, and the footer links the privacy section", () => {
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    assert.ok(html.includes(`<nav class="nav" aria-label="${t.nav.label}">`), lang);
    assert.notEqual(t.nav.label, t.footer.project, lang);
    assert.ok(html.includes(`id="privacy" aria-labelledby="privacy-title"`), lang);
    assert.ok(html.includes(`<a href="${t.path}#privacy">${t.footer.privacy}</a>`), lang);
    // Arabic body text is the 400 weight: preloaded with the 600 the headings use.
    if (lang == "ar") assert.ok(html.includes(`<link rel="preload" href="/fonts/plex-arabic-400.woff2"`));
  }
  // The English half of the 404 page sits inside <html dir="rtl">: its arrow flips only by its own direction.
  const css = read("styles.css");
  assert.match(css, /\.icon\.flip:dir\(rtl\)/);
  assert.doesNotMatch(css, /\[dir="rtl"\] \.icon\.flip/);
});

test("no small label above a heading: no eyebrow, kicker or overline, and the hero's H1 opens it (owner, 2026-12-16)", () => {
  const html = [];
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".html")) html.push([path, readFileSync(path, "utf8")]);
    }
  };
  walk(out);
  assert.ok(html.length > 4);
  for (const [path, page] of html) {
    assert.doesNotMatch(page, /class="[^"]*\b(eyebrow|kicker|overline|hero-name)\b/, path);
    // Every h1 is the first thing in its block: no paragraph right above it.
    assert.doesNotMatch(page, /<\/p>\s*<h1[ >]/, path);
  }
  for (const lang of ["en", "ar"]) {
    const start = pages[lang].indexOf('<div class="hero-text">');
    assert.match(pages[lang].slice(start), /^<div class="hero-text">\s*<h1 /, lang);
  }
  const css = readFileSync(join(out, "styles.css"), "utf8");
  assert.doesNotMatch(css, /\.(eyebrow|kicker|overline|hero-name)\b/);
  for (const c of CARDS) assert.equal(c.eyebrow, undefined, c.file);
});
