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

// Motion (owner, 2026-12-17: life and motion). Only for a reader who has not
// asked for less motion, and only with this script, so the page is whole and
// still without it: a drawing acts out what it shows once it comes into view
// (on), and the hero's stage breathes and replays its story (live). That runs
// longer than five seconds, so a pause button shows (WCAG 2.2.2), and it also
// pauses while the hero is off screen (off) or the tab is hidden (away).
const root = document.documentElement;
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  root.classList.add("live");
  const seen = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("on");
        seen.unobserve(entry.target);
      }
    },
    { threshold: 0.35 }
  );
  for (const drawing of document.querySelectorAll(".scene")) seen.observe(drawing);
  const hero = document.querySelector(".hero-shot");
  if (hero) new IntersectionObserver(([entry]) => root.classList.toggle("off", !entry.isIntersecting)).observe(hero);
  document.addEventListener("visibilitychange", () => root.classList.toggle("away", document.hidden));
  const pause = document.querySelector(".pause");
  if (pause) {
    pause.hidden = false;
    pause.addEventListener("click", () => {
      const still = pause.getAttribute("aria-pressed") != "true";
      pause.setAttribute("aria-pressed", String(still));
      root.classList.toggle("still", still);
    });
  }
}
