/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The SShield page (site/): both languages say the same things, the pages load
// nothing from another origin and run only /motion.js, the pictures say what
// the lists hold, the motion stays behind prefers-reduced-motion, and the
// words follow the house rules.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build, page } from "../site/build.mjs";
import { PICTURES, content } from "../site/content.mjs";
import { ICONS } from "../site/icons.mjs";
import { standardLists } from "../site/pictures.mjs";
import { fetchStats, sourceLists, statsFrom } from "../site/stats.mjs";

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

test("English and Arabic have the same keys and lists", () => {
  assert.deepEqual(shape(content.ar), shape(content.en));
});

test("every icon in site/icons.mjs is drawn on a page", () => {
  // site/html.mjs throws on a name that is not there, so this finds the unused.
  const html = pages.en + pages.ar;
  for (const [name, body] of Object.entries(ICONS)) assert.ok(html.includes(body), name);
});

test("the pages set their language and direction", () => {
  assert.match(pages.en, /<html lang="en" dir="ltr">/);
  assert.match(pages.ar, /<html lang="ar" dir="rtl">/);
  assert.match(pages.en, /hreflang="ar" href="https:\/\/secure\.sshield\.workers\.dev\/ar\/"/);
  assert.match(pages.ar, /hreflang="en" href="https:\/\/secure\.sshield\.workers\.dev\/"/);
});

test("one script, /motion.js, and styles, fonts and icons come from the page's own origin", () => {
  for (const [name, html] of Object.entries(pages)) {
    // The 404 page runs nothing; the two pages run only /motion.js.
    const scripts = [...html.matchAll(/<script\b[^>]*>[^<]*<\/script>/gi)].map(([tag]) => tag);
    const want = name == "notFound" ? [] : ['<script src="/motion.js" defer></script>'];
    assert.deepEqual(scripts, want, name);
    assert.equal((html.match(/<script/gi) ?? []).length, want.length, name);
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
  assert.ok(existsSync(join(out, "motion.js")));
  const css = readFileSync(join(out, "styles.css"), "utf8");
  for (const [, url] of css.matchAll(/url\("([^"]+)"\)/g)) {
    assert.ok(url.startsWith("/") && existsSync(join(out, url)), url);
  }
});

test("every link to a section has its section", () => {
  for (const lang of ["en", "ar"]) {
    for (const [, id] of pages[lang].matchAll(/href="#([^"]+)"/g)) {
      assert.match(pages[lang], new RegExp(`id="${id}"`), `${lang}: #${id}`);
    }
  }
});

test("the words keep the house rules", () => {
  const text = JSON.stringify(content) + Object.values(pages).join("");
  assert.doesNotMatch(text, /[\u2013\u2014]/, "no en or em dashes");
  // Sadim stays off public pages until its beta is out.
  assert.doesNotMatch(text, /\bSadim\b|سديم/);
  assert.doesNotMatch(text, /\b(revolutionary|world-class|next-generation|game-changing|cutting-edge|unparalleled)\b/i);
  // The owner's voice rules (SaqrCorp/Wasl SAQR_AGENT_INSTRUCTIONS.md section 1.5):
  // no regional pitch, no claim of a first, no lifeless corporate words, no exclamation marks.
  // The language switch says العربية; that names a language, not a market.
  const copy = JSON.stringify(content, (key, value) => (key == "switchLabel" ? undefined : value));
  assert.doesNotMatch(copy, /\bArab|\bregion|\bMENA\b|عرب|المنطقة/i, "no regional pitch");
  assert.doesNotMatch(copy, /\b(the first|first to|the only)\b/i, "no claim of a first");
  assert.doesNotMatch(copy, /\b(solutions?|seamless(ly)?|robust|empower\w*|leverage|innovative)\b/i);
  assert.doesNotMatch(copy, /[!\u061f]\s*"|!/, "no exclamation marks");
  // Owner decision, 2026-12-12: an open source tool published by Saqr Tech, stated flatly.
  assert.doesNotMatch(copy, /\bfree\b|no cost|for nothing|out now|مجان|بلا مقابل/i, "no price as a selling point");
  assert.doesNotMatch(copy, /\bindependent\b|مستقل/i, "no 'independent'");
  assert.doesNotMatch(copy, /\bEgypt|\bCairo\b|مصر|القاهرة/i, "no nationality lead");
  assert.match(content.en.meta.description, /open source/);
  assert.match(content.ar.meta.description, /مفتوح المصدر/);
});

test("the pictures say what they show, with the lists' own numbers", () => {
  const { ads, trackers } = PICTURES.counts;
  const lists = standardLists();
  assert.ok(lists > 0);
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = pages[lang];
    // Three pictures, each one image with a label.
    assert.equal((html.match(/class="pic pic-[a-z]+" role="img" aria-label="/g) ?? []).length, 3, lang);
    assert.match(t.browser.label, new RegExp(`\\b${ads + trackers}\\b`), lang);
    assert.match(t.settings.label, new RegExp(`\\b${lists}\\b`), lang);
    assert.ok(html.includes(t.ui.prefs.inUse.replace("{n}", lists)), lang);
    assert.match(html, /<span class="panel-n">2<\/span>/, lang);
  }
  assert.equal(ads, 2);
  assert.equal(trackers, 1);
});

test("motion only moves opacity and transform, and only without prefers-reduced-motion", () => {
  const css = readFileSync(join(out, "styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  // Walk the blocks, keeping the at-rules and selectors we are inside.
  const stack = [];
  let prelude = "";
  let keyframes = 0;
  for (const ch of css) {
    if (ch == "{") {
      stack.push(prelude.trim());
      prelude = "";
    } else if (ch == "}") {
      stack.pop();
      prelude = "";
    } else if (ch == ";") {
      const decl = prelude.trim();
      prelude = "";
      const prop = decl.split(":")[0].trim();
      if (stack.some(p => p.startsWith("@keyframes"))) {
        keyframes++;
        assert.ok(["opacity", "transform"].includes(prop), `${stack.join(" > ")}: ${decl}`);
      }
      if (/^(animation|transition)/.test(prop)) {
        assert.ok(
          stack.some(p => p == "@media (prefers-reduced-motion: no-preference)"),
          `${stack.join(" > ")}: ${decl}`
        );
      }
    } else {
      prelude += ch;
    }
  }
  assert.ok(keyframes > 0);
  // Nothing is hidden for a reveal unless motion.js has run.
  for (const [rule] of css.matchAll(/[^{}]*\[data-reveal\][^{}]*\{[^}]*\}/g)) {
    if (/opacity:\s*0/.test(rule)) assert.match(rule.split("{")[0], /\.js /, rule);
  }
});

test("the figures come from a verified manifest and are left out without one", async () => {
  const manifest = {
    issued: "2026-12-13T06:00:00Z",
    lists: [
      { id: "easylist", category: "ads", rules: 80000 },
      { id: "easyprivacy", category: "trackers", rules: 50000 },
      { id: "phishing-domains", category: "dangerous", rules: 300000 },
    ],
  };
  const stats = statsFrom(manifest);
  assert.deepEqual(
    { ...stats, rules: undefined },
    { issued: "2026-12-13", lists: 3, blockRules: 130000, dangerous: 300000, rules: undefined },
  );
  for (const lang of ["en", "ar"]) {
    const html = page(lang, stats);
    assert.ok(html.includes("130,000"), lang);
    assert.ok(html.includes("300,000"), lang);
    // Only the lists the bundle holds get a row.
    assert.equal((html.match(/<td class="num">/g) ?? []).length, 3, lang);
    assert.doesNotMatch(page(lang, null), /130,000|stats-title/, lang);
  }
  assert.ok(sourceLists().some(list => list.id == "easylist"));

  const warn = console.warn;
  console.warn = () => {};
  try {
    const answer = (status, body) => async () => new Response(body, { status });
    assert.equal(await fetchStats("https://example.invalid/", { fetchImpl: answer(503, "") }), null);
    assert.equal(await fetchStats("https://example.invalid/", { fetchImpl: answer(200, "{}") }), null);
    const offline = async () => {
      throw new Error("offline");
    };
    assert.equal(await fetchStats("https://example.invalid/", { fetchImpl: offline }), null);
  } finally {
    console.warn = warn;
  }
});
