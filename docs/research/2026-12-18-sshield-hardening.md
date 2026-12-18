# SShield against the attacks of 2025 and 2026 (2026-12-18)

The owner, Karim, asked for SShield to be hardened against what attacked people browsing, and services like SShield
itself, in 2025 and 2026, using what large companies and security labs have published. This note says what was read,
what this pull request builds, and what is only proposed, with its cost.

**How to read it.** Every source was read on 2026-12-18; the dates beside them are their publication dates. Labels as
in `docs/DETECTION.md`: **verified** (read or run in this repository), **reported** (a source outside it), **inference**
(reasoning, not a source) and **not verified**. Nothing here changes an owner rule, and nothing was deployed, applied or
published: every change takes effect only when the workflows run from `main`.

## 1. Summary

| Attack | What changed | Where |
| --- | --- | --- |
| A compromised action or package in the publish job reads the signing key (tj-actions, March 2025; Shai-Hulud, September and November 2025) | The key is named by one job, `sign`, which runs only this repository's Node scripts. Wrangler, which `npx` fetches with unlocked dependencies, runs in `deploy`, which holds only the Cloudflare token. A test checks this and GitHub's other advice on every workflow | `.github/workflows/shield-publish.yml`, `test/workflows.test.mjs`; section 2 |
| An old signed bundle served again, or a server that stopped updating (TUF's rollback and freeze attacks) | Bundles live 7 days (were 30), an empty emergency file 3 days (was 10), and the build refuses a serial that is not above the published one | `tools/build.mjs`, `docs/SHIELD.md` 6.6; section 3 |
| A poisoned or broken list blocks a bank's or a mail provider's sign-in page | The build runs the bundle's canaries before it is signed, with 8 new allow canaries: sign-in pages of banks, a government service, payments, mail and a social network | `engine/examples/canaries.rs`, `canaries.json`; section 4 |
| Look-alike addresses written in scripts other than Cyrillic and Greek | 171 look-alike characters, up from 34, from Unicode's confusables data (UTS #39 18.0.0) | `lib/lookalike.mjs`, `crawler/src/domain.mjs`, `tools/confusables.mjs`; section 5 |
| ClickFix and its 2025 and 2026 forms | The crawler reads `finger`, `nslookup`, caret escapes, Win+X, FileFix, decoy comments, the macOS steps and Arabic lure words, on a ladder that keeps install pages clean | `crawler/src/signals.mjs`; section 6 |
| Device-code and consent phishing | A new crawler signal, `device-code-lure` | section 6 |
| Tech support scams | A new crawler signal, `tech-support-scam`, with full screen and the locks recorded when the browser grants them | section 6 |
| The evasion habits of the 2025 phishing kits | Three new features of hidden code: Hangul filler, debugger traps, blocked developer keys | `crawler/src/obfuscation.mjs`; section 6 |

Not built, with the reasons in the sections named: wallet drainers and EtherHiding (section 6), adblock 0.13 (section
7), every change inside Sadim (section 8), and the steps only the owner can take (section 8). The change log row is in
the pull request's description, since `CHANGELOG.md` and `.agents/memory/` live in SaqrCorp/SadimBrowser-internal.

## 2. CI and the supply chain

### 2.1 What happened in 2025

All **reported**.

- **tj-actions/changed-files** (CVE-2025-30066) and **reviewdog/action-setup** (CVE-2025-30154). The version tags of a
  widely used action were moved to a commit that dumped the memory of the runner's `Runner.Worker` process into the
  job's log, so secrets appeared in public logs; over 23,000 repositories used the action (GitHub advisory
  GHSA-mrrh-fwg8-r2c3, 2025-03-15). StepSecurity (2025-03-14) found the script read the values marked
  `"isSecret":true`, and that the way in was a stolen personal access token of the `@tj-actions-bot` account. CISA
  (2025-03-18, revised 2025-03-26) gave v46.0.1 as the fixed version and added both to its catalogue of exploited
  vulnerabilities on 2025-03-26.
- **Shai-Hulud.** An npm worm that spread through stolen publishing tokens to over 500 packages (CISA, 2025-09-23).
  With the GitHub tokens it stole, it pushed a workflow that posted `${{ toJSON(secrets) }}` to webhook.site
  (StepSecurity, 2025-09-15). Its second wave ran in `preinstall`, so installing a package was enough: about 700
  packages and over 25,000 repositories (Wiz, 2025-11-24).
- **GitHub's answer.** npm write tokens that last 7 days by default and trusted publishing (GitHub blog, 2025-09-22);
  classic npm tokens revoked, 2-hour sessions, write tokens capped at 90 days (GitHub changelog, 2025-12-09); a policy
  that can require actions pinned to a full commit and block named actions (GitHub changelog, 2025-08-15).

### 2.2 What GitHub says to do

From GitHub's "Secure use reference" and the pages it links (**reported**):

- Pin each action to a full commit SHA; a workflow lockfile, where used, supersedes SHA pins.
- Never paste untrusted input into a script as an expression; pass it through an environment variable.
- Keep `GITHUB_TOKEN` read-only by default and grant per job.
- A workflow "can only read a secret if you explicitly include the secret in a workflow", and "the runner can only
  redact secrets used within the current job".
- `actions/checkout` keeps the token for later git commands unless `persist-credentials: false`; from v6 it is kept in
  a file under `$RUNNER_TEMP`.
- Environments limit which branches may use their secrets; required reviewers are available only in public
  repositories on the Free plan.

### 2.3 Where SShield stood

**Verified**, by reading the workflows on `main` at `cc26c28`: every workflow already had `permissions: {}`, actions
pinned by commit, `ubuntu-24.04`, `persist-credentials: false`, `npm ci --ignore-scripts`, Wrangler at one version,
and its secrets in the `shield` environment, which only `main` may use. The gap was the publish workflow: one job,
`publish`, named both the signing key and the Cloudflare token and ran `npx --yes wrangler@4.173.1`, which fetches
Wrangler and its dependencies, unlocked, on every run (`docs/OPERATIONS.md` section 5). A dependency that went bad, as
in Shai-Hulud, would have run in the job that held the key.

### 2.4 What changed

- **Three jobs.** `build` holds no secret: it fetches the public lists, builds and runs the canaries (section 4).
  `sign` names only `SADIM_SHIELD_SIGNING_KEY`; it runs this repository's `node tools/*.mjs` scripts and the shell,
  and its only actions are GitHub's checkout, setup-node and artifact actions, pinned. `deploy` names only the
  Cloudflare token and account; it checks both signatures again, then runs Wrangler.
- **Why the key matters more than the token.** Whoever holds the token can serve any file, but clients accept only
  files the pinned key signed: old bundles, which a client holding a newer one ignores, or nothing. Whoever holds the
  key can sign anything (`docs/SHIELD.md` 6.6).
- **`test/workflows.test.mjs`**, new, reads every workflow and fails on: a missing `permissions: {}`, an action not
  pinned to 40 hex characters, a runner other than `ubuntu-24.04`, `pull_request_target`, `toJSON(secrets)`,
  `secrets: inherit`, a `${{ }}` inside a `run:` script, a checkout without `persist-credentials: false`, an
  `npm ci` or `npm install` without `--ignore-scripts`, and any Wrangler other than 4.173.1. For the publish workflow
  it checks that only `sign` names the key and runs no package manager or download tool, that `deploy` names only the
  Cloudflare secrets and verifies before it deploys, that `build` names no secret and runs the canaries with the same
  Rust version as the tests, that the empty emergency file lives 72 hours, and that the serial is the time.

**Inference, not verified**: a job's runner receives only the secrets that job names. GitHub says the runner can
redact only the secrets the current job uses, and the 2025 worms had to write `toJSON(secrets)` into a workflow to get
the rest; both point that way, but GitHub does not say it in so many words. If it is wrong, a package in `deploy`
could read the key too, and the separate environment proposed in section 8 is the fix.

## 3. Old bundles and frozen servers

The Update Framework (TUF) specification, version 1.0.37 (2026-10-08), names two attacks a signature alone does not
stop (**reported**):

- a **rollback attack**, in which a client is handed older signed files than it has seen, to undo a fix; a TUF client
  never replaces a metadata file with one of a lower version;
- an **indefinite freeze attack**, in which a client is handed the same old files for ever, so it never learns of new
  ones; a TUF client does not trust an expired file and reports a possible freeze.

How long signed files live elsewhere: TUF's FAQ (2024-10-12) suggests a day for the timestamp and snapshot files;
python-tuf's example repository signs its snapshot and targets for 7 days and its root for 365; Sigstore signs its
online metadata again at least every three days (**reported**).

Where SShield stood (**verified** by reading this repository and SaqrCorp/SadimBrowser):

- Sadim takes only a newer serial (`isNewer`), as TUF asks. It accepts a bundle that lives up to 45 days and an
  emergency file up to 14. An installed bundle that has expired still loads, with "These lists are old" in Settings;
  an expired emergency file is refused. A client that holds a file revalidates it with its ETag, gets a 304 and does
  not read it again.
- The publish job signed bundles for 30 days and the empty emergency file for 10. The live bundle, read on
  2026-12-18, is serial 1797598207, issued 2026-12-18T12:50:08Z, living 30 days, with 14 lists (published from
  SaqrCorp/SadimBrowser's copy of the workflow until the cutover in `docs/SHIELD.md` section 11).
- The release gate and the live check already want a bundle issued in the last 7 days.

So a copied or stale server could hand a new install a bundle up to 30 days old. What changed:

- A bundle lives 7 days (`DEFAULT_DAYS` in `tools/build.mjs`): what the release gate allows, 28 runs of the 6-hour
  job, or 7 at the once-a-day rate the schedule managed in December (`docs/OPERATIONS.md` section 1).
- The empty emergency file lives 72 hours, as long as a file with rules does by default.
- `assertFollows` in `tools/build.mjs` refuses a serial that is not above the published bundle's, and an issue time
  before it. The workflow's serial is the time in seconds, so a runner whose clock is behind fails the run instead of
  publishing a bundle every client would ignore. `test/rules.test.mjs` covers both.

What a client does with an old file is unchanged; the client side is proposed in section 8 (a serial floor, a shorter
accepted life).

## 4. Canaries

Every client runs the manifest's canaries on the compiled engine and refuses a bundle that fails one (`docs/SHIELD.md`
6.4, step 8). Before this change the publish job did not run them, so a bundle that failed would have been signed,
published and quietly refused by every client, which then keep lists that only grow older.

Now the build job runs `engine/examples/canaries.rs` on the built bundle, each list with the category and trust its
manifest gives, so a failure stops the publish before signing and opens an alert. Only the emergency file, a
dangerous list or a harmful list can stop a page load in the engine, so the useful new canaries are `document` pages
that must stay open: the sign-in pages of Google, Microsoft, PayPal and WhatsApp, and Al Rajhi Bank, Emirates NBD, the
National Bank of Egypt and Absher, each on a domain verified in `crawler/data/brands.json`. `test/rules.test.mjs`
keeps a bank, a government service, a payment service, a mail or sign-in service and a social network among them.

Why canaries and not a guard on how much a dangerous list grows: phishing lists change by large amounts every day, so
such a guard would fail often for no harm, while a canary checks the harm itself (**inference**). The existing guard
against a list that lost over 30 percent of its rules stays. Limits: a canary protects only the page it names, so a
list that blocks a smaller bank still passes; the allowlist and the crawler's two checks are the other guards. There
are 17 canaries; a manifest may carry 200.

## 5. Look-alike addresses

Unicode's UTS #39 (version 18.0.0, revision 34, 2026-08-27) defines confusable characters and a skeleton that folds
them; its data file `confusables.txt` 18.0.0 is dated 2026-08-06 and is under the Unicode License v3, which allows
this use with its notice (`NOTICE`) (**reported**).

**Before**: 34 characters picked by hand, mostly Cyrillic and Greek. **Now**: 171. `tools/confusables.mjs` keeps a
pair from `confusables.txt` when it reads as one Latin small letter or digit and the source is a letter of a script a
domain name may use (Latin, Cyrillic, Greek, Armenian, Georgian, Cherokee, Hebrew, Arabic) or a decimal digit;
the hand-picked pairs win where the two differ. **Verified**: Armenian `օ` (U+0585) and Devanagari `०` (U+0966) fold
to `o`, Arabic-Indic `١` (U+0661) to `l` and `٥` (U+0665) to `o`. The same table is in `lib/lookalike.mjs` (the
browser's look-alike bar, which Sadim copies, so it cannot import a sibling file) and `crawler/src/domain.mjs`;
`test/lookalike.test.mjs` checks that they agree.

Arabic, **reported**: Chromium's IDN policy (`docs/idn.md`) has no rule for Arabic letters beyond its check on mixed
numbering systems. RFC 5892 forbids Arabic-Indic and Extended Arabic-Indic digits in one label and disallows the
tatweel (U+0640). RFC 5564 lists Arabic letter pairs that are easily confused and says Arabic-Indic and ASCII digits
should not be mixed. The smishing kits aimed at the Gulf (Silent Push, 2025-04-10) used 194,345 domains in all by
Unit 42's count (2025-10-23), and TA393 went after a national digital identity service in the UAE and Saudi Arabia
(Proofpoint, 2026-12-16). The domains those reports show are Latin names; that most such attacks use Latin names is an
**inference**.

Why there is no Arabic folding of brand names: a brand's tokens in `crawler/data/brands.json` are ASCII
(`/^[a-z0-9]+$/`), so a brand written in Arabic script is never compared. Comparing it needs tokens in Arabic script,
a folding table from RFC 5564 and each brand's Arabic-script domains verified; section 8 gives the cost. The checks of
RFC 5892 and RFC 5564 belong in Sadim's address display, also section 8. `uaepass` has no verified domain yet
(`docs/DETECTION.md` 12.5), so the look-alike bar does not protect it; a person can verify it.

## 6. Crawler signals

`docs/DETECTION.md` 5.5, 5.9, 5.14 and 5.15 have the rules; this is why. All numbers **reported**.

**ClickFix.** In Microsoft's Digital Defense Report 2025 (2025-10-16), ClickFix was 47 percent of initial access
against 35 percent for phishing (July 2024 to June 2025). ESET saw fake CAPTCHA pages rise 517 percent, nearly 8
percent of the attacks it blocked (H1 2025, 2025-06-26); Proofpoint saw ClickFix campaigns rise about 400 percent
(2025-08-14). The forms changed through the period:

- Microsoft's write-up and hunting query (2025-08-21): the Run box and its binaries, plus msiexec, bitsadmin,
  forfiles and ssh, and Arabic text beside the command; on macOS, the Atomic stealer's "System Password:" prompt
  checked with `dscl . -authonly` and quarantine removed with `xattr -c`. macOS lures through `osascript` (Microsoft,
  2026-05-06).
- `finger user@host | cmd` (BleepingComputer, 2025-11-15); CrashFix renames `finger.exe` (Microsoft, 2026-02-05); an
  `nslookup` answer whose "Name:" field runs as PowerShell (BleepingComputer, 2026-02-15).
- Win+X, then I, which opens Windows Terminal instead of the Run box (Microsoft Threat Intelligence, 2026-03-05).
- FileFix: a command pasted into File Explorer's address bar, padded with spaces and ending in a comment that shows a
  file path (mr.d0x, 2025-06-23); its second form saves the page as "Webpage, Complete" to get an HTA file
  (BleepingComputer, 2025-07-01).
- State actors tried it too: TA450 sent ClickFix to 39 or more organisations in the Middle East, with the UAE and
  Saudi Arabia most named (Proofpoint, 2025-04-17).

What was built: the patterns above, a decoy check (a comment after the command that shows a check mark, a
verification ID or a file path), a file picker opened by script as FileFix's tell, and the lure words in Arabic, on a
ladder. A Windows command with any of the tells is decisive; alone it is strong. A shell command is decisive only with
the "verify you are human" words or a decoy, because real install pages say "open the terminal and paste" too. The
decoy is read only in a payload of one line: the Run box and the address bar take one line, and a script copied whole
has indents and comments of its own. FileFix's second form copies no command, so this signal does not read it, and
"File Explorer" is not a lure word, since how-to tips name it too. No Arabic ClickFix page was found in the reports, so
the Arabic words are an **inference**.

**Device codes and consent.** Storm-2372 sent device codes dressed as meeting invitations (Microsoft, 2025-02-13);
the codes last 15 minutes, so kits make a fresh one on each visit and poll for the sign-in (Volexity, 2025-02-13).
ConsentFix has the visitor sign in to the Azure CLI's application and paste back the localhost address that carries
the code (Push Security, 2025-12-11). EvilTokens shows a "Verify identity" button that leads to
microsoft.com/devicelogin (Microsoft, 2026-04-06). No password field shows, so the brand check of 5.2 does not fire;
`device-code-lure` reads the address and the code, and the copy, the scripted open or the polling. Polling is the
same address fetched with GET three times or more, a second or more apart, from a host that is neither a tracker nor
allowlisted: telemetry repeats too, and an app may retry the empty 204 the crawler gives every POST. The crawler's
click on "verify your identity" lets it see the code appear.

**The kits' evasion.** Tycoon 2FA was 89 percent of the phishing-as-a-service incidents Barracuda saw in January 2025,
and wrote code in invisible Hangul filler characters (Barracuda, 2025-01-22 and 2025-03-19); Juniper found U+FFA0 and
U+3164 decoded by a Proxy (BleepingComputer, 2025-02-19); the kits block F12, Ctrl+U and Ctrl+Shift+I, C and J and
time `debugger` statements (ANY.RUN, 2025-05-13). Sneaky2FA draws a browser window inside the page (Push Security,
2025-11-18), which the existing `browser-in-browser` signal covers. Three features were added to hidden code, capped
as before at 30.

**Tech support scams.** The FBI received 47,794 complaints of tech support fraud with losses of $2.13 billion in 2025
(IC3, 2026-04-16). Edge blocks scareware pages with a local model (2025-01-27, then 2025-10-31) and found them asking
for notifications behind a "not a robot" box (2026-11-02). Chrome 137, with Enhanced Protection on, runs Gemini Nano
on a page that uses the keyboard lock, and Google says these sites live under 10 minutes on average (2025-05-08). Netskope lists full screen,
a hidden cursor, the keyboard lock and sounds (2026-09-14); Eric Lawrence describes full screen, pointer lock and
keyboard lock used together (2023-09-12, updated 2025-11-21). The collector now counts full screen, keyboard lock and
pointer lock when the browser grants them (headless Chromium refuses full screen without a click), and notification
requests, and `tech-support-scam` reads them with the scare words and a number to call.

**Wallet drainers and EtherHiding: not built.** Drainers took $494 million in 2024, with Permit signatures 56.7 percent
of the large losses (ScamSniffer, 2025-01-03), and $83.85 million from 106,106 victims in 2025, with EIP-7702
signatures (ScamSniffer, 2026-01-03). EtherHiding reads its next stage from a smart contract with an `eth_call`
(Check Point on Inferno Drainer, 2025-05-07; GTIG on UNC5142, 2025-10-16: about 14,000 WordPress pages, read through
`bsc-dataseed`). The crawler answers every POST with an empty 204 and has no wallet, so neither payload ever loads
(**verified** by reading `crawler/src/browser.mjs`). The design is in `docs/DETECTION.md` section 5.

**Context, not built.** QR phishing rose 146 percent in the first quarter of 2026 (Microsoft, 2026-04-30), and
Proofpoint counted 4.2 million QR threats in H1 2025 (2025-08-14); phishing pages are built with AI site builders such
as v0 (Okta, 2025-07-01); malvertising reached about a million devices in one campaign (Microsoft, 2025-03-06; also
Malwarebytes, 2025-02-20, and Trend Micro on SocGholish, 2025-03-14). The crawler meets these only as the hosts they
lead to, and judges what a page does, not who built it.

**False listings.** Each new signal's lowest level is under the suspicious line or just at it, allowlisted hosts are
skipped, decisive needs two tells together, a listing still needs two runs at least 30 minutes apart
(`docs/DETECTION.md` 8.2), and a visit that ends on another site cannot list the host it started from (8.1). The tests
hold the negative cases: an install page, scripts copied whole with indents and comments of their own, carets in
minified code, a how-to that names File Explorer, a help page that shows a device code, a year range in a footer,
telemetry, a burst of calls on load and retried POSTs, an article that quotes the Azure CLI's ID, a game that asks for
full screen, a scam page that asks for it without a click, an article about scams, a page that only mentions the
debugger or has one after a timer.

## 7. The adblock crate stays on 0.12.1

Firefox ESR 153.9.0 vendors adblock 0.12.1 and Sadim links Firefox's copy (`docs/DEPENDENCIES.md`, **verified**).
adblock 0.13.0 (2026-07-09) moved the compiled format to version 4 and removed `BlockerResult.matched` and
`EngineOptions`; the newest is 0.13.7 (2026-12-10) (**reported**). Moving alone would put a second copy of the crate in
Sadim's build and change the engine's API, so `docs/ROADMAP.md` item 3 stands: move when Firefox does.

## 8. Proposals with costs

| Proposal | What it stops | Cost | Who |
| --- | --- | --- | --- |
| The signing key in its own environment, `shield-sign`, used by the `sign` job only | A step in another `shield` job reading the key, if section 2.4's inference is wrong | Changes the owner rule "The signing key lives only in the `shield` environment" (`AGENTS.md`) and needs a note in `.agents/memory/`; one secret moved; the environment limited to `main` | Owner |
| A lockfile for Wrangler (`docs/OPERATIONS.md` decision 7) | Wrangler's dependencies changing under the deploy job | Conflicts with "Wrangler is `npx wrangler@4.173.1`, never installed" and "No packages at the root": a folder with a `package.json` and a lockfile, and Dependabot for it | Owner |
| GitHub's workflow lockfile (`gh actions-lock`, generally available 2026-10-28, on the Free plan) | An action's own dependencies changing under a commit pin | One more file to keep in step; whether Dependabot updates it is not verified | Owner |
| `npm_config_ignore_scripts=true` for `npx wrangler` | Install scripts in Wrangler's dependencies (Shai-Hulud 2.0 ran in `preinstall`) | One line; untested, and Wrangler's dependencies may need their install scripts to fetch binaries, so it must be tried on a branch first | Maintainer |
| A Cloudflare token with an end date and only the permissions each deploy needs | A stolen token used for months | Dashboard steps (tokens do not expire by default and can be limited by address and by time, Cloudflare, 2026-04-20) and a reminder to renew it | Owner |
| Artifact attestations for the signed files (generally available 2024-06-25; on the Free plan for public repositories) | Lets anyone check that a file came from this workflow | `id-token: write` and `attestations: write` for the sign job; Sadim would not check them, its own signature already does | Maintainer |
| A second pinned key, then two of three signatures | One stolen key signing anything | `PINNED_KEYS` is already a list, so a second key can be pinned in a Sadim release before the first is retired; two of three needs a format change in Sadim | Owner and Sadim |
| A serial floor in each Sadim release, and a shorter accepted life (45 days today) | A new install taking an old bundle from a copied server | A Sadim change and release | Sadim |
| A whole-script look-alike check with no brand | An address wholly in one script that reads as a Latin word (Chromium's whole-script confusable check) | A Sadim change; false warnings on real Cyrillic and Greek sites unless limited to well-known names | Sadim |
| A scam check in the browser, as Chrome and Edge do | Tech support scams no list will hold (they live under 10 minutes) | A Sadim patch: on full screen with a keyboard or pointer lock, leave full screen and show a bar; tests for games and video | Sadim |
| RFC 5892 and RFC 5564 checks in the address display | Arabic look-alike addresses | A Sadim patch beside Firefox's IDN display algorithm | Sadim |
| Brand names in Arabic script | Look-alikes of brands written in Arabic | A format change in `brands.json`, a folding table from RFC 5564, and each brand's Arabic-script domains verified | Maintainer |
| CNAME uncloaking with AdGuard's cname-trackers list (MIT) | Trackers behind a site's own subdomain | A new list in the bundle and a DNS lookup in Sadim (`docs/ROADMAP.md` item 4) | Maintainer and Sadim |
| Brave's clean-urls list (MPL-2.0, about 410 parameters) | More tracking parameters in links | A new source, checked against `filters/sshield-tracking-params.txt`; Mozilla's own list's licence is not verified, and AdGuard's URL Tracking filter is GPL-3.0 | Maintainer |
| Firefox's bounce tracking protection turned on | Redirect trackers | A Sadim preference, tested against sign-in flows | Sadim |
| A wallet that is not one in the crawler, and a record of JSON-RPC calls | Drainers and EtherHiding | A few hours of code and tests; kits could tell it from a real wallet | Maintainer |
| A second place to crawl from | Pages cloaked by network | A runner on another network; not free | Owner |
| Google Web Risk | Google's lists | `uris.search` is free to 100,000 calls a month, then $0.50 per 1,000, and sends each address to Google; `hashes.search` is $50 per 1,000. Safe Browsing v4 is for non-commercial use and deprecated, and stays refused (`REFUSED_HOSTS`) | Owner; not recommended |

## 9. Not verified

- That a job's runner receives only the secrets the job names (section 2.4).
- That `npm_config_ignore_scripts` leaves `npx wrangler` working.
- How long the canaries step takes in the publish job: it builds the engine in release mode, and the job has not run
  with it (the build job's limit went from 15 to 25 minutes).
- The new crawler signals against real sites: they are tested on fixtures only, by CI.
- The Arabic lure and scare words, which no report showed in use.
- ClickFix through `conhost`, mentioned in some write-ups: not confirmed in a primary source.
- The FTC's figures on tech support fraud.
- The licence of Mozilla's query-stripping list.
- Whether Dependabot updates a workflow lockfile.
- Whether a 0.13 release of adblock fixes a security problem that 0.12.1 has.

## Sources

Read on 2026-12-18; publication dates in brackets.

CI and the supply chain:

- CISA, tj-actions/changed-files and reviewdog/action-setup (2025-03-18, revised 2025-03-26):
  https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-tj-actionschanged-files-cve-2025-30066-and-reviewdogaction
- GitHub advisory GHSA-mrrh-fwg8-r2c3 (2025-03-15); StepSecurity on tj-actions (2025-03-14) and on Shai-Hulud
  (2025-09-15).
- CISA, npm compromise (2025-09-23): https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem
- Wiz, Shai-Hulud 2.0 (2025-11-24): https://www.wiz.io/blog/shai-hulud-2-0-ongoing-supply-chain-attack
- GitHub blog on npm tokens and trusted publishing (2025-09-22); GitHub changelog on npm tokens (2025-12-09) and on
  SHA pinning policy (2025-08-15); artifact attestations generally available (2024-06-25); `gh actions-lock` generally
  available (2026-10-28).
- GitHub Docs, Secure use reference: https://docs.github.com/en/actions/reference/security/secure-use; GitHub Docs on
  environments and on secrets; the `actions/checkout` README; SLSA 1.0 levels (retired in favour of 1.2).

Signed updates:

- TUF specification 1.0.37 (2026-10-08): https://theupdateframework.github.io/specification/latest/
- TUF FAQ (2024-10-12); python-tuf `examples/manual_repo/basic_repo.py`; Sigstore `root-signing` README.

Look-alike addresses:

- Unicode UTS #39 18.0.0, revision 34 (2026-08-27), and https://www.unicode.org/Public/18.0.0/security/confusables.txt
  (2026-08-06), under https://www.unicode.org/license.txt.
- RFC 5892; RFC 5564; Chromium `docs/idn.md`; Silent Push on Gulf smishing (2025-04-10); Unit 42 on smishing
  (2025-10-23); Proofpoint on TA393 (2026-12-16).

Attacks on people browsing:

- Microsoft on ClickFix (2025-08-21): https://www.microsoft.com/en-us/security/blog/2025/08/21/think-before-you-clickfix-analyzing-the-clickfix-social-engineering-technique/
- Microsoft Digital Defense Report 2025 (2025-10-16); ESET Threat Report H1 2025 (2025-06-26); Proofpoint on ClickFix
  and QR threats (2025-08-14) and on state actors trying ClickFix (2025-04-17).
- BleepingComputer on `finger` (2025-11-15), on `nslookup` (2026-02-15), on FileFix's second form (2025-07-01) and on
  Juniper's Hangul filler finding (2025-02-19); Microsoft on CrashFix (2026-02-05) and on macOS lures (2026-05-06).
- Microsoft Threat Intelligence on Win+X (2026-03-05): https://x.com/MsftSecIntel/status/2029692925118992473
- mr.d0x, FileFix (2025-06-23): https://mrd0x.com/filefix-clickfix-alternative/
- Microsoft on Storm-2372 (2025-02-13): https://www.microsoft.com/en-us/security/blog/2025/02/13/storm-2372-conducts-device-code-phishing-campaign/
- Volexity on device code phishing (2025-02-13); Push Security on ConsentFix (2025-12-11):
  https://pushsecurity.com/blog/consentfix; Microsoft on EvilTokens (2026-04-06).
- Barracuda on Tycoon 2FA (2025-01-22 and 2025-03-19); ANY.RUN on Tycoon 2FA (2025-05-13); Push Security on Sneaky2FA
  (2025-11-18).
- Microsoft Edge on its scareware blocker (2025-01-27, 2025-10-31, 2026-11-02); Google on Chrome's scam checks
  (2025-05-08): https://blog.google/security/using-ai-to-stop-tech-support-scams-in/; Netskope on tech support scams
  (2026-09-14); Eric Lawrence on full screen and lock APIs (2023-09-12, updated 2025-11-21); FBI IC3 2025 report
  (2026-04-16).
- ScamSniffer's 2024 report (2025-01-03) and 2025 report (2026-01-03); Check Point on Inferno Drainer (2025-05-07);
  Google Threat Intelligence on UNC5142 (2025-10-16); EIP-1193 and EIP-6963.
- Microsoft on QR phishing (2026-04-30) and on malvertising (2025-03-06); Okta on v0 (2025-07-01); Malwarebytes
  (2025-02-20); Trend Micro on SocGholish (2025-03-14).

Services and licences:

- Cloudflare: restricting API tokens (2026-04-20), Workers limits (2026-12-17), Turnstile server-side validation
  (2026-12-01), `_headers` (2026-12-16). Google Web Risk pricing; Safe Browsing terms.
- AdGuard cname-trackers (MIT); Brave clean-urls (MPL-2.0); AdGuard URL Tracking filter (GPL-3.0); adblock-rust
  releases 0.13.0 (2026-07-09) and 0.13.7 (2026-12-10).
