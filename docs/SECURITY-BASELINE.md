# Securing Saqr Tech's websites, mail and dashboards

SShield's baseline for Saqr Tech's own services, on Cloudflare's free plans only. What is wanted is in
`baseline.json`; three parts carry it out:

| Part | What it does | Runs |
| --- | --- | --- |
| `edge/` | Headers, request guard, rate limit and a dangerous-link check for any Worker (`edge/README.md`) | inside each Worker that imports it |
| `tools/zone-baseline.mjs` | Brings the `saqrcorp.tech` zone to the baseline: TLS, HSTS, DNSSEC, CAA, WAF, Email Routing, DMARC, SPF, MTA-STS | by the owner, with a Cloudflare token; prints a plan unless `--apply` |
| `tools/site-audit.mjs` | Checks every site, the mail domain and look-alike certificates each day; one issue per serious finding | `.github/workflows/site-audit.yml`, daily |

Facts below were read on Cloudflare's documentation on 2026-12-15 unless a line says otherwise. Where the
documentation did not settle a point, the line says "not verified".

## What applies where

Today every site is a `*.workers.dev` host. Cloudflare's zone settings, WAF rules, DNSSEC, Email Routing and Access
apply only to hosts in a zone the account owns, so on `workers.dev` only the Worker's own code protects it: the
headers each site sends (each site's `_headers` file or Worker, and `edge/`), and the watcher. Everything in `tools/zone-baseline.mjs` takes effect for `saqrcorp.tech` hosts once the
zone is active and a site is served there. The `workers.dev` hosts keep answering after the move (installed Sadim
builds and Wasl's API use them), so the headers stay the main defence on both.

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
`http_request_firewall_managed` phase (developers.cloudflare.com/waf/managed-rules/). Cloudflare deploys it by default
on Free; the tool adds an explicit rule only when the phase has none.

**TLS settings**: Always Use HTTPS, Automatic HTTPS Rewrites, minimum TLS 1.2, TLS 1.3 on, and HSTS at the zone
(`security_header`). Whether the zone's HSTS setting is added to responses a Worker makes is not verified, which is why
every Worker sends its own.

**CAA**: `issue` for `letsencrypt.org`, `pki.goog; cansignhttpexchanges=yes`, `ssl.com` and `sectigo.com` (Sectigo
for Cloudflare's backup certificates). Once any CAA record exists Cloudflare adds the ones its own certificates need
(developers.cloudflare.com/ssl/edge-certificates/caa-records/). An `iodef` address is not added: not verified that
any of these authorities sends to it.

**DNSSEC**: Cloudflare signs the zone; the DS record has to be added at the registrar by the owner.

**Bot Fight Mode**: off. It cannot be skipped by any rule on Free, and it may challenge API and app traffic: Wasl's
desktop app, Sadim calling Nour's API, the server-to-server code trade, and this watcher. `--with-bot-fight-mode`
turns it on if the owner decides to.

## Email

Nothing sends mail as `@saqrcorp.tech`: Saqr ID and the waitlists send from Gmail. The domain only receives, so the
baseline makes forging it useless and keeps what arrives in one inbox.

- **Email Routing** (free, up to 200 rules and 200 destinations): `hello@`, `security@` and `tls-reports@` forward to
  `server.json`'s contact once Cloudflare shows that address confirmed; every other address is dropped (the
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
- **TLS-RPT**: `_smtp._tls` with `rua=mailto:tls-reports@saqrcorp.tech`, routed to the contact.

What this does not do: it does not filter what reaches the Gmail inbox (Gmail's own filtering does), it does not sign
mail Saqr Tech sends (that is Gmail's DKIM for `gmail.com`), and DMARC protects the domain's name, not a look-alike
domain, which the watcher looks for instead.

## Dashboards

The dashboards are Wasl's `/admin`, Community's `/mod` and Saqr Tech's site editor. Each already checks who is
signing in on the server: Wasl by verified admin email and a step-up, Community by `STAFF_WASL_IDS`, the editor by
GitHub sign-in with write access to the repository.

**Cloudflare Access** (Zero Trust Free: up to 50 users, one-time PIN sign-in, 24 hour sessions) can add a second gate
on `saqrcorp.tech` paths. Cloudflare asks for a payment method even on the free plan
(developers.cloudflare.com/cloudflare-one/setup/), so it is behind `--with-access`, which first checks that a Zero
Trust organisation exists. It cannot cover the `workers.dev` hosts without locking out the whole public app, and those
keep answering, so it helps only with a check in the app that refuses admin requests on other hosts or without
Access's `Cf-Access-Jwt-Assertion`. The alternative with no payment method: the server-side checks above, hardened
(the Wasl admin pull request: no step-up from single sign-on, no cross-origin admin calls, no admin from bearer
sessions), and the watcher checking that the dashboards' pages keep their headers.

## The watcher

`tools/site-audit.mjs`, daily from `.github/workflows/site-audit.yml`. No model and no Cloudflare token; it reads
what any visitor can.

| Check | How | Serious when |
| --- | --- | --- |
| Pages answer | GET each path in `baseline.json`, following redirects on the same host | HTTP 400 or more |
| Headers | the table above | HSTS, CSP or framing missing |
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

- **Bot Fight Mode**: on or off (off by default; reasons above).
- **Zero Trust**: add a payment method for Access, or keep the server-side checks only.
- **HSTS preload** for `saqrcorp.tech`: every subdomain must serve HTTPS for good, and leaving the list takes months.
- **DMARC**: when to move from `none` to `quarantine` and `reject`.
- **MTA-STS**: when to move from `testing` to `enforce`.

## Owner steps

1. Wait for the zone to be active (its name servers already answer as `dara` and `maciej.ns.cloudflare.com`).
2. Make a token with Zone Settings, DNS, Zone WAF, DNSSEC and Email Routing edit on `saqrcorp.tech` and Email Routing
   Addresses on the account, then run `node tools/zone-baseline.mjs`, read the plan, and run it again with `--apply`.
3. Confirm the address in Cloudflare's message to the contact, then run the tool once more to add the routing rules.
4. Add the DS record Cloudflare shows at the registrar.
5. Turn on DMARC Management in the dashboard.
6. Deploy the MTA-STS Worker: `npx wrangler@4.173.1 deploy -c mail/mta-sts/wrangler.toml`.
7. Optionally set `SHIELD_CRAWLER_TOKEN` as a repository secret so the watcher reads the crawler's verdicts.
