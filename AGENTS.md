# AGENTS.md: SShield-Extended

Entry point for coding agents (and humans) working in this repository. Read it before changing anything. The Saqr Tech
brand, voice and engineering rules are `SAQR_AGENT_INSTRUCTIONS.md` in SaqrCorp/Wasl and `brand/SAQR_TECH.md` in
SaqrCorp/saqrcorp.github.io (the latter wins on conflict).

This file is a map and a contract, not a mirror of the code. Update it in the same commit as every change (section 8).

## 1. 30-second summary

SShield is Saqr Tech's protection: it blocks ads, trackers and dangerous sites, and finds new dangerous sites with its
own crawler. This repository holds the parts any product can use: the engine set over Brave's adblock crate, the
signed bundle format, the list tools, the crawler and its Cloudflare Worker, and the workflows that publish signed
bundles. Sadim (SaqrCorp/SadimBrowser) is the first client; it moved here on 2026-12-12 from Sadim's `shield/`,
`components/sadimshield/rust/core` and `tests/shield`. Protection for sites, APIs and accounts is planned
(`docs/ROADMAP.md`). Code is MPL-2.0; the names and the "Secured by SShield" badge follow `TRADEMARK.md`; hosted
service terms are a draft in `COMMERCIAL.md`. Signed lists are live at `sadim-shield.sqr.workers.dev`, published every
six hours by SadimBrowser's copy of the workflows until the cutover in section 7 moves publishing here.

## 2. Fast facts

| | |
| --- | --- |
| Languages | Node 24 (ES modules, no packages at the root), Rust 1.94.1 (`engine/`) |
| Packages | `crawler/`: `playwright-core` 1.61.1 (npm, `package-lock.json`); `crawler-worker/`: none, `npx wrangler@4.173.1`; `engine/`: `Cargo.lock` |
| Tests | `node --test test/*.test.mjs`; `node tools/brands.mjs --check`; `cargo test --locked` in `engine/`; `npm test` in `crawler/` and `crawler-worker/` |
| CI | `.github/workflows/shield-tests.yml` and `shield-crawler-tests.yml` on GitHub's free `ubuntu-24.04` (the repository is public; Blacksmith spend is over its limit as of 2026-12-12); actions pinned by commit |
| Deploy | `shield-publish.yml` (every 6 hours, signed bundles to `server.json`'s `server`, today `sadim-shield.sqr.workers.dev`, published from SadimBrowser until the cutover, so a run here stops at `tools/cloudflare.mjs check bundle` on the `sshield` account; off until `SHIELD_PUBLISH_ENABLED`); `shield-site-deploy.yml` (the page `secure.sshield.workers.dev` daily and on a push to `main` that changes `site/` or `brand/`, and on a push that changes `waitlist/`, with the waitlist's D1 database `sshield-waitlist` created if missing and its migrations applied, built and not deployed without `CLOUDFLARE_API_TOKEN`); `shield-crawler-deploy.yml` and `shield-crawler-feed.yml` (off until `SHIELD_CRAWLER_ENABLED`); secrets of the repository or the `shield` environment (an environment secret wins), `CLOUDFLARE_ACCOUNT_ID` a secret or variable; every deploy first runs `tools/cloudflare.mjs check` (the crawler and the page, against `reportURL`'s subdomain) or `check bundle` (publishing, against `server`'s) |
| Licence | MPL-2.0 (`LICENSE`); third-party lists keep theirs (`NOTICE`, `sources.json`) |
| Branches | `main`; feature branches `<github-login>/<slug>` |

## 3. Repository map

| Path | Purpose | Contract |
| --- | --- | --- |
| `AGENTS.md`, `CLAUDE.md` | This map; a pointer to it | Update with every change |
| `.agents/memory/` | Decisions that are easy to regress, one file each, listed in `MEMORY.md` | Read before changing what one covers; add one with each owner decision |
| `CHANGELOG.md` | Every change, one row each | Append a row with every change |
| `README.md` | What SShield is, how to use it, licence and name; English then Arabic | Arabic written natively `[CONFIRM]` native read |
| `LICENSE`, `NOTICE` | MPL-2.0 text; SShield's copyright and every list's licence | `NOTICE` in step with `sources.json` |
| `TRADEMARK.md` | Use of "SShield", "Secured by SShield" and the badge | Draft, legal review `[CONFIRM]`; never conditions on the code |
| `COMMERCIAL.md` | Hosted service terms (badge required for the free service), contract tiers, SLA, liability, DPA, Egypt's PDPL | Draft, nothing on sale; prices `[CONFIRM]`; covers only Saqr Tech's own code and services, never adds a condition to the GPL, CC BY-SA or MIT lists a bundle carries |
| `SECURITY.md` | How to report a problem, what counts, keys | |
| `server.json` | `server` (where the signed bundle is live: `sadim-shield.sqr.workers.dev` until the cutover), `checkHours`, `emergencyMinutes`, `reportURL` (the crawler Worker this repository deploys, on `sshield`) | Every client's defaults come from here; Sadim checks its preferences against it. `server` must answer 200 with a manifest a pinned key verifies |
| `sources.json` | The lists a bundle is built from, in compile order, with category, trust, licence and notice | A list needs a licence that lets a business ship it; refused hosts in `tools/fetch.mjs` |
| `allowlist.txt` | Hosts the dangerous lists never block whole | Kept by hand |
| `canaries.json` | Requests every compiled bundle must block or allow | A failing canary stops the publish |
| `wrangler.toml` | The static-assets Worker `sadim-shield` that serves bundles | Assets only, no script |
| `engine/` | Rust: the engine set over adblock 0.12.1, the dangerous-site lookup (`src/danger.rs`), `examples/` measurements, `src/tests.rs` (reads `test/vectors/`) | `cargo fmt --check`, `cargo test --locked`; the Firefox FFI stays in Sadim |
| `lib/rules.mjs` | Bundle format, envelope signatures (`verifyEnvelope`), limits, freshness | Shared by tools, crawler and clients; a format change bumps its version |
| `lib/brands.mjs` | Protected brands, generated from `crawler/data/brands.json` by `tools/brands.mjs` | Never edit by hand; CI runs `--check` |
| `lib/lookalike.mjs`, `lib/procedural.mjs` | Look-alike address checks; procedural cosmetic selectors | No browser objects, so Node tests them |
| `tools/` | `fetch`, `resources`, `build`, `dangerous`, `crawler-list`, `emergency`, `sign` (`readPrivateKey` refuses a key that is not the PEM file `keygen` wrote and says why without printing it; `sign` signs only with a key whose public half is in `PINNED_KEYS`), `feed`, `previous`, `brands`, `check-live`; `cloudflare` (the deploys' account check: token, account ID, workers.dev subdomain against `server.json`'s `reportURL`, or its `server` with `check bundle`; finds or creates the report form's Turnstile widget) and `set-host` (moves both Workers' hosts, from each subdomain `server.json` names, to another account's subdomain in every tracked file but the docs, keeping the old hosts in the allowlists) | Node only; never hold a private key on disk longer than a run |
| `crawler/` | The crawler: discovery (CT logs, feeds), rendering in locked-down Chromium, signals, verdicts, list lifecycle (`docs/DETECTION.md`) | Signs and uploads nothing; two agreeing runs before a site is listed |
| `brand/` | SShield's logo from the owner (2026-12-12): `sshield-icon.svg` (the gold mark), `sshield-logo.svg` (white wordmark, for dark grounds), `sshield-logo-light.svg` (ink wordmark, for light grounds), `sshield-logo.png` (1774 x 887 on black) | Never redrawn; `site/build.mjs` copies the SVGs to `/brand/` on the page, and the badges and `site/public/og.png` are made from them |
| `site/` | The SShield page, https://secure.sshield.workers.dev/: `content.mjs` (every word in English and Arabic, the links, the snippet, `PICTURES`: the pictures' hosts, counts and lists date, and `ui`: the browser's own words for SShield), `icons.mjs` (Saqr Icons at a pinned commit), `html.mjs` (`esc`, `icon`), `pictures.mjs` (SShield in a browser, drawn in HTML and CSS: the address bar button with the page's count and the site panel, the dangerous-site page, Settings' SShield section; `standardLists()`, `listsDate()`), `stats.mjs` (the figures: every list in `sources.json`, and the live manifest's counts, verified with `lib/rules.mjs` `PINNED_KEYS`, or none), `build.mjs` (writes `site/dist/`: `index.html`, `ar/index.html`, `404.html`, `public/` copied; reads the live manifest once when run as a script; the hero with the browser scene `#browser`, the figures, `#danger`, `#settings`, the lists table, the crawler, privacy, how a bundle is made, developers, licence and badge, what is planned), `public/` (styles, `motion.js` (the one script: sets `js`, marks what is on screen at load, and where scroll timelines are missing adds `is-in` to `[data-reveal]` and `.scene` as they come into view), Inter and IBM Plex Sans Arabic with their OFL texts, `og.png` (the PNG logo at 1200 x 600), the badge files with the SShield mark `badge/secured-by-sshield{,-ar}.svg`, `_headers` with a CSP that allows only same-origin scripts, `robots.txt`), `waitlist/` and `ar/waitlist/` (the waitlist for the planned Business and Enterprise terms, `waitlistPage`, feature names from `waitlist/features.json`, with its answers `thanks/`, `check/`, `busy/`, `confirmed/`, `leaving/` (one button that posts the token), `left/`, `gone/`, `statePage`), `worker/` (the Worker script `secure` runs only for the waitlist's paths, `run_worker_first`, and its daily Cron Trigger: `index.mjs`, and `waitlist.mjs`: `POST /waitlist/join`, a plain form post answered 303, honeypot, an hourly limit per network under a keyed hash whose key is deleted within two hours, one unconfirmed row per email and feature with a random 32-byte token, kept with the first date; `GET /waitlist/confirm?t=` and `/waitlist/leave?t=` (GET asks and deletes nothing; POST deletes) answered with the built pages in the row's language; Wasl's API under `/waitlist/api/` (`pending`, `sent`, `entries`), every request Ed25519-signed by Wasl, else 404; `prune`), `migrations/` (the waitlist's D1 database `sshield-waitlist`; `0002` moves it to states and tokens), `wrangler.toml` (the Worker `secure`: assets, the waitlist script, D1, one Cron Trigger; no secret) | One same-origin script, `/motion.js`, and nothing from another origin; the page is whole without it (the markup and static styles are the last frame); the 404 runs none; no Sadim until its beta is public, so the pictures name only "the browser"; copy follows the owner's voice rules (SaqrCorp/Wasl `SAQR_AGENT_INSTRUCTIONS.md` §1.5: no regional pitch, no claim of a first, short headlines, numbers over adjectives) and the layout stays flat (hairline rows, no icon cards, pricing cards, pills or glowing dots; the pictures draw the browser's own shapes); motion (`.agents/memory/site-motion.md`): a slow gold glow behind the hero and the hero rising on load, then CSS scroll timelines (`animation-timeline`, no library): the first scene holds while its three captions pass, the other two play as their picture crosses the screen, sections fade up and the steps' rules draw; time-based from `is-in` where scroll timelines are missing; keyframes move only opacity and transform, all inside `prefers-reduced-motion: no-preference`, and a reveal hides content only under `.js`; picture text 12 px or more; at most 180 KB per page; the footer links the other live Saqr Tech products (the company site, Wasl, Nour), never Sadim before its beta; `test/site.test.mjs` checks the words, the pictures' numbers and the motion rules |
| `waitlist/features.json` | The waitlist's `app` (`sshield`, as Wasl names it) and features: id, English and Arabic name, link, `open` | Whoever ships a feature sets `open: true` (and its link) in that pull request; the push deploys the page and Wasl's next run mails every confirmed row for it. Ids are `FEATURES` and `site/content.mjs`'s, in order |
| `crawler-worker/` | The crawler on a free Cloudflare Worker: Browser Run, D1, Cron Trigger, budget, the public report form with Turnstile | Holds no signing key; stays inside the free limits |
| `test/` | Node tests for rules, tools, data, publishing workflows, signing keys (`sign.test.mjs`), look-alikes, procedural selectors, the page and its waitlist (`site.test.mjs`; `waitlist.test.mjs`: joins, Wasl's signatures, jobs, links, prunes, the migration); `vectors/` shared with the engine | Run in `shield-tests.yml` |
| `docs/SHIELD.md` | The blocker: levels, engine, lists and licences, bundle format and signing, updates, measurements, dangerous sites (section 12) | Moved from SadimBrowser; paths that name Sadim files refer to that repository |
| `docs/DETECTION.md` | The crawler's design, sources, signals, verdicts, limits, how it runs | |
| `docs/DEPENDENCIES.md` | Every dependency and data source with version, reason and licence | A row with every new dependency |
| `docs/ROADMAP.md` | Lists now; edge protection for sites and APIs; account protection; the hosted service | Plans, not results |
| `docs/research/` | Dated research behind decisions (2026-12-12: site, API and account protection, licences, legal; 2026-12-13: the page's pictures and scroll motion, with Lighthouse before and after, and the page's redesign from security product sites) | Re-check vendor pages before relying on them |
| `.github/workflows/` | `shield-tests`, `shield-crawler-tests`, `shield-publish`, `shield-crawl`, `shield-crawler-deploy`, `shield-crawler-feed`, `shield-site-deploy` | Actions pinned by commit; `permissions: {}` at the top; secrets only in jobs that need them |

## 4. How the system actually works

Publishing (`shield-publish.yml`): the first job, with no secret, fetches every list in `sources.json`
(`tools/fetch.mjs`, refusing abuse.ch, openphish.com and safebrowsing.googleapis.com), cleans the dangerous lists
(`tools/dangerous.mjs`), builds the resources file from a tagged uBlock checkout (`tools/resources.mjs`) and the bundle
(`tools/build.mjs`), and compiles it against `canaries.json` with the engine. On `main`, with `SHIELD_PUBLISH_ENABLED`,
a job in the `shield` environment signs the manifest and emergency file with `SADIM_SHIELD_SIGNING_KEY`
(`tools/sign.mjs`, which stops with a reason when the secret is not the PEM key file or its public half is not pinned),
and a last job deploys `dist/` with `wrangler.toml` only when the account's workers.dev subdomain is that of
`server.json`'s `server` (`tools/cloudflare.mjs check bundle`), then checks it with `tools/check-live.mjs`.

Clients download `manifest.json` from `server.json`'s `server`, verify it with `lib/rules.mjs` against their pinned
keys, refuse anything older than what they hold, and fetch each list by hash. `emergency.json` can stop or replace a
list within `emergencyMinutes`.

Crawler: `shield-crawler-feed.yml` reads Certificate Transparency logs and Phishing.Database's new hosts for names that
look like a protected brand (`lib/lookalike.mjs`) and sends them to the Worker's queue. The Worker
(`crawler-worker/`) renders each in Browser Run, scores it with the crawler's signals, and keeps sites two runs agree
on; `tools/crawler-list.mjs` reads them as the `crawler-dangerous` list. People report mistakes through its form.

Waitlist (`site/worker/waitlist.mjs`), automatic end to end; the owner reads and writes nothing by hand.
`/waitlist/` and `/ar/waitlist/` name the six planned paid features of `COMMERCIAL.md`'s Business and Enterprise
tiers (`waitlist/features.json`), each "not on sale yet", with no price. The form posts to `/waitlist/join`; the
Worker checks the email (254 characters) and features against fixed lists, drops a filled honeypot, counts five joins
an hour per network, stores one `unconfirmed` row per feature in D1 `sshield-waitlist` with a random token, and
answers 303 to the thanks, check or busy page. This Worker sends no email and holds no email secret: Wasl
(SaqrCorp/Wasl) sends every email from saqrcorp@gmail.com and shows every Saqr Tech app's list in its `/admin`. Wasl
signs each request (`x-saqr-waitlist: <seconds>.<base64url Ed25519 signature of "<method> <path+query> <seconds>
<sha256 hex of body>">`); the Worker checks it against Wasl's key at
`https://wasl.sqr.workers.dev/.well-known/saqr-waitlist-key` (kept an hour), refuses it outside 5 minutes or a second
time (`waitlist_api_seen` keeps the sha256 of the full signed text, so Wasl's random query parameter `n`, which no
route reads, lets two alike requests in one second through), and answers 404 to anything unsigned. The API's shapes
are the ones every Saqr Tech app gives Wasl (SaqrCorp/SadimBrowser `worker/src/waitlist.js`).
`GET /waitlist/api/pending?limit=N` (default 50, at most 200) gives `{app, jobs}`, oldest first: one `confirm:<row>`
job per email for its unconfirmed, never-mailed rows (one email per sign-up; `featureName` lists the features), and
one `open:<row>` job per confirmed row whose feature is open, each with `kind`, `email`, `lang`, `feature` (the id),
`featureName` in the row's language, `featureLink`, `confirmUrl` and `leaveUrl`. `POST /waitlist/api/sent {ids}`
sets `confirm_mailed_at` (on every row the confirm job covered) or `notified_at` (state `notified`) and answers
`{updated}`, or 400 when an id is not a job id. `GET /waitlist/api/entries` gives `{app, features, counts, rows}`:
`features.json`'s features, `counts[feature][state]`, and the rows with ISO dates. `/waitlist/confirm?t=` confirms the
email's unconfirmed rows. `GET /waitlist/leave?t=` shows one "Leave the waitlist" button and deletes nothing, so a
mail scanner that opens links removes no one; `POST` with the same token (the button, or a mail client's
`List-Unsubscribe-Post` one-click) deletes every row of the email at once. The daily Cron Trigger deletes unconfirmed
rows 7 days after `confirm_mailed_at` and never a row whose confirm email has not gone, and every row 12 months after
`notified_at`.

## 5. Invariants

- No private key in the repository, an artifact or a log. The public key is pinned in each client.
- A list ships only with a licence that allows a business to ship it, named in `sources.json` and `NOTICE`.
- A dangerous verdict needs a list source or the crawler's evidence from two runs; a report never lists a site alone.
- Everything runs on free tiers: GitHub-hosted runners on this public repository, Cloudflare's free plan.
- The code licence is never narrowed. The badge and paid terms live in `TRADEMARK.md` and `COMMERCIAL.md`, never in
  `LICENSE` or file headers.
- English and Arabic are equal in user-facing text; Arabic is written natively.
- No hype words, no em or en dashes; every claim points to something that exists.
- Every dependency has a row in `docs/DEPENDENCIES.md`. Never commit secrets.

## 6. Quick lookup

| I want to… | Go to |
| --- | --- |
| Add or change a list | `sources.json`, `NOTICE`, `docs/SHIELD.md` section 4 |
| Change the bundle format or signatures | `lib/rules.mjs`, `test/rules.test.mjs` |
| Change how often clients check | `server.json`, then SadimBrowser's preferences |
| Change a crawler signal or verdict | `crawler/src/signals.mjs`, `verdict.mjs`, `docs/DETECTION.md` |
| Add a protected brand | `crawler/data/brands.json`, then `node tools/brands.mjs` |
| Change the badge or paid terms | `TRADEMARK.md`, `COMMERCIAL.md` |
| See what comes next | `docs/ROADMAP.md` |

## 7. Known drift, gotchas and open questions

- `docs/SHIELD.md` and `docs/DETECTION.md` came from SadimBrowser and still name Sadim's files (patches, `settings/`,
  `components/`); those paths are in that repository.
- The served hosts keep their old names (`sadim-shield`, `sadim-shield-crawler`) and the signing secret is still
  `SADIM_SHIELD_SIGNING_KEY`, so Sadim's pinned addresses stay valid. Each host also carries its Cloudflare account's
  workers.dev subdomain, so another account means other addresses. `server.json`'s `server` names `sqr`, where the
  signed lists are live (`sadim-shield.sshield.workers.dev` answered 404 on 2026-12-13, since nothing has been
  published there); its `reportURL`, the crawler, the page and the other files name `sshield`, the new account's
  subdomain (2026-12-12). The page in `site/` links the same live manifest (`LIVE_MANIFEST` in `site/content.mjs`).
- Publishing still runs from SaqrCorp/SadimBrowser (`shield-publish.yml` and the crawler workflows there, from its copy
  at a pinned commit of this repository), on the account whose subdomain is `sqr`. This repository's files already name `sshield`. The signing key exists and is pinned
  in `lib/rules.mjs` `PINNED_KEYS`; it lives in Sadim's `shield` environment. Cutover, by the owner, in this order (any
  Cloudflare account works):
  1. Add these as repository secrets (or secrets of the `shield` environment, which win over the repository's):
     `CLOUDFLARE_API_TOKEN` (the "Edit Cloudflare Workers" template plus Account, D1, Edit, Account, Browser Rendering,
     Edit and Account, Turnstile, Edit), `CLOUDFLARE_ACCOUNT_ID` (a secret or a variable), `SADIM_SHIELD_SIGNING_KEY`
     (the same key file, never a new key: a new key needs a browser release first; its whole text from
     `-----BEGIN PRIVATE KEY-----` to `-----END PRIVATE KEY-----`, whose public half is `PINNED_KEYS`' entry) and `SHIELD_CRAWLER_TOKEN`
     (`openssl rand -hex 32`). `TURNSTILE_SECRET_KEY` and `SHIELD_TURNSTILE_SITE_KEY` are optional: without them the
     crawler deploy finds or creates the widget with the token.
  2. Add the repository variables `SHIELD_CRAWLER_ENABLED=true` and `SHIELD_PUBLISH_ENABLED=true`. They must be
     variables: a job's `if:` cannot read secrets.
  3. Run "Deploy SShield crawler" by hand. On an account whose subdomain is not that of `server.json`'s `reportURL`
     (`sshield`), its first step fails and names the subdomain. Run `node tools/set-host.mjs <subdomain>` (it also
     moves `server` from `sqr`), merge, and run it again. Then run `shield-publish.yml` and "Deploy the SShield page"
     by hand and check `node tools/check-live.mjs`.
  4. Sadim builds read `sadim.shield.server` (`sadim-shield.sqr.workers.dev` in the beta). Keep SadimBrowser publishing
     there until a Sadim release reads the new host (its `scripts/sync-sshield.mjs` at the new pin), then set
     `SHIELD_PUBLISH_ENABLED` and `SHIELD_CRAWLER_ENABLED` to `false` in SadimBrowser. Never leave both off: Sadim's
     release gate needs a bundle issued in the last 7 days. A custom domain on the server would end host moves.
- Publishing from this repository failed at "Sign the manifest" (runs 49017978566 and 49115982897, 2026-12-12 and
  2026-12-13): `SADIM_SHIELD_SIGNING_KEY` here is set, but its text did not decode as a PEM key
  (`ERR_OSSL_UNSUPPORTED`), while SadimBrowser signs the live lists with the same code. The owner re-sets it as in
  step 1 above; `tools/sign.mjs` now names what is wrong with a key without printing it.
- The waitlist's emails go out only once Wasl serves its key at `/.well-known/saqr-waitlist-key` and runs its
  sender against `/waitlist/api/`; until then joins are kept, unconfirmed, and the daily prune leaves them: their 7
  days start when the confirm email goes. `WAITLIST_READ_TOKEN` is no longer read: delete it from the repository's secrets and the Worker
  (`wrangler secret delete WAITLIST_READ_TOKEN` in `site/`) if it was set.
- Phishing.Database is MIT, but it does not name all of its upstream feeds `[CONFIRM]`.
- The adblock crate is 0.12.1; 0.13.2 is out (`docs/ROADMAP.md`).
- `TRADEMARK.md` and `COMMERCIAL.md` are drafts pending legal review; Egypt's PDPL licence is needed before a paid
  service processes personal data.

## 8. Update protocol

| Your change | Update |
| --- | --- |
| New file or folder | A row in section 3 |
| Changed behaviour | The file's row in section 3, and section 4 |
| New dependency or list | `docs/DEPENDENCIES.md` or `sources.json` and `NOTICE` |
| New gotcha found | A bullet in section 7 |
| Fixed something in section 7 | Remove or update that bullet |

Then append one row to `CHANGELOG.md`:
`| YYYY-MM-DD | <agent or handle> | <scope> | <one imperative line> | <paths> |`
