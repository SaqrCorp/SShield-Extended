# The SShield page: pictures and scroll motion (2026-12-13)

Why the page at https://secure.sshield.workers.dev/ shows SShield in a browser and moves as the reader scrolls, and how
it does that without a library. The owner asked on 2026-12-13 for the product sites to feel like real product sites,
with scroll-based animation. Sites were captured on 2026-12-13 at 1280 x 800, at four scroll depths, with headless
Chromium; sizes are what that capture transferred and change with every visit. This file is internal: public copy
never names another product (`AGENTS.md`, section 5).

## What was looked at

| Site | What carries the page | Motion built with | Capture |
| --- | --- | --- | --- |
| google.com/chrome | Large type, product UI in frames, a step at a time | GSAP, ScrollTrigger, Lottie; 18 `animation-timeline` rules | 39.2 MB |
| cloudflare.com | Diagrams that draw as they come in | CSS `view()` and `scroll()` timelines, no library | 6.0 MB |
| arc.net (now "A farewell to Arc") | The browser's own UI rebuilt in HTML, not screenshots | CSS, 1 `animation-timeline` rule | 1.5 MB |
| apple.com/safari | Device frames with the real interface, very large type | Script | 2.9 MB |
| 1password.com | Rive animations of the app | Rive; 39 reduced-motion rules | 2.7 MB |
| protonvpn.com, proton.me/pass | Rive and video of the apps | Rive, IntersectionObserver | 3.4 MB, 1.9 MB |
| brave.com | Comparison cards, Lottie | Lottie | 0.7 MB |
| firefox.com | Illustrations and a mascot | CSS; 15 reduced-motion rules | 0.9 MB |
| vivaldi.com | Real screenshots of the interface | IntersectionObserver | 30.5 MB |
| zen-browser.app | Five videos | Video | 28.0 MB |
| opera.com | Stock photos, a survey pop-up | Script | 1.5 MB |

What makes a product page feel real, from these: the product's own interface, large and legible, doing one thing at a
time beside one short line that names it; the interface rebuilt in HTML (Arc) reads sharper than screenshots and
stays current with the product. What to avoid: cookie walls and survey pop-ups over the first screen, video and
animation runtimes that cost megabytes, mascots, testimonials, superlatives and comparisons with named competitors.

## Decision

- **Pictures:** SShield's four places in a browser drawn in HTML and CSS (`site/pictures.mjs`): the address bar
  button with the page's count, the site panel, the dangerous-site page and Settings' SShield section. Their shapes
  and words come from SaqrCorp/SadimBrowser (pull requests 39 and 41, `shield.ftl`, `docs/SHIELD.md` section 12.3).
  The browser is not named, because Sadim is not public yet. No raster image: the pictures, their styles and the motion add
  about 6 KB transferred to each page (English page: HTML 3.2 to 6.1 KB, CSS 4.1 to 7.4 KB, brotli) and scale to any screen.
- **Motion:** CSS scroll-driven animations (`animation-timeline` with `view()` and named view timelines), no library
  and no scroll listener. The first scene holds on screen for three screens while its captions take turns; the other
  two play as their picture crosses the screen. Scrolling back plays them backwards. Keyframes move only `opacity` and
  `transform`, so the compositor runs them and nothing shifts the layout.
- **Where scroll timelines are missing**, `site/public/motion.js` adds `is-in` as each scene comes into view and the
  same keyframes play once in time. Chrome and Edge have had scroll timelines since 115 and Safari since 26 (its
  release notes); Firefox is reported to turn them on by default in 159 (third-party posts, UNVERIFIED). Either way a
  `@supports` query picks the path.
- **Still readers:** with `prefers-reduced-motion: reduce`, without script, or before `motion.js` runs, the page is
  its last frame: ads gone, count 3, panel open, warning and details shown, Settings filled in.
- **Numbers in the pictures** come from the repository: 12 lists at Standard (`sources.json` without the annoyances,
  `standardLists()`), the lists dated 12 December 2026 (the first live bundle). SadimBrowser's blocking benchmark is
  not quoted: its `docs/SHIELD.md` section 9.2 asks for a repeat on an optimised build first.

## Measured (local build, Lighthouse 12, mobile, default throttling, median of 3)

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS | Transferred | Requests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` before | 100 | 100 | 100 | 100 | 1091 ms | 1609 ms | 0 ms | 0 | 101.4 KB | 9 |
| `/` after | 100 | 100 | 100 | 100 | 1100 ms | 1625 ms | 0 ms | 0 | 107.3 KB | 9 |
| `/ar/` before | 99 | 100 | 100 | 100 | 1520 ms | 1820 ms | 0 ms | 0 | 146.6 KB | 10 |
| `/ar/` after | 99 | 100 | 100 | 100 | 1532 ms | 1832 ms | 0 ms | 0 | 152.8 KB | 10 |

Scrolling from the top through the three scenes at 390 x 844 (2x) with the CPU slowed four times in Chromium: 438
frames in English and 432 in Arabic, median and 95th percentile 16.7 ms, none over 33 ms.

Budget: at most 180 KB transferred for each language's page. The fonts are most of it (Inter 47.4 KB, IBM Plex Sans
Arabic 42.0 and 44.8 KB).

## Not verified

- Smoothness on a mid-range phone was only approximated with CPU throttling in desktop Chromium, not on a phone.
- The Firefox path was checked by hiding scroll-timeline support from Chromium, not in Firefox.
- The Arabic in the pictures needs a native read, like the rest of the page.
