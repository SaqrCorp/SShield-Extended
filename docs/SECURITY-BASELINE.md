# Securing Saqr Tech's websites, mail and dashboards

SShield's baseline for Saqr Tech's own services, on Cloudflare's free plans only. What is wanted is in
`baseline.json`; three parts carry it out:

| Part | What it does | Runs |
| --- | --- | --- |
| `edge/` | Headers, request guard, rate limit and a dangerous-link check for any Worker (`edge/README.md`) | inside each Worker that imports it |
| `tools/zone-baseline.mjs` | Brings the `saqrcorp.tech` zone to the baseline: TLS, HSTS, DNSSEC, CAA, WAF, Bot Fight Mode, Email Routing, DMARC, SPF, MTA-STS, and Access with `--with-access` | by the owner, with a Cloudflare token; prints a plan unless `--apply` |
| `tools/site-audit.mjs` | Checks every site, the mail domain and look-alike certificates each day; one issue per serious finding | `.github/workflows/site-audit.yml`, daily |

Facts below were read on Cloudflare's documentation on 2026-12-15 unless a line says otherwise. Where the
documentation did not settle a point, the line says "not verified".

## What applies where

Every site is served on a `saqrcorp.tech` host since 2026-12-15 and keeps its `*.workers.dev` host. Cloudflare's
zone settings, WAF rules, Bot Fight Mode, DNSSEC, Email Routing and Access apply only to hosts in the zone, so on
`workers.dev` only the Worker's own code protects it: the headers each site sends (each site's `_headers` file or
Worker, and `edge/`), its own checks, and the watcher. The `workers.dev` hosts keep answering (installed Sadim builds
and Wasl's API use them), so the headers stay the main defence on both, and a dashboard that Access guards must refuse
its old host in its own code (Wasl does, below).

## Websites

**Headers** (`edge/headers.mjs`, and each site's `_headers` file for static assets):

| Header | Value | Why |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Browsers use HTTPS only after the first visit. `.dev` is on the browsers' preload list as a whole, so `workers.dev` hosts are HTTPS-only even before it. Preload for `saqrcorp.tech` is an owner decision (below) |
| `Content-Security-Policy` | `default-src 'none'` and only what the page needs; `frame-ancestors 'none'`, `base-uri 'none'`, `object-src 'none'` | Script injection runs nothing that is not the site's own |
| `X-Content-Type-Options` | `nosniff` | A file is read as the type it was sent as |
| `X-Frame-Options` | `DENY` | Framing protection for browsers older than `frame-ancestors` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (or `no-referrer`) | Paths and queries do not leak to other sites |
| `Permissions-Policy` | camera, microphone, geolocation, payment, USB and the rest off | A script cannot ask for them |
| `Cross-Origin-Opener-Policy` | `same-origin` (`same-origin-allow-popups` for sign-in popups) | Another window cannot reach the page |
| `Cross-Origin-Resource-Policy` | `same-origin` (`cross-origin` for files others embed) | Other sites cannot embed private responses |

**Request guard** (`edge/guard.mjs`): only the methods a site answers (405 with `Allow` otherwise), 404 for paths only
a scanner asks for (`/.git/`, `/.env`, backups such as `*.bak`, `wp-config.php`), and a body cap (64 KiB by default,
413 past it; `readCapped` for bodies without a length).

**Dangerous links** (`edge/danger.mjs`): a site that takes text from people (Community's posts, for one) can refuse
links to pages SShield's signed lists name, matched the way Sadim matches them. Workers Free gives 10 ms of CPU a
request, so only lists under 1 MiB are loaded (the emergency file and the crawler's list); the two Phishing.Database
lists, about 10 MB each, need Node or a paid plan.

**Rate limits**, two layers:

- In the Worker: Cloudflare's Workers rate limiting binding (`[[ratelimits]]` with a `namespace_id`, `simple.limit`
  and a `period` of 10 or 60 seconds), counted per location and approximate, generally available since 2025-09-19
  (developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). Whether the binding is offered on Workers
  Free is not verified; with no binding `rateLimit()` lets everything through, so a site never breaks for lack of it.
- At the zone: one WAF rate limiting rule, the one Free allows (developers.cloudflare.com/waf/rate-limiting-rules/,
  page dated 2026-08-25): 10 second period, 10 second block, counted by address and location (`cf.colo.id`, `ip.src`
  are required on Free), and a filter on the path only, since Free cannot match the method. It covers the sign-in,
  sign-up, code and form paths in `baseline.json` and leaves out `/api/auth/connect/token`, the server-to-server code
  trade between Saqr Tech's own Workers, which would otherwise share one Cloudflare address.

**WAF managed rules**: the Cloudflare Free Managed Ruleset (`77454fe2d30c4220b5701f6fdfb893ba`), deployed in the
`http_request_firewall_managed` phase (developers.cloudflare.com/waf/managed-rules/). The zone had no entrypoint for
that phase, so the tool added the rule that runs it.

**Scanner paths** (`zone.blockPaths`): one WAF custom rule (Free allows five) blocks, on every host of the zone, paths
only scanners ask for: `/.env`, `/.git`, `/.dev.vars`, `/.ds_store`, `/.aws/`, `/.ssh/`, `/wrangler.toml`, WordPress's
admin and login paths, `/xmlrpc.php`, `/phpmyadmin` and `/cgi-bin/`, compared in lower case, never under
`/.well-known/`. It uses `contains`, `lower()` and `starts_with()`, which every plan has; `matches` (regular
expressions) needs Business. Single-page apps answered 200 with their page for these paths; the edge now answers 403.

**TLS settings**: Always Use HTTPS, Automatic HTTPS Rewrites, minimum TLS 1.2, TLS 1.3 on, security level medium,
Browser Integrity Check on, and HSTS at the zone (`security_header`, one year, subdomains, no preload). Responses from
the Workers carry one `Strict-Transport-Security` header after the change (checked on 2026-12-15), so the zone's
setting and each Worker's own do not repeat.

**CAA**: `issue` for `letsencrypt.org`, `pki.goog; cansignhttpexchanges=yes`, `ssl.com` and `sectigo.com` (Sectigo
for Cloudflare's backup certificates). Once any CAA record exists Cloudflare adds the ones its own certificates need
(developers.cloudflare.com/ssl/edge-certificates/caa-records/). An `iodef` address is not added: not verified that
any of these authorities sends to it.

**DNSSEC**: Cloudflare signs the zone and the registrar publishes its DS record (`2371 13 2 B4D5...4060`); Google's
and Cloudflare's resolvers set the `AD` flag for `saqrcorp.tech` (checked on 2026-12-15).

**Bot Fight Mode**: on (owner, 2026-12-15; `zone.botFightMode`). It cannot be skipped by any rule on Free, and it may
challenge API and app traffic: Wasl's desktop app, the server-to-server code trade, and this watcher. Sadim calls
Nour's and SShield's `workers.dev` hosts, outside the zone. Cloudflare refuses to turn it on without JavaScript
Detections, which adds an inline script to every HTML page; the sites' CSPs allow no inline script without a nonce,
so browsers block it and log one console error per page, and the detection signal is lost (the rest of Bot Fight Mode
still runs). The tool never turns it off; to undo it, Security, Bots in the dashboard.

## Email

Nothing sends mail as `@saqrcorp.tech`: Saqr ID and the waitlists send from Gmail. The domain only receives, so the
baseline makes forging it useless and keeps what arrives in one inbox.

- **Email Routing** (free, up to 200 rules and 200 destinations): `hello@`, `security@` and `tls-reports@` forward to
  the inbox `server.json`'s contact reaches (the contact is `hello@` itself, so the tool sends the others where
  `hello@`'s rule sends it, and never writes the inbox here); every other address is dropped (the
  catch-all), so a guessed address gets nothing through. Turning it on adds Cloudflare's MX records
  (`route1/2/3.mx.cloudflare.net`), the SPF record `v=spf1 include:_spf.mx.cloudflare.net ~all` and the DKIM key
  `cf2024-1._domainkey`, locked while routing is on.
- **DMARC**: `v=DMARC1; p=none; sp=reject; fo=1` at first. Subdomains, which never send, are rejected at once. The
  plan for the domain itself: `p=none` while reports come in, `quarantine` once they show nothing legitimate failing,
  then `reject` (`--dmarc-policy`). The tool merges tags, so a `rua` that DMARC Management adds is kept. DMARC
  Management (all plans, apex only) is turned on in the dashboard by the owner.
- **Null SPF**: `v=spf1 -all` on every host name that sends no mail (`email.nullSpf`), unless it has its own MX.
- **MTA-STS** (RFC 8461): `mail/mta-sts/` serves the policy at `https://mta-sts.saqrcorp.tech/.well-known/mta-sts.txt`
  from a Worker that uses `edge/`, in `testing` mode with `mx: *.mx.cloudflare.net` and a one-day `max_age`. The
  `_mta-sts` TXT record's id is a hash of the policy text, so a policy change always reaches senders. Cloudflare's
  managed alternative (a CNAME to `_mta-sts.mx.cloudflare.net`) is always `enforce`, which is why it is not used yet.
- **TLS-RPT**: `_smtp._tls` with `rua=mailto:tls-reports@saqrcorp.tech`, routed to the same inbox.

What this does not do: it does not filter what reaches the Gmail inbox (Gmail's own filtering does), it does not sign
mail Saqr Tech sends (that is Gmail's DKIM for `gmail.com`), and DMARC protects the domain's name, not a look-alike
domain, which the watcher looks for instead.

## Dashboards

The dashboards are Wasl's `/admin`, Community's `/mod` and Saqr Tech's site editor. Each already checks who is
signing in on the server: Wasl by verified admin email and a step-up, Community by `STAFF_WASL_IDS`, the editor by
GitHub sign-in with write access to the repository.

**Cloudflare Access** (Zero Trust Free: up to 50 users, one-time PIN sign-in, 24 hour sessions) adds a second gate on
`saqrcorp.tech` paths, in front of the server's own checks. The account has a Zero Trust organisation, and the owner
set up "Saqr Tech CMS" on `cms.saqrcorp.tech` by hand. `--with-access` adds the other apps in `baseline.json` with the
same people (`access.policyFrom`, so no address is written in this repository) and the one-time PIN as the only
sign-in:

| App | Paths | Notes |
| --- | --- | --- |
| Saqr Tech CMS | `cms.saqrcorp.tech` | the owner's; its `workers.dev` host is off |
| Wasl admin | `wasl.saqrcorp.tech/admin`, `/api/admin` | the web app calls `/api/admin` from `/admin` only, same origin, so the Access cookie covers it; when the 24 hour session ends, the next call fails until the page is reloaded. The old `wasl.sqr.workers.dev` answered `/admin` without Access: SaqrCorp/Wasl#275 refuses admin there |
| Community moderation | `community.saqrcorp.tech/en/mod`, `/ar/mod` | the queue page; moderators act from topic pages (`/t/<id>/mod`), which stay behind Community's own staff check. Its `workers.dev` hosts redirect to the zone. A moderator outside the CMS list needs adding to the policy |

Access cannot cover the `workers.dev` hosts without locking out the whole public app, which is why the app itself
refuses admin requests on other hosts.

## The watcher

`tools/site-audit.mjs`, daily from `.github/workflows/site-audit.yml`. No model and no Cloudflare token; it reads
what any visitor can.

| Check | How | Serious when |
| --- | --- | --- |
| Pages answer | GET each path in `baseline.json`, following redirects on the same host | HTTP 400 or more |
| Headers | the table above; a path that redirects to Cloudflare Access's sign-in is behind Access and skipped | HSTS, CSP or framing missing |
| Plain HTTP | GET `http://`, except on preloaded TLDs (`.dev`, `.app`, `.page`) | no redirect to HTTPS |
| Certificates | TLS handshake | under 21 days left |
| Secrets | GET `/.git/config`, `/.env`, `/.dev.vars`, `/wrangler.toml`, `/.DS_Store`, `/server/.env`, matched by content, since single-page apps answer 200 for any path | any served |
| Open redirects | one GET per sign-in path with a host that cannot exist (`sshield-canary.invalid`, RFC 6761) in every common redirect parameter; Saqr ID's `/connect` with that `redirect_uri` | `Location` points there |
| Mail | DNS over HTTPS at `cloudflare-dns.com` (`AD` flag for DNSSEC): MX, SPF, DMARC, null SPF, MTA-STS and its policy, TLS-RPT, CAA | no DMARC, no MX, no SPF, DNSSEC off; informational while the name servers are not Cloudflare's |
| Look-alikes | crt.sh for each Saqr Tech token in `crawler/data/brands.json`, scored by the crawler's look-alike check; the crawler's verdicts when `SHIELD_CRAWLER_TOKEN` is set | a new look-alike certificate or verdict |

Reports go to the orphan branch `site-audit`. Each high or medium finding has one issue labelled `site-audit`; the run
edits its body and closes it when the finding goes away, and never comments. The run fails only on a serious finding
the previous report did not have. crt.sh answers 502 often; those are listed as checks that could not run, never as
findings.

## Owner decisions

- **HSTS preload** for `saqrcorp.tech`: every subdomain must serve HTTPS for good, and leaving the list takes months.
- **DMARC**: when to move from `none` to `quarantine` and `reject`.
- **MTA-STS**: when to move from `testing` to `enforce`.

## 2026-12-15: applied

What is live on `saqrcorp.tech` (Free Website plan, account of the zone), applied through the Cloudflare API and read
back afterwards:

- Minimum TLS 1.0 to 1.2 (a TLS 1.1 client is now refused); HSTS on at the zone. Always Use HTTPS, Automatic HTTPS
  Rewrites, TLS 1.3, security level medium and Browser Integrity Check were already right.
- WAF: the Free Managed Ruleset, the scanner-path rule (`/.env`, `/.git/config` and `/wp-login.php` now answer 403,
  `/.well-known/security.txt` still 200), and the rate limit on sign-in and form posts (a burst of 30 sign-in posts:
  11 answered 429).
- Bot Fight Mode with JavaScript Detections. After it: every site answered 200, Saqr ID's code trade
  (`POST /api/auth/connect/token`) answered its 400 to a bad code with no challenge, and `curl` and a script user agent
  read Wasl's and Nour's APIs without one. A Worker on another account calling the zone was not tested directly; if
  Community's or Nour's sign-in starts failing, Bot Fight Mode is the first suspect.
- DNS: DMARC `v=DMARC1; p=none; adkim=r; aspf=r; sp=reject; fo=1` (the owner's `adkim` and `aspf` kept), null SPF on
  the nine hosts, `_mta-sts` and `_smtp._tls`, four CAA records (Cloudflare added its own CAs' records beside them).
- Email Routing: `tls-reports@` added beside `hello@` and `security@`; the catch-all drops every other address.
- MTA-STS: the Worker `mta-sts` on `mta-sts.saqrcorp.tech` serves the policy (`testing`, `*.mx.cloudflare.net`, one
  day), uploaded from `mail/mta-sts/` bundled by `wrangler@4.173.1`; its `workers.dev` host and previews are off.
- Access: "Wasl admin" and "Community moderation" (table above). `wasl.saqrcorp.tech/admin`, `/api/admin/*` and
  `community.saqrcorp.tech/{en,ar}/mod` answer 302 to the Access sign-in.
- `node tools/zone-baseline.mjs` plans nothing more for the zone.

`workers.dev` hosts and preview addresses, on the zone's account:

| Worker | `workers.dev` | Previews | Why |
| --- | --- | --- | --- |
| `cms`, `sshield`, `nour-forwarder`, `mta-sts` | off | off | nothing depends on them |
| `wasl`, `id` | on | off | installed apps and Connect clients call the old hosts (`SAQR.formerOrigins`); Wasl's admin refuses the old host (Wasl#275) |
| `community` | on | off | redirects to the zone (`PREVIOUS_COMMUNITY_ORIGIN`) |
| `nour` | on | off | a 301 to `search.nourengine.workers.dev` |
| `sadim-shield`, `sadim-shield-crawler` | on | on | `server.json`: installed Sadim builds read these hosts; nothing on them sits behind the zone |
| `saqrtech`, `sadimbrowser`, `icons` | on | on | static public sites with no secrets or admin; old links use the hosts, and Workers Builds uploads branch previews for `saqrtech`. Turning previews off gains little here |

Each repository's `wrangler.toml` sets `workers_dev` and `preview_urls`, so a change made in the dashboard is undone on
the next deploy; a lasting change is a pull request there.

The other accounts:

- SShield's account (`sshield` subdomain): Workers `community` (Community's backend; its `workers.dev` host only
  answers the front's secret and redirects everyone else), `sadim-shield-crawler` and `secure`. No logpush or tail
  consumers, secrets only where the code needs them. The one member has no two-factor sign-in.
- Nour's account (`nourengine`): no connected tool reaches it; owner steps below.

The DMARC move, planned for **2026-12-29**: by then two weeks of aggregate reports (once DMARC Management is on) should
show nothing legitimate sending as `@saqrcorp.tech`; nothing does today, since Saqr ID and the waitlists send from
Gmail. The record becomes `v=DMARC1; p=quarantine; adkim=r; aspf=r; sp=reject; fo=1`, plus the `rua` DMARC Management
adds. Command: `CLOUDFLARE_API_TOKEN=... node tools/zone-baseline.mjs --dmarc-policy quarantine`, read the one-line
plan, then the same with `--apply`, and set `email.dmarc.p` to `quarantine` in `baseline.json` in the same week so the
next run keeps it. `reject` follows after another clean month.

## Owner steps

1. Turn on DMARC Management (Email, DMARC Management) so the aggregate reports arrive before 2026-12-29.
2. On 2026-12-29, move DMARC to `quarantine` (command above) if the reports show nothing legitimate failing.
3. Turn on two-factor sign-in for the SShield account's one member (Cloudflare dashboard, My Profile,
   Authentication).
4. Nour's account (`nourengine`): its sites are on `workers.dev` only, so none of the zone's protection reaches them;
   `nour.saqrcorp.tech` is a forwarder on the zone's account, so that host is covered. Check two-factor sign-in for its
   members. Its `wrangler.toml` files already set `preview_urls = false`, and `workers_dev = false` for ingest.
5. Merge SaqrCorp/Wasl#275 so Wasl's admin answers only behind Access.
6. A Community moderator other than the people on the CMS policy needs adding to "Community moderation" in Zero Trust,
   Access, Applications.
7. Optionally set `SHIELD_CRAWLER_TOKEN` as a repository secret so the watcher reads the crawler's verdicts.
8. Later: MTA-STS from `testing` to `enforce` once TLS reports are clean, and HSTS preload once every subdomain is
   HTTPS for good.
