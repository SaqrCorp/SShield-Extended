/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's motion that CSS cannot do alone, as on the Sadim website. The page
// is complete without it: every word and number is in the HTML, and styles.css
// hides nothing unless <html> has the class "js", which this file sets.
//
// - [data-reveal]: "is-in" once it comes into view (styles.css fades it up).
// - [data-count]: the hero picture's count, from 0 when its ads are blocked.
//
// With prefers-reduced-motion, everything shows at once and nothing counts.

const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// When the hero picture blocks its ads, in ms after load (styles.css, Motion).
const BLOCKED_AT = 2300;
const COUNT_MS = 900;

const inView = el => {
  const r = el.getBoundingClientRect();
  return r.top < innerHeight && r.bottom > 0;
};

function countUp(el, delay) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to)) return;
  const final = el.textContent;
  el.textContent = "0";
  setTimeout(() => {
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      el.textContent = p < 1 ? String(Math.round(to * (1 - (1 - p) ** 3))) : final;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, delay);
}

function start() {
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  const show = el => el.classList.add("is-in");
  // What is on screen at load shows at once; the rest when it comes in.
  reveals.filter(inView).forEach(show);
  root.classList.add("js");
  if (still || !("IntersectionObserver" in window)) {
    reveals.forEach(show);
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
    { rootMargin: "0px 0px -8% 0px" }
  );
  reveals.forEach(el => watch.observe(el));
  for (const el of document.querySelectorAll(".demo [data-count]")) countUp(el, BLOCKED_AT);
}

if (document.readyState == "loading") document.addEventListener("DOMContentLoaded", start);
else start();
