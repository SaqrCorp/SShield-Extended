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
