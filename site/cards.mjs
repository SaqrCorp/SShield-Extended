/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The link preview cards and the site icons: which card each page shows and
// what it says. Every line on a card is a string the page already writes
// (site/content.mjs), and each card's alt text in content.mjs names the same
// lines. site/scripts/og.mjs draws the PNGs into site/public/ (run by hand,
// then commit them); site/build.mjs writes the tags; test/site.test.mjs checks
// that the files are there, their size, and that each alt names every line.

import { content } from "./content.mjs";

export const CARD = { width: 1200, height: 630, type: "image/png" };

// kind: "home" or "waitlist". The headline stands alone at the top, with no
// small label over it (owner, 2026-12-16); sub (when there is one) under it,
// foot at the bottom with the company's name across from it.
export function card(lang, kind) {
  const t = content[lang];
  const base = { lang, dir: t.dir, file: `/og/${kind}-${lang}.png`, foot: t.card.foot, company: t.footer.company.label };
  if (kind == "waitlist") {
    const w = t.waitlist;
    return { ...base, headline: w.title, sub: "", alt: w.meta.imageAlt };
  }
  // The mark and name sit above; the card's own words (content.mjs card) under them.
  return { ...base, headline: t.card.line, sub: t.card.sub, alt: t.meta.imageAlt };
}

export const CARDS = ["en", "ar"].flatMap(lang => ["home", "waitlist"].map(kind => card(lang, kind)));

// The lines a card shows, for its alt text to name.
export const cardLines = c => [c.headline, c.sub, c.foot, c.company].filter(Boolean);

// The site icons site/scripts/og.mjs draws from brand/sshield-icon.svg.
// opaque: on SShield's ink, as iOS and the manifest want them; maskable keeps
// the mark inside the middle 60%, so any mask shape leaves it whole.
export const ICON_FILES = {
  favicon32: { file: "/icons/favicon-32.png", size: 32 },
  favicon48: { file: "/icons/favicon-48.png", size: 48 },
  icon192: { file: "/icons/icon-192.png", size: 192, opaque: true },
  icon512: { file: "/icons/icon-512.png", size: 512, opaque: true },
  maskable512: { file: "/icons/maskable-512.png", size: 512, opaque: true, maskable: true },
  apple: { file: "/apple-touch-icon.png", size: 180, opaque: true },
  ico: { file: "/favicon.ico", sizes: [16, 32, 48] },
};

// SShield's ink (site/public/styles.css --ink), the ground of every opaque
// icon and card.
export const INK = "#14171d";
