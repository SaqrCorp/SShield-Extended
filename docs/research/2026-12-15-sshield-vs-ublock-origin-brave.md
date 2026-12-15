# SShield against uBlock Origin and Brave Shields: research (2026-12-15)

What uBlock Origin and Brave Shields do that SShield did not, which of those gaps a $0 budget and SShield's licences
allow closing, what this pass closed, and how the three compare on the same 50 real pages. Firefox ESR 153's own
protections are beside them, because Sadim runs SShield on top of Firefox with Enhanced Tracking Protection set to
Strict. It feeds item 4 of "Next" in `docs/ROADMAP.md` and sections 4.2, 5.2 and 5.7 of `docs/SHIELD.md`.

**How to read it.** Every source was opened on 2026-12-15; the page's own date (or the date of its last commit, for
repositories and wikis) is in the source list. Brackets are source ids: U for uBlock Origin, B for Brave, F for
Firefox. **UNVERIFIED** marks a claim the primary source did not confirm; "assessment" marks our own reasoning.
"Verified" means read in the code at a fixed tag or commit, or measured here.

**Licences decide what SShield may take.** uBlock Origin and the uBlock fork Brave builds its resources from are
GPL-3.0 [U11][B11]; SShield's own code is MPL-2.0. So no uBlock Origin code is copied into SShield's MPL files:
`engine/src/urlskip.rs` was written from the documented behaviour of `urlskip=` [U2], and uBlock Origin's resources
(stand-in scripts) ship as a separate GPL-3.0 data file with their notice, as the GPL lists already do. Brave's
adblock-rust, adblock-resources and adblock-lists are MPL-2.0 [B1][B7][B8], the same licence as SShield.

## Contents

1. The three, side by side
2. What SShield lacked, ranked
3. What this pass closed
4. Tracking parameters: where each name comes from
5. Engine cost of the change
6. Measured on real sites
7. What is left
8. Sources

## 1. The three, side by side

| | uBlock Origin 1.77.4 [U11] | Brave Shields, Brave 1.101.65 [B12] | SShield before this pass (bundle 1797299490) |
| --- | --- | --- | --- |
| Engine | Its own, JavaScript, in an extension | adblock-rust 0.13.x, Rust, in the browser [B1] | adblock 0.12.1 (adblock-rust), Rust, in the browser, with Firefox's vendored copy |
| Default lists | 9: uBlock filters (ads, badware risks, privacy, unbreak, quick fixes), EasyList, EasyPrivacy, Online Malicious URL Blocklist, Peter Lowe's list; regional lists by interface language [U1] | Brave's default ad and privacy sets (uAssets lists, EasyList, EasyPrivacy, URLhaus, Brave's own), cookie notices and app promos on, regional lists by region [B2] | 13: EasyList, EasyPrivacy, Liste AR, uAssets filters, privacy, badware risks, resource abuse, unbreak, quick fixes, two annoyance lists (Strict only), two phishing lists |
| Default strength | Blocks first party too | Standard does not block first-party requests; Aggressive does [B3] | Blocks first party too; a page load is stopped only by a harmful or dangerous list |
| Stand-in scripts (scriptlets) | 99 public, 34 needing trust, 54 helpers [U3] | uBlock's, imported from the brave/uBlock fork, plus 54 of Brave's own [B11] | **None ran**: the live bundle carried no resources file, so 14,877 scriptlet rules did nothing and every `redirect=` rule only stopped its request (verified, `docs/SHIELD.md` 5.2) |
| Redirect pages | `urlskip=` since 1.60.0, trusted lists only; 218 in uBlock filters, privacy [U2][U12] | Debouncing, 48 rules of its own in `debounce.json` [B8]; uAssets `urlskip=` UNVERIFIED | Not supported: 248 `urlskip=` lines in the live lists did nothing |
| Tracking parameters | `$removeparam`, 224 rules in uBlock filters, privacy [U12] | Query filter, about 65 global names plus scoped rules; keeps `mkt_tok` and the like on unsubscribe pages [B7] | `$removeparam` from the lists |
| Hiding elements by hand | Element picker (permanent filter) and zapper (this page only) [U4] | "Block elements" and "Clear all blocked elements" in the panel [B9] | None |
| Per-site controls | Power switch, plus no popups, no large media, no cosmetic filtering, no remote fonts, no scripting [U5]; dynamic filtering for advanced users [U6] | Shields on or off, strength, fingerprinting, cookies, "Forget me" [B9] | On, paused for an hour, or off on the site |
| CNAME uncloaking | On by default, Firefox only, through `browser.dns` [U9] | On (feature on by default; the wiki says in Aggressive) [B10] | No |
| Logger | Yes [U7] | No (assessment, from the panel strings [B9]) | No; the panel lists hosts and categories |
| Fingerprinting | No | Farbling, per session and site; strict mode removed in 1.62 [B4] | Firefox's: fingerprinting protection in Strict since Firefox 120 [F5] |
| Third-party storage | No | Ephemeral storage per site [B5] | Firefox's Total Cookie Protection, the default since Firefox 103 [F4] |
| Bounce tracking | `urlskip=` only | Unlinkable bouncing since 1.37 [B6] | Firefox's bounce tracking protection, in Strict since Firefox 133 [F3] |
| List updates | Checks hourly; each list's `Expires`, 8 h for quick fixes [U8] | Component updater (UNVERIFIED interval) | Signed bundle checked every 6 hours; emergency rules every 30 minutes (`docs/SHIELD.md` 6) |
| Licence | GPL-3.0 | MPL-2.0 (adblock-rust, lists); GPL-3.0 for the uBlock-derived resources | MPL-2.0; lists and resources keep their own |

Firefox ESR 153's Strict setting is `tp, tpPrivate, cookieBehavior5, cookieBehaviorPBM5, cryptoTP, fp, stp, emailTP,
emailTPPrivate, lvl2, rp, rpTop, qps, qpsPBM, fpp, fppPrivate, btp, lna` (verified [F1]): query stripping (`qps`,
in Strict since Firefox 102 [F2]), bounce tracking protection (`btp` [F3]) and fingerprinting protection (`fpp` [F5])
are all on in Sadim, so Brave's ephemeral storage, unlinkable bouncing and farbling have a Firefox counterpart that
Sadim already turns on (assessment: the mechanisms differ; they were not compared in depth).

## 2. What SShield lacked, ranked

Ranked by how much each costs a person now, then by whether it fits a $0 budget and the licences:

| Rank | Gap | Why it ranks here | $0 and licence | This pass |
| --- | --- | --- | --- | --- |
| 1 | Stand-in scripts never ran | 14,877 scriptlet rules (anti-adblock, cookie walls, site fixes) and every `redirect=` stand-in were dead in production: the largest single difference from both | Yes: uBlock Origin's resources, GPL-3.0, shipped as a separate data file with the licence, as Brave does | **Closed** |
| 2 | `urlskip=` not supported | 228 effective rules in lists SShield already ships; each is a tracking hop on a page load | Yes: own MPL code from the documented behaviour | **Closed** |
| 3 | No way to hide an element by hand | Both competitors have it; the most asked-for tool when a list misses something | Yes: own code in the browser | **Closed** in Sadim ("Hide this element") |
| 4 | Tracking parameters the lists leave in | 17 click and subscriber identifiers; Brave strips four of them by default | Yes: own MPL list; names are facts | **Closed** |
| 5 | Cleaned addresses counted as blocked | The button's number mixed cleaning with blocking | Yes | **Closed** in Sadim (counted apart) |
| 6 | Scriptlets can run after a page's first script | Both inject earlier (uBlock Origin synchronously on Firefox) | Yes, but needs a synchronous path in the content process | Open |
| 7 | CNAME uncloaking | Both have it; trackers on a first-party name pass | Yes, Firefox's DNS service in C++; costs a DNS lookup per uncloaked host | Open |
| 8 | `$removeparam` kept on unsubscribe pages | Brave keeps `mkt_tok`, `ck_subscriber_id`, `h_sid`, `h_slt` there; adblock 0.12.1 refuses the exception | Needs adblock 0.13 or own code | Open (those names are not stripped at all) |
| 9 | A logger | Helps people report a broken site precisely | Yes | Open |
| 10 | Per-site no-scripting, no-fonts and similar switches; dynamic filtering | Advanced users only | Yes | Not planned (assessment: not Sadim's audience) |

Not a gap for Sadim: fingerprinting, storage partitioning and bounce tracking, which Firefox's Strict setting covers
(section 1).

## 3. What this pass closed

In SShield-Extended (commit 514d0a3, `urlskip.rs` fixed in aeded12 to a8521de), mirrored into Sadim by `scripts/sync-sshield.mjs`:

- **Resources in every bundle.** `.github/workflows/shield-publish.yml` checks out gorhill/uBlock at 1.77.4
  (`107ff911f2c091fb38ef9b3d3c7e84e2d0eb18fa`) and `tools/resources.mjs` builds the resources file: 202 resources,
  521,313 bytes; 49 redirects, 99 scriptlets, 54 helpers; 35 need trust (verified). The 22 scriptlets uBlock Origin
  runs in its isolated world are now kept: none calls an extension API (verified), so they work in the page's world.
  The manifest names the resources' source, licence and licence URL (`tools/build.mjs`).
- **`urlskip=`** (`engine/src/urlskip.rs`, `docs/SHIELD.md` 5.7): top-level page loads only, trusted lists only, the
  result must be `http` or `https`. Of 248 lines in the live lists, 247 apply to page loads and 17 use a `to=`
  matcher adblock 0.12.1 cannot read, so 228 act (verified).
- **`sshield-params`**, SShield's own list (`filters/sshield-tracking-params.txt`, MPL-2.0): 17 identifiers
  (section 4).

In Sadim (the browser):

- **"Hide this element"** in the page's context menu, kept per site; "Show hidden elements (N)" in the site panel
  brings them back. Private windows' stay in memory.
- **Cleaned addresses** counted apart from what was blocked: "Addresses cleaned of tracking: N" in the panel,
  outside the button's count.

## 4. Tracking parameters: where each name comes from

"Live lists" means the 13 lists of bundle 1797299490; none of these names is in a `$removeparam` rule there, except
`mibextid` on facebook.com only (verified). AdGuard's URL Tracking filter is off by default in uBlock Origin [U12]
and not shipped by SShield; it is listed for comparison (read 2026-12-15, version 2.0.14.91).

| Name | Whose | Brave query filter [B7] | AdGuard URL Tracking filter |
| --- | --- | --- | --- |
| `epik` | Pinterest click identifier | No | No |
| `li_fat_id` | LinkedIn click identifier | No | No |
| `rdt_cid` | Reddit click identifier | No | No |
| `ScCid`, `sccid` | Snapchat click identifier | No | No |
| `irclickid` | Impact affiliate click identifier | Yes | One site exception |
| `s_kwcid` | Adobe Advertising keyword click | No | No |
| `mibextid` | Meta share identifier | No | facebook.com only |
| `qclid` | Quora click identifier | No | No |
| `ndclid` | Nextdoor click identifier | No | No |
| `tblci` | Taboola click identifier | No | One site only |
| `syclid` | Seznam Sklik click identifier | Yes | No |
| `oly_enc_id` | Omeda subscriber identifier | Yes | One site exception |
| `__s` | Drip subscriber identifier | Yes | Yes, global |
| `_kx` | Klaviyo subscriber identifier | No | No |
| `_hsmi` | HubSpot mail identifier | No | Yes, global |
| `dm_i` | dotdigital mail identifier | No | No |

Which company each name belongs to is from each vendor's tracking documentation, not reopened for this document
(UNVERIFIED per name). Left out: `utm_*` (a campaign, not a person; neither competitor strips it by default),
`mkt_tok`, `ck_subscriber_id`, `h_sid` and `h_slt` (unsubscribe pages need them; section 2, rank 8).

## 5. Engine cost of the change

`engine/examples/measure.rs`, release build, the 10 Standard lists plus the resources, rule texts not kept (verified,
this session's machine, 2026-12-15): build 119 to 127 ms, compiled engine 9,259,021 bytes, process memory after the
build about 50 MB. Against 134 ms and 9.4 MB on 2026-12-11 with 9 lists and no resources (`docs/SHIELD.md` 9.1), the
new list, `urlskip=` and the resources cost no measurable time or size. The canaries pass on the new lists
(`engine/examples/canaries.rs`).

## 6. Measured on real sites

Verified: one round of Sadim's `tests/bench/protection_bench.py` (SadimBrowser `tests/bench/PROTECTION.md`) on
2026-12-15, 15:41 to 16:20 UTC, all 50 pages of its `sites.json` (25 international, 25 Arabic) and one YouTube video,
on an 8-core Linux machine with no GPU in a US datacenter. A second round stopped at about 30 sites when the machine
was shut down and is left out, so each figure is one load per site and setup; treat differences under about 10% as
noise. Five setups:

- `shield`: Sadim 153.9.0.1b1esr, SShield at Standard, with **the bundle in production** (`--shield-live`, serial
  1797299490: 11 filter lists, no resources). So this measures SShield **before** this pass: the resources,
  `urlskip=` and `sshield-params` reach people only once the next bundle is published.
- `shield-off`: the same build with SShield off (Firefox's tracking protection at Strict, Sadim's default).
- `shield-off-ubo`: the same build, SShield off, uBlock Origin with its default lists.
- `esr-ubo`: Firefox 153.9.0esr from Mozilla, tracking protection at Standard, uBlock Origin with its default lists.
- `brave`: Brave 1.101.63 (Chromium 159), Shields at Standard.

All 50 pages, median over pages:

| Setup | Load s | Quiet s | Data MB | Requests | Blocked | CPU s | Memory MB | Flagged loads |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shield | 0.70 | 2.2 | 2.56 | 135 | 10 | 2.24 | 778 | 6 of 50 |
| shield-off | 0.71 | 2.4 | 3.16 | 148 | 8 | 2.67 | 786 | 7 of 50 |
| shield-off-ubo | 0.58 | 4.9 | 2.34 | 102 | 5 | 1.50 | 771 | 10 of 50 |
| esr-ubo | 0.55 | 2.1 | 2.45 | 123 | 6 | 2.43 | 947 | 9 of 50 |
| brave | 0.61 | 1.7 | 2.44 | 120 | 6 | 2.06 | 685 | 9 of 50 |

Like for like, the 39 pages every setup loaded without a flag (11 left out: challenge pages on every setup, and
pages one setup could not load):

| Setup | Load s | Quiet s | Data MB | Requests | Blocked | CPU s | Memory MB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| shield | 0.78 | 2.1 | 2.41 | 136 | 11 | 2.22 | 713 |
| shield-off | 0.75 | 2.7 | 3.24 | 150 | 10 | 2.45 | 750 |
| shield-off-ubo | 0.69 | 4.3 | 2.31 | 119 | 7 | 1.48 | 774 |
| esr-ubo | 0.70 | 2.1 | 2.35 | 132 | 9 | 2.41 | 937 |
| brave | 0.66 | 1.7 | 2.35 | 140 | 7 | 1.94 | 675 |

"Load" is the load event, "quiet" the time until the network went quiet, "blocked" the requests the browser reported
as stopped, "memory" the summed PSS of the browser's processes. A flagged load is an error page, under 500 characters
of text, or a challenge page.

What it shows:

- **SShield against the same build without it**, the clean comparison: data 3.16 to 2.56 MB (19% less), requests
  148 to 135, CPU 2.67 to 2.24 s. Load time did not change (0.71 against 0.70 s).
- **SShield reports the most blocked requests (10) but moves more data than uBlock Origin on the same build (2.56
  against 2.34 MB) and makes more requests (135 against 102).** uBlock Origin also cut CPU further (1.50 against
  2.24 s). Assessment: this matches rank 1 of section 2. With no resources, a `redirect=` rule stops a script the
  page then retries or works around, and none of the 14,877 scriptlet rules stops a script from loading more;
  uBlock Origin answers the same rules with stand-ins. The next run with the new bundle is what tests this.
- **SShield broke the fewest pages**: 6 flagged of 50, all 6 challenge pages that every setup got. uBlock Origin was
  flagged on 10 (nytimes, dailymail and forbes with almost no text, and a stackoverflow challenge, on top of the shared
  ones), Brave on 9.
- **Brave used the least memory** (685 MB) and reached quiet soonest (1.7 s). Firefox ESR with uBlock Origin used the
  most memory (947 MB). Sadim with uBlock Origin was slowest to go quiet (4.9 s; on 30 of the 39 pages where it blocked
  something it went quiet later than the same build without it). Why is UNVERIFIED.
- **YouTube** played in every setup except Sadim with uBlock Origin (0 s played, no player error) in this round; no
  setup saw an ad or an ad-blocker wall.

The full tables, per-page rows and screenshots are in the run's `summary.md` (not committed). Rerun with
`--shield-live` once the next bundle is published to measure this pass, and with two rounds.

## 7. What is left

Ranks 6 to 9 of section 2, in that order, are item 4 of "Next" in `docs/ROADMAP.md`. adblock 0.13 (item 3 there)
unblocks the 17 `to=` matchers and the unsubscribe-page exceptions. Brave's `debounce.json` (48 rules, MPL-2.0 [B8])
overlaps uAssets' `urlskip=` rules; whether it adds hops they miss is UNVERIFIED and worth checking before writing a
second mechanism.

## 8. Sources

### uBlock Origin

- [U1] https://github.com/gorhill/uBlock/blob/1.77.4/assets/assets.json (tag 2026-11-27);
  https://github.com/gorhill/uBlock/blob/1.77.4/src/js/storage.js; https://github.com/gorhill/uBlock/wiki/Dashboard:-Filter-lists (2026-07-13)
- [U2] https://github.com/gorhill/uBlock/wiki/Static-filter-syntax (2026-09-30)
- [U3] https://github.com/gorhill/uBlock/tree/1.77.4/src/js/resources;
  https://github.com/gorhill/uBlock/blob/1.77.4/src/js/redirect-resources.js (2026-11-27)
- [U4] https://github.com/gorhill/uBlock/wiki/Element-picker (2024-08-19);
  https://github.com/gorhill/uBlock/wiki/Element-zapper (2025-03-21)
- [U5] https://github.com/gorhill/uBlock/wiki/Per-site-switches (2024-10-31);
  https://github.com/gorhill/uBlock/wiki/Dashboard:-Trusted-sites (2024-03-24)
- [U6] https://github.com/gorhill/uBlock/wiki/Dynamic-filtering:-rule-syntax (2024-05-25)
- [U7] https://github.com/gorhill/uBlock/wiki/The-logger (2026-08-31)
- [U8] https://github.com/gorhill/uBlock/blob/1.77.4/src/js/assets.js;
  https://ublockorigin.github.io/uAssets/filters/quick-fixes.txt (2026-12-15)
- [U9] https://github.com/gorhill/uBlock/wiki/Dashboard:-Settings (2025-02-15)
- [U11] https://github.com/gorhill/uBlock/releases/tag/1.77.4 (2026-11-27; GPL-3.0)
- [U12] https://ublockorigin.github.io/uAssets/filters/privacy.txt (2026-12-14)

### Brave

- [B1] https://github.com/brave/adblock-rust/blob/master/CHANGELOG.md (2026-12-10); https://crates.io/api/v1/crates/adblock
- [B2] https://github.com/brave/adblock-resources/blob/master/filter_lists/list_catalog.json (2026-12-07)
- [B3] https://github.com/brave/brave-browser/wiki/Blocking-goals-and-policy (2026-06-16);
  https://brave.com/privacy-updates/9-web-compat-blocking/ (2021-09-01)
- [B4] https://github.com/brave/brave-browser/wiki/Fingerprinting-Protections (2026-01-07);
  https://github.com/brave/brave-browser/issues/31229
- [B5] https://github.com/brave/brave-browser/wiki/Ephemeral-Storage-Design (2020-12-09);
  https://brave.com/privacy-updates/7-ephemeral-storage/ (2021-02-01)
- [B6] https://brave.com/privacy-updates/16-unlinkable-bouncing/ (2022-03-08)
- [B7] https://github.com/brave/adblock-lists/blob/master/brave-lists/query-filter.json (2026-11-01);
  https://github.com/brave/brave-browser/wiki/Query-String-Filter (2026-05-06);
  https://github.com/brave/brave-core/blob/master/components/query_filter/browser/utils.cc
- [B8] https://github.com/brave/adblock-lists/blob/master/brave-lists/debounce.json (2026-12-15);
  https://github.com/brave/brave-browser/wiki/Debouncing (2026-12-08)
- [B9] https://github.com/brave/brave-core/blob/master/components/resources/brave_shields_strings.grdp (2026-12-15)
- [B10] https://brave.com/privacy-updates/6-cname-trickery/ (2020-07-20, updated 2026-02-11)
- [B11] https://github.com/brave/brave-core-crx-packager/blob/master/lib/adBlockRustUtils.js (2026-12-08)
- [B12] https://github.com/brave/brave-browser/releases/tag/v1.101.65 (2026-12-11)

### Firefox

- [F1] https://github.com/mozilla-firefox/firefox/blob/esr153/browser/app/profile/firefox.js (esr153, 153.10.0)
- [F2] https://firefox-source-docs.mozilla.org/toolkit/components/antitracking/anti-tracking/query-stripping/index.html;
  https://www.firefox.com/en-US/firefox/102.0/releasenotes/
- [F3] https://firefox-source-docs.mozilla.org/toolkit/components/antitracking/anti-tracking/bounce-tracking-protection/index.html;
  https://www.firefox.com/en-US/firefox/133.0/releasenotes/
- [F4] https://www.firefox.com/en-US/firefox/103.0/releasenotes/
- [F5] https://www.firefox.com/en-US/firefox/120.0/releasenotes/

### Other

- AdGuard URL Tracking filter, https://filters.adtidy.org/extension/ublock/filters/17.txt (version 2.0.14.91,
  2026-12-14)
