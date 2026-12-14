# Roadmap

Plans, not results. Each item names what it needs and how we will know it works.

## Now: the lists

1. **Publishing moves here.** The signed lists are published today by a copy of these workflows in the Sadim
   browser's repository. The steps that move publishing to this repository are in `docs/SHIELD.md` section 11. Done
   when `tools/check-live.mjs` passes on a bundle this repository signed.
2. **Sadim reads from here.** The browser pins a commit of this repository and checks that its preferences match
   `server.json`; then the browser repository stops publishing.
3. **adblock 0.13.** Move the engine from adblock 0.12.1 to 0.13.2 and rerun the canaries and the benchmark.
4. **More dangerous-site sources** whose licence allows a business to ship them: PhishTank and the CC0 abuse.ch sets
   (Feodo Tracker, SSLBL) fetched from mirrors that are not on a refused host; HaGeZi's lists (GPL-3.0, the licence
   ships with them). Not OpenPhish Community, free URLhaus, ThreatFox or MalwareBazaar, or Disconnect.

## Next: protecting sites and APIs

An edge module for Cloudflare Workers and Hono (`edge/`), free-plan only:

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

Done when a production gateway runs it in front of its chat and sign-in routes with its tests, and its cost stays
inside the Workers free limits.

## Next: protecting accounts

An account module (`accounts/`), runtime-neutral (WebCrypto only). The first version is built (`docs/ACCOUNTS.md`):
breached passwords, the password rules, the attempt limits and the takeover signals. Passkeys and DBSC are next. How
Google, Apple and Microsoft do each step, and the ranked list for Saqr ID, are in
`docs/research/2026-12-14-big-tech-account-protection.md`.

- **Breached passwords** through Pwned Passwords' range API with `Add-Padding: true`; only five hex characters of the
  hash leave the server.
- **NIST SP 800-63B-4 and ASVS 5.0 rules**: at least 15 characters for a password used alone, 8 with a second factor,
  no composition rules, at most 100 consecutive failures per account before an emailed unlock, with known devices
  counted on their own so a stranger never locks the owner out (ASVS 6.2.4, 6.2.12, 6.3.1).
- **Passkeys** with `@simplewebauthn/server` (MIT).
- **Takeover signals**: a new country or network with a new device, many accounts from one address, a password reset
  followed by a second-factor change. Each is a score the product decides on, never a silent block.
- **Device-bound sessions** (DBSC) where the browser supports it, as an extra.

## Later: the hosted service

The "Secured by SShield" badge and contracts (`TRADEMARK.md`, `COMMERCIAL.md`) start only after publishing runs from
this repository and the legal review is done.
