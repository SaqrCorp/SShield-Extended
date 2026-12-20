/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// What site/build.mjs and site/waitlist-form.mjs write with: escaping, a
// Saqr Icons icon that fails loudly when its name is not in site/icons.mjs,
// and the arrow links.

import { ICONS } from "./icons.mjs";

export function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function icon(name, cls = "") {
  const body = ICONS[name];
  if (!body) {
    throw new Error(`site: no icon "${name}" in site/icons.mjs`);
  }
  return `<svg class="icon${cls ? ` ${cls}` : ""}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${body}</svg>`;
}

// The same words without a way off the site. The page's own data says where it
// came from, and a product page that hands the reader to a repository to check
// it reads as a repository rather than as a product.
export function words(text) {
  return `<p class="figure-words">${esc(text)}</p>`;
}

export function more(href, text) {
  return `<a class="arrow-link" href="${href}"><span>${esc(text)}</span>${icon("arrow-right", "flip go")}</a>`;
}

// The way back to where the reader came from: the arrow leads and points back.
export function back(href, text) {
  return `<a class="arrow-link" href="${href}">${icon("arrow-left", "flip go-back")}<span>${esc(text)}</span></a>`;
}
