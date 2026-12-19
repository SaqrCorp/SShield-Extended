# Roadmap

Plans, not results. Each item names what it needs and how we will know it works.

## Now: the lists

1. **Publishing moves here.** The signed lists are published today by a copy of these workflows in the Sadim
   browser's repository. The steps that move publishing to this repository are in `docs/SHIELD.md` section 11. Done
   when `tools/check-live.mjs` passes on a bundle this repository signed.
2. **Sadim reads from here.** The browser pins a commit of this repository and checks that its preferences match
   `server.json`; then the browser repository stops publishing.
3. **adblock 0.13.** Move the engine from adblock 0.12.1 to 0.13 (0.13.7 on 2026-12-10: `$to`, `$method`, generic
   hiding rules no longer dropped) when Firefox ESR vendors it: the browser links the copy Firefox ships, and 0.13
   changes the compiled format and the API (`docs/SHIELD.md` section 4). Then `urlskip.rs` can read the 17 `to=`
   matchers it skips today. Rerun the canaries and the benchmark.
4. **Gaps against other blockers**, ranked in `docs/research/2026-12-15-sshield-vs-ublock-origin-brave.md`:
   scriptlets before a page's first script, CNAME uncloaking, `$removeparam` kept on unsubscribe pages, and a
   logger. Hiding an element by hand is in Sadim since 2026-12-15 ("Hide this element").
5. **More dangerous-site sources** whose licence allows a business to ship them: PhishTank and the CC0 abuse.ch sets
   (Feodo Tracker, SSLBL) fetched from mirrors that are not on a refused host; HaGeZi's lists (GPL-3.0, the licence
   ships with them). Not OpenPhish Community, free URLhaus, ThreatFox or MalwareBazaar, or Disconnect.
6. **Hardening, the next steps**, each with its cost in `docs/research/2026-12-18-sshield-hardening.md` section 8.
   In Sadim: a serial floor and a shorter accepted life for bundles, a scam check on full screen with a lock, and
   the Arabic address rules of RFC 5892 and RFC 5564. Here: the signing key in its own environment (the owner's
   call), lockfiles for Wrangler and the actions, a Cloudflare token with an end date, and a wallet that is not one
   for the crawler. Done when each is built or refused with its reason.

## Now: Saqr Tech's own sites, mail and dashboards

Built (`docs/SECURITY-BASELINE.md`): the first `edge/` module (headers, request guard, rate limit binding,
dangerous-link check), the zone baseline tool for `saqrcorp.tech` (TLS, HSTS, DNSSEC, CAA, the Free Managed Ruleset,
one rate limiting rule, Email Routing, DMARC, null SPF, MTA-STS, TLS-RPT), the MTA-STS Worker, and the daily watcher.
Next: apply the zone baseline once the zone is active, move DMARC from `none` to `reject` and MTA-STS to `enforce` as
reports allow, and use `edge/` in the first production Worker. Done when the watcher's report has no high or medium
finding for a week.

## Next: protecting sites and APIs

An edge module for Cloudflare Workers and Hono (`edge/`), free-plan only. Built so far: headers, the request guard, the
rate limit binding and the dangerous-link check (`edge/README.md`). Still to come:

- **Exact limits**: Durable Object counters where a limit must be exact (sign-in, sign-up, codes); the binding's
  counts are approximate per location.
- **Proof of work** for forms and APIs a script would hammer, ALTCHA-style (MIT), with Turnstile as an option.
- **Signals** from `request.cf` (TLS version and cipher, ASN, country, bot score where the plan has it); JA3 and JA4
  need Enterprise and are not used.
- **Honeypots and trap paths**: a field no person fills, addresses only a crawler follows; a hit blocks the address
  for a while.
- **AI crawler rules**: known AI crawlers by user agent and verified address ranges, allowed, slowed or blocked per
  site.

Done when a production gateway runs it in front of its chat and sign-in routes with its tests, and its cost stays
inside the Workers free limits.

## Next: protecting accounts

An account module (`accounts/`), runtime-neutral (WebCrypto only). The first version is built (`docs/ACCOUNTS.md`):
breached passwords, the password rules, the attempt limits and the takeover signals. How
Google, Apple and Microsoft do each step, and the ranked list for Saqr ID, are in
`docs/research/2026-12-14-big-tech-account-protection.md`.

- **Breached passwords** through Pwned Passwords' range API with `Add-Padding: true`; only five hex characters of the
  hash leave the server.
- **NIST SP 800-63B-4 and ASVS 5.0 rules**: at least 15 characters for a password used alone, 8 with a second factor,
  no composition rules, at most 100 consecutive failures per account before an emailed unlock, with known devices
  counted on their own so a stranger never locks the owner out (ASVS 6.2.4, 6.2.12, 6.3.1).
- **Passkeys** on WebCrypto alone, no dependency: CBOR, COSE keys (ES256, EdDSA, RS256) and the ceremony checks, user
  verification required, attestation "none".
- **Takeover signals**: a new country or network with a new device, many accounts from one address, a password reset
  followed by a second-factor change. Each is a score the product decides on, never a silent block.
- **Device-bound sessions** (DBSC) where the browser supports it, as an extra.

Built first in Saqr ID (SaqrCorp/Wasl#241, `docs/research/2026-12-15-account-protection.md` there), as SShield
account protection:

| Shipped in Saqr ID | What it does |
| --- | --- |
| Passkeys | Sign in with a passkey alone or at the two-step step; the WebAuthn checks are WebCrypto only, tested with a virtual authenticator |
| Sign-in step-up | A right password from a new device with a risk signal (SShield's medium score, Tor, a hosting network, another country within 2 hours) on an account without two-step needs an emailed code |
| Recovery undo | Securing the account removes two-step and passkeys added from a new-device session in the last 7 days |
| Security checkup and events | The account's summary and its recent security events (kind, time, client; 90 days, at most 50) |

Next for this module:

- **Upstream** the WebAuthn checks and the step-up signals from Saqr ID into `accounts/`, with their tests, so other
  products take them from here.
- **Advanced protection**: an opt-in mode with passkeys only and slower recovery, as Google's Advanced Protection.
- **Cooling-off delays** before a new factor or a recovery change takes full effect.
- **DBSC** once browsers beyond Chrome on Windows ship it.
- **CAEP and RISC** events to tell connected products when an account is secured or a session ends.

## Later: the hosted service

The "Secured by SShield" badge and contracts (`TRADEMARK.md`, `COMMERCIAL.md`) start only after publishing runs from
this repository and the legal review is done.
