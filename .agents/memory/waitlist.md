---
name: waitlist
description: The SShield page's waitlist for the planned Business and Enterprise terms; what it may say, keep and send, and who sends it.
---

# The waitlist for the paid terms

Owner decisions: 2026-12-13, each Saqr Tech product collects a waitlist for its planned paid features on Cloudflare's
free plan, with Wasl's Plus waitlist as the model; 2026-12-13 later, the waitlists run by themselves: the owner never
reads a list or writes to anyone by hand, there is no sending domain and nothing is paid for, the emails go from his
own saqrcorp@gmail.com, and every app's list is one dashboard in Wasl's `/admin`. Here: `site/worker/waitlist.mjs`,
`waitlist/features.json`, `/waitlist/`, `/ar/waitlist/`.

- Nothing is on sale and no price is shown while `COMMERCIAL.md` marks prices `[CONFIRM]`. Each feature says "Not on
  sale yet"; its words follow `COMMERCIAL.md`'s tiers.
- This app sends no email and holds no email secret. Wasl sends every email and shows every list, through the signed
  API under `/waitlist/api/`; never add an email provider, sending domain or read token here.
- Kept: email (trimmed, lowercased), features, the page's language, the state, a random token per row, the dates.
  Never the network address, user agent, tier or company; the hourly limit counts under a keyed hash whose key goes
  within two hours.
- The promise, on the page in both languages: "We send you one email to confirm, then one when it opens. Every email
  has a link to leave." Only confirmed rows get the open email. Leaving deletes every row of the email at once, but only
  on a POST (the leave page's one button, or a mail client's one-click); a GET only asks, so mail scanners remove no
  one. An unconfirmed row goes 7 days after its confirm email, never before that email went, so sign-ups wait for
  Wasl; every row goes 12 months after its open email. Change the promise only with the owner.
- A feature opens when the pull request that ships it sets `open: true` in `waitlist/features.json`.
- Joining again changes nothing and answers the same, so the page never tells whether an address is on the list.
- Anything under `/waitlist/api/` without Wasl's signature, made in the last 5 minutes and not seen before, is 404.
