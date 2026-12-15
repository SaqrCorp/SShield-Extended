/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// What site/build.mjs, site/pictures.mjs and site/waitlist-form.mjs write
// with: escaping, numbers and dates in the page's language, a Saqr Icons icon
// that fails loudly when its name is not in site/icons.mjs, and the arrow
// link.

import { ICONS } from "./icons.mjs";

export function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Arabic pages write Arabic-Indic digits (owner, 15 December 2026; docs/VOICE.md
// "Digits"); English pages write Western ones. Code, addresses and version
// numbers keep Western digits in both, so they are never passed through here.
export const locale = lang => (lang == "ar" ? "ar-EG-u-nu-arab" : "en-GB");
export const num = (lang, n) => new Intl.NumberFormat(locale(lang)).format(n);
export const day = (lang, iso, dateStyle = "long") =>
  new Intl.DateTimeFormat(locale(lang), { dateStyle, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export function icon(name, cls = "") {
  const body = ICONS[name];
  if (!body) {
    throw new Error(`site: no icon "${name}" in site/icons.mjs`);
  }
  return `<svg class="icon${cls ? ` ${cls}` : ""}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function more(href, text) {
  return `<a class="arrow-link" href="${href}"><span>${esc(text)}</span>${icon("arrow-right", "flip")}</a>`;
}

// The way back to where the reader came from: the arrow leads and points back.
export function back(href, text) {
  return `<a class="arrow-link" href="${href}">${icon("arrow-left", "flip")}<span>${esc(text)}</span></a>`;
}
