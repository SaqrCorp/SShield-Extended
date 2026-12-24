# AGENTS.md: SShield-Extended

A short map for anyone, person or agent, changing this repository. What SShield is and how to run it: `README.md`.
How the blocker and the signed bundles work: `docs/SHIELD.md`. How Saqr Tech's own sites, mail and dashboards are
secured: `docs/SECURITY-BASELINE.md`.

## Commands

| Task | Command |
| --- | --- |
| Tests (as CI) | `node --test test/*.test.mjs`; `node tools/brands.mjs --check`; `cargo test --locked` in `engine/` |
| Profiles | `node tools/profiles.mjs catalogue`; `node tools/profiles.mjs check <file>` (`docs/PROFILES.md`) |
| Crawler | `npm ci && npm test` in `crawler/` and `crawler-worker/` |
| Brand list | edit `crawler/data/brands.json`, then `node tools/brands.mjs` (writes `lib/brands.mjs`) |
| Look-alike table | `node tools/confusables.mjs confusables.txt` (Unicode's UTS #39 file; the tool says where), pasted into `lib/lookalike.mjs` and `crawler/src/domain.mjs` |
| Page | `node site/build.mjs` (writes `site/dist/`); `node site/scripts/numbers.mjs` measures its numbers again |
| Zone baseline | `node tools/zone-baseline.mjs` (plan), `--apply` (writes; owner only, needs `CLOUDFLARE_API_TOKEN`) |
| Site audit | `node tools/site-audit.mjs [--out DIR]`; daily in `.github/workflows/site-audit.yml` |
| A Worker bundle | `npx wrangler@4.173.1 deploy --dry-run -c <dir>/wrangler.toml` |

## Layout

| Path | What it is |
| --- | --- |
| `engine/` | Rust: the engine over Brave's adblock crate and the dangerous-site lookup |
| `lib/` | Bundle format and signatures (`rules.mjs`), dangerous-list parsing shared by tools and the edge (`danger.mjs`), look-alike checks, `hosts.mjs` (reads `server.json`) |
| `tools/` | Build, sign, publish and check bundles; `zone-baseline.mjs` and `site-audit.mjs` for Saqr Tech's own services |
| `edge/` | Headers, request guard, rate limit and dangerous-link check for any Worker (`edge/README.md`) |
| `mail/mta-sts/` | The MTA-STS policy and the Worker that serves it |
| `accounts/` | Account protection any product can copy (`docs/ACCOUNTS.md`) |
| `profiles/` | The settings a product keeps for each surface it protects, and the profiles built on them (`docs/PROFILES.md`) |
| `crawler/`, `crawler-worker/` | The dangerous-site crawler and its free Worker (`docs/DETECTION.md`) |
| `site/` | The SShield page and its waitlist Worker |
| `server.json` | The one place for Saqr Tech's public addresses, the contact and the operator |
| `baseline.json` | What the zone, the mail domain and each site must have; the watcher's site list. The zone's name is `server.json`'s `zone` |
| `test/` | Node tests for all of the above |
| `docs/HANDOVER.md` | For a new engineer: where each Worker lives and on which account, every secret and variable, what a move changes, the tools that check the zone after it, the open risks; links the company kit in SaqrCorp/SadimBrowser-internal `handover/` |

## Rules that are easy to break

- **Task first** (owner, 2026-12-16). People come to get something done, not to read about the product. The first
  screen does the main task: on the page, the way to get SShield (Sadim's download), straight after the one line,
  with no line under it: the button names Sadim and its arrow says it leaves the page, and Sadim's download page
  names the platforms (changed 2026-12-17 from "what the click opens and where Sadim runs said before the click").
  Every change removes steps: no account
  before a result unless the task needs one; limits shown before the person starts, never after (a form says what
  it needs before it is sent); after a result, the next action is one click; text inside the product (Sadim's
  SShield panel, the warning page, Settings) is instructions and results, never selling SShield: no tab, prompt or
  count the person did not ask for. Marketing pages keep the product one click away, and nothing on them waits for
  an animation. Judge a change by steps and seconds from landing to done (`docs/research/2026-12-16-task-first.md`).
- **Site** (owner, 2026-12-16). One fixed outcome headline that never lists products or rotates; Sadim's download is
  the first button. Nothing in the first screen that cannot be had today (no waitlist bar, no panel), and no versions,
  checksums, limits or counts above the fold; a count of zero is hidden. Below the fold, numbers are measured only
  (owner, 2026-12-17), each beside its source and its date, from `site/numbers.json` (`node site/scripts/numbers.mjs`
  measures them again); this week's number carries its publishing runs as bars, added above a line and removed
  below it, its label saying the same in words (2026-12-18), and on a phone the bars are left out. Headings are
  actions a person does or gets,
  each reassurance is said once, and the product is shown doing the thing. Other Saqr Tech products appear in the
  footer only. No small label above a heading (owner, 2026-12-16): no eyebrow, kicker or overline, no gold line with
  a small word over an H1 or a section heading; the heading opens its block. Buttons are fills, not outlines; the
  focus ring is for keyboards only. A globe and language-name menu sits at the header's end and in the footer; the
  phone has a menu button, and there the language menu is in the footer only. The home page is one ink surface: space
  and hairlines part it, no boxes or bands; only the footer changes colour. An inner page opens on the same ink and
  goes on in the page's colour, its controls in soft fills. One motion system (owner, 2026-12-17: as
  coherent as the reference sites he had recorded; replaces the same day's "life and motion"), the one every Saqr
  Tech site follows, from SaqrCorp/saqrcorp.github.io `docs/research/2026-12-17-motion-references.md`, checked
  against 16 security sites on 2026-12-18 (`docs/research/2026-12-18-security-site-references.md`). Three kinds of
  movement, no others. *Arrive*: a part fades in and rises `--rise` (1rem) once, in `--dur-slow` (500 ms) on
  `--ease-out` (Dust's measured `cubic-bezier(0.215, 0.61, 0.355, 1)`), the first time it comes into view; parts that
  belong together arrive `--stagger` (80 ms) apart in reading order (`data-reveal="1"` to `"4"`, marked `is-in` by
  `page.js`, which then stops watching them); the week's bars grow once from their line as their number arrives
  (`wipe`, with `--wipe: 1 0`), so a measured number is drawn, never counted up. Nothing scrubs with the scroll: no
  `animation-timeline`. *Show the product working*: the hero plays SShield's job once from the first paint, one beat
  at a time (`s1` to `s12`: the two ad slots struck, the two trackers arriving and struck, each pin with its note),
  and rests by 3.9 s, so it needs no pause control; it plays again only when it comes back into view. The privacy
  drawing plays its beats once as it comes in (`b`, `w`, `t1` to `t7`, `--beat` apart). The lists, the warning and
  Settings each play a scene (owner, 2026-12-19), drawn and timed to `docs/MOTION.md` in `site/scenes.mjs`: inline
  SVG in fills, 640 by 360, one timeline of keyframes whose markup is its last frame. A scene plays once when 85 % of
  it is in view, one scene at a time, stops while less than half is in view or the tab is hidden, and plays again only
  after it has left the view. Lists and Warning move past 5 s, so each has a button at its end corner (Pause, Play,
  Play again), shown only with script and without less motion; Levels rests by 4.8 s and has none. Arabic is drawn
  from the other side, never mirrored, with the mark and the pointer upright, and the light set is drawn as its own.
  Nothing floats, breathes or loops; the drawn window round the capture never moves. *Respond*: a control answers a
  pointer or press in `--dur-fast` (150 ms); a menu opens from its button and closes at once. Opacity and transform
  only, never layout; all under `prefers-reduced-motion: no-preference`; a part waits hidden only under `.js`, so without script or with less motion the page is whole and
  still. Strikes wipe from the line's start (`--start`), directions turn with `--dir`, the mark never mirrors. The
  headline, its line, the button and the capture never move (task first). No Lottie, video, GIF or canvas. The hero
  is the product at work (owner, 2026-12-17): the panel capture docked in a drawn Sadim window, straight, in the
  reader's theme (2026-12-18): the capture's own strip, with SShield's mark and its count, joins the window's
  toolbar, and the panel opens over a drawn page that shows what it counts, two ads and two trackers, struck. Three
  pins sit on its parts (the page, the count on the mark, the panel) and the same three notes under it, one short
  list on a phone, where the window runs off the screen's start; pins and notes number with CSS counters, so the
  hero holds no digits. Drawings (owner, 2026-12-17) are original SVG in `site/art.mjs`, in the Saqr Icons line
  (24 grid, 1.75 stroke, square caps), built from the SShield mark: the privacy section's and one per page head,
  answer page and the 404, each with a job, in soft fills that follow the theme; only one that points a direction is
  mirrored in Arabic. The privacy drawing and the three scenes are at section scale, at least 240 px tall at 1366:
  the drawing in the column beside or under its heading, its line scaling with it, and smaller beside the heading on
  a phone; Lists beside its heading and under it below 56rem; Warning and Levels under their words, beside the
  capture. On a phone a scene takes the width and stands where the warning's and Settings' captures are, which show
  from 40rem up. Icon-sized section drawings were rejected. No stock, generated or borrowed drawings or scenes.
  The phone page stays at about four screens, 4.2 at most (4.17 in English and 4.09 in Arabic on 2026-12-19), and the
  footer at under 0.6 of a phone screen; the footer's about line is hidden on a phone.
- **Licence header.** Every code file starts with the MPL-2.0 header. No packages at the root.
- **Addresses.** Code reads hosts, the contact and the operator from `server.json` through `lib/hosts.mjs`;
  `test/hosts.test.mjs` fails on a literal in any `.mjs` outside `test/`. Other hosts go in `baseline.json`.
- **Workers.** An entry exports only `default`. No `account_id` in any `wrangler.toml`. Wrangler is
  `npx wrangler@4.173.1`, never installed.
- **Workflows.** `ubuntu-24.04`, actions pinned by commit, `permissions: {}` at the top and grants per job.
  Checkouts keep no token, `npm ci` has `--ignore-scripts`, a `run:` script holds no `${{ }}` (values come through
  `env:`), and only the publish workflow's `sign` job names the signing key; it runs no package
  (`test/workflows.test.mjs`).
- **Free plans only.** Every Cloudflare feature used must be on a free plan; say so with its source and date in
  `docs/SECURITY-BASELINE.md` or `docs/DEPENDENCIES.md`, and mark what the documentation did not settle as not
  verified.
- **Nothing live from a pull request.** The zone tool writes only with `--apply`, run by the owner. The watcher reads
  public pages and DNS, edits its own issues and never comments.
- **Brands.** A brand reaches the browser only with a verified domain (date, source page on its own domain, evidence).
  Tokens that are everyday words stay out (`EXCLUDED_TOKENS` in `tools/brands.mjs`). Saqr Tech's own brand
  (`saqrtech`) lists only joined names such as `saqrtech`, `nourengine` and `sadimbrowser`: `nour`, `wasl`, `saqr`,
  `sadim` and `zaki` are common Arabic words and names, and would flag ordinary sites.
- **Dependencies.** Each one, services included, has a row in `docs/DEPENDENCIES.md`.
- **Copy.** No em or en dashes, no hype words, never a line selling language support, and never a line saying
  SShield is free or costs nothing (owner, 2026-12-16), in either language: copy, meta, cards and JSON-LD, where that
  means no `Offer` with a price of 0. A plain FAQ answer on cost and licence text (MPL-2.0, OFL) may stay. English and
  Arabic are equal; Arabic is written natively with Arabic-Indic digits, and CSS uses logical properties.
- **Secrets.** Never committed. The signing key lives only in the `shield` environment.

## Archived notes

The previous long map, the change log and the owner's earlier decisions were moved on 2026-12-13 to the private
repository SaqrCorp/SadimBrowser-internal. A pull request gives its change log row in its description. From
2026-12-19 `CHANGELOG.md` and `.agents/memory/` are kept here again, from the scenes' pull request on; the rows and
decisions before then stay in the private repository.
