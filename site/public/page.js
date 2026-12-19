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

// The scenes (site/scenes.mjs, scenes-<lang>.css). A scene waits on its first
// frame until it is nearly all in view (85 %, or half when the window is too
// short for that); then it plays once (is-on) and rests on its last frame. One
// plays at a time (docs/MOTION.md): the first on the page that is in view and
// has not ended, so the next waits for it to end or leave, and while that one
// is paused nothing moves. A scene stops where it is while less than half of
// it is in view or the tab is hidden, and goes on from there when it is back.
// Once ended, it goes back to its first frame when it is wholly out of view,
// where the change is not seen, and so plays again when it comes back. The two
// long ones have a button: it pauses (is-held) and plays, and after the end
// plays again; a pause stays until the button is pressed.
const scenes = [...document.querySelectorAll(".sn")];
const shown = new Set();
const sceneAnimations = scene => scene.getAnimations({ subtree: true });

function run() {
  const next = document.hidden ? null : scenes.find(s => shown.has(s) && !s.classList.contains("is-done"));
  for (const scene of scenes) scene.classList.toggle("is-on", scene == next && !scene.classList.contains("is-held"));
}

function label(scene) {
  const button = scene.querySelector(".sn-btn");
  if (!button) return;
  const state = scene.classList.contains("is-done") ? "again" : scene.classList.contains("is-held") ? "play" : "pause";
  button.textContent = button.dataset[state];
}

function restart(scene) {
  for (const animation of sceneAnimations(scene)) animation.currentTime = 0;
  scene.classList.remove("is-done", "is-held");
  label(scene);
}

for (const scene of scenes) {
  scene.addEventListener("animationend", () => {
    if (scene.classList.contains("is-done") || !sceneAnimations(scene).every(a => a.playState == "finished")) return;
    scene.classList.add("is-done");
    label(scene);
    run();
  });
  scene.querySelector(".sn-btn")?.addEventListener("click", () => {
    if (scene.classList.contains("is-done")) restart(scene);
    else scene.classList.toggle("is-held");
    label(scene);
    run();
  });
}

if ("IntersectionObserver" in window) {
  const view = new IntersectionObserver(
    entries => {
      for (const { target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds } of entries) {
        const short = rootBounds && boundingClientRect.height * 0.85 > rootBounds.height;
        if (intersectionRatio >= (short ? 0.5 : 0.85)) shown.add(target);
        else if (intersectionRatio < 0.5) shown.delete(target);
        if (!isIntersecting && target.classList.contains("is-done")) restart(target);
      }
      run();
    },
    { threshold: [0, 0.5, 0.85] }
  );
  for (const scene of scenes) view.observe(scene);
} else {
  for (const scene of scenes) shown.add(scene);
}
run();
document.addEventListener("visibilitychange", run);
