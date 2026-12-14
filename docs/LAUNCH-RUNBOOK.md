# Launch runbook: SShield on Saqr Tech's own domain

What to do in this repository on the day Saqr Tech has a domain. `DOMAIN` stands for it (for example `saqr.example`);
never write a guessed real one. Nothing here is done yet: the company is not registered and no domain exists
(13 December 2026). SShield's Workers keep their workers.dev addresses after that day too (section 3): the domain adds
one free redirect for people, `sshield.DOMAIN`, and changes the contact address and the links to Wasl and the
company site.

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
refuses an account whose workers.dev subdomain is not the one `server.json` names. Moving publishing here is that
section's cutover, not a domain step.

No browser extension is built here: there is no extension manifest, store id, gecko id or `update_url` in this
repository. The Sadim browser carries SShield built in (section 8 covers a future extension listing).

## 2. The one place

`server.json`, read by `lib/hosts.mjs`, which the page, both Workers and the tools import.

| Key | Today | On domain day |
| --- | --- | --- |
| `server` | `https://sadim-shield.sqr.workers.dev/` | unchanged: the deploy target and what installed clients read |
| `reportURL` | `https://sadim-shield-crawler.sshield.workers.dev/report?site=` | unchanged |
| `site` | `https://secure.sshield.workers.dev/` | unchanged |
| `canonical.server`, `canonical.reportURL`, `canonical.site` | `""` | stay `""` (section 3) |
| `wasl` | `https://wasl.sqr.workers.dev/` | `https://wasl.DOMAIN/`, once Wasl answers there (Wasl's own runbook) |
| `company` | `https://saqrtech.sqr.workers.dev/` | `https://DOMAIN/`, once the company site answers there |
| `nour` | `https://search.nourengine.workers.dev/` | unchanged: Nour stays on its own account, and `nour.DOMAIN` is only a redirect |
| `sadim` | `https://sadimbrowser.sqr.workers.dev/` | the address Sadim's own runbook names, once Sadim's site answers there |
| `icons` | `https://icons.sqr.workers.dev/` | the address Saqr Icons' own runbook names, once it answers there |
| `community` | `https://community.sqr.workers.dev/` | `https://community.DOMAIN/`, once Saqr Tech Community answers there: its public address is on kimo (`sqr`), so it moves with `wasl` and `icons` (Community's own runbook names the address). It is the forum and help centre the footer's Help links open (the help, forum and ideas pages `site/content.mjs` builds) |
| `x` | `https://x.com/SaqrCorp` | unchanged |
| `contact` | `saqrcorp@gmail.com` | `hello@DOMAIN` |
| `operator.en`, `operator.ar` | `Saqr Tech`, «صقر تك» | the registered name in English and Arabic, once it exists |

With every `canonical` value empty, no SShield host redirects anywhere: the page's canonical tags, Open Graph addresses
and waitlist email links keep naming `secure.sshield.workers.dev`, and `/report` answers on its own host. The code that
would send old hosts to a canonical one (`lib/hosts.mjs`, `test/hosts.test.mjs`) stays as it is, unused, for a later
custom domain.

The footer's "published by" names `operator`; the copyright line stays "© 2026 Saqr Tech" / «© 2026 صقر تك», the trade
name.

## 3. Which Cloudflare account: none moves (owner, 2026-12-13)

Owner's decision, 2026-12-13: SShield stays on its own accounts, as in section 1. No Worker moves to kimo, no proxy
Worker, no second domain, and no `shield.DOMAIN`, `shield-report.DOMAIN` or `sshield.DOMAIN` custom domain or route.

A zone lives in exactly one account, and a Workers custom domain or route needs the zone in the Worker's account
(https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). The `DOMAIN` zone goes on kimo,
where Wasl and the company site run. So `sshield.DOMAIN` is a Single Redirect on kimo's `DOMAIN` zone to
`https://secure.sshield.workers.dev/`, with the path and query kept (section 4). It is free (10 Single Redirects per
zone on the Free plan, https://developers.cloudflare.com/rules/url-forwarding/), runs no Worker and counts on no Workers
limit.

What stays as it is:

- `canonical.*` in `server.json` stays empty, so no host redirects to `DOMAIN` (section 2).
- The lists and the report form keep their workers.dev addresses: `sadim-shield.sqr.workers.dev`,
  `sadim-shield-crawler.sqr.workers.dev` and `sadim-shield-crawler.sshield.workers.dev`. Sadim builds and the tools
  call them directly. No list, report or API address is ever put behind a redirect.
- The Turnstile widgets keep today's workers.dev hostnames only.
- `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` and the other variables and secrets do not change (section 9).

Considered and not taken now: moving `secure` and the crawler to kimo (kimo's 5 Cron Triggers and 100,000 requests a
day are shared, and Nour alone would exceed the crons); a proxy Worker (it breaks the client address, the rate limits
and the Turnstile hostname and `Origin` checks); a second domain on the SShield account (a second registration).

Later, the owner's choice and not now: a custom domain needs the zone on the same account, so the paths are a move to
kimo or a second domain on the SShield account.

## 4. Domain day, in order

0. Register the domain: the free first year from Name.com through the GitHub Student Developer Pack first, or buy it
   at Cloudflare Registrar (about $11.17 a year for a .com, at cost) as the alternative. The steps (auto-renew off,
   nameservers, DNSSEC, the transfer after 60 days) are in the Saqr Tech org runbook.

**On kimo's `DOMAIN` zone** (dashboard; nothing in this repository)

1. The `DOMAIN` zone is on kimo on the Free plan.
2. DNS: add `sshield` as `AAAA 100::`, proxied (orange cloud). It is a placeholder so the name resolves; no request
   reaches that address.
3. Rules, Redirect Rules, Single Redirects, Create rule: wildcard pattern, request URL `https://sshield.DOMAIN/*`,
   target URL `https://secure.sshield.workers.dev/${1}`, status 302 while testing, then 301; preserve query string on.
4. Optional, for people only: the same pair for `shield.DOMAIN` to the SShield page `[CONFIRM]`. Never point Sadim, a
   tool or a list at it.

SShield uses 1 or 2 of the zone's 10 Single Redirects; with Nour's (`nour.DOMAIN`, `about-nour.DOMAIN`) that is 3 or 4.

**One pull request in this repository** (once the hosts it names answer)

1. `allowlist.txt`: add `DOMAIN` as a plain line beside the workers.dev hosts (line 56 to 60), so no dangerous list
   ever blocks Saqr Tech's own hosts. `crawler/data/allowlist.json`: add `DOMAIN` to `domains`. Run
   `node tools/brands.mjs` and commit `lib/brands.mjs`.
2. `server.json`: `wasl`, `company`, `community` and `contact` (section 2). `canonical` stays empty; no `routes` line in any
   `wrangler.toml`; `site/wrangler.toml` keeps its `run_worker_first` list.
3. The literals in section 5.
4. Merge. The page redeploys on the push (it watches `server.json` and `lib/hosts.mjs`).

**Other repositories** (not edited here; listed so nothing is missed)

- Sadim browser: `sadim.shield.server` and `sadim.shield.dangerous.reportURL` in `settings/prefs.js`, and
  `shield/server.json`, stay on workers.dev.
- Wasl: the SShield waitlist origin (`packages/core/src/waitlists.ts`) stays `https://secure.sshield.workers.dev`. The
  family link (`apps/web/src/features/site/FamilyLinks.tsx`) may show `https://sshield.DOMAIN`, since a redirect is
  fine for a link people click.

## 5. Literals to edit on domain day

Markdown and comments keep their addresses written out. Edit them in the pull request of section 4.

| File and line | Today | New |
| --- | --- | --- |
| `README.md` 71, 98 | `saqrcorp@gmail.com` | `hello@DOMAIN` |
| `SECURITY.md` 5 | `saqrcorp@gmail.com` | `security@DOMAIN` |
| `TRADEMARK.md` 39 | `saqrcorp@gmail.com` | `legal@DOMAIN` |
| `COMMERCIAL.md` 55 | sent "from saqrcorp@gmail.com" | the address Wasl sends from, `noreply@DOMAIN` once Wasl uses it |
| `COMMERCIAL.md` 69 | `saqrcorp@gmail.com` | `legal@DOMAIN` |
| `docs/DEPENDENCIES.md` 15 | Wasl's key URL and sender address | `wasl.DOMAIN`, the new sender |

Kept as they are, on purpose:

| Where | Why |
| --- | --- |
| `server.json` `server`, `reportURL`, `site`, `nour`, `canonical` | Sections 2 and 3 |
| `README.md` 8, 84 (`sadim-shield.sqr.workers.dev/manifest.json`), `crawler-worker/README.md` 81, `docs/SHIELD.md` 282 | List and report addresses, never behind a redirect |
| `README.md` 10, 87, `TRADEMARK.md` 12, 29, `COMMERCIAL.md` 54 (`secure.sshield.workers.dev`) | The page's real host. A link meant only for people may show `sshield.DOMAIN` instead, since it redirects with the path kept |
| `sources.json` line 144 (crawler verdicts) | A token endpoint on the deploy host; `test/hosts.test.mjs` checks it against `reportURL` |
| `allowlist.txt`, `crawler/data/allowlist.json`, `lib/brands.mjs` | The workers.dev hosts stay allowlisted |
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
  `Expires` within a year, `Preferred-Languages: en, ar` and
  `Canonical: https://secure.sshield.workers.dev/.well-known/security.txt`.

## 7. Search engines

Google Search Console and Bing Webmaster Tools (free): verify `https://secure.sshield.workers.dev/` as a URL-prefix
property (an HTML file or meta tag on the page). A `DOMAIN` domain property sees only the redirect, so there is no
change of address. The page has no sitemap; `robots.txt` names no host.

## 8. Store listings (only if SShield ships as an extension)

No extension exists in this repository today. If one is published, every listing names the publisher as
`server.json`'s `operator` (`Saqr Tech` / «صقر تك» until the company is registered, the registered name after),
its homepage as `site` (a listing may show `sshield.DOMAIN`, which redirects there), its support address as `contact`,
and its privacy page as the page's privacy section. The stores ask for trader details under EU rules for a business;
give the operator's, never an invented one `[CONFIRM]`.

| Store | Cost | Source |
| --- | --- | --- |
| Chrome Web Store | $5 once | https://developer.chrome.com/docs/webstore/register |
| Microsoft Edge Add-ons | free | https://learn.microsoft.com/microsoft-edge/extensions/publish/create-dev-account |
| Firefox Add-ons (AMO) | free | https://extensionworkshop.com/documentation/publish/submitting-an-add-on/ |

Re-check each before paying or relying on it. A Firefox listing needs a `browser_specific_settings.gecko.id`, which
cannot change after the first upload. The id, and whether it carries "Saqr Tech" or "Saqr Corp", is an open owner
decision taken when the extension is first published (owner, 2026-12-13); an address on `DOMAIN` such as
`sshield@DOMAIN` is one example among the options, and a workers.dev one is not an option.

## 9. Secrets and variables

Names only. Shield environment or repository; an environment secret wins. None changes for the domain.

| Name | Changes when |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` (variable or secret) | Never for the domain: no account move (section 3) |
| `CLOUDFLARE_API_TOKEN` | Never for the domain: the redirect is made in kimo's dashboard, and no Worker gets a route on `DOMAIN` |
| `TURNSTILE_SECRET_KEY`, `SHIELD_TURNSTILE_SITE_KEY` | Never for the domain: the widgets keep their workers.dev hostnames |
| `SHIELD_CRAWLER_TOKEN`, `SADIM_SHIELD_SIGNING_KEY` | Never for a domain |
| `SHIELD_CRAWLER_ENABLED`, `SHIELD_PUBLISH_ENABLED` | Only at the publishing cutover (`docs/SHIELD.md` section 11) |
| Worker var `TURNSTILE_SITE_KEY` | Written by the crawler deploy; no edit |

## 10. Free limits and costs

| Service | Free limit | Source |
| --- | --- | --- |
| Workers Free | 100,000 requests a day per account, 10 ms CPU a call, 5 Cron Triggers; the redirect adds no request | https://developers.cloudflare.com/workers/platform/limits/ |
| Single Redirects | 10 rules per zone on the Free plan; SShield uses 1 or 2 on kimo's `DOMAIN` zone | https://developers.cloudflare.com/rules/url-forwarding/ |
| Zone on the Free plan | $0: DNS, Universal SSL for the apex and first-level subdomains, Email Routing, DMARC Management | https://www.cloudflare.com/plans/ |
| Domain | $0 the first year with the GitHub Student Developer Pack (Name.com); alternative: about $11.17 a year for a .com at Cloudflare Registrar, at cost | https://education.github.com/pack, https://pricing.registrar.cloudflare.com |

$0 the first year with the Student Pack, then the renewal (at cost after a transfer to Cloudflare Registrar).
Everything else here stays $0.

## 11. Keep the workers.dev hosts

`workers_dev = true` stays in all three configs; `test/hosts.test.mjs` fails without it. The workers.dev hosts are
SShield's only hosts: the lists, the report form, the waitlist API, the badge and the token endpoints answer there with
no redirect, and `sshield.DOMAIN` depends on `secure.sshield.workers.dev` answering.

## 12. Verify

```sh
dig +short sshield.DOMAIN                                                               # Cloudflare addresses
curl -sI https://sshield.DOMAIN/ar/ | grep -i -e '^HTTP' -e '^location'                # 301 (302 while testing), https://secure.sshield.workers.dev/ar/
curl -sI "https://sshield.DOMAIN/waitlist/?a=1" | grep -i '^location'                  # path and query kept
curl -sI https://secure.sshield.workers.dev/ar/ | grep -i -e '^HTTP' -e '^location'    # 200, no location: canonical is empty
curl -sI https://sadim-shield.sqr.workers.dev/manifest.json | grep '^HTTP'             # 200, lists unchanged
curl -s https://sadim-shield-crawler.sshield.workers.dev/status                        # 200 JSON
node tools/check-live.mjs
```

Then by hand: open `https://sshield.DOMAIN/` and `/ar/` and land on the page at `secure.sshield.workers.dev`, and check
that its footer links name the new `wasl`, `company` and `contact`.

## 13. Rollback

Delete the `sshield.DOMAIN` (and `shield.DOMAIN`) Single Redirect and its placeholder DNS record on kimo's `DOMAIN`
zone. Browsers may keep a 301, which is why the rule starts at 302. Nothing in this repository changed for the
redirect; the pull request of section 4 is reverted on its own if one of the hosts it names stops answering. The
workers.dev hosts never stopped answering, so no installed client notices.

## 14. Not used here

No Firebase, OAuth callback, Paymob callback, npm scope or published package (`crawler` and `crawler-worker` are
private), update URL or crash endpoint. CORS: only `/badge/*` sends `Access-Control-Allow-Origin: *`, which needs no
change. CSP: the page allows only `'self'` and the report form only Turnstile and `'self'`, so neither names a host.

## 15. Open items for the owner

- Whether `shield.DOMAIN` also redirects to the page for people (section 4, step 4) `[CONFIRM]`.
- Later, not now: a custom domain for SShield (a move to kimo, or a second domain on the SShield account).
- The registered operator name in English and Arabic, for `server.json`'s `operator`, once the company is
  registered `[CONFIRM]`.
- An extension's store id, and whether it names Saqr Tech or Saqr Corp, at first publication (section 8).
- `sadim-shield-crawler.<subdomain>.workers.dev` is not in `allowlist.txt` (its parent `<subdomain>.workers.dev` is in
  the crawler's never-list, but the dangerous lists only keep `.workers.dev` itself from being blocked whole). Adding
  it, and the company site and Nour, to `allowlist.txt` changes a bundle and needs `node tools/brands.mjs` `[CONFIRM]`.
