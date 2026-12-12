# Roadmap

Plans, not results. Each item names what it needs and how we will know it works. Sources for the choices are in
`research/2026-12-12-site-and-account-protection.md`.

## Now: the lists

1. **Publishing moves here.** The key, the first bundle and the crawler already run from SadimBrowser's workflows
   (live since 2026-12-12). The owner copies the same key and the Cloudflare, Turnstile and crawler secrets into this
   repository's `shield` environment and turns publishing on here, then off there (`AGENTS.md` section 7). Done when
   `tools/check-live.mjs` passes on a bundle this repository signed.
2. **Sadim reads from here.** SadimBrowser copies this repository at a pinned commit (`scripts/sync-sshield.mjs`,
   SadimBrowser pull request #34) and checks that its preferences match `server.json`. Then SadimBrowser's publishing
   workflows are removed.
3. **adblock 0.13.** Move the engine from adblock 0.12.1 to 0.13.2 and rerun the canaries and the benchmark.
4. **More dangerous-site sources** whose licence allows a business to ship them: PhishTank and the CC0 abuse.ch sets
   (Feodo Tracker, SSLBL) fetched from mirrors that are not on a refused host `[CONFIRM]`; HaGeZi's lists (GPL-3.0, the
   licence ships with them). Not OpenPhish Community, free URLhaus, ThreatFox or MalwareBazaar, or Disconnect.

## Next: protecting sites and APIs

An edge module for Cloudflare Workers and Hono (`edge/`), free-plan only, used first by Wasl, Nour and the website:

- **Rate limits** with the Workers rate-limit binding (10 or 60 second windows, approximate per location), and
  Durable Object counters where a limit must be exact (sign-in, sign-up, codes).
- **Proof of work** for forms and APIs a script would hammer, ALTCHA-style (MIT), with Turnstile as an option.
- **Signals** from `request.cf` (TLS version and cipher, ASN, country, bot score where the plan has it); JA3 and JA4
  need Enterprise and are not used.
- **Honeypots and trap paths**: a field no person fills, addresses only a crawler follows; a hit blocks the address
  for a while.
- **AI crawler rules**: known AI crawlers by user agent and verified address ranges, allowed, slowed or blocked per
  site.
- **SShield's lists at the edge**: refuse links to dangerous sites in what users submit.

Done when Wasl's gateway runs it in front of `/api/chat` and `/api/auth/*` with its tests, and its cost stays inside
the Workers free limits.

**A custom domain zone.** workers.dev hosts get no zone WAF, Bot Fight Mode or rate-limit rules. Moving Wasl, Nour and
the website under one zone on Cloudflare's free plan adds them `[CONFIRM]` with the owner (a domain costs money).

## Next: protecting accounts

An account module (`accounts/`), runtime-neutral (WebCrypto only):

- **Breached passwords** through Pwned Passwords' range API with `Add-Padding: true`; only five hex characters of the
  hash leave the server.
- **NIST SP 800-63B-4 and ASVS 5.0 rules**: at least 15 characters for a password used alone, 8 with a second factor,
  no composition rules, at most 100 failed attempts per account before a lock (ASVS 6.2.4, 6.2.12, 6.3.1).
- **Passkeys** with `@simplewebauthn/server` (MIT).
- **Takeover signals**: a new country or network with a new device, many accounts from one address, a password reset
  followed by a second-factor change. Each is a score the product decides on, never a silent block.
- **Device-bound sessions** (DBSC) where the browser supports it, as an extra.

Done when Wasl uses it in place of its own checks with no behaviour lost (`server/src/auth/` tests pass).

## Later: the hosted service

The "Secured by SShield" badge and contracts (`TRADEMARK.md`, `COMMERCIAL.md`) start only after the lists are live
and the legal review is done. The model follows CrowdSec's: open engine, hosted lists and service on top.
