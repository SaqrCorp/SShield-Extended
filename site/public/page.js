/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's one script. Every page is whole without it: the menus are
// <details> and open without script. This file only closes them the way a
// menu bar does: opening one closes the others, and a click outside, a link
// inside or Escape closes the open one. It moves nothing and sends nothing.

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
