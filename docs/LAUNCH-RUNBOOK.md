# Launch runbook: SShield on Saqr Tech's own domain

What to do in this repository on the day Saqr Tech has a domain. `DOMAIN` stands for it (for example `saqr.example`);
never write a guessed real one. Nothing here is done yet: the company is not registered and no domain exists
(13 December 2026). Until then every value below stays at today's workers.dev address and `saqrcorp@gmail.com`, and
nothing changes for anyone.

Items marked `[CONFIRM]` need the owner.

## 1. Hosted today

| Worker | Cloudflare account (workers.dev subdomain) | Address | Data | Called by |
| --- | --- | --- | --- | --- |
| `sadim-shield` (lists, assets only, `wrangler.toml`) | kimo (`sqr`) | `sadim-shield.sqr.workers.dev` | none | Every Sadim build (`sadim.shield.server`), `tools/check-live.mjs`, the page's build |
| `secure` (the page and the waitlist, `site/wrangler.toml`) | SShield (`sshield`) | `secure.sshield.workers.dev` | D1 `sshield-waitlist` | People; Wasl's waitlist sender (`/waitlist/api/*`); links in waitlist emails; sites showing the badge (`/badge/*`) |
| `sadim-shield-crawler` (crawler and report form, `crawler-worker/wrangler.toml`) | SShield (`sshield`) | `sadim-shield-crawler.sshield.workers.dev` | D1 `sadim-shield-crawler` | The feed job, the publish job (`/verdicts.txt`), people reporting a site |
| `sadim-shield-crawler` (the browser repository's copy) | kimo (`sqr`) | `sadim-shield-crawler.sqr.workers.dev` | D1 `sadim-shield-crawler` | The warning page of every Sadim build (`sadim.shield.dangerous.reportURL`) |

Turnstile widgets named "SShield report form": site key `0x4AAAAAAGsnMfFyrfd5SsK0` on the SShield account (hostname
`sadim-shield-crawler.sshield.workers.dev`) and `0x4AAAAAAGri-WONhEn8eQOh` on kimo (hostname
`sadim-shield-crawler.sqr.workers.dev`). Site keys are public; the secrets are not written anywhere in this repository.

The lists are still published from the Sadim browser's repository to kimo (`docs/SHIELD.md` section 11). This
repository's deploys use one account, `CLOUDFLARE_ACCOUNT_ID`, for all three Workers, and `tools/cloudflare.mjs`
refuses an account whose workers.dev subdomain is not the one `server.json` names.

No browser extension is built here: there is no extension manifest, store id, gecko id or `update_url` in this
repository. The Sadim browser carries SShield built in (section 8 covers a future extension listing).

## 2. The one place

`server.json`, read by `lib/hosts.mjs`, which the page, both Workers and the tools import.

| Key | Today | After the switch |
| --- | --- | --- |
| `server` | `https://sadim-shield.sqr.workers.dev/` | unchanged: the deploy target and what installed clients read |
| `reportURL` | `https://sadim-shield-crawler.sshield.workers.dev/report?site=` | unchanged, or `sqr` after the account move (section 3) |
| `site` | `https://secure.sshield.workers.dev/` | unchanged, or `sqr` after the account move |
| `canonical.server` | `""` | `https://shield.DOMAIN/` |
| `canonical.reportURL` | `""` | `https://shield-report.DOMAIN/report?site=` |
| `canonical.site` | `""` | `https://sshield.DOMAIN/` |
| `wasl` | `https://wasl.sqr.workers.dev/` | `https://wasl.DOMAIN/` |
| `company` | `https://saqrtech.sqr.workers.dev/` | `https://DOMAIN/` |
| `nour` | `https://search.nourengine.workers.dev/` | `https://nour.DOMAIN/` |
| `contact` | `saqrcorp@gmail.com` | `hello@DOMAIN` |
| `operator.en`, `operator.ar` | `Saqr Tech`, «صقر تك» | the registered name in English and Arabic, once it exists |

Hosts follow the shared plan: first-level subdomains only, so Universal SSL covers them. The report form gets its own
host (`shield-report.DOMAIN`) because it is a separate Worker with its own Turnstile widget.

What a canonical address does (`lib/hosts.mjs`, `test/hosts.test.mjs`):

| Path | Old host after the switch |
| --- | --- |
| Lists: `manifest.json`, `emergency.json`, `files/*` (`sadim-shield`) | Keeps answering, no redirect. Assets only, no script |
| Page views on `secure` (GET, HEAD) | 301 to `canonical.site`, same path and query; the 301 is cached for an hour |
| `/waitlist/api/*` (Wasl), `/badge/*` (embedded), every POST on `secure` | Keeps answering, no redirect |
| `GET /report` on the crawler | 301 to `canonical.reportURL`, same `?site=` |
| `POST /report`, `/status`, `/verdicts.*`, `/reviews.json`, `/candidates`, `/state` | Keep answering, no redirect |

The page's canonical tags, Open Graph addresses, footer links, the contact link and the live manifest it shows all
follow `server.json` at the next build. New waitlist emails name `canonical.site` in their links. The footer's
"published by" names `operator`; the copyright line stays "© 2026 Saqr Tech" / «© 2026 صقر تك», the trade name.

## 3. Which Cloudflare account `[CONFIRM]`

A zone lives in exactly one account, and a Workers custom domain or route needs the zone in the Worker's account
(https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). A CNAME from the zone to another
account's workers.dev host is refused (error 1014), and subdomain zones need Enterprise. This runbook assumes the
`DOMAIN` zone is added to kimo, where Wasl, the company site, the Sadim site and SShield's lists already run
`[CONFIRM]`. `secure` and this repository's crawler run on the SShield account, so they need one of:

- **(a) Move them to kimo.** `node tools/set-host.mjs sqr` rewrites `server.json`'s `reportURL` and `site`, the
  policies and the tests, and keeps the old hosts allowlisted; then point the repository's Cloudflare variables at
  kimo and deploy. The waitlist rows move with `wrangler d1 export` and `d1 execute`. Cost: $0.
- **(b) A small proxy Worker on kimo** that forwards `sshield.DOMAIN` and `shield-report.DOMAIN` to the SShield
  account's workers.dev hosts. Every request then counts on both accounts' 100,000 a day. It also breaks two checks
  here: the waitlist and the report form compare the browser's `Origin`, and the form compares Turnstile's hostname,
  with the address the Worker is called at, which would be the workers.dev host; and a canonical redirect would loop.
  This repository does not support it without code changes.
- **(c) A second domain on the SShield account.** About $11.17 a year more for a .com
  (https://pricing.registrar.cloudflare.com), and a second brand address.

**Recommended: (a).** It costs nothing, uses the host move this repository already has, and puts all three Workers on
the one account the deploys expect: `tools/cloudflare.mjs` compares one `CLOUDFLARE_ACCOUNT_ID` with both `server`
(kimo today) and `reportURL`, so publishing from here already needs them on one account. Sadim builds already open
the report form on kimo (`sadim-shield-crawler.sqr.workers.dev`), so the move brings this repository in line with
them. Do it before domain day, as its own pull request:

1. Count what the waitlist holds, on the SShield account:
   `npx wrangler@4.173.1 d1 execute sshield-waitlist --remote --command "SELECT state, COUNT(*) FROM waitlist GROUP BY state"`.
2. In the browser repository, set `SHIELD_PUBLISH_ENABLED` and `SHIELD_CRAWLER_ENABLED` to `false`: both
   repositories deploy the same Worker names on kimo. The last bundle stays valid for the browser's release gate for 7
   days, so finish step 3 the same day.
3. `node tools/set-host.mjs sqr`, review, merge. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` to kimo's,
   and update or unset `TURNSTILE_SECRET_KEY` and `SHIELD_TURNSTILE_SITE_KEY` (section 9). Run "Deploy SShield
   crawler", "Deploy the SShield page" and "Publish SShield bundle" by hand. The deploys find kimo's D1
   `sadim-shield-crawler` by name and its Turnstile widget by host, and create `sshield-waitlist`.
4. Copy the waitlist rows: on the SShield account
   `npx wrangler@4.173.1 d1 export sshield-waitlist --remote --no-schema --table waitlist --output waitlist.sql`, then
   on kimo `npx wrangler@4.173.1 d1 execute sshield-waitlist --remote --file waitlist.sql`. Delete `waitlist.sql`: it
   holds email addresses.
5. In SaqrCorp/Wasl, change the SShield waitlist origin (`packages/core/src/waitlists.ts`, `origin`) to the new host.
6. On the SShield account, replace `secure` with a redirect-only Worker so links in emails already sent keep working
   (leave links are kept 12 months):
   `export default { fetch: r => { const u = new URL(r.url); return Response.redirect("https://secure.sqr.workers.dev" + u.pathname + u.search, r.method == "GET" || r.method == "HEAD" ? 301 : 308); } };`
   A one-click unsubscribe POST from a mail client gets a 308; whether every mail client follows it is UNVERIFIED.
   If step 1 showed no rows, skip this and delete the Worker.
7. Delete the SShield account's crawler Worker and its D1 database once the kimo crawler has run for a day. Retire
   its Turnstile widget (`0x4AAAAAAGsnMfFyrfd5SsK0`).

kimo's free limits are then shared with Wasl and the other Workers: check its Cron Triggers (5 on Workers Free;
`secure` adds one, and the crawler's replaces the one the browser repository's copy has) and its Browser Run minutes
(10 a day, one crawler).

## 4. Domain day, in order

Two pull requests, so the new hosts answer before anything sends people there.

**Pull request 1: attach the domain** (nothing changes for anyone yet)

1. The `DOMAIN` zone is on kimo on the Free plan, and the repository's API token can reach it (section 9).
2. `allowlist.txt`: add `DOMAIN` as a plain line beside the workers.dev hosts (line 56 to 60), so no dangerous list
   ever blocks Saqr Tech's own hosts. `crawler/data/allowlist.json`: add `DOMAIN` to `domains`. Run
   `node tools/brands.mjs` and commit `lib/brands.mjs`.
3. Add the custom domains, keeping `workers_dev = true` in each file:
   - `wrangler.toml`: `routes = [{ pattern = "shield.DOMAIN", custom_domain = true }]`
   - `site/wrangler.toml`: `routes = [{ pattern = "sshield.DOMAIN", custom_domain = true }]`
   - `crawler-worker/wrangler.toml`: `routes = [{ pattern = "shield-report.DOMAIN", custom_domain = true }]`

   Put each `routes` line right after `workers_dev = true`, above the first `[table]` (top-level keys come first in
   TOML). A custom domain makes its own DNS record and certificate.
4. Turnstile: add `shield-report.DOMAIN` to kimo's "SShield report form" widget (Dashboard, Turnstile, the widget,
   Hostnames), keeping `sadim-shield-crawler.sqr.workers.dev`. Free plan: 10 hostnames per widget, 20 widgets.
5. Merge. The page and crawler deploys run on the push; run "Publish SShield bundle" by hand for the list Worker.
6. Check that `https://shield.DOMAIN/manifest.json`, `https://sshield.DOMAIN/` and
   `https://shield-report.DOMAIN/status` answer 200 (section 11).

**Pull request 2: switch** (`test/hosts.test.mjs` fails until each pair below is consistent)

1. `server.json`: set the three `canonical` values, `wasl`, `company`, `nour` and `contact` (section 2).
2. `site/wrangler.toml`: `run_worker_first = true` in place of the list of waitlist paths, so the page's script sees
   page views and can send the old host's to `sshield.DOMAIN`. Page views then count as Worker requests (section 10).
3. The literals in section 5.
4. Merge. The page and crawler redeploy on the push (both watch `server.json` and `lib/hosts.mjs`).

**Other repositories** (not edited here; listed so nothing is missed)

- Sadim browser: `settings/prefs.js` line 370 (`sadim.shield.server`) to `https://shield.DOMAIN/`, line 385
  (`sadim.shield.dangerous.reportURL`) to `https://shield-report.DOMAIN/report?site=`, and its copy in
  `shield/server.json`. Builds already installed keep the workers.dev hosts, which keep answering.
- Wasl: the SShield waitlist origin (`packages/core/src/waitlists.ts`) and the family link
  (`apps/web/src/features/site/FamilyLinks.tsx`) to `https://sshield.DOMAIN`.

## 5. Literals to edit on domain day

Markdown and comments keep their addresses written out. Edit them in pull request 2.

| File and line | Today | New |
| --- | --- | --- |
| `README.md` 8, 83 | `sadim-shield.sqr.workers.dev/manifest.json` | `shield.DOMAIN/manifest.json` |
| `README.md` 10, 86 | `secure.sshield.workers.dev` | `sshield.DOMAIN` |
| `README.md` 70, 97 | `saqrcorp@gmail.com` | `hello@DOMAIN` |
| `SECURITY.md` 5 | `saqrcorp@gmail.com` | `security@DOMAIN` |
| `TRADEMARK.md` 12, 29 | `secure.sshield.workers.dev` | `sshield.DOMAIN` |
| `TRADEMARK.md` 39 | `saqrcorp@gmail.com` | `legal@DOMAIN` |
| `COMMERCIAL.md` 54 | `secure.sshield.workers.dev/waitlist/` | `sshield.DOMAIN/waitlist/` |
| `COMMERCIAL.md` 55 | sent "from saqrcorp@gmail.com" | the address Wasl sends from, `noreply@DOMAIN` once Wasl uses it |
| `COMMERCIAL.md` 69 | `saqrcorp@gmail.com` | `legal@DOMAIN` |
| `crawler-worker/README.md` 81 | `sadim-shield-crawler.sshield.workers.dev/status` | `shield-report.DOMAIN/status` |
| `docs/DEPENDENCIES.md` 15 | Wasl's key URL and sender address | `wasl.DOMAIN`, the new sender |
| `docs/SHIELD.md` 282 | the browser's default server | the new default once a Sadim release ships it |

Kept as they are, on purpose:

| Where | Why |
| --- | --- |
| `server.json` `server`, `reportURL`, `site` | The workers.dev deploy targets that `tools/cloudflare.mjs` checks and installed clients call |
| `sources.json` line 144 (crawler verdicts) | A token endpoint on the deploy host; `test/hosts.test.mjs` checks it against `reportURL` |
| `allowlist.txt`, `crawler/data/allowlist.json`, `lib/brands.mjs` | Old hosts stay allowlisted for as long as they answer |
| `.github/workflows/shield-crawler-deploy.yml` 4, `shield-publish.yml` 8, `wrangler.toml` 2 | Comments naming the workers.dev deploy hosts, which do not change |
| Tests and fixtures naming workers.dev hosts, `newsub` and `.example` hosts | Sample data |

## 6. Email

This repository sends no email; Wasl sends the waitlist's. On the `DOMAIN` zone (kimo):

- Email Routing (free, forwards to verified addresses, https://developers.cloudflare.com/email-routing/): `hello@`,
  `security@`, `legal@` and `privacy@DOMAIN` to the owner's inbox. It adds its MX and SPF records.
- Sending is Wasl's: Resend Free (3,000 emails a month, 100 a day, https://resend.com/pricing) from
  `noreply@DOMAIN`, with Resend's DKIM and SPF records. Cloudflare Email Sending to any recipient needs Workers Paid
  ($5 a month, https://developers.cloudflare.com/email-service/platform/pricing/): not used.
- DMARC: `_dmarc.DOMAIN` TXT `v=DMARC1; p=none; rua=mailto:...` through Cloudflare's DMARC Management (free), then
  `p=quarantine` once reports are clean.
- security.txt: none today. Optional: `site/public/.well-known/security.txt` with `Contact: mailto:security@DOMAIN`,
  `Expires` within a year, `Preferred-Languages: en, ar` and `Canonical: https://sshield.DOMAIN/.well-known/security.txt`.

## 7. Search engines

Google Search Console and Bing Webmaster Tools (free): add `sshield.DOMAIN` (or the `DOMAIN` domain property, verified
by a DNS TXT record), then use Search Console's change of address from `secure.<subdomain>.workers.dev` if Google
allows it for a workers.dev property (UNVERIFIED). The page has no sitemap; `robots.txt` names no host.

## 8. Store listings (only if SShield ships as an extension)

No extension exists in this repository today. If one is published, every listing names the publisher as
`server.json`'s `operator` (`Saqr Tech` / «صقر تك» until the company is registered, the registered name after),
its homepage as `canonical.site`, its support address as `contact`, and its privacy page as the page's privacy
section. The stores ask for trader details under EU rules for a business; give the operator's, never an invented
one `[CONFIRM]`.

| Store | Cost | Source |
| --- | --- | --- |
| Chrome Web Store | $5 once | https://developer.chrome.com/docs/webstore/register |
| Microsoft Edge Add-ons | free | https://learn.microsoft.com/microsoft-edge/extensions/publish/create-dev-account |
| Firefox Add-ons (AMO) | free | https://extensionworkshop.com/documentation/publish/submitting-an-add-on/ |

Re-check each before paying or relying on it. A Firefox listing needs a `browser_specific_settings.gecko.id`; use an
address on `DOMAIN` (for example `sshield@DOMAIN`), never a workers.dev one, because it cannot change later.

## 9. Secrets and variables

Names only. Shield environment or repository; an environment secret wins.

| Name | Changes when |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` (variable or secret) | The account move (section 3): kimo's |
| `CLOUDFLARE_API_TOKEN` | The account move: a kimo token. Domain day: the token must also cover the `DOMAIN` zone for custom domains (Zone, Workers Routes, Edit and Zone, Read on `DOMAIN`; the exact set for custom domains is UNVERIFIED) |
| `TURNSTILE_SECRET_KEY`, `SHIELD_TURNSTILE_SITE_KEY` | The account move: kimo's widget, or unset both and the deploy finds it by host |
| `SHIELD_CRAWLER_TOKEN`, `SADIM_SHIELD_SIGNING_KEY` | Never for a domain or account move |
| `SHIELD_CRAWLER_ENABLED`, `SHIELD_PUBLISH_ENABLED` | Set in this repository and off in the browser's at the account move |
| Worker var `TURNSTILE_SITE_KEY` | Written by the crawler deploy; no edit |

## 10. Free limits and costs

| Service | Free limit | Source |
| --- | --- | --- |
| Workers Free | 100,000 requests a day per account, 10 ms CPU a call, custom domains free, 5 Cron Triggers | https://developers.cloudflare.com/workers/platform/limits/ |
| Static assets | Requests that match a file are free and unlimited; with `run_worker_first = true` page views count as requests | https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ |
| D1 | 5 million rows read and 100,000 written a day, 5 GB | https://developers.cloudflare.com/d1/platform/pricing/ |
| Browser Run | 10 browser minutes a day | https://developers.cloudflare.com/browser-run/limits |
| Turnstile | 20 widgets, 10 hostnames each | https://developers.cloudflare.com/turnstile/plans/ |
| Zone on the Free plan | $0: DNS, Universal SSL for the apex and first-level subdomains, Email Routing, DMARC Management | https://www.cloudflare.com/plans/ |
| Domain | About $11.17 a year for a .com at Cloudflare Registrar, at cost | https://pricing.registrar.cloudflare.com |

The domain is the only cost. Everything else here stays $0.

## 11. Keep the old hosts

`workers_dev = true` stays in all three configs; `test/hosts.test.mjs` fails without it. Lists, the report form's
posts, the waitlist API and the token endpoints answer on the workers.dev hosts with no redirect, for as long as any
installed Sadim build or sent email names them: at least 12 months after the last Sadim release that names them, and
12 months after the last waitlist email from the old host. Keeping them costs nothing.

## 12. Verify

```sh
curl -sI https://secure.sqr.workers.dev/ar/ | grep -i -e '^HTTP' -e '^location'        # 301, https://sshield.DOMAIN/ar/
curl -sI https://secure.sqr.workers.dev/badge/secured-by-sshield.svg | grep '^HTTP'    # 200, not moved
curl -s https://sadim-shield.sqr.workers.dev/manifest.json | sha256sum                 # same as the next line
curl -s https://shield.DOMAIN/manifest.json | sha256sum
curl -sI "https://sadim-shield-crawler.sqr.workers.dev/report?site=a.example" | grep -i '^location'   # shield-report.DOMAIN
curl -s https://sadim-shield-crawler.sqr.workers.dev/status                            # 200 JSON on the old host
curl -s https://shield-report.DOMAIN/status
node tools/check-live.mjs
```

Then by hand: open `https://sshield.DOMAIN/` and `/ar/` (canonical tags and footer links name `DOMAIN`), join and
leave the waitlist on the new host, and send one report through the form on `shield-report.DOMAIN` (Turnstile fails
in automated browsers, so a person does this). Use the `secure.sshield...` and crawler `sshield` hosts instead of
`sqr` if option (a) was not taken.

## 13. Rollback

Set the three `canonical` values back to `""` and `run_worker_first` back to the list, and merge: the next deploy
stops every redirect. Browsers may keep a 301 for up to an hour (`cache-control: max-age=3600`). The workers.dev hosts
never stopped answering, so no installed client notices. To detach the domain, remove the `routes` lines; if a custom
domain stays, remove it in the dashboard (Workers, the Worker, Settings, Domains and Routes).

## 14. Not used here

No Firebase, OAuth callback, Paymob callback, npm scope or published package (`crawler` and `crawler-worker` are
private), update URL or crash endpoint. CORS: only `/badge/*` sends `Access-Control-Allow-Origin: *`, which needs no
change. CSP: the page allows only `'self'` and the report form only Turnstile and `'self'`, so neither names a host.

## 15. Open items for the owner

- Which account holds the `DOMAIN` zone, and option (a), (b) or (c) for the SShield account's Workers `[CONFIRM]`.
- The registered operator name in English and Arabic, for `server.json`'s `operator`, once the company is
  registered `[CONFIRM]`.
- `sadim-shield-crawler.<subdomain>.workers.dev` is not in `allowlist.txt` (its parent `<subdomain>.workers.dev` is in
  the crawler's never-list, but the dangerous lists only keep `.workers.dev` itself from being blocked whole). Adding
  it, and the company site and Nour, to `allowlist.txt` changes a bundle and needs `node tools/brands.mjs` `[CONFIRM]`.
- Whether mail clients follow a 308 for a one-click unsubscribe sent to the old page host (section 3, step 6).
