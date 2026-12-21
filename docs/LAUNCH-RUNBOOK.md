# Launch runbook: SShield on saqrcorp.tech

Saqr Tech's domain is `saqrcorp.tech`, on the Cloudflare account kimo (owner, 15 December 2026). The zone was
pending on that date: the .tech registry had not started serving its nameservers. This runbook says what the move
changes in this repository, what happens on Cloudflare at go-live, and how to check and undo it.

In short: the page keeps running as the Worker `secure` on the SShield account at `secure.sshield.workers.dev`.
`https://sshield.saqrcorp.tech` is answered by a forwarding Worker on kimo (`forwarder/`), which passes every request
to it. Every canonical tag, link and email names `sshield.saqrcorp.tech`. A person who opens a page on the workers.dev
host directly gets a 301 to the same path on `sshield.saqrcorp.tech` (owner, 16 December 2026); the files, the badge,
`/.well-known/` and the waitlist's paths keep answering there. The signed bundle host and the report form do not move. The contact becomes `hello@saqrcorp.tech` and the
security contact `security@saqrcorp.tech`.

## 1. Hosted today

Plus, from the move: the forwarder `sshield` (`forwarder/wrangler.toml`) on kimo, answering `sshield.saqrcorp.tech`
and calling `secure.sshield.workers.dev`.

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

| Key | Before the move | After |
| --- | --- | --- |
| `server` | `https://sadim-shield.sqr.workers.dev/` | unchanged: the deploy target and what installed clients read |
| `reportURL` | `https://sadim-shield-crawler.sshield.workers.dev/report?site=` | unchanged |
| `site` | `https://secure.sshield.workers.dev/` | unchanged: the page Worker's own host, which the forwarder fetches |
| `canonical.site` | `""` | `https://sshield.saqrcorp.tech/` |
| `canonical.server`, `canonical.reportURL` | `""` | `https://shield.saqrcorp.tech/` and `https://shield-report.saqrcorp.tech/report?site=`, each bound as a custom domain from SadimBrowser's deploy, which holds the saqorc.tech zone (`wrangler.toml`, `crawler-worker/wrangler.toml` here deploy the files and leave the domain to it: this repository's token cannot see the zone, and asking here failed every deploy with Cloudflare 10082). Added 2026-12-20 on the owner's rule: a product of ours inside Sadim ships on our own domain. The workers.dev hosts stay: the lists cannot be redirected, and installed clients read them |
| `wasl` | `https://wasl.sqr.workers.dev/` | `https://wasl.saqrcorp.tech/` |
| `previous.wasl` | none | `https://wasl.sqr.workers.dev/`: where the waitlist reads Wasl's key when the new address cannot be read |
| `company` | `https://saqrtech.sqr.workers.dev/` | `https://saqrcorp.tech/` |
| `nour` | `https://search.nourengine.workers.dev/` | `https://nour.saqrcorp.tech/` (a forwarder on kimo; Nour stays on its own account) |
| `sadim` | `https://sadimbrowser.sqr.workers.dev/` | `https://sadim.saqrcorp.tech/` |
| `icons` | `https://icons.sqr.workers.dev/` | `https://icons.saqrcorp.tech/` |
| `community` | `https://community.sqr.workers.dev/` | `https://community.saqrcorp.tech/` |
| `contact` | `saqrcorp@gmail.com` | `hello@saqrcorp.tech` |
| `security` | none | `security@saqrcorp.tech`: `SECURITY.md` and `/.well-known/security.txt` |
| `zone` | none | `saqrcorp.tech`: the zone whose Workers the page trusts for `x-saqr-client-ip` (section 3) |

The live manifest's link under the lists figures names `server`, not `canonical.server`: `shield.saqrcorp.tech`
has no DNS record yet, so a link there is dead, and that link is the evidence for the figure beside it. It goes
back to the canonical host when the record exists: `LIVE_MANIFEST` in `lib/hosts.mjs` is the one line.
| `operator.en`, `operator.ar` | `Saqr Tech`, «صقر تك» | unchanged until the company is registered |

Mail is still sent from `saqrcorp@gmail.com` by Wasl; `hello@` and `security@` only receive, through Email Routing.

## 3. The forwarder (owner, 2026-12-15)

A zone lives in one account, and a Workers custom domain needs the zone in the Worker's account
(https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). `saqrcorp.tech` is on kimo and the
page with its D1 waitlist is on the SShield account. The owner chose a forwarding Worker on kimo over moving the page
or a Single Redirect, so people stay on `sshield.saqrcorp.tech`.

`forwarder/index.mjs` passes every method, path, query, header and body to `server.json`'s `site`, streamed, and hands
redirects to the browser. Three things follow from the page Worker seeing the forwarder's request instead of the
visitor's:

- **The visitor's address.** Cloudflare sets `cf-connecting-ip` on a subrequest from another zone to
  `2a06:98c0:3600::103` for every visitor
  (https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests,
  read 15 December 2026). The forwarder sets `x-saqr-client-ip` to the visitor's `cf-connecting-ip`. The page reads it
  only when `CF-Worker` is `saqrcorp.tech` and `cf-connecting-ip` is in Cloudflare's Workers range `2a06:98c0::/29`
  (https://www.cloudflare.com/ips-v6, read 16 December 2026; Nour's test): Cloudflare adds `CF-Worker`, the zone that owns the Worker, to every
  Worker subrequest (same page, "CF-Worker"), and a Worker cannot set or remove it. Without this the waitlist's limit
  of 5 joins an hour per network would count everyone as one network. `site/worker/visitor.mjs`.
- **The form's Origin.** The browser posts the waitlist form with `Origin: https://sshield.saqrcorp.tech` to a request
  the page sees on `secure.sshield.workers.dev`. The page accepts both origins, and its 303 after a join goes back to
  the origin the form came from.
- **Only a direct visit moves.** The forwarder fetches `secure.sshield.workers.dev`, so a 301 for its request would
  loop. The page Worker tells the two apart with the same test as the visitor's address (`viaForwarder`), which no
  visitor can pass, serves the forwarder's request and answers a direct GET or HEAD for a page with a 301 to
  `sshield.saqrcorp.tech`, same path and query, `Cache-Control: public, max-age=3600` (`site/worker/moved.mjs`, since
  16 December 2026). Never moved: files (`/styles.css`, `/fonts/*`, `/badge/*`, `robots.txt`, `sitemap.xml`, the
  manifests and the rest), `/.well-known/`, `/waitlist/join`, `/waitlist/confirm`, `/waitlist/leave`,
  `/waitlist/api/*`, and every other method. `run_worker_first` is `/*` with the file paths negated, so a file never
  runs the script; a page view costs one Worker request.

Kept as they are: the lists and the report form on their workers.dev addresses (`sadim-shield.sqr.workers.dev`,
`sadim-shield-crawler.sqr.workers.dev`, `sadim-shield-crawler.sshield.workers.dev`); the Turnstile widgets and their
hostnames; Wasl calling `/waitlist/api/*` on `secure.sshield.workers.dev` (Wasl signs the path and query, not the host,
so either host would work).

## 4. Go-live, in order

**On Cloudflare (the parent session or the owner; nothing in this repository)**

1. The `saqrcorp.tech` zone is active on kimo.
2. Deploy the forwarder on kimo: `npx wrangler deploy --config forwarder/wrangler.toml`. It creates the custom domain
   `sshield.saqrcorp.tech` (`forwarder/README.md`).
3. Email Routing on the zone: `hello@saqrcorp.tech` and `security@saqrcorp.tech` to the owner's inbox.
4. Check section 12 before merging.

**This repository**

5. Merge the move pull request. The page redeploys on the push (it watches `server.json` and `lib/hosts.mjs`).

**Other repositories** (not edited here)

- Sadim browser: `sadim.shield.server` and `sadim.shield.dangerous.reportURL` stay on workers.dev.
- Wasl: the SShield waitlist origin may stay `https://secure.sshield.workers.dev`; its key must answer at
  `https://wasl.saqrcorp.tech/.well-known/saqr-waitlist-key` (the old address stays the fallback here).

## 5. Literals

Markdown and comments keep their addresses written out.

| File | Now |
| --- | --- |
| `README.md`, `TRADEMARK.md`, `COMMERCIAL.md` | the page at `https://sshield.saqrcorp.tech/`, questions to `hello@saqrcorp.tech` |
| `SECURITY.md` | `security@saqrcorp.tech` |
| `docs/DEPENDENCIES.md` | Wasl's key at `wasl.saqrcorp.tech`, with the workers.dev address as the fallback |
| `site/public/_headers` | `connect-src 'self'`: the pages fetch nothing from another host since the panel under the header went (owner, 2026-12-16); `PAGE_CSP` in `site/worker/waitlist.mjs` sends the same line, and `test/waitlist.test.mjs` fails when they differ |

Kept as they are, on purpose:

| Where | Why |
| --- | --- |
| `server.json` `server`, `reportURL`, `site` | Sections 2 and 3 |
| `COMMERCIAL.md` "sent from saqrcorp@gmail.com" | Wasl still sends from that address |
| `README.md` (`sadim-shield.sqr.workers.dev/manifest.json`), `crawler-worker/README.md`, `docs/SHIELD.md` | The deploy host, which still answers the lists and the token endpoints for installed clients; the canonical address is added beside it |
| `sources.json` (crawler verdicts) | A token endpoint on the deploy host; `test/hosts.test.mjs` checks it against `reportURL` |
| `allowlist.txt`, `crawler/data/allowlist.json`, `lib/brands.mjs` | The workers.dev hosts stay allowlisted; `saqrcorp.tech` is added beside them |
| Workflow and `wrangler.toml` comments naming workers.dev deploy hosts | They do not change |

## 6. Email

This repository sends no email; Wasl sends the waitlist's, from `saqrcorp@gmail.com`.

- Email Routing (free, https://developers.cloudflare.com/email-routing/) on `saqrcorp.tech`: `hello@` and `security@`
  forward to the owner's inbox.
- `security.txt`: built at `/.well-known/security.txt` with `Contact: mailto:security@saqrcorp.tech`, `Expires`
  2027-12-01, `Preferred-Languages: en, ar`, `Canonical: https://sshield.saqrcorp.tech/.well-known/security.txt` and
  `SECURITY.md` as the policy. Renew `SECURITY_TXT_EXPIRES` in `site/build.mjs` before it passes.

## 7. Search engines

Google Search Console and Bing Webmaster Tools (free): add `https://sshield.saqrcorp.tech/` as a URL-prefix property
(or the `saqrcorp.tech` domain property, verified by DNS on kimo) and submit
`https://sshield.saqrcorp.tech/sitemap.xml`. The workers.dev host's pages answer 301 to `sshield.saqrcorp.tech`, and
the canonical tags on both hosts point at it.

## 8. Store listings (only if SShield ships as an extension)

No extension exists in this repository today. If one is published, every listing names the publisher as
`server.json`'s `operator` (`Saqr Tech` / «صقر تك» until the company is registered, the registered name after),
its homepage as `canonical.site` (`https://sshield.saqrcorp.tech/`), its support address as `contact`,
and its privacy page as the page's privacy section. The stores ask for trader details under EU rules for a business;
give the operator's, never an invented one `[CONFIRM]`.

| Store | Cost | Source |
| --- | --- | --- |
| Chrome Web Store | $5 once | https://developer.chrome.com/docs/webstore/register |
| Microsoft Edge Add-ons | free | https://learn.microsoft.com/microsoft-edge/extensions/publish/create-dev-account |
| Firefox Add-ons (AMO) | free | https://extensionworkshop.com/documentation/publish/submitting-an-add-on/ |

Re-check each before paying or relying on it. A Firefox listing needs a `browser_specific_settings.gecko.id`, which
cannot change after the first upload. The id, and whether it carries "Saqr Tech" or "Saqr Corp", is an open owner
decision taken when the extension is first published (owner, 2026-12-13); an address on `saqrcorp.tech` such as
`sshield@saqrcorp.tech` is one example among the options, and a workers.dev one is not an option.

## 9. Secrets and variables

Names only. None changes for the move.

| Name | Changes when |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` (variable or secret) | Never for the move: the page stays on the SShield account |
| `CLOUDFLARE_API_TOKEN` | Never for the move: the forwarder is deployed on kimo by hand, not by these workflows |
| `TURNSTILE_SECRET_KEY`, `SHIELD_TURNSTILE_SITE_KEY` | Never for the move: the report form keeps its workers.dev hostnames |
| `SHIELD_CRAWLER_TOKEN`, `SADIM_SHIELD_SIGNING_KEY` | Never for a domain |
| `SHIELD_CRAWLER_ENABLED`, `SHIELD_PUBLISH_ENABLED` | Only at the publishing cutover (`docs/SHIELD.md` section 11) |
| Worker var `TURNSTILE_SITE_KEY` | Written by the crawler deploy; no edit |
| Forwarder var `TARGET` | Only if the page Worker's workers.dev host changes: `tools/set-host.mjs` rewrites it with `server.json`'s `site`, and the forwarder is then deployed again by hand on kimo |

## 10. Free limits and costs

| Service | Free limit | Source |
| --- | --- | --- |
| Workers Free | 100,000 requests a day per account, 10 ms CPU a call, 5 Cron Triggers. Every request to `sshield.saqrcorp.tech` (a page and each of its files: styles, script, fonts, pictures, so about 10 for a first view and fewer once cached) is one forwarder request on kimo's shared 100,000; on the SShield account it stays a free asset request | https://developers.cloudflare.com/workers/platform/limits/ |
| Zone on the Free plan | $0: DNS, Universal SSL for the apex and first-level subdomains, Email Routing, DMARC Management | https://www.cloudflare.com/plans/ |
| Domain | `saqrcorp.tech`, bought by the owner | |

Everything else here stays $0.

## 11. Keep the workers.dev hosts

`workers_dev = true` stays in all three configs; `test/hosts.test.mjs` fails without it. The forwarder fetches
`secure.sshield.workers.dev`, and the lists, the report form, the waitlist API, the badge and the token endpoints
answer on their workers.dev hosts with no redirect. Only the page's pages move, and only for a direct visit.

## 12. Verify

```sh
dig +short sshield.saqrcorp.tech                                                       # Cloudflare addresses
curl -sI https://sshield.saqrcorp.tech/ar/ | grep -i '^HTTP'                           # 200, no redirect
curl -s https://sshield.saqrcorp.tech/ | grep -o '<link rel="canonical"[^>]*>'          # https://sshield.saqrcorp.tech/ (after the merge)
curl -s https://sshield.saqrcorp.tech/.well-known/security.txt                          # Contact: mailto:security@saqrcorp.tech
curl -sI 'https://secure.sshield.workers.dev/ar/?x=1' | grep -i -e '^HTTP' -e '^location' -e '^cache-control'   # 301, location https://sshield.saqrcorp.tech/ar/?x=1, max-age=3600
curl -sI https://secure.sshield.workers.dev/badge/secured-by-sshield.svg | grep -i '^HTTP'   # 200: files never move
curl -s -o /dev/null -w '%{http_code}\n' https://wasl.saqrcorp.tech/.well-known/saqr-waitlist-key   # 200
curl -sI https://sadim-shield.sqr.workers.dev/manifest.json | grep '^HTTP'             # 200, lists unchanged
curl -s https://sadim-shield-crawler.sshield.workers.dev/status                        # 200 JSON
node tools/check-live.mjs
```

Then by hand: on `https://sshield.saqrcorp.tech/waitlist/`, join with a test address and land on the thanks page on
`sshield.saqrcorp.tech`; open the confirm link from the email (it names `sshield.saqrcorp.tech`); check that the footer
links name the new Wasl, company, Nour, Sadim, Icons and Community addresses and `hello@saqrcorp.tech`.

## 13. Rollback

Revert the move pull request: links and emails name `secure.sshield.workers.dev` again, and with `canonical.site`
empty its pages stop answering 301 (`canonicalRedirect` has no address to send to). Deploy the page, wait an hour for
browsers' cached 301s to expire (`max-age=3600`), then remove the
`sshield.saqrcorp.tech` custom domain from the forwarder on kimo. The workers.dev hosts never stopped answering, so no
installed client notices. Confirm links already mailed with the new address stop working only if the forwarder is
removed; keep it while any such email is less than 7 days old.

## 14. Not used here

No Firebase, OAuth callback, Paymob callback, npm scope or published package (`crawler` and `crawler-worker` are
private), update URL or crash endpoint. CORS: only `/badge/*` sends `Access-Control-Allow-Origin: *`, which needs no
change. CSP: the page allows only `'self'` and the report form only Turnstile and `'self'`, so neither names a host.

## 15. Open items for the owner

- The registered operator name in English and Arabic, for `server.json`'s `operator`, once the company is
  registered `[CONFIRM]`.
- An extension's store id, and whether it names Saqr Tech or Saqr Corp, at first publication (section 8).
- Whether `shield.saqrcorp.tech` should also answer for people `[CONFIRM]`.
- `legal@` and `privacy@saqrcorp.tech`: not routed today, so `TRADEMARK.md` and `COMMERCIAL.md` name `hello@`
  `[CONFIRM]`.
