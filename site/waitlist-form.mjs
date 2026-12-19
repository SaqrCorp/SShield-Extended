/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The waitlist's form, one copy for both places that write it: site/build.mjs
// puts it empty on /waitlist/ and /ar/waitlist/, and site/worker/waitlist.mjs
// writes it again into that page when a post comes back wrong, with what was
// typed and ticked and each error beside its field (WCAG 3.3.1): the message
// is the field's description (aria-describedby), the field is aria-invalid,
// and the first field in error takes focus. A plain form post; it needs no
// script. The features' names are waitlist/features.json's, the same names the
// emails use.

import FEATURE_FILE from "../waitlist/features.json" with { type: "json" };
import { EMAIL, LINKS } from "./content.mjs";
import { esc, icon, more } from "./html.mjs";

const EXAMPLE = "name@example.com";

const error = (id, html) => `<p class="wl-error" id="${id}">${icon("triangle-exclamation-point")}<span>${html}</span></p>`;

/**
 * t: the page's words (content.mjs). typed: { email, features } as posted.
 * problems: { email, features }, true for each field in error.
 */
export function waitlistForm(t, { typed = { email: "", features: [] }, problems = {} } = {}) {
  const w = t.waitlist;
  const f = w.form;
  const name = id => FEATURE_FILE.features.find(x => x.id == id).name[t.lang];
  const mail = `<a href="${LINKS.email}">${EMAIL}</a>`;
  const fill = text => esc(text).split("{email}").join(mail);
  const focusBox = problems.features;
  const items = w.features
    .map((x, i) => {
      const checked = typed.features.includes(x.id) ? " checked" : "";
      const invalid = problems.features ? ` aria-invalid="true"${focusBox && i == 0 ? " autofocus" : ""}` : "";
      return `<li>
          <label class="wl-item">
            <input type="checkbox" name="feature" value="${x.id}"${checked}${invalid}>
            <span class="wl-text"><span class="wl-name">${esc(name(x.id))}</span><span class="wl-desc">${esc(x.text)}</span></span>
          </label>
        </li>`;
    })
    .join("\n        ");
  const value = typed.email ? ` value="${esc(typed.email)}"` : "";
  const emailInvalid = problems.email ? ` aria-invalid="true" aria-describedby="wl-email-error"${focusBox ? "" : " autofocus"}` : "";
  const example = `<bdi dir="ltr">${EXAMPLE}</bdi>`;
  return `<form class="wl-form" method="post" action="/waitlist/join" aria-labelledby="join-title">
      <input type="hidden" name="lang" value="${t.lang}">
      <fieldset class="wl-features"${problems.features ? ' aria-describedby="wl-features-error"' : ""}>
        <legend class="wl-legend">${esc(f.features)}</legend>
        ${problems.features ? error("wl-features-error", esc(f.errors.features)) : ""}
        <ul class="wl-list">
        ${items}
        </ul>
      </fieldset>
      <div class="wl-side">
        <h2 class="wl-join" id="join-title">${esc(f.title)}</h2>
        <div class="wl-field">
          <label class="wl-label" for="wl-email">${esc(f.email)}</label>
          ${problems.email ? error("wl-email-error", esc(f.errors.email).split("{example}").join(example)) : ""}
          <input type="email" name="email" required maxlength="254" autocomplete="email" inputmode="email" dir="ltr" spellcheck="false" id="wl-email"${value}${emailInvalid}>
        </div>
        <div class="wl-trap" aria-hidden="true">
          <label>${esc(f.trap)} <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
        </div>
        <button class="btn btn-gold wl-submit" type="submit"><span>${esc(f.submit)}</span>${icon("arrow-right", "flip go")}</button>
        <ul class="wl-promise">
          ${w.promise.map(line => `<li>${fill(line)}</li>`).join("\n          ")}
        </ul>
        <p class="note wl-kept">${icon("lock")}<span>${esc(w.kept)}</span></p>
        ${more(LINKS.commercial, w.terms)}
      </div>
    </form>`;
}

// The form in a built page, for the Worker to replace. A form holds no other form.
export const FORM_IN_PAGE = /<form class="wl-form"[\s\S]*?<\/form>/;
