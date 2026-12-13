---
name: site-motion
description: The SShield page (site/) shows SShield in a browser, drawn in HTML and CSS, and its scenes play with the scroll through CSS scroll timelines; rules that keep it fast, still for readers who ask, and free of Sadim's name.
---

# The SShield page: pictures and scroll motion

Owner decision, 2026-12-13: the product sites should feel like real product sites, with scroll-based animation.
Research and measurements: `docs/research/2026-12-13-product-site-motion.md`.

- The pictures (`site/pictures.mjs`) are SShield's own places in a browser: the address bar button and count, the
  site panel, the dangerous-site page, Settings' SShield section. Drawn in HTML and CSS from SaqrCorp/SadimBrowser's
  shapes and words, never screenshots, never redrawn logos (`brand/sshield-icon.svg` as published).
- The browser is never named: Sadim stays off public pages until its beta is public ("The browser", «المتصفح»).
- The markup is the last frame. Without script, with `prefers-reduced-motion: reduce`, or before `motion.js` runs,
  nothing is hidden and nothing moves.
- Motion is CSS scroll timelines (`animation-timeline`), no library and no scroll listener. Where they are missing,
  `motion.js` adds `is-in` and the same keyframes play in time. A `@supports` query and `CSS.supports` choose the same
  path.
- Keyframes move only `opacity` and `transform`; every `animation` and `transition` sits inside
  `@media (prefers-reduced-motion: no-preference)`. `test/site.test.mjs` checks both.
- A moving part has the class `m`, a class `a-*` that sets its keyframes, and `--at` and `--len`: where it starts and
  how long it takes, as shares of its scene.
- Text in the pictures is 12 px or more at every width; a narrow picture drops the toolbar's extra buttons and
  Settings' rail rather than shrink.
- Numbers in the pictures come from the repository (`standardLists()`, `PICTURES` in `site/content.mjs`); no
  benchmark is quoted until SadimBrowser's `docs/SHIELD.md` section 9.2 is repeated on an optimised build.
- Budget: at most 180 KB transferred for each language's page.
- Redesign, 2026-12-13 (`docs/research/2026-12-13-site-redesign.md`): a large left-aligned headline with the product
  picture right under it, figures from the live signed manifest (`site/stats.mjs`, verified with `PINNED_KEYS`, left
  out when it does not verify), a table of every list with its licence, hairline rows, one gold accent. The deploy
  runs daily so the figures stay current. Never state a figure the signed bundle does not carry.
