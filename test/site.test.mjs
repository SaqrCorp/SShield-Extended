/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The SShield page (site/): both languages say the same things, the pages load
// nothing from another origin and run only /motion.js, and the words follow
// the house rules.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build } from "../site/build.mjs";
import { content } from "../site/content.mjs";
import { ICONS } from "../site/icons.mjs";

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

test("every icon the pages draw is in site/icons.mjs, and no other", () => {
  const source = readFileSync(new URL("../site/build.mjs", import.meta.url), "utf8");
  const used = new Set([...source.matchAll(/icon\("([a-z-]+)"/g)].map(m => m[1]));
  assert.deepEqual([...used].sort(), Object.keys(ICONS).sort());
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
