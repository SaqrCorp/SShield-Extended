---
name: waitlist
description: The SShield page's waitlist for the planned Business and Enterprise terms; what it may say, keep and send.
---

# The waitlist for the paid terms

Owner decision, 2026-12-13: each Saqr Tech product collects a waitlist for its planned paid features, at no cost on
Cloudflare's free plan. Wasl's Plus waitlist is the model. Here: `site/worker/waitlist.mjs`, `/waitlist/`, `/ar/waitlist/`.

- Nothing is on sale and no price is shown while `COMMERCIAL.md` marks prices `[CONFIRM]`. Each feature says "Not on
  sale yet"; its words follow `COMMERCIAL.md`'s tiers.
- Kept: email (trimmed, lowercased), optional company, tier, features, the page's language, the date. Never the
  network address, user agent or anything else; the hourly limit counts under a keyed hash whose key goes within two
  hours.
- Joining again changes nothing and answers the same, so the page never tells whether an address is on the list.
- The promise: Saqr Tech writes once, by hand, when a chosen feature opens; nothing else, nothing automatic; leave by
  writing to saqrcorp@gmail.com; rows go 12 months after the feature opens. Change the promise only with the owner.
- The read route answers 404 without `WAITLIST_READ_TOKEN`, and 404 for everyone while it is unset.
