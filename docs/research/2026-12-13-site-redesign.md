# The SShield page: redesign from security product sites (2026-12-13)

Why the page at https://secure.sshield.workers.dev/ was rebuilt on 2026-12-13, what it was rebuilt from, and what it
now states. Sites were captured on 2026-12-13 at 1280 x 800 and 390 x 844 with headless Chromium. This file is
internal: public copy never names another product (`AGENTS.md`, section 5). The pictures and their scroll motion
stay as decided in `2026-12-13-product-site-motion.md`.

## What the old page got wrong

- A centred, text-only first screen: no product in view until the second scroll.
- Bands of the same weight one after another, so nothing led.
- Pictures with grey bars where the page's text should be, which read as a wireframe.
- The snippet overflowed its box on a phone.
- Few numbers, and none from the bundle clients actually download.

## What was looked at

| Site | What carries the page | Taken |
| --- | --- | --- |
| ublockorigin.com, github.com/gorhill/uBlock | Plain words, the lists named in a table with their licences | The lists table, with rules and licence per list |
| brave.com/shields | One big statement, the shield's panel shown in place | The site panel beside the claim |
| malwarebytes.com/browserguard | The warning page shown whole | The dangerous-site page as its own section |
| adguard.com | Dense, plain copy per feature | One short paragraph per section |
| nextdns.io | Counts as proof, stated flatly | Figures from the signed bundle |
| proton.me/vpn | The privacy claim in one line, backed by what is open | "Checks run on the device" with the code linked |
| one.one.one.one | A short first screen, one action | Two actions in the hero |
| mullvad.net/en/browser | No adjectives, what it does and how to check it | Links to the files that prove each claim |
| duckduckgo.com/app | The product in a frame under the headline | The browser picture right under the hero |
| linear.app, vercel.com | A large left-aligned headline, restrained colour, hairline rows | The type scale, the grid, one accent |

## Decision

- The first screen is a large left-aligned headline with the claim beside it, two actions (the code, the signed
  manifest) and the current bundle's date and list count; the browser picture follows at once.
- The figures (rules for ads and trackers, dangerous addresses and links, lists, hours between checks) come from the
  live manifest at build time, verified with `lib/rules.mjs` and `PINNED_KEYS` (`site/stats.mjs`). When it cannot be
  read or verified, the build leaves the figures out and the page stands without them. The deploy runs once a day so
  they stay current.
- The lists table names every list in the bundle with its kind, level, rules and licence, from `sources.json`.
- The crawler, privacy, how a bundle is made, developers (a dark band with the snippet), the licence and badge, and
  what is planned follow as hairline rows, no cards.
- One accent, SShield's gold; the pictures keep the browser's own colours (`.agents/memory/site-motion.md`).
- The header uses the published wordmark: `brand/sshield-logo-light.svg` on light grounds, `brand/sshield-logo.svg`
  on dark ones.

## Measured (local build, headless Chromium, scrolled to the end)

| Page | HTML (gzip) | CSS (gzip) | Fonts | Total transferred |
| --- | --- | --- | --- | --- |
| `/` | 8.7 KB | 9.4 KB | Inter, Plex Arabic 400 (the language link) | 112 KB |
| `/ar/` | 9.8 KB | 9.4 KB | Plex Arabic 400 and 600, Inter | 157 KB |

Both are under the 180 KB budget.
