/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's one script. The page is complete without it: every word and
// number is in the HTML, the pictures are drawn at their last frame, and
// styles.css hides nothing unless <html> has the class "js", which this file
// sets.
//
// Where the browser drives animations from the scroll (animation-timeline),
// styles.css does all the motion; this file sets "js" and marks with "is-in"
// what is already on screen, which then shows as it is. Elsewhere it also adds
// "is-in" to a [data-reveal] section or a .scene picture once it comes into
// view, and styles.css plays the same keyframes in time.
//
// With prefers-reduced-motion nothing is hidden and nothing moves.
//
// It also runs the main page's panel (site/build.mjs notice()). The panel is
// in the HTML hidden and empty; the owner sets its words, its link and whether
// it is on in Wasl's dashboard. This file asks Wasl's /api/panels (the
// panel's data-panels) once, with no cookies and no referrer, and gives up
// after 4 seconds. When the answer lists a panel with the id "sshield", its
// text in the page's language goes in as plain text, and its link is set only
// when it has a label and the address is a path on this page or https on a
// host data-hosts names. Then the panel and its close button show, unless the
// reader closed this version less than 30 days ago: a click keeps
// "<version>:<time>" under one localStorage key on this device, and a new
// version shows again. A failed request, an answer that does not read, or no
// panel for SShield shows nothing. Nothing about the reader is sent.

const PANEL_ID = "sshield";
const PANEL_KEY = "sshield-waitlist-panel-closed";
const PANEL_DAYS = 30;
const PANEL_WAIT = 4000;
const PANEL_MAX_BODY = 65536;
const PANEL_MAX_TEXT = 400;
const PANEL_MAX_LINK = 2048;

const isObject = value => value !== null && typeof value == "object" && !Array.isArray(value);

// The string for the page's language, trimmed, or "" when there is none or
// it is too long.
function pick(value, lang, max) {
  const s = isObject(value) && typeof value[lang] == "string" ? value[lang].trim() : "";
  return s.length <= max ? s : "";
}

// The link's address when the panel may lead there: a path on this page (one
// "/", never "//", no backslash, space or control character), or https on a
// host in `hosts`, where "*.name" matches only below the name. Else "".
function safeHref(value, hosts) {
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return "";
  if (value[0] == "/") return value[1] == "/" ? "" : value;
  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }
  if (url.protocol != "https:" || url.username || url.password || url.port) return "";
  const host = url.hostname;
  const under = name => host.length > name.length - 1 && host.endsWith(name.slice(1));
  return hosts.some(name => (name.startsWith("*.") ? under(name) : host == name)) ? url.href : "";
}

// SShield's panel from Wasl's answer, checked field by field, or null.
async function readPanel(url, lang, hosts) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PANEL_WAIT);
  try {
    const res = await fetch(url, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal: stop.signal });
    if (!res.ok) return null;
    const body = await res.text();
    if (body.length > PANEL_MAX_BODY) return null;
    const data = JSON.parse(body);
    const list = isObject(data) && Array.isArray(data.panels) ? data.panels : [];
    const p = list.find(item => isObject(item) && item.id === PANEL_ID);
    if (!p || !Number.isSafeInteger(p.version) || p.version < 0) return null;
    const text = pick(p.text, lang, PANEL_MAX_TEXT);
    if (!text) return null;
    const label = p.label == null ? "" : pick(p.label, lang, PANEL_MAX_TEXT);
    const link = p.link == null ? "" : pick(p.link, lang, PANEL_MAX_LINK);
    return { version: p.version, text, label, href: label && link ? safeHref(link, hosts) : "" };
  } catch {
    // Offline, refused by CORS or the CSP, too slow, or not JSON: no panel.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Whether the reader closed this version of the panel less than 30 days ago.
function closed(version) {
  let saved = "";
  try {
    saved = localStorage.getItem(PANEL_KEY) ?? "";
  } catch {
    // Storage blocked: the panel shows and its button still hides it.
  }
  const m = /^(\d{1,16}):(\d{1,16})$/.exec(saved);
  if (!m || Number(m[1]) != version) return false;
  const age = Date.now() - Number(m[2]);
  return age >= 0 && age < PANEL_DAYS * 864e5;
}

async function panel() {
  const box = document.getElementById("waitlist-panel");
  const url = box?.dataset.panels;
  if (!url || !("fetch" in window) || !("AbortController" in window)) return;
  const lang = document.documentElement.lang == "ar" ? "ar" : "en";
  const hosts = (box.dataset.hosts ?? "").split(" ").filter(Boolean);
  const p = await readPanel(url, lang, hosts);
  if (!p || closed(p.version)) return;
  box.querySelector(".notice-text").textContent = p.text;
  if (p.href) {
    const link = box.querySelector(".notice-link");
    link.textContent = p.label;
    link.href = p.href;
    link.hidden = false;
  }
  const close = box.querySelector(".notice-close");
  close.hidden = false;
  close.addEventListener("click", () => {
    box.hidden = true;
    try {
      localStorage.setItem(PANEL_KEY, `${p.version}:${Date.now()}`);
    } catch {
      // Not kept: the panel shows again on the next page.
    }
    // Focus was on the button, now gone: give it to the page's content.
    document.getElementById("main")?.focus({ preventScroll: true });
  });
  box.hidden = false;
}

panel().catch(() => {});

const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const byScroll = "CSS" in window && CSS.supports("animation-timeline: view()");

const inView = el => {
  const r = el.getBoundingClientRect();
  return r.top < innerHeight && r.bottom > 0;
};

function start() {
  const parts = [...document.querySelectorAll("[data-reveal], .scene")];
  const show = el => el.classList.add("is-in");
  // What is on screen at load shows at once, never caught half faded; the
  // rest when it comes in.
  parts.filter(inView).forEach(show);
  root.classList.add("js");
  if (byScroll) return;
  // Reduced motion: show everything now, so nothing stays hidden if the
  // reader turns motion back on later.
  if (still || !("IntersectionObserver" in window)) {
    parts.forEach(show);
    return;
  }
  const watch = new IntersectionObserver(
    entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        show(e.target);
        watch.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -20% 0px" }
  );
  parts.forEach(el => watch.observe(el));
}

if (document.readyState == "loading") document.addEventListener("DOMContentLoaded", start);
else start();
