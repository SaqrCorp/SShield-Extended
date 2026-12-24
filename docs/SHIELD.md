# SShield

SShield is a content blocker. It blocks ads, trackers and harmful sites before they load, hides what is left, and gets
its lists as signed bundles that take effect with no app update and no restart. This file describes how it works: the
engine, the lists and their licences, the bundle format and signing, publishing, measurements and the dangerous-site
lists. Claims are labelled **verified** (run or read, with where), **reported** (someone else's number or statement,
with its source) or **UNVERIFIED**.

The first client is the Sadim browser. Sections about the browser (the classifier hook, the site panel, Settings, the
`sadim.shield.*` preferences, patches, `SadimShield*.sys.mjs`, `scripts/check-protection.mjs`, `release.yml`) describe
code in the browser's repository; every other path is in this repository. `lib/rules.mjs` here is the same module as
the browser's `SadimShieldRules.sys.mjs`.

## 1. What it does

| Piece | Where | What it does |
| --- | --- | --- |
| Network blocking | Gecko's URL classifier, parent process | Stops ad, tracker and harmful requests, first- and third-party, for every frame and every request type |
| Stand-ins | Same | Answers a blocked script or image with a small local file, so pages that wait for it keep working |
| Address cleaning | Same | Removes tracking parameters (`$removeparam`) from page, frame and fetch addresses, and sends a page load that goes through a known redirect page straight to where it leads (`urlskip=`, section 5.7) |
| Harmful sites | Same | Stops opening a page only when a harmful-sites rule (uAssets badware risks, uAssets resource abuse) or an emergency rule names it, with Firefox's warning page |
| Dangerous sites | Same, before the filter lists | Stops opening a page on its phishing lists, checked on the device, with Firefox's deceptive-site page in SShield's words (section 12) |
| Hiding | Content process, every frame | Hides ad slots with a user style sheet and procedural rules (`:has-text()`, `:upward()`) |
| Scriptlets | Content process, the page's own world | Runs the lists' small fix-up scripts (for example, stopping an anti-ad-blocker check) |
| Updates | Parent process | Checks for a signed bundle every 6 hours and for signed emergency rules every 30 minutes, verifies what arrives, compiles a new engine off the main thread and swaps it in |
| Site panel | Firefox's trust panel | One switch for the site, what was stopped by category, and the hosts |
| Settings | Privacy and Security | On or off, Standard or Strict, "Warn me about dangerous sites", list status, "Check now", the sites where SShield is off |

## 2. Why it is built in

SShield is part of the browser, not an add-on. The request check runs inside Gecko's classifier on the same thread
pool as Firefox's tracking protection, with no extension process round trip and no start-up wait for an add-on to load
its filters. The engine is the adblock crate Firefox ESR 153 already ships for its own content classifier, so SShield
adds no third-party code to the build (section 4). It is not uBlock Origin and bundles no add-on; it reuses the uAssets
lists as data and its resources beside the build (section 4.2). What a person sees is a shield button at the inline
end of the address bar with the number of requests SShield stopped on the page beside it
(`features/SadimUrlbar.sys.mjs`, `sadim.urlbar.shieldCount`, nothing on a page with nothing stopped), and the panel it
opens (section 5). There is no time-saved figure.

## 3. Levels

| Level | Compiles | Default |
| --- | --- | --- |
| Off | Nothing; the engine is dropped and the window actor unregistered | |
| Standard | Lists in the categories ads, trackers, harmful, fixes and dangerous (12 of the 14 lists, section 4.2) | Yes (`sadim.shield.level`) |
| Strict | Standard plus annoyances (cookie notices, pop-ups, newsletter boxes) | |

The dangerous lists have their own switch, "Warn me about dangerous sites" (`sadim.shield.dangerous`, on by default):
off, they are not compiled at either level (section 12).

A user can turn single lists off with `sadim.shield.lists.disabled` (comma-separated ids; no interface yet). Changing
the level or the disabled lists recompiles from the files already saved, with no download.

Unlike some built-in blockers, Standard blocks first-party requests that a list names too: the lists decide with their
own `$third-party` options. Whether that breaks more sites than third-party-only blocking is UNVERIFIED; the benchmark
in section 9 counts breakage per site.

## 4. Engine

**The crate.** adblock 0.12.1 (Brave's adblock-rust), MPL-2.0, vendored by Firefox ESR 153.9.0 in
`third_party/rust/adblock` for `toolkit/components/content-classifier` (verified: `Cargo.toml` there,
`license = "MPL-2.0"`). SShield links the same copy with the same features (`full-regex-handling`, `single-thread`), so
`Cargo.lock` gains only SShield's own two crates. Its one other direct dependency, regex 1.12.3 for `urlskip=` steps
(section 5.7), is the copy Firefox already vendors for adblock (verified: the single `regex` entry in ESR 153.9.0's
`Cargo.lock`), pinned with `=` so it never asks for another.

**Why not adblock 0.13.** adblock-rust 0.13.7 (crates.io, 2026-12-10) adds `$method` and `$to` and fixes generic
cosmetic rules being dropped, but its compiled format and API changed (`BlockerResult.matched` and `EngineOptions`
removed). SShield must link the copy Firefox vendors, so it moves when Firefox ESR does (`docs/ROADMAP.md`).

**Layout.** The engine is `engine/` in this repository (the browser's `components/sadimshield/rust/core`); the rest of
the table is the browser's `components/sadimshield/`, copied to `browser/components/sadimshield/` in the Firefox tree:

| Path | Role |
| --- | --- |
| `engine/` | `sadim_shield_core`: the engine set (bundle layer and emergency layer), the dangerous-site lookup (`src/danger.rs`, section 12), the list index, verdicts, cosmetic work. No XPCOM |
| `rust/ffi/` | C functions over the core for C++, headers by cbindgen; one lock per engine, because `single-thread` engines are not `Sync` |
| `SadimShield.cpp`, `.h`, `nsISadimShield.idl`, `components.conf` | The service `@saqrtech/sadim-shield;1`: holds the engine in use, builds new ones off the main thread, and the classifier hook |
| `SadimShield.sys.mjs` | Start-up, schedule, preferences, the per-site permission, counts for the panel |
| `SadimShieldBundle.sys.mjs` | The updater (section 6) |
| `SadimShieldRules.sys.mjs` | Formats, limits, checks and keys, with no browser API, so the tools and Node tests run the same file |
| `SadimShieldStore.sys.mjs` | Files in the profile (`sadim-shield/`) |
| `SadimShieldParent.sys.mjs`, `SadimShieldChild.sys.mjs`, `SadimShieldProcedural.sys.mjs` | The window actor: hiding and scriptlets in pages |
| `content/panel.js`, `panel.css`, `settings.mjs` | Site panel section and Settings group |
| `locales/{en-US,ar}/shield.ftl` | Strings, both written natively |

### 4.1 Integration with Gecko

`patches/0160-sadim-shield.patch` touches ten engine files:

- `netwerk/url-classifier/AsyncUrlChannelClassifier.cpp`, `CheckChannelHelper`: on the blocking pass,
  `SadimShieldService::MakeRequest` reads the channel on the main thread (address, host, type, the document's host,
  whether it is third-party, and whether the top site has SShield off); `Classify` runs on the classifier's worker
  thread beside Firefox's own checks; `Apply` acts on the main thread before Firefox's content classifier. A stopped
  or redirected channel still completes classification, so Firefox's bookkeeping stays right.
- `browser/components/moz.build`, `toolkit/library/rust/shared/{Cargo.toml,lib.rs}`, `Cargo.lock`: build and link.
- `browser/base/content/browser-main.js`: loads the panel script into every window.
- `browser/components/preferences/preferences.js` and `config/privacy.mjs`: the Settings group, listed in the privacy
  section's `groupIds` the way patch 0062 lists `sadimTor`.
- `browser/components/preferences/dialogs/permissions.{js,xhtml}`: the "Sites where SShield is off" dialog.

**Rebase note.** The hook sits inside Firefox's `CheckChannelHelper` lambda chain. Every ESR rebase must re-read that
function; a change in its captures or in `MaybeBlockChannel` breaks the patch loudly (it fails to apply or to compile)
rather than silently.

### 4.2 Lists and licences

`sources.json` is the list catalogue, in compile order. Licences were checked on 2026-12-11 from each list's
own licence page (verified: the URLs in the file).

| Id | Title | Category | Trusted | Licence |
| --- | --- | --- | --- | --- |
| `easylist` | EasyList | ads | no | GPL-3.0-or-later, dual CC BY-SA 3.0 |
| `easyprivacy` | EasyPrivacy | trackers | no | GPL-3.0-or-later, dual CC BY-SA 3.0 |
| `liste-ar` | Liste AR | ads | no | CC BY-SA 3.0 |
| `ubo-filters` | uAssets filters | ads | yes | GPL-3.0 |
| `ubo-privacy` | uAssets privacy | trackers | yes | GPL-3.0 |
| `ubo-badware` | uAssets badware risks | harmful | yes | GPL-3.0 |
| `ubo-resource-abuse` | uAssets resource abuse | harmful | yes | GPL-3.0 |
| `ubo-unbreak` | uAssets unbreak | fixes | yes | GPL-3.0 |
| `ubo-quick-fixes` | uAssets quick fixes | fixes | yes | GPL-3.0 |
| `ubo-cookies` | uAssets cookie notices | annoyances | yes | GPL-3.0 |
| `ubo-annoyances` | uAssets annoyances | annoyances | yes | GPL-3.0 |
| `sshield-params` | SShield tracking parameters | trackers | no | MPL-2.0 |
| `phishing-domains` | Phishing.Database domains | dangerous | no | MIT |
| `phishing-links` | Phishing.Database links | dangerous | no | MIT |

"Trusted" lists may use scriptlets marked as needing trust. Liste AR is on for every interface language, because
Arabic pages are read in English interfaces too.

`tools/fetch.mjs` reads a list the way the licence rules above require, whatever a server answers: it follows no
redirect by itself, checks each hop against the same two rules (https, and not a licence-refused host) up to five
hops, and counts the body as it arrives so a compressed answer cannot grow past the source's cap
(`readCapped`; `documents a redirect` and `stops at the cap` in `test/fetch.test.mjs`, audit of 2026-12-24).

`sshield-params` is SShield's own list, kept in this repository (`filters/sshield-tracking-params.txt`, a source with
`file` in place of `url`, copied by `fetch.mjs` from `filters/` only). It removes 17 click and subscriber identifiers
the other lists leave in place: `epik`, `li_fat_id`, `rdt_cid`, `ScCid`, `irclickid`, `s_kwcid`, `mibextid` (the other
lists remove it on facebook.com only), `qclid`, `ndclid`, `tblci`, `syclid`, `oly_enc_id`, `__s`, `_kx`, `_hsmi` and
`dm_i` (verified on 2026-12-15: none appears in a `$removeparam` rule of the live lists). Campaign labels (`utm_*`) stay,
as in uBlock Origin and Brave. `mkt_tok` and `ck_subscriber_id` stay too: Brave keeps them on unsubscribe pages, and
adblock 0.12.1 refuses a `$removeparam` exception, so SShield cannot (verified: `NetworkFilterError::RemoveparamWithException`
in the crate; `shipped_tracking_params_list_cleans_but_keeps_unsubscribe_identifiers` in `engine/src/tests.rs`). Where
each name comes from is in `docs/research/2026-12-15-sshield-vs-ublock-origin-brave.md`.

The harmful category is two lists, uAssets badware risks and uAssets resource abuse, plus emergency rules (section 4.3
explains why the Online Malicious URL Blocklist is not one of them).

Phishing.Database's MIT notice ("Copyright (c) 2018-2025 Mitchell Krog, Nissar Chababy, Phishing.Database
Contributors" with the permission notice) is kept in `sources.json` (`notice`) and at the top of each cleaned
list file Sadim downloads, as MIT asks (section 12.1).

Left out until their terms allow it (section 11): Peter Lowe's list (its licence allows non-commercial use only
without permission), OpenPhish (needs permission), and Disconnect, whose list Firefox's own tracking protection
already uses under its own terms. `tools/fetch.mjs` refuses any list whose address is on abuse.ch (and its
subdomains), openphish.com (and its subdomains) or safebrowsing.googleapis.com (`REFUSED_HOSTS`, matched on the
address's host, tested in `test/dangerous.test.mjs`), and `build.mjs` refuses the same hosts (section 4.3).

### 4.3 Dropped: the Online Malicious URL Blocklist (2026-12-11)

The list `urlhaus` (malware-filter's Online Malicious URL Blocklist) was in `sources.json` and is removed. The
list itself is CC0 and MIT, but its data comes from URLhaus, and the API terms of abuse.ch (https://urlhaus.abuse.ch/api/,
read 2026-12-11) make free use not-for-profit only. Sadim is a product with a planned sponsored shortcut, so Sadim does
not take that data. `tools/build.mjs` now refuses any list whose URL is on `abuse.ch`, a subdomain of it, or
`openphish.com` (`test/rules.test.mjs`). The rule reads the list's URL only: a mirror of the same data on
another host, as this one was, needs a check of where its data comes from before it is added.

Harmful sites stay covered by the uAssets badware risks and resource abuse lists and by emergency rules. Coverage
against URLhaus's own feed was not measured, so no claim of equal coverage is made (UNVERIFIED). A licence from
abuse.ch for commercial use would let the list return (section 11).

**GPL data, MPL code.** The lists travel as data files in the signed bundle. The stand-in and scriptlet resources
(`tools/resources.mjs`, from uBlock Origin 1.77.4's source, GPL-3.0) are data too, never compiled into Sadim, which
stays MPL-2.0, but they are code that runs in pages, so the update key does not sign them: they travel with the
browser build and carry their source, licence and licence page there (section 6.7).
Brave ships its resources as a separate signed component (reported: `adblock-resources` and
`brave-core-crx-packager` on GitHub, read 2026-12-11), which is a wider key than this one. Whether shipping GPL data beside an MPL binary needs anything more than attribution
and a source offer is a question for a lawyer (section 11).

## 5. Behaviour

### 5.1 Network

Checked: every `http`, `https`, `ws` and `wss` request, in normal and private windows, including the page itself.
Each request is matched against the emergency layer first, then the bundle layer. A block in the emergency layer wins
over every exception in the lists; an exception in the emergency layer undoes a block in the lists, so a false
positive can be undone in minutes too (`engine/src/lib.rs`, `Shield::check`).

A subresource block goes through `ChannelClassifierUtils::MaybeBlockChannel` with `NS_ERROR_TRACKING_URI`, the path
Firefox's tracking protection uses. So the tab's content blocking log and Firefox's web compatibility shims see it,
and the benchmark counts it as a classifier block. A side effect from the code path: a site on Firefox's tracking
protection exception list also lets SShield's network blocks through, because `MaybeBlockChannel` answers "allowed"
there (UNVERIFIED by a test).

### 5.2 Stand-ins and address cleaning

A rule with `redirect=` answers the request with a `data:` stand-in (an empty script, a one-pixel image) by
`nsIHttpChannel::RedirectTo`, setting the load info's flag that lets a script redirect to `data:`, as Firefox's
WebExtensions code does. If the redirect fails the request is stopped. Whether a page's Content Security Policy can
refuse a `data:` stand-in is UNVERIFIED.

`$removeparam` rewrites the address and redirects to it. A rule with no type applies to pages, frames and
`fetch`/XHR only, as uBlock Origin does (verified in the adblock source and by `removeparam_types` in
`engine/src/tests.rs`); images and scripts keep their parameters. Only `http` and `https` results are accepted.
A page load through a redirect page is rewritten the same way (section 5.7).

Until 2026-12-15 the live bundle carried no resources file, so every `redirect=` rule stopped its request with no
stand-in and none of the lists' 14,877 scriptlet rules ran (verified: the manifest at serial 1797299490 has no
`resources`, and the browser reported 0 resources). The publish job built the file from uBlock Origin 1.77.4
until the lists-only ruling moved the scriptlets into the browser build (section 6.7).

### 5.3 Page loads

A page the user opens is stopped only by a list in the harmful or dangerous category or by an emergency rule
(dangerous sites: section 12). An ad or tracker rule
that happens to name the page's host lets the page open; its subresources are still checked
(verified: `smoke.py` opens `ads.test`, named by an ad rule, and it loads). The stop shows Firefox's own harmful-site
page (`NS_ERROR_HARMFUL_URI`), whose "continue" loads the page without classification.

### 5.4 Hiding

The child actor asks for the page's cosmetic work when the document element is inserted. Plain selectors become a
user style sheet (`display: none !important`), in groups of 64 so one selector the engine cannot parse drops only its
group; a page cannot override a user sheet. Procedural selectors and `:style()`/`:remove()` actions run in
`SadimShieldProcedural.sys.mjs`, again after `DOMContentLoaded` and when the page changes: 100 ms after a change, at
most 600 times per page.
Generic hiding rules follow the classes and ids the page uses, unless the page has `$generichide`.

### 5.5 Scriptlets

Scriptlets run in the page's own world: `ChromeUtils.compileScript` once per script text per content process, then
`executeInGlobal` on the page's window. Each layer's scriptlets are wrapped in their own scope with a
`scriptletGlobals` object, which uAssets scriptlets expect from uBlock Origin's wrapper (verified:
`each_layer_runs_its_scriptlets_in_its_own_scope` in `engine/src/tests.rs`, and `smoke.py` runs both a plain
scriptlet and a function-style one with a `.fn` dependency).

uBlock Origin runs 22 of its scriptlets in an isolated world: the cookie, storage, attribute, class, text and click
scriptlets. SShield ships them and runs them in the page's world like the rest. They use only the DOM, cookies and
storage, which the page's world has (verified: none of the 22 calls an extension API, 2026-12-15). The lists need
them: 3,717 of the 14,877 scriptlet rules in the live lists name one, and 2,159 of the 2,176 in uAssets cookie notices
(verified, 2026-12-15). The cost: a page script can see and wrap what they do, which an isolated world would hide.
Brave makes the same choice, importing uBlock Origin's scriptlets into its resources (reported:
`brave-core-crx-packager` `lib/adBlockRustUtils.js`; whether Brave runs them in the page's world is UNVERIFIED).

**Timing gap (UNVERIFIED how often it matters).** The rules are asked for at document-element insertion and arrive
asynchronously, so a page's first inline scripts may run before the scriptlets do. uBlock Origin on Firefox avoids
this with a synchronous `contentScripts.register` path. A synchronous answer from a shared-memory copy of the rules
would close the gap; it is not built.

### 5.6 Per site

The site panel's switch sets the permission `sadim-shield` to deny for the site (with an expiry of one hour when
paused; with none when the user picks "Keep SShield off on this site"). The C++ side reads the permission for the top
site with the request's origin attributes, so a private window and a container keep their own choices. Whether the
origin attributes the C++ check builds always match the ones the panel's principal carries is UNVERIFIED for
containers; `smoke.py` covers normal windows.

### 5.7 Redirect pages (`urlskip=`)

Some links go through a redirect page that records the click and then sends the browser on, with the destination in
the address (`https://out.example/?u=https%3A%2F%2Fsite.example%2F`). uAssets privacy lists such pages with
`urlskip=`, which adblock 0.12.1 drops. `engine/src/urlskip.rs` reads these rules itself: for a page load the rule
matches, it takes the destination out of the address and the page loads that instead, so the redirect page never
sees the visit. The rule's matcher is an adblock network pattern; its steps follow uBlock Origin's documented
semantics (`?name` reads a parameter, `&n` the n-th, `#` the fragment, `/re/` a capture, `-base64`, `-safebase64`,
`-uricomponent` decode, `+https` adds a scheme), written from the documentation, not from uBlock Origin's GPL code.
A rule with `-blocked` applies only when a list would block the page.

Only a page opened in the tab (not a frame), only an `http` or `https` result, and only when it differs from the
address (the browser's `SadimShield.cpp` checks again). Rules are read from trusted lists only, as uBlock Origin
does (`urlskip_sends_a_page_load_past_a_redirect_page` in `engine/src/tests.rs`). In the live lists on 2026-12-15: 248 `urlskip=` lines, 247 for page loads; 17 matchers use `to=`, which
adblock 0.12.1 cannot read, so 228 rules work (verified: `BuildStats.skip_rules`, built in about 19 ms on the
measurement machine of section 9.1). The panel counts each as a cleaned address.

## 6. Bundles and signing

A **bundle** is a signed manifest plus the files it names. The manifest names each file by its SHA-256, so a file is
covered by the signature without being signed itself. The **emergency file** is a second, small signed file, checked
more often (section 6.3).

**Envelope** (both): `{"v":1,"payload":"<base64>","signature":"<base64>"}`. The signature is Ed25519 over the payload's
bytes. The payload is JSON.

**Manifest payload** (format 1): `format`, `serial` (a positive integer that only goes up), `issued`, `expires`,
`rollout` (optional, 1 to 100), `lists` (`id`, `title`, `category`, `trusted`, `sha256`, `bytes`, `rules`,
`licence`, `licenceUrl`, `source`), `canaries` (`block` and `allow` request lists the compiled engine must
decide as stated) and `changes` (per list, rules added and removed and up to five affected sites, for the notes).

**Limits** (`LIMITS` in `SadimShieldRules.sys.mjs`):

| Limit | Value |
| --- | --- |
| Manifest | 256 KiB |
| Emergency file | 64 KiB |
| One list | 8 MiB |
| Resources | 4 MiB |
| Whole bundle | 24 MiB |
| Lists | 40 |
| Canaries | 200 |
| Rule drop per list in one update | 30% |
| Bundle age | 45 days |
| Emergency file age | 14 days |

**Tools** (`tools/`, Node 24 only, no packages):

| Tool | Does |
| --- | --- |
| `fetch.mjs <dir>` | Downloads every list with its last ETag, keeps the old file when a download fails; copies SShield's own lists from `filters/` |
| `crawler-list.mjs <dir>` | Fetches SShield's own crawler list with `SHIELD_CRAWLER_TOKEN`, in the publish workflow's `crawler` job; writes an empty file when the crawler is down |
| `resources.mjs <uBlock checkout> <out.json>` | Builds the stand-ins and scriptlets (202 resources from uBlock Origin 1.77.4 at `107ff911`, 521,313 bytes, 35 needing trust; verified 2026-12-15). `--module resources/generated.mjs` writes the copy the browser imports, its source and licence in the header, and refuses a checkout at another commit |
| `build.mjs --lists <dir> --out <dir>` | Builds the manifest payload and `files/<sha256>.txt`, refuses what Sadim would refuse, and refuses `--resources` and its three origin flags: the bundle carries lists only (section 6.7). A bundle lives 7 days (`DEFAULT_DAYS`) unless `--days` says otherwise; with `--previous` it refuses a serial that is not above the published bundle's, or an issue time before it (`assertFollows`, section 6.6) |
| `previous.mjs <dir>` | Downloads the bundle the server serves now, checks its signature and hashes, for `build.mjs --previous` (the drop guard and the change counts); writes nothing on the first publish |
| `emergency.mjs <entries.json> <out.json> --serial <n>` | Builds an emergency payload, 72 hours by default |
| `sign.mjs keygen / sign / verify / test-key` | Ed25519 keys and envelopes, Node's own crypto |
| `feed.mjs <out.json> <payload.json>...` | Builds the public "SShield updates" feed (section 8) |

### 6.1 Fetching and the server

One server job fetches the upstream lists, never each browser: list hosts see one request per run, not one per user.
`.github/workflows/shield-publish.yml` is scheduled every 6 hours on `main`, as often as the browser checks the bundle. GitHub starts scheduled runs late or skips them under load, so in practice a new bundle arrives about once a day (14 to 22 hours apart in December 2026). Its build job holds no secret: it runs
`previous.mjs` and `fetch.mjs`, then `build.mjs --previous`, then the bundle's canaries with the engine itself (section 6.6), and keeps the
bundle as an artifact. The next two jobs run in the `shield` environment and each names one secret. `sign` holds the
signing key and runs this repository's Node scripts and nothing else: it signs the manifest and the emergency file,
checks the result with `sign.mjs verify` and `tools/check-live.mjs --manifest` (so a bundle that the browser or the
release gate would refuse is never deployed) and checks Cloudflare's free limits (25 MiB a file, 20,000 files).
`deploy` holds the Cloudflare token, verifies the signed files again and uploads them with Wrangler:

```
<server>/manifest.json
<server>/emergency.json
<server>/files/<sha256>.txt | .json
<server>/                          one static page: what this host is, and the site's address
```

The root of that host answers with one static page (`tools/root-page.html`), so a person who types the address - the one a manifest names, or the one a reader guesses - meets the product and a link to the site rather than a 404. It is the only page there: it carries no script, no style and nothing to load (the `_headers` file applies to it too), it is not part of the bundle, and the browser never reads it - it reads `manifest.json`, each list's own path and `emergency.json` and nothing else (`edge/danger.mjs`, `tools/check-live.mjs`).

The server is a Cloudflare Worker of its own, `sadim-shield` (`wrangler.toml`): static assets only, no script,
so it needs no database and does not depend on the site Worker. Static assets are free and not counted against the
100,000 Worker requests a day. `emergency.json` is signed in every deploy so the 30-minute check never meets a 404: a file still in force is carried over as it is, otherwise an empty one (no rules, 3 days, section 6.6) is signed, which withdraws nothing. A deploy replaces every file, so emergency rules are published by committing them to this job (open, section 11), not by uploading a file. `updates.json` is not published yet.

`<server>` is `sadim.shield.server`, `https://sadim-shield.sqr.workers.dev/` by default. The browser accepts
only an `https` server, sends no cookies (`credentials: "omit"`), revalidates with `If-None-Match`, gives up after 60
seconds and never reads more than the limit for the file. Files never change once written, so a new bundle shares
unchanged lists with the old one. GitHub stops scheduled workflows in a repository with no activity for 60 days; a bundle older than 7 days fails the release gate, so run the workflow by hand after a quiet spell.

Schedule: the first check runs when the browser is idle after start-up; then every 30 minutes
(`sadim.shield.emergencyMinutes`, at least 5) the emergency file is checked and, every 6 hours
(`sadim.shield.checkHours`, at least 1), the bundle. "Check now" in Settings forces both.

### 6.2 Keys

`PINNED_KEYS` in `SadimShieldRules.sys.mjs` lists the Ed25519 public keys Sadim accepts. The production key, made
with `sign.mjs keygen`, is pinned there and in `lib/rules.mjs`. The private half lives only in the `shield`
environment of this repository (main only) as the secret `SADIM_SHIELD_SIGNING_KEY`, and only the `sign` job of
`shield-publish.yml` reads it, a job that runs no package, holds no other secret and uses only GitHub's own actions:
never a file in the repository, never another workflow or job, never the server that serves the bundles
(`test/workflows.test.mjs` here and the browser's `tests/security` check the workflows). Whoever steals the
Cloudflare token can serve only files the key signed (section 6.6).

The **TEST key** is public on purpose: its private half is SHA-256 of a seed written in the source, so anyone can sign
test bundles (`sign.mjs sign --test`). Sadim accepts it only when `sadim.shield.testKey` is true, and a build on the `release` update channel
ignores that preference altogether (`SadimShield.sys.mjs`, `docs/SECURITY.md` R8.2). Its public half is `Jq5bbT4UQggbxInh9o9xWz0iO5UWAo0Ag5HTbXzKmKo=`.

### 6.3 Emergency rules

The emergency file carries a few rules, each with its reason in English and Arabic, signed apart from the bundle so
they reach every user within one check (30 minutes by default) without a whole bundle. It lives 72 hours by default and
at most 14 days; the next bundle should carry any rule that must stay. Publishing an empty file withdraws every
emergency rule. An expired emergency file is not loaded; an expired bundle still is, because old rules protect more
than none (verified: `smoke.py` publishes an emergency rule, sees it stop a script within one check, then withdraws it).

**One dispatch, checked before it is signed.** Until 2026-12-20 the publish job had no way in: every run signed an
empty emergency file or carried the last one, so an urgent site could not be published at all, and a 30-minute path
that ships nothing urgent is the worst of the two failures. `shield-publish.yml` now takes `emergency_entries` on a
dispatch, builds the file in the job that holds the engine, and checks it there before the job that holds the key
signs it: `tools/emergency.mjs --verify` writes the file's rules as one list, its dangerous entries as a dangerous
list, and a canary on the first host among them, which `engine/examples/canaries.rs` compiles and must refuse. A
dangerous entry the engine does not stop fails the run instead of reaching a browser. An empty dispatch publishes
nothing urgent, exactly as a scheduled run does.

### 6.4 What the browser checks before installing

In order (`SadimShieldBundle.sys.mjs`); the first failure keeps the engine already in use and is recorded:

1. **Signature** against the pinned keys. Refused: `signature`.
2. **Format and age**: format 1, every field well formed, `issued` not more than 5 minutes in the future, not
   expired. Refused: `format`.
3. **Newer serial only**, so an old signed bundle cannot be served again to undo a fix. An older or equal serial is
   ignored, not refused.
4. **Rollout**: each profile has a fixed number from 0 to 99 (`sadim.shield.bucket`); a bundle with `rollout` 10
   goes to buckets 0 to 9 first, and the next check sees the wider rollout.
5. **Drop guard**: a list that lost more than 30% of its rules since the installed bundle is a broken upstream file,
   not a clean-up. Refused: `shrunk`.
6. **Sizes and hashes** of every file. Refused: `too-large`, `missing-file`, `hash`.
7. **Compile** off the main thread. Refused: `compile`.
8. **Canaries** against the new engine. Refused: `canary`.
9. **Install**: the files are saved (temporary file, then rename), the engine is swapped, requests that start after
   the swap use it.

Network and server failures (`network`, `server`) are retried at the next check and not written to the history.
`smoke.py` checks three refusals end to end: a bundle signed by another key, a file over its stated size and a file
whose hash does not match; in each case the lists in use stay (verified).

### 6.5 Rolling back a bundle

A bad bundle is undone by a newer one, not by serving an older one. A client installs only a newer serial (6.4, step
3), so a client that installed the bad bundle ignores the older one and keeps what it has. `wrangler rollback` on the
server Worker (Cloudflare's rollback, which serves an older version of the Worker with its files) helps only when the
deploy itself is broken, for example missing files: clients refuse such a bundle (`missing-file`, `hash`), so none
installed it, and the rollback puts readable files back.

To undo a bundle that clients installed:

1. **Fix the cause on `main`**: revert the commit, or a pull request that drops or pins the list that broke. Then run
   "Publish SShield bundle" by hand. Its serial is the time, so it is newer than the bad one, and every client takes
   it at its next check (6 hours at most; "Check now" in Settings at once). Its run page states the serial it
   published. A list that grows back is never refused; the drop guard (step 5) refuses only a fall.
2. **A site wrongly blocked or broken, within 30 minutes**: an emergency file with an exception for it
   (`@@||site.example^`), which undoes a list's block and a dangerous-site entry (`emergency_exception_undoes_a_false_positive`
   and `emergency_exception_undoes_a_dangerous_host` in `engine/src/tests.rs`). There is no job that publishes an
   emergency file yet (section 11.2, item 1), so today step 1 is the way.

Never sign an old payload again with its old serial: clients ignore it. Rolling back the page and the crawler, and
restoring their databases, is in `docs/OPERATIONS.md`.

### 6.6 Old bundles, frozen servers and canaries

The Update Framework (TUF) names the two attacks on an update channel that a signature alone does not stop
(`docs/research/2026-12-18-sshield-hardening.md`, section 3):

- **Rollback**: an old signed bundle is served again, to undo a fix or a newly listed site. A client takes only a
  newer serial (6.4, step 3), as TUF requires. The publish side keeps its half: `build.mjs` refuses a serial that is
  not above the published bundle's, and an issue time before it (`assertFollows`), so a slow clock or a typed serial
  fails the run instead of publishing a bundle every client ignores. The workflow's serial is the time, so it only
  goes up; a serial far in the future would leave every later bundle ignored.
- **Freeze**: the same old files are served for ever, so a client never learns of new rules. Each signed file carries
  its own end. A bundle lives 7 days (`DEFAULT_DAYS` in `tools/build.mjs`; it was 30), what the release gate allows,
  and 28 runs of the 6-hour job. An empty emergency file lives 3 days (it was 10), as long as one with rules does by
  default. The example repository of python-tuf, TUF's reference implementation, signs its snapshot and targets for
  7 days, and Sigstore signs its online metadata again at least every 3 days.

What a client does with an expired file is Sadim's choice and is unchanged: an expired bundle still loads, with
"These lists are old" in Settings, because old rules protect more than none; an expired emergency file is refused. A
client that holds a file revalidates with `If-None-Match` and does not read it again, so the shorter lives change
what a new install accepts from a stale or copied server: a bundle at most 7 days old, not 30, while Sadim's own
limit stays 45 days.

Whoever holds the Cloudflare token can serve any file, but only files the pinned key signed: old bundles, which
clients with a newer one ignore and new installs take only while they live, or no file, which clients retry. Whoever
holds the signing key can sign anything; it is read by the `sign` job only (6.2).

**Canaries before signing.** Every client runs the manifest's canaries on the compiled engine and refuses a bundle
that fails one (6.4, step 8), and a canary that names a list is checked only when that list was compiled at the
client's level and switches, so a dangerous canary does not fail an install with dangerous lists off. Then it keeps
lists that only grow older. The build job runs the same canaries first
(`engine/examples/canaries.rs` on the built bundle, each list with its category and trust), so a failure stops the
publish and shows on the run page. A page load is stopped only by the emergency file, a dangerous list or a harmful
list (5.3), so the `document` allow canaries guard against a poisoned or broken dangerous list that names a whole
provider. They are sign-in pages people use every day, each on a domain verified in `crawler/data/brands.json`:
Google, Microsoft, PayPal and WhatsApp, and Al Rajhi Bank, Emirates NBD, the National Bank of Egypt and Absher
(`test/rules.test.mjs` keeps a bank, a government service, a payment service, a mail or sign-in service and a social
network among them).

The other half is the block side, and the phishing lists are what it has to cover. `tools/build.mjs` derives one
`document` block canary per dangerous list from the list itself: the first host in it, loaded as a page. Derived, so
it cannot go stale against a list that changes every few hours, and it fails when a dangerous list stops being
compiled, when a category mapping drops it, or when the cleaning leaves the list empty. Before 2026-12-20 the
canaries covered the ads, tracker, fixes and annoyance lists only, so 936,000 phishing rules could have stopped
working with every check still green. A links list holds `=sha256` hashes and gets no canary of its own; the host
list beside it covers the path.

When a canary fails, the run names the request, the rule and the list. Find the entry in that list's source. If a
dangerous list names the whole site, add the host to `allowlist.txt`, which takes a site when "the build log shows it
was listed whole": the failing canary is that log. If a harmful list's rule blocks it, pin or drop that list until
upstream fixes it (6.5, step 1). Then run the job again. Do not remove a canary to make a run pass.


### 6.7 What the update key signs

The update key signs the blocking lists and nothing else. The stand-ins and scriptlets are JavaScript that runs in
pages: a key that can put scriptlets into the browser can execute code in every tab, which is the worst failure a
browser can have. So they travel with the browser build and change with a release, not with a bundle. Expanding the
signed surface needs a second key or a rotation mechanism, not a wider one.

The exclusion is structural, in both directions, and both halves are tested (`test/rules.test.mjs`, "the signed
bundle carries lists only"; the test fails when either refusal is removed):

- `tools/build.mjs` refuses `--resources`, `--resources-source`, `--resources-licence` and
  `--resources-licence-url`, and refuses a resources file handed to `buildManifest` directly. The publish job
  passes none of them, so nothing but lists reaches the files `sign.mjs` signs.
- `parseManifest` checks a `resources` field for shape and size and then ignores it: no client reads it, because the
  browser compiles the copy that travels with its own build. It is tolerated rather than refused for the publish
  interval in which the deployed bundle still carries one, so the changeover costs no red check, and a malformed one
  is still refused. The field goes away from the published bundle on the next publish after the build-side refusal
  lands, and nothing reads it either way.

The browser's copy is `resources/generated.mjs`: generated here by `node tools/resources.mjs <uBlock checkout>
--module resources/generated.mjs`, checked in, and copied into the build by the contract in `browser.json`
(`resources/` to `components/sadimshield/resources/`). Sadim imports it and passes it to the engine itself, so a
scriptlet changes only with a release, and its header names uBlock Origin's tag, commit and licence.

Order matters in the changeover. A browser build that reads the stand-ins and scriptlets from its own copy has to
ship before a bundle without them is published, or every `redirect=` rule stops its request with nothing in its
place, which is the 2026-12-15 failure again (section 5.2). Until that build ships, the deployed bundle keeps the
resources file it has and this section's refusal stays out of a release.

## 7. Interface

**Site panel.** Firefox's trust panel gets an SShield section after the tracking protection row: a `moz-toggle` "SShield
on this site", the categories with counts for this page (Ads, Trackers, Harmful sites, Annoyances, Site fixes; rows
with 0 are hidden), the hosts stopped, and "SShield settings". Turning the switch off pauses SShield on the site for an
hour and reloads; a notification bar then asks "Is the site working now?". "No, turn SShield back on" turns it on and
reloads, since SShield was not the cause; the bar stays through the reload. While paused, the panel says until when
and offers "Keep SShield off on this site".

**Settings**, Privacy and Security, group "SShield": the on and off checkbox, Standard or Strict, a status row ("Lists
from <date>", with "The last check failed" or "These lists are old" when so), "Check now", and "Sites where SShield is
off", which opens Firefox's permissions dialog filtered to `sadim-shield`. `openPreferences("privacy-sadimShield")`
opens it.

Arabic writes the name as the Latin «SShield» between Unicode isolates, with no translation, and «التتبع» for
tracking, and the layout mirrors right to left.

No shield in the address bar, no count badge, no animation beyond Firefox's own panel opening, Saqr Icons only.

## 8. "SShield updates" feed

`feed.mjs` writes `<server>/updates.json`: the newest 100 published bundles and emergency files, newest first, each
with its serial, date and notes in English and Arabic (`updateNotes`, `emergencyNotes` in `SadimShieldRules.sys.mjs`:
for a bundle, per list, rules added and removed and up to five affected sites; for emergency rules, each reason). The
feed is public and unsigned. The browser never reads it.

The browser keeps its own history in `state.json` (`SadimShield.history()`, newest first): `{kind: "bundle", serial,
issued, notes}`, `{kind: "emergency", serial, issued, notes}` and `{kind: "refused", of, reason}`.

The website page that shows the feed is not in this repository, and which repository will hold it is UNVERIFIED
(section 11).

## 9. Measurements

### 9.1 Engine alone

`engine/examples/measure.rs`, release build, on this session's machine (8 vCPU AMD EPYC, Linux), with 9 lists
(6.30 MB of rule text, the Standard lists without the resources) and the 242,945 requests of the request log that
adblock-rust's own benchmarks use (reported provenance; not rechecked). Time per request includes parsing both
addresses, which Gecko does not repeat, so it is an upper bound (verified, measured 2026-12-11; the JSON output is
not committed):

| | Rule texts kept (as shipped) | Not kept |
| --- | --- | --- |
| Build | 189 ms | 134 ms |
| Compiled engine | 14.2 MB | 9.4 MB |
| Process memory after build | +56 MB | +40 MB |
| After all requests | +64 MB | +47 MB |
| Per request, median | 5.73 µs | 5.45 µs |
| p90 / p99 | 10.82 / 21.53 µs | 10.43 / 20.83 µs |
| Cosmetic work for one page | 174 µs | 192 µs |
| Requests blocked | 104,309 (43%) | same |

Sadim keeps the rule texts so the panel can say which list acted and so a page load is stopped only by a harmful
list (section 5.3); that costs about 4.8 MB of engine and 16 MB of process memory. In the browser with the real
10-list bundle the engine reported 14,237,093 bytes, 132,989 indexed rules and 180 resources (verified, SShield's status
read in the benchmark's set-up, section 9.2).

Brave reports 5.7 µs per request on the same request log for EasyList and EasyPrivacy on a 2018 laptop (reported,
Brave blog, 2019-06-26); the figures are not comparable beyond order of magnitude.

### 9.2 Browsers on real sites

Verified: one run of the browser's `tests/bench/protection_bench.py`, 2026-12-11 14:35 to 15:12
UTC, 2 rounds, 22 of the 50 sites in `tests/bench/sites.json` (12 international, 10 Arabic), no video. Five setups:

- `shield`: a local Sadim build with this branch, SShield at Standard, fed a TEST-signed bundle the script serves.
- `shield-off`: the same build with SShield off (Sadim's defaults: Enhanced Tracking Protection strict).
- `shield-off-ubo`: the same build, SShield off, uBlock Origin with its default lists.
- `esr-ubo`: Firefox ESR 153.9.0esr from Mozilla, uBlock Origin with its default lists.
- `brave`: Brave 1.101.63, Shields at Standard.

Median over sites of each site's median over the two rounds:

| Setup | Load s | Quiet s | Data MB | Requests | Blocked | CPU s | Memory MB | Flagged loads |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shield | 0.83 | 2.5 | 2.29 | 129 | 10 | 1.99 | 663 | 6 of 44 |
| shield-off | 2.23 | 6.1 | 4.33 | 156 | 8 | 2.72 | 736 | 5 of 44 |
| shield-off-ubo | 1.19 | 4.7 | 1.63 | 87 | 6 | 1.04 | 651 | 9 of 44 |
| esr-ubo | 0.59 | 1.7 | 2.17 | 124 | 6 | 1.65 | 898 | 7 of 44 |
| brave | 0.55 | 1.4 | 2.14 | 128 | 8 | 1.31 | 663 | 6 of 44 |

"Load" is the load event, "quiet" the time until the network went quiet, "blocked" the requests the browser
reported as blocked, "memory" the summed PSS of the browser's processes. A flagged load is an error page, under 500
characters of text, or a challenge page.

What the run shows:

- **SShield against the same build without it** is the clean comparison: same binary, same profile defaults. SShield
  cut the median load time from 2.23 to 0.83 s, data from 4.33 to 2.29 MB, CPU from 2.72 to 1.99 s and memory from
  736 to 663 MB. Pooled over sites, each request SShield blocked saved about 118 ms of load time and 126 KiB of data.
- **No load broke because of SShield.** All 6 of its flagged loads (nytimes, forbes, imdb, alarabiya) were flagged
  in every setup in some round: a challenge page, an "access denied" page or a page that refused this machine.
  uBlock Origin in Sadim had one flag no other setup had (dailymail, almost no text, both rounds).
- **uBlock Origin in the same build blocks more.** On the 18 sites every setup loaded without a flag, it made 109
  requests to SShield's 129 and spent less CPU (1.26 against 1.99 s), at a slower load (1.10 against 0.84 s). The
  lists are nearly the same (section 4.2); Standard lacks Peter Lowe's list until its permission arrives
  (section 11). Other causes are UNVERIFIED and not yet measured: uBlock Origin uncloaks CNAME records on Firefox,
  and runs its own generic hiding and scriptlets in place of SShield's.
- **Against ESR with uBlock Origin and against Brave**, SShield made about as many requests and moved about as much
  data (129 against 124 and 128; 2.29 against 2.17 and 2.14 MB) and used less memory than ESR (663 against 898
  MB, equal to Brave). On the 18 unflagged sites it made fewer requests than both (129 against 136 and 138). It loaded slower (0.83 against 0.59 and 0.55 s) and used more CPU. These two timings do not
  compare builds fairly: the local Sadim build has no profile-guided or link-time optimisation, which Mozilla's
  ESR and Sadim's CI builds have (`mozconfigs/linux-x86_64`).

Limits: one datacenter machine with a US address, Xvfb and no GPU; two rounds, so the run to run spread is wide
(the SShield-off median load moved from 0.86 to 3.36 s between rounds; SShield's from 0.78 to 0.79 s); 22 sites,
not 50; one bundle (section 4's Standard lists at the time of the run). Repeat it on a CI build with PGO and LTO,
on a laptop, before quoting any number in public. The raw `results.json`, `summary.md`, chart and screenshots are
not committed.

## 10. Tests and checks

| Check | Where | Covers |
| --- | --- | --- |
| `cargo fmt --check`, `cargo test --locked`, `cargo build --examples` in `engine/` | CI (`shield-tests.yml`) and locally | Blocking, exceptions, emergency precedence, page loads, stand-ins, `$removeparam` types, SShield's tracking-parameter list, `urlskip=` steps and page loads, hiding, scriptlet scopes, bad input, dangerous hosts and links, URL expressions (the vectors in `test/vectors/`, shared with the Node suite), the link hash; the measurement tools build (`examples/danger.rs`, section 12.4) |
| `node --test test/*.test.mjs` | Same | Envelopes and keys, every manifest and emergency check, limits, the drop guard, canaries, rollout, procedural selectors, the build and publish tools, and the lists-only signed surface, the bundle's life and serial order, dangerous-site cleaning and link hashes equal to Rust's, refused hosts, the look-alike matcher with Unicode's confusables and brand data, signing keys, the Cloudflare account check, the page and its waitlist; every workflow's permissions, pins, scripts and checkouts, and the one job that names the signing key (`test/workflows.test.mjs`) |
| `engine/examples/canaries.rs` on the built bundle | The publish workflow's build job | Every canary is decided as stated by the engine, with each list's category, before the bundle is signed (section 6.6) |
| `node tools/brands.mjs --check` | Same | `lib/brands.mjs` is in step with `crawler/data/brands.json` |
| `npm test` in `crawler/` and `crawler-worker/` | CI (`shield-crawler-tests.yml`) | The crawler and its Worker (`docs/DETECTION.md` section 13) |
| The browser's `tests/shield/smoke.py` | By hand, against a built Sadim | End to end with a local web and a TEST-signed server: install with no restart, blocking, stand-ins, address cleaning, hiding, scriptlets, the panel, emergency rules, refusals, Settings and the dangerous-site page |

## 11. Publishing: setup and open items

### 11.1 Moving publishing to this repository

The signed lists are live at `server.json`'s `server`, published by a copy of these workflows in the Sadim browser's
repository on the Cloudflare account whose workers.dev subdomain is `sqr`. This repository's other files name the
`sshield` account. To publish from here (any Cloudflare account works):

1. Add these as repository secrets, or as secrets of the `shield` environment (an environment secret wins):
   `CLOUDFLARE_API_TOKEN` (the "Edit Cloudflare Workers" template plus Account, D1, Edit; Account, Browser Rendering,
   Edit; Account, Turnstile, Edit), `CLOUDFLARE_ACCOUNT_ID` (a secret or a variable), `SADIM_SHIELD_SIGNING_KEY` and
   `SHIELD_CRAWLER_TOKEN` (`openssl rand -hex 32`). `SADIM_SHIELD_SIGNING_KEY` is the existing key file, whole, from
   `-----BEGIN PRIVATE KEY-----` to `-----END PRIVATE KEY-----`, whose public half is in `PINNED_KEYS`; never a new key,
   which clients would refuse until a browser release pins it. `TURNSTILE_SECRET_KEY` and
   `SHIELD_TURNSTILE_SITE_KEY` are optional: without them the crawler deploy finds or creates the widget.
2. Add the repository variables `SHIELD_CRAWLER_ENABLED=true` and `SHIELD_PUBLISH_ENABLED=true`. They must be
   variables: a job's `if:` cannot read secrets.
3. Run "Deploy SShield crawler" by hand. On an account whose subdomain is not that of `server.json`'s `reportURL`
   (`sshield`), its first step fails and names the subdomain: run `node tools/set-host.mjs <subdomain>` (it also moves
   `server`), merge, and run it again. Then run "Publish SShield bundle" and "Deploy the SShield page" by hand and
   check `node tools/check-live.mjs`.
4. Keep the browser repository publishing until a browser release reads the new host, then turn its
   `SHIELD_PUBLISH_ENABLED` and `SHIELD_CRAWLER_ENABLED` off. Never leave both off: the browser's release gate needs a
   bundle issued in the last 7 days. A custom domain on the server would end host moves (`docs/LAUNCH-RUNBOOK.md`).

Publishing from this repository failed at "Sign the manifest" on 2026-12-12 and 2026-12-13 because the secret did not
decode as a PEM key; `tools/sign.mjs` now says what is wrong with a key without printing it.

Rotating the key: add the new public key to `PINNED_KEYS` and ship it in a browser release first, then replace the
secret, and remove the old key after a bundle signed with the new one is live.

### 11.2 Open

1. **Server.** A way to publish emergency rules through the job, and `updates.json` (section 8). The browser
   repository's copy of the publish workflow should take this one's canaries step, its `sign` and `deploy` jobs,
   the 7-day bundle and the 3-day empty emergency file (sections 6.1, 6.2 and 6.6), and it must build the
   stand-ins and scriptlets into the browser rather than into the bundle before a bundle without them is
   published (section 6.7).
2. **Legal review** of bundling GPL-3.0 and CC BY-SA lists and the GPL-3.0 uBlock Origin resources as data beside an
   MPL-2.0 browser.
3. **Peter Lowe's list, OpenPhish and URLhaus**: permission for commercial use, or they stay out (section 4.3).
4. **Disconnect**: Firefox's tracking protection already uses it; adding it to SShield needs its licence for this use.
5. **Windows**: compile the browser client and run the smoke test there.
6. The UNVERIFIED items above: CSP against `data:` stand-ins (5.2), origin attributes for containers (5.6), the
   scriptlet timing gap (5.5), and the tracking protection exception side effect
   (5.1).
7. **Dangerous sites** (section 12): a smaller 12-digit link hash, diffs instead of whole files, and a native reading
   of the Arabic words of the warning page.

## 12. Dangerous sites

Sadim ships its own phishing list through SShield. Google Safe Browsing cannot be the only protection: its key needs
a commercial agreement with Google, so it stays optional, on top, until Google's terms allow it. The release rule is
"no release without dangerous-site protection" (12.5).

Status: the cleaning, the lookup, the gate and the strings are tested (section 10); the browser part
(`SadimShield.cpp`, patch 0163) compiles only in CI, and `smoke.py`'s dangerous-site steps have not run on a build yet
(UNVERIFIED). Like the rest of SShield it protects no one until SShield's signing key is pinned and the server job
is deployed (section 11).

### 12.1 Source

**Phishing.Database** (https://github.com/Phishing-Database/Phishing.Database, branch `master`), MIT: "Copyright (c)
2018-2025 Mitchell Krog, Nissar Chababy, Phishing.Database Contributors" (verified: its `LICENSE`, read 2026-12-11).
Two files, both answering 200 on 2026-12-11: `phishing-domains-ACTIVE.txt` (hosts) and `phishing-links-ACTIVE.txt`
(addresses). The notice travels in `sources.json` and at the top of each cleaned list.

Not used:

| Source | Why |
| --- | --- |
| URLhaus and the other abuse.ch feeds | Free for not-for-profit use only (https://urlhaus.abuse.ch/api/) |
| OpenPhish | The free feed is not for commercial use without permission |
| Google Safe Browsing's lists | Only through Google's API and terms (H1); never as a list SShield ships |
| Tranco, for an allowlist | One of its inputs, Cloudflare Radar, is CC BY-NC 4.0 (reported: tranco-list.eu, read 2026-12-11) |

`tools/fetch.mjs` refuses a list whose address's host is abuse.ch or under it, openphish.com or under it, or
safebrowsing.googleapis.com (`REFUSED_HOSTS`), and `tools/build.mjs` refuses the same hosts when it builds a
bundle. The match is on the host, never on a list's id or title, so `notabuse.ch` passes. A mirror of such data on
another host is not caught by a host match: a person checks where a new list's data comes from before it is added
(section 4.3).

### 12.2 Cleaning

The server job cleans the two files with `tools/dangerous.mjs` before they enter a bundle
(`tools/build.mjs` calls it for every source of category `dangerous`; `entries` says `hosts` or `links`).

- **Hosts**: lower case, punycode, no trailing dot. Dropped: invalid lines, IP addresses (they move between owners),
  single labels, allowlisted hosts, duplicates, and hosts under another listed host (the parent covers them).
- **Links**: parsed as the browser writes an address (WHATWG URL: punycode host, path escaped), then reduced to a
  key: host, path and query, no scheme, no port, no user, no fragment, runs of `/` made one, a bare `/` dropped (so
  `https://a.example:8443?x` is `a.example/?x`). Dropped: anything but http and https, links on a listed host, on an
  allowlisted host the root and a top-level directory (`a.example/view/`), because the browser matches a listed
  directory for everything under it (12.3; the reason is still counted as `allowlistedRoot`), duplicates. Each kept
  link is written as `=` and the first 16 hex digits of SHA-256 of its key, so the list carries no address and is a
  third the size. `engine/src/danger.rs` makes the same key and hash from the page being opened (`787dfc968ff5bde6`
  for `a.example/x` in both test suites). The key's format did not change; the port and the repeated slashes are the
  only differences from the first version, which no list has shipped with.
- **Allowlist**: `allowlist.txt`, kept by hand. A plain host (google.com, microsoft.com and other large sites)
  is never blocked whole, nor anything under it, nor its parents. A host starting with `.` is a shared host whose
  users get their own subdomains (github.io, pages.dev, 000webhostapp.com, sharepoint.com and the rest of the shared
  hosts the list names most): the shared host and its parents are never blocked whole, its users' sites may be.
  Exact links stay on both kinds, so a phishing form on a site builder is still caught. The cleaner's directory rule
  (above) keeps one phishing directory from naming a whole large site.

Each dangerous list's manifest entry carries `dropped`, the count of each reason, and the build prints it. Measured on
2026-12-11 (verified: `node tools/dangerous.mjs` on that day's files):

| List | Source lines | Kept | Dropped |
| --- | --- | --- | --- |
| `phishing-domains` | 393,248 | 378,235 | invalid 100, IP 5,466, single label 0, allowlisted 14, duplicate 15, under a listed host 9,418 |
| `phishing-links` | 789,054 | 557,696 | invalid or not http 3, on a listed host 223,065, allowlisted root 1, duplicate 8,289 |

### 12.3 In the browser

- **Lookup.** `DangerSet` keeps each host and link as a 64-bit hash in a sorted array with its list's index. A page
  load is looked up by its host and each parent of its host, then by every URL expression of its address: the
  expressions Google's Safe Browsing document sets out for URL hashing (https://developers.google.com/safe-browsing/v4/urls-hashing).
  The port, user and fragment are left out. Host strings: the exact host and up to four suffixes of it from its last
  five labels, never a label alone; an IP address only itself. Path strings: the exact path with its query, the exact
  path, then up to four prefixes from the root, each ending at a `/`. At most 30 expressions, each one SHA-256. So a
  listed `a.example/x/` names `a.example/x/y/z?q=1`, and a listed `a.example/x?q=1` names that page only
  (`url_expressions` in `danger.rs` and `urlExpressions` in `tools/dangerous.mjs`; both run
  `test/vectors/url-expressions.json`, which holds Google's own examples). Only top-level page loads: a
  script, image or frame from a listed host gets no warning page (`Shield::check`, `RequestType::Document`). The
  addresses never leave the device.
- **Order.** The emergency layer first: an emergency block names a page, or an emergency exception
  (`@@||host^` or `@@||host^$document`) undoes a dangerous match within minutes; then the dangerous lists; then the
  filter lists. Urgent dangerous sites travel in the emergency file's `dangerous` text (a host, or a link's `=` hash;
  `tools/emergency.mjs` hashes a link given as an address) and are compiled as the list `emergency-dangerous`.
- **The page.** `SadimShield.cpp` stops the load with `NS_ERROR_PHISHING_URI` and the list `sadim-shield`, provider
  `sadimshield`, so Firefox shows its deceptive-site page. `patches/0163-sadim-dangerous-page.patch` gives that page
  SShield's words (`sadim-shield-dangerous-page-*` in `shield.ftl`), in English and Arabic, light and dark, right to
  left in Arabic, as Firefox's page already supports. "Go back" is the main button. "See details" shows the site's
  host, "This site is safe: report a mistake" (the crawler Worker's report page in Arabic and English, no account,
  `sadim.shield.dangerous.reportURL`, given the host only, never the address or its query; a report is read by a person
  and unblocks nothing by itself) and "continue anyway". No badge, no count, no claim beyond what the list is.
  The page keeps Firefox's red (#a4000f, white text at 8.12:1): `theme/toolkit/themes/shared/sadim/content.css` sets
  it again for about:blocked, because Sadim's tokens outranked `blockedSite.css` and drew every earlier build's
  warning as a plain white or dark page.
- **Continue anyway** is Firefox's own: `BlockedSiteParent` gives the site (scheme, host and port) the session's
  `safe-browsing` permission and reloads without classification; `SadimShield.cpp` lets that site load for the rest
  of the session. A restart clears it.
- **Settings.** "Warn me about dangerous sites" (`sadim.shield.dangerous`, on by default) under SShield's switch;
  off, the dangerous lists are not compiled. The site panel counts a stopped dangerous page as "Dangerous sites".
- **Private and Tor windows** get the same warning. The lists come with the bundle, so a private window makes no extra
  request. The Tor window is its own profile (`components/tor/profile/tor-window-prefs.js`) and runs SShield like any
  profile; the dangerous list adds no request there either (UNVERIFIED on a build).

### 12.4 Size and speed

Measured on 2026-12-11 on the cleaned lists of 12.2 (verified: `examples/danger.rs`, release build, one core of the
sandbox, 50,000 page loads: 10,000 listed, 40,000 not, 20 rounds; three runs):

| Measure | Value |
| --- | --- |
| Hosts file | 10,548,863 bytes; gzip 3,535,366; brotli 2,948,346 |
| Links file | 10,040,105 bytes; gzip 5,617,819; brotli 4,863,347 |
| Both, compressed | gzip 9.2 MB, brotli 7.8 MB |
| Entries in memory | 378,235 hosts and 557,696 links, 10 bytes each |
| Resident memory added | 9.1 MB (35,312 KiB after, 26,220 before) |
| Build time | 66.5 to 68.6 ms |
| Time per page load | 404 to 414 ns (host walk, SHA-256 of the link key, two binary searches) |
| Cleaning on the server | 1.9 s in Node |

Limits are in `SadimShieldRules.sys.mjs`: a cleaned dangerous list at most 16 MiB, a downloaded source at most 128
MiB (the links file was 65.8 MB), a bundle at most 48 MiB. Every bundle with a changed dangerous list downloads that
whole file again; the lists change daily, so this is the largest download SShield makes. To keep it small, the links
file is hashed (a third of the size), files are content addressed so an unchanged list is never fetched again,
requests revalidate with `If-None-Match`, and the server job rebuilds the dangerous lists about once a day. Diffs
and a shorter link hash are open (section 11).

### 12.5 Release gate

`release.yml`'s first job runs `scripts/check-protection.mjs` before anything is built. It passes when SShield's
list is live (SShield and its warning on in `settings/prefs.js`; the bundle on SShield's server signed by a key in
`PINNED_KEYS`, issued in the last 7 days, not expired, with a dangerous list with entries whose file matches its
hash), or when Google Safe Browsing is built in (`SADIM_SAFEBROWSING_KEY` set and `mozconfigs/common` passing the key
file). Otherwise it prints every reason and fails. Its tests are in the browser's repository.

### 12.6 Limits

- SShield off for a site, or off entirely, also turns its dangerous-site warning off there.
- The list is public reports: it misses new sites, and it can name a safe one (hence the report link and the
  emergency exception).
- A link names its own page, or its directory and what is under it down to four path prefixes. The same page at an
  unrelated path or with another query is not matched, and a directory more than four levels deep is not named from
  its parent.
- URL expressions are made from the address as the browser parses it. Safe Browsing's repeated percent-unescape and
  its removal of dots from the path are not done, so an address written with `%2e` or `%2F` escapes is matched as
  written. The port is ignored on purpose, as Safe Browsing ignores it.
- The lookup costs up to 30 SHA-256 per page load where it cost one. Not measured again: the figure in 12.4 is for
  the old single hash and is UNVERIFIED for this one.
- A new profile has no list until its first download: the package carries no seed list, so the download stays the
  one the signed update path makes.
- After "Continue anyway", Firefox's notification bar shows Firefox's own words for a deceptive site, with no report
  button (its report address comes from Google's provider, which SShield is not).

### 12.7 Look-alike sign-in pages

Safe Browsing also warns on pages that imitate a brand but are on no list yet. SShield does the part that needs no
list and no request: when a top-level page shows a visible password field or a card-number field, the browser
compares the page's host with a list of brands that ships with it. On a match a bar appears above the page with "Go
back" and "I trust this site". Nothing is sent, nothing is logged, and no list has to be installed.

- **Where.** `SadimShieldLoginChild.sys.mjs` looks for the fields (`input[type=password]`, `autocomplete` `cc-number`,
  `cc-csc`, `cc-exp`, or a text field named like a card number) at `DOMContentLoaded` and then, for 20 seconds, when
  the page changes (a throttled `MutationObserver`). It sends one bare message. `SadimShieldLoginParent.sys.mjs`
  reads the address from the window itself, so a page cannot name another host, and asks `SadimShieldLookalike.sys.mjs`.
  The actor is registered for top-level pages when SShield and `sadim.shield.lookalike` are on, apart from the cosmetic
  actor: it does not wait for a bundle. Frames are not watched.
- **What it names**, for a host that is not a brand's own, not on the allowed list and not under a site the person
  trusts: the brand's domain left of the real one (`paypal.com.example.net`); a homoglyph (`paypa1`, Cyrillic or
  Greek letters, punycode decoded, `rn` for `m`, and the letters of eight scripts and the digits that Unicode's
  confusables, UTS #39 18.0.0, read as one Latin letter or digit: Armenian `օ` and Devanagari `०` for `o`,
  Arabic-Indic `١` for `l`); the brand split by hyphens (`wells-fargo`); the brand's word as a hyphen part (`nbe-login`, `secure-paypal`); a token of nine letters or more inside a longer word; a token of eight or
  more with one slip (two from twelve). It does not name a brand's label under another suffix (`paypal.example`):
  too many real regional sites do that.
- **Data.** `tools/brands.mjs` writes `SadimShieldBrands.sys.mjs` from `crawler/data/brands.json` and the
  allowlists (`node tools/brands.mjs`; `--check` fails when the file is old, and a test runs the same
  comparison). A brand is in only when one of its domains is verified (below). Every domain of a brand, verified or
  not, counts as its own, so a real site is never named. Words that are also ordinary words (`uber`, `booking`,
  `adib`, `dewa`, `emirates` and a few more, `EXCLUDED_TOKENS`) are left out. The crawler keeps its own, stricter
  copy of the matching in `crawler/src/domain.mjs` because that file needs Node's URL parser and its own
  suffix table; the browser uses `Services.eTLD`.
- **Verified.** A domain is `verified` in `brands.json` on a date, with the page that shows it and the evidence: the
  domain is the official website on the brand's Wikidata entry, or the TLS certificate is issued to the organisation
  (an organisation-validated certificate names it), and the domain's own server answered. A domain linked or
  redirected from a verified one counts. A domain with neither anchor is `unverified`: kept, so a real site is never a
  candidate, but not checked. Four domains of the first list were wrong and are gone: `snb.com.sa` (an unrelated
  company; the Saudi National Bank is `alahli.com`), `ta.sa` (a personal site; Tawakkalna is
  `tawakkalna.sdaia.gov.sa`), `nbk.com.eg` (a link shortener's page) and `ube.com.eg` (does not resolve; the bank's
  Wikidata entry names `theubeg.com`, unverified). Checked on 2026-12-11 from one server in a data centre, so sites
  that block such addresses (several challenge pages) are verified by a certificate or Wikidata and an answer, or left
  unverified.
- **Settings.** "Warn me about look-alike sign-in pages" (`sadim.shield.lookalike`, on by default) under SShield's
  switch. "I trust this site" stores the permission `sadim-shield-lookalike` for the site's origin (the private session
  only, in a private window). There is no list of these sites in Settings yet; "Forget about this site" clears it.
- **Limits.** A homoglyph the table does not list is missed, and so is a brand that is not in the list: the list
  carries about a hundred. The table (`CONFUSABLES` in `lib/lookalike.mjs`) is the hand-picked pairs plus 162 pairs
  that `tools/confusables.mjs` takes from Unicode's `confusables.txt` (Unicode License v3, `NOTICE`); a character
  Unicode reads as two letters is not in it. Brand tokens are Latin only, so an Arabic look-alike of an Arabic name
  is not compared yet (`docs/research/2026-12-18-sshield-hardening.md`, section 5). A brand's own site that the data
  does not name can be warned about by mistake (the person can trust it, and a pull request can add the domain). Only login and card fields start a check: a page that asks for
  an account number in a plain field gets no bar. Not measured: the cost of the field scan on a large page
  (UNVERIFIED; capped at 300 inputs per pass).
