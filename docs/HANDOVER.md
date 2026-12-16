# Handover: SShield

Start with the company handover kit, [handover/README.md](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/README.md) in the private repository SaqrCorp/SadimBrowser-internal; this page covers SShield only.

## What it is

SShield blocks ads, trackers and dangerous sites; the Sadim browser is its first client. This repository holds the
list engine, the signed bundle format and its tools, the dangerous-site crawler and its report form, the product page
with a waitlist, and the security baseline for all of Saqr Tech's own sites, mail and dashboards. Code is MPL-2.0.
Saqr Tech is a trade name («صقر تك»); no company is incorporated yet. Payments are off and the budget is $0. Start
with `README.md`, then `docs/SHIELD.md` and `docs/OPERATIONS.md`.

## Where it lives

Read from Cloudflare on 2026-12-15. Account ids are in [INVENTORY.md](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/INVENTORY.md), never in this repository.

| Part | Account (workers.dev subdomain) | Address | Notes |
| --- | --- | --- | --- |
| `sadim-shield`: signed lists, assets only (`wrangler.toml`) | kimo (`sqr`) | `https://sadim-shield.sqr.workers.dev/` (`server.json` `server`) | Deployed today by SaqrCorp/SadimBrowser's shield workflows, not from here. Every Sadim build reads it |
| `secure`: page and waitlist (`site/`) | SShield (`sshield`) | `https://secure.sshield.workers.dev/` (`server.json` `site`) | D1 `sshield-waitlist` (emails), cron `23 * * * *`, no secret. A direct visit to a page here answers 301 to `sshield.saqrcorp.tech`; the forwarder's request, files, `/badge/*`, `/.well-known/` and the waitlist's paths are served (`site/worker/moved.mjs`) |
| `sshield`: forwarder (`forwarder/`) | kimo | `https://sshield.saqrcorp.tech` (custom domain; workers.dev off) | Worker var `TARGET`; deployed by hand |
| `sadim-shield-crawler`, this repository's copy (`crawler-worker/`) | SShield | `https://sadim-shield-crawler.sshield.workers.dev/` (`server.json` `reportURL`) | D1 `sadim-shield-crawler`, Browser binding, cron `7 */2 * * *`, two Worker secrets |
| `sadim-shield-crawler`, SaqrCorp/SadimBrowser's copy | kimo | `https://sadim-shield-crawler.sqr.workers.dev/` | Same D1 name, binding, cron and secret names; installed Sadim builds open its report form |
| `mta-sts` (`mail/mta-sts/`) | kimo, once deployed | `https://mta-sts.saqrcorp.tech` | Not deployed on 2026-12-15 |
| Zone `saqrcorp.tech` | kimo | DNS, Email Routing for `hello@`, `security@`, `tls-reports@` | Cloudflare Free plan; Email Routing allows 200 rules |
| Repository SaqrCorp/SShield-Extended (public) | GitHub | Actions on `ubuntu-24.04`, free for a public repository | Environment `shield` (main only); orphan branch `site-audit` holds the daily reports |

Free limits: Workers Free gives 100,000 requests a day per account, 10 ms CPU a request and 5 Cron Triggers per
account (the SShield account uses 3: `secure`, the crawler, Community's backend); static assets are not counted, up to
20,000 files and 25 MiB a file. D1 Free gives 5 million rows read and 100,000 written a day and 500 MB a database.
Browser Run gives 10 browser minutes a day; the crawler keeps to 8.

## Run it locally

`README.md`, "Set up and test": Node 24 and Rust 1.94.1, `node --test test/*.test.mjs`, `node site/build.mjs` for the
page, `node tools/fetch.mjs lists` then `node tools/build.mjs` for a bundle. The crawler Worker by hand:
`crawler-worker/README.md`. A Worker bundle without deploying: `npx wrangler@4.173.1 deploy --dry-run -c <dir>/wrangler.toml`.

## Deploy and roll back

- `shield-publish.yml`: every 6 hours and by hand, main only; builds with no secret, signs in the `shield`
  environment, deploys `sadim-shield`. Off until `SHIELD_PUBLISH_ENABLED` is `true`.
- `shield-site-deploy.yml`: the page `secure`, daily, on a push to the page and by hand. Without
  `CLOUDFLARE_API_TOKEN` it builds and stops with a notice. After a deploy on `main` it pings IndexNow with the
  sitemap's addresses (`site/indexnow.mjs`; only today's lastmod on the daily run); a failed ping is a warning. The
  IndexNow key is `server.json` `indexNow.key`, public by design and served at `/<key>.txt` on the canonical host.
- `shield-crawler-deploy.yml` and `shield-crawler-feed.yml`: the crawler Worker and its queue. Off until
  `SHIELD_CRAWLER_ENABLED` is `true`.
- `shield-live-check.yml` (four times a day), `site-audit.yml` (daily), `shield-alerts.yml` (an issue per failing
  workflow): checks only.
- By hand on kimo: the forwarder (`forwarder/README.md`) and the MTA-STS Worker (`docs/SECURITY-BASELINE.md`, "Owner steps").
- Every deploy first runs `tools/cloudflare.mjs check`, which refuses an account whose workers.dev subdomain is not
  the one `server.json` names.
- Roll back: `docs/OPERATIONS.md` section 3 (a bundle is never rolled back: publish a newer serial; the page and the
  crawler with `wrangler rollback`). The domain move: `docs/LAUNCH-RUNBOOK.md` section 13. Owner steps:
  [OWNER-STEPS.md](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/OWNER-STEPS.md); who holds which login: [ACCESS.md](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/ACCESS.md).

## Secrets and variables

Names only; how to make, set, check and rotate each is in [SECRETS.md](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/SECRETS.md).
A secret may be a repository secret or a `shield` environment secret; the environment's wins. The SShield account
could not be read on 2026-12-15, so its Worker secrets are expected per code, [OWNER TO CONFIRM] whether set; which
GitHub secrets are set could not be read either [OWNER TO CONFIRM].

| Name | Kind | What reads it | What breaks if wrong or missing |
| --- | --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | environment secret (`shield`) or repository secret | publish, page and crawler deploys (`tools/cloudflare.mjs`, wrangler) | Page deploy stops with a notice; crawler deploy and publish fail at the account check. Another account: refused |
| `CLOUDFLARE_ACCOUNT_ID` | repository variable, or a secret | the same three | The same; one account serves all three deploys |
| `SADIM_SHIELD_SIGNING_KEY` | environment secret (`shield`) | `shield-publish.yml`, "Sign the manifest" (`tools/sign.mjs`) | Nothing is published; a key whose public half is not in `PINNED_KEYS` (`lib/rules.mjs`) is refused. After 7 days without a bundle Sadim's release gate fails |
| `SHIELD_CRAWLER_TOKEN` | environment secret (`shield`), repository secret for `site-audit.yml`, and Worker secret on the crawler | crawler deploy (sets it), feed, publish's crawler job, site audit; the Worker's token endpoints | Token endpoints answer 401; the feed fails; publish gets an empty crawler list; the audit skips verdicts |
| `TURNSTILE_SECRET_KEY` | repository or environment secret (optional), and Worker secret on the crawler | crawler deploy; `crawler-worker/src/report.mjs` | The report form is off (the deploy finds or creates a widget when the token may) |
| `SHIELD_TURNSTILE_SITE_KEY` | repository variable (optional) | crawler deploy, written as the Worker var `TURNSTILE_SITE_KEY` | Not matching the secret: every report is refused. Turnstile is free, up to 20 widgets an account |
| `SHIELD_PUBLISH_ENABLED` | repository variable | `shield-publish.yml` `if:` | Not `true`: no publish |
| `SHIELD_CRAWLER_ENABLED` | repository variable | crawler deploy, feed, the live check's crawler step | Not `true`: none of them run |
| `TARGET` | Worker var (forwarder `sshield`, kimo) | `forwarder/index.mjs` | `sshield.saqrcorp.tech` fails; must equal `server.json` `site` (`test/hosts.test.mjs`) |
| `WAITLIST_SIGNING_KEY` | Worker secret on Wasl (SaqrCorp/Wasl) | its public half at Wasl's `/.well-known/saqr-waitlist-key`, read by `site/worker/waitlist.mjs` | Every call from Wasl to `/waitlist/api/*` is refused |

The zone token for `tools/zone-baseline.mjs` (`CLOUDFLARE_API_TOKEN` in the owner's shell) is never stored.

## Moving it

`server.json` is the one place for every address, read through `lib/hosts.mjs`; `test/hosts.test.mjs` fails on a host
literal in any `.mjs` outside `test/`. The full procedure is [MOVE.md#sshield](https://github.com/SaqrCorp/SadimBrowser-internal/blob/main/handover/MOVE.md#sshield).

| Tied to | What | The one place to change |
| --- | --- | --- |
| SShield account (`sshield`) | `secure`, the crawler, both D1 databases | `node tools/set-host.mjs <subdomain>`: rewrites `server`, `reportURL` and `site` in every tracked file (the forwarder's `TARGET` included) and keeps the old hosts allowlisted; then `CLOUDFLARE_ACCOUNT_ID` and the token |
| kimo (`sqr`) | The bundle host, the forwarder, `mta-sts`, the zone | The bundle host stays until a Sadim release reads a new one (`docs/SHIELD.md` section 11) |
| The domain | Links, contact, the page's canonical host | `server.json` `zone`, `canonical`, `contact`, `security`; `tools/zone-baseline.mjs` now reads the zone from there |
| Wasl | The waitlist's key; the main page's panel (`/api/panels`) | `server.json` `wasl` and `previous.wasl`, and the origin in `connect-src` in `site/public/_headers` (the one copy that cannot read `server.json`) |

`tools/set-host.mjs` moves all three hosts to one subdomain, the bundle host on kimo too, so run it only at the
publishing cutover. Two hosts are not read from `server.json`: the route in `mail/mta-sts/wrangler.toml` and the Access
app domains in `baseline.json`; change them with the zone. Never remove an old host.

After any move, check the whole zone with the tools a new engineer uses for it: `node tools/site-audit.mjs` (no
token; pages, headers, certificates, mail DNS, look-alikes), `node tools/zone-baseline.mjs` (prints what the zone
lacks; `--apply` only by the owner) and `node tools/check-live.mjs` (the live bundle), against `docs/SECURITY-BASELINE.md`.

## Open risks

- Two crawlers exist: `server.json` names the SShield account's, Sadim builds use kimo's [OWNER TO CONFIRM which is
  live and whether to keep both].
- Publishing from here cannot work yet: one `CLOUDFLARE_ACCOUNT_ID` serves all deploys and `check bundle` wants `sqr`,
  and the publish job has failed at "Sign the manifest" since 2026-12-12 (`docs/OPERATIONS.md` section 6).
- The MTA-STS Worker is not deployed; deploy it before `tools/zone-baseline.mjs --apply` writes the `_mta-sts` record.
- Workers Logs is off: an error in the waitlist or the report form leaves no record.
- No database copy older than Time Travel's 7 days; the waitlist holds email addresses.
- Repository secrets are readable by a workflow on any branch; keep the key and token in `shield` only.
- Wasl's key is cached an hour, so rotating `WAITLIST_SIGNING_KEY` refuses Wasl's calls for up to an hour.
- The panel under the main page's header comes from Wasl's `/api/panels` in the reader's browser: while Wasl is down, slow, or its CORS list lacks the page's origin (`secure.sshield.workers.dev` and `sshield.saqrcorp.tech`), no panel shows. Its words are edited in Wasl's dashboard, not here.
- Schedules run late, and pause after 60 days without repository activity.
