/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The pictures of SShield in a browser, drawn in HTML and CSS: no screenshot to
// keep current, nothing from another origin, and every word in them is the
// browser's own (content.mjs `ui`, from SaqrCorp/SadimBrowser's shield.ftl and
// features.ftl). What they show follows that repository: SShield's button at
// the end of the address bar with the page's count and the site panel under it
// (pull request 39), the dangerous-site page (patches/0163, docs/SHIELD.md
// section 12.3) and Settings' SShield section (pull request 41). SShield's mark
// is brand/sshield-icon.svg as published, never redrawn; in light it sits on
// an ink disc, as in the browser, because its gold is under 3:1 on white.
//
// Each picture is one role="img" with a label that says what its last frame
// shows. The markup is that last frame: without motion, without script or with
// prefers-reduced-motion the reader sees the finished picture. Elements with
// the class "m" move (styles.css, "Scenes"); each also has a class "a-*" that
// names its keyframes and its place in the scene.

import { readFileSync } from "node:fs";

import { PICTURES } from "./content.mjs";
import { esc, icon } from "./html.mjs";

// The lists a browser uses at Standard: every list in sources.json but the
// annoyances, which only Strict adds (docs/SHIELD.md section 3).
export function standardLists() {
  const { lists } = JSON.parse(readFileSync(new URL("../sources.json", import.meta.url), "utf8"));
  return lists.filter(list => list.category != "annoyances").length;
}

// The date as the browser writes it, Intl's medium date in the page's language.
export function listsDate(lang) {
  return new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(PICTURES.listsDate));
}

const mark = (cls = "") => `<span class="mark${cls ? ` ${cls}` : ""}"><img src="/brand/sshield-icon.svg" alt="" width="16" height="16"></span>`;
const host = text => `<bdi class="url-host" dir="ltr">${esc(text)}</bdi>`;

function tabs(title) {
  return `<div class="win-tabs">
<span class="tab"><span class="tab-fav"></span><span class="tab-title">${esc(title)}</span>${icon("x", "tab-x")}</span>${icon("plus", "win-new")}
</div>`;
}

function toolbar(address, shield = "") {
  return `<div class="win-bar">
${icon("arrow-left", "flip")}${icon("arrow-right", "flip bar-extra")}${icon("rotate-cw", "bar-extra")}
<span class="url"><span class="url-site">${icon("sliders-horizontal")}</span>${address}${shield}</span>
${icon("menu")}
</div>`;
}

// Lines of an article, in the shape of text, with no words to read.
const lines = (n, cls = "") =>
  `<span class="lines${cls ? ` ${cls}` : ""}">${Array.from({ length: n }, () => `<span></span>`).join("")}</span>`;

// The address bar's SShield button with the page's count, and the site panel
// that opens under it. The count steps 1, 2, 3 as the page's ads and tracker
// are stopped; nothing shows at 0, as in the browser.
export function stagePicture(t) {
  const u = t.ui;
  const p = u.panel;
  const { ads, trackers } = PICTURES.counts;
  const total = ads + trackers;
  const digits = Array.from({ length: total }, (_, i) => `<span>${i + 1}</span>`).join("");
  const shield = `<span class="url-shield">${mark()}<span class="tally m a-tally"><span class="tally-strip m a-count">${digits}</span></span></span>`;
  return `<div class="pic pic-stage" role="img" aria-label="${esc(t.browser.label)}">
<div class="win">
${tabs(u.tab)}
${toolbar(host(PICTURES.host), shield)}
<div class="win-body">
<div class="page">
<span class="page-title"></span>
${lines(4)}
<span class="page-photo"></span>
${lines(5)}
<span class="ad ad-top m a-ad1"><span>${esc(u.ad)}</span></span>
<span class="ad ad-side m a-ad2"><span>${esc(u.ad)}</span></span>
</div>
<div class="panel m a-panel">
<p class="panel-head">${mark()}<span>SShield</span></p>
<p class="panel-row"><span class="panel-text"><span class="panel-label">${esc(p.site)}</span><span class="panel-desc">${esc(p.siteText)}</span></span><span class="switch is-on"></span></p>
<ul class="panel-counts">
<li><span>${esc(p.ads)}</span><span class="panel-n">${ads}</span></li>
<li><span>${esc(p.trackers)}</span><span class="panel-n">${trackers}</span></li>
</ul>
<ul class="panel-hosts">${PICTURES.blockedHosts.map(h => `<li>${host(h)}</li>`).join("")}</ul>
<p class="panel-button">${esc(p.settings)}</p>
</div>
</div>
</div>
</div>`;
}

// The dangerous-site page: the address arrives, the page is stopped, the
// warning shows, and its details open.
export function dangerPicture(t) {
  const w = t.ui.warning;
  const [before, after] = w.detail.split("{host}");
  return `<div class="pic pic-danger" role="img" aria-label="${esc(t.danger.label)}">
<div class="win">
${tabs(w.title)}
${toolbar(`<span class="url-type">${host(PICTURES.dangerHost)}<span class="url-cover m a-type"></span></span>`)}
<div class="win-body">
<span class="load m a-load"></span>
<div class="warn m a-warn">
${icon("triangle-exclamation-point", "warn-icon")}
<p class="warn-title">${esc(w.title)}</p>
<p class="warn-text">${esc(w.text)}</p>
<p class="warn-actions"><span class="warn-btn warn-details m a-press">${esc(w.details)}</span><span class="warn-btn warn-back">${esc(w.back)}</span></p>
<div class="warn-more m a-more">
<p>${esc(before)}${host(PICTURES.dangerHost)}${esc(after)}</p>
<p class="warn-link">${esc(w.report)}</p>
</div>
</div>
</div>
</div>
</div>`;
}

// Settings with SShield's own section: the rail's pill lands on SShield, the
// section's rows arrive, and Check now shows "Checking" before the lists' date
// comes back. The pill carries its own copy of the item, in the colour on the
// accent, so the item underneath never needs to change colour.
export function prefsPicture(t, lang) {
  const s = t.ui.prefs;
  const railIcons = ["settings", "search", "shield-check", "lock", "globe"];
  const rail = s.rail
    .map((name, i) => `<li>${icon(railIcons[i])}<span>${esc(name)}</span></li>${i == 1 ? `<li class="rail-gap"></li>` : ""}`)
    .join("");
  const pill = `<span class="rail-pill m a-pill">${icon(railIcons[2])}<span>${esc(s.rail[2])}</span></span>`;
  const check = on => `<span class="box${on ? " is-on" : ""}"></span>`;
  const radio = on => `<span class="radio${on ? " is-on" : ""}"></span>`;
  return `<div class="pic pic-prefs" role="img" aria-label="${esc(t.settings.label)}">
<div class="win">
${tabs(s.title)}
${toolbar(host("about:preferences"))}
<div class="win-body prefs">
<div class="rail"><ul>${rail}</ul>${pill}</div>
<div class="pane">
<p class="pane-title m a-row1">${mark()}<span>SShield</span></p>
<div class="card m a-row2">
<p class="pref">${check(true)}<span>${esc(s.enabled)}</span></p>
<p class="pref-label">${esc(s.level)}</p>
<p class="pref">${radio(true)}<span class="pref-text"><span>${esc(s.standard)}</span><span class="pref-desc">${esc(s.standardText)}</span></span></p>
<p class="pref pref-wide">${radio(false)}<span class="pref-text"><span>${esc(s.strict)}</span><span class="pref-desc">${esc(s.strictText)}</span></span></p>
</div>
<div class="card m a-row3">
<div class="pref pref-status"><span class="status"><span class="status-now m a-done"><span>${esc(s.lists.replace("{date}", listsDate(lang)))}</span><span class="pref-desc">${esc(s.inUse.replace("{n}", standardLists()))}</span></span><span class="status-was m a-checking"><span>${esc(s.checking)}</span></span></span><span class="pref-btn m a-check">${esc(s.checkNow)}</span></div>
<p class="pref">${check(true)}<span>${esc(s.dangerous)}</span></p>
<p class="pref pref-wide"><span class="pref-text"><span>${esc(s.exceptions)}</span><span class="pref-desc">${esc(s.none)}</span></span></p>
</div>
</div>
</div>
</div>
</div>`;
}
