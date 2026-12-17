/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's one script. Every page is whole without it: the menus are
// <details> and open without script. This file closes them the way a menu
// bar does: opening one closes the others, and a click outside, a link inside
// or Escape closes the open one. It also starts the page's motion (below). It
// sends nothing.

const menus = () => document.querySelectorAll("details[data-menu][open]");

function closeMenus(except = null) {
  for (const menu of menus()) if (menu !== except) menu.open = false;
}

for (const menu of document.querySelectorAll("details[data-menu]")) {
  menu.addEventListener("toggle", () => {
    if (menu.open) closeMenus(menu);
  });
}

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const open = [...menus()];
  if (!open.length) return;
  closeMenus();
  open[0].querySelector("summary")?.focus();
});

document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target?.closest("details[data-menu]") || target.closest("details[data-menu] a")) closeMenus();
});

// Motion (styles.css, "Motion"). A part waits hidden only under .js, so the
// page is whole without this script. A data-reveal part, or a section
// drawing, is marked is-in the first time it comes into view and is not
// watched again; without IntersectionObserver everything is in at once. The
// hero's story plays from the first paint; while the hero is out of view it is
// is-waiting, so it plays again from the top when it comes back.
const root = document.documentElement;
root.classList.add("js");
const parts = document.querySelectorAll("[data-reveal], .scene");
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        seen.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  for (const part of parts) seen.observe(part);
  const hero = document.querySelector(".hero-shot");
  if (hero) {
    new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.4) hero.classList.remove("is-waiting");
        else if (!entry.isIntersecting) hero.classList.add("is-waiting");
      },
      { threshold: [0, 0.4] }
    ).observe(hero);
  }
} else {
  for (const part of parts) part.classList.add("is-in");
}
