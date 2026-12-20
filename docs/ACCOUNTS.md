# Account protection

`accounts/` is SShield's protection for sign-in: password rules, breached passwords, failed-attempt limits and takeover
signals. Plain ES modules with WebCrypto and `fetch` only, no packages, so the folder runs unchanged on Cloudflare
Workers, Node and Deno and a product can copy it as is. Types for TypeScript are `accounts/index.d.mts`. Saqr ID, the
shared Saqr Tech account (SaqrCorp/Wasl), is the first product that uses it.

```js
import { checkPasswordRules, checkBreached, assessSignIn } from "./accounts/index.mjs";
```

The module decides nothing on its own beyond the password rules: limits return a wait, signals return a score, and
the product chooses the answer.

## 1. Password rules (`password.mjs`)

From NIST SP 800-63B-4 section 3.1.1.2 and OWASP ASVS 5.0 chapter 6.2:

| Rule | Value |
| --- | --- |
| Shortest password used alone | 15 characters (`PASSWORD_RULES.minAlone`) |
| Shortest with a second factor | 8 characters (`minWithSecondFactor`) |
| Longest | 128 by default (NIST: at least 64); a product may set its own, never below 64 |
| Counting | one Unicode code point is one character; spaces, emoji and every script allowed |
| Composition | none: no required digits, symbols or cases, no forced changes |
| Refused | one character or a group of up to four repeated, a straight run (`abcdef...`, `9876...`, digits wrap), a password that is mostly the product's own words (`context`: its name, the email, the user's name), and breached passwords (section 2) |

`checkPasswordRules(password, { secondFactor, min, max, context })` returns `{ ok: true }` or `{ ok: false, reason }`
with `too_short` (and `min`), `too_long` (and `max`), `predictable` or `context`. Call it only when a password is being
chosen (sign-up, change, reset), never at sign-in, so passwords chosen under older rules keep working.

Choosing the floor: a product that cannot know whether the account has a second factor without telling a stranger
(a password reset by email, where answering differently would say the account has one) should ask for 15.

### Generated passwords (`generated.mjs`)

A password a product generated for someone, rather than one they chose, is offered only when the rules accept it:
`acceptGenerated(password, { context, secondFactor })` returns the password or `null`, and `generatedRefusal` returns
the reason. `GENERATED_FLOOR` is the shortest password the rules accept without a second factor, read from
`password.mjs` rather than written a second time.

The case it exists for is a site that caps the length: a generator that shortens to fit produces a password the
product would then tell the person to change. Such a site gets no generated password, and the product says why rather
than presenting a weaker password as generated.

## 2. Breached passwords (`breach.mjs`)

`checkBreached(password, { fetch, timeoutMs, userAgent, onUnchecked })` asks Have I Been Pwned's Pwned Passwords range
API (https://haveibeenpwned.com/API/v3#PwnedPasswords: no key, no rate limit, no licensing or attribution
requirement):

1. The SHA-1 of the password is made on the server.
2. Only its first five hex characters are sent, as `GET https://api.pwnedpasswords.com/range/<prefix>` with
   `Add-Padding: true`; the password, its full hash and its suffix never leave.
3. The API answers every suffix it holds for the prefix, padded to 800 to 1,000 lines with made-up suffixes counted 0,
   so the size of the answer does not tell the prefix either.
4. The match is made on the server: `{ status: "breached", count }` or `{ status: "clean" }`.

It fails open. On a timeout (2.5 s by default), a network error, a status other than 200, an answer over 1 MB or one
with no line in the API's shape, it returns `{ status: "unchecked", reason }` and calls `onUnchecked(reason)` (a JSON
`sshield_breach_unchecked` line on the console by default). Products let the password through and log the reason: an
outage at the API must never stop sign-up. It never throws for the API's sake.

## 3. Failed-attempt limits (`attempts.mjs`)

ASVS 5.0 6.3.1 asks for documented controls against credential stuffing and brute force; NIST SP 800-63B-4 section
3.2.2 for at most 100 consecutive failures per account. Every attempt is charged before it is judged.

| Limit | Default | Why |
| --- | --- | --- |
| Per account and address | 10 per 15 minutes | a stranger elsewhere cannot slow the owner from their own address |
| Per address | 50 per 15 minutes | one address trying a password list against many accounts |
| Per IPv6 /48 | 200 per 15 minutes | one allocation rotating its 65,536 /64s |
| Per account, from unknown devices | 20 free, then a wait doubling from 30 s to 15 min between attempts; after 100 consecutive failures, password sign-in needs an emailed unlock (no timed lock) | many addresses working on one account together |
| Per account and known device | the same, on the device's own counter | the owner's devices never feel failures from elsewhere |

Addresses are counted by `addressBucket` (IPv4 as is, IPv6 by /64, mapped IPv4 unwrapped, ports and zones removed,
anything else in one `unknown` bucket) and `network48`.

Storage stays the product's. `chargeCounters(store, counters, now)` needs a store with an atomic
`hit(key, windowMs, now)` (one SQL upsert, a Durable Object); it stops at the first counter over its limit and returns
the wait, so a refused attempt writes one row. Put address counters first (`failureCounters` does). The account limit
is `accountGate(row, now)`, which answers `{ action: "go" }`, `{ action: "wait", waitMs }` or `{ action: "unlock" }`:
an SQL product writes the same rule as one conditional upsert; `chargeAccount` runs it on any store with `get` and
`put` that serialises. `memoryStore()` is both, for one process and tests. A refused attempt is not recorded, so it
neither lengthens a wait nor helps.

**Known devices** (research recommendation 4, after Microsoft's smart lockout). `accountCounterKey(account,
knownDevice)` names the counter: the account's own for an unknown device, one per device for a device that has signed
in to this account before. The product decides what is known from its own record of full sign-ins (the random id in an
HttpOnly cookie, compared as a `signalTag`); an id the account has never signed in with is unknown, so a stranger cannot
pick their way onto the owner's counter. Failures from unknown devices never slow or stop a known one.

**The emailed unlock** (recommendation 5, after Auth0). At 100 consecutive failures the counter answers `unlock`
instead of a timed lock. The product refuses the attempt without judging the password, emails the account an unlock
(a one-use code or link, limited like any other email it sends so the owner's inbox cannot be flooded), and lets the
next attempt through when it carries a proven unlock, clearing the counter first. A quiet day does not reopen it; only
an unlock, a success or 90 days with no attempt (`holdMs`) do. An unknown email answers the same way and is sent
nothing.

What is left: a stranger who knows an email can slow its owner's password sign-in on a device the owner never used,
and after 100 failures make that sign-in need the emailed code. Known devices, open sessions and the reset are not
affected.

## 4. Takeover signals (`signals.mjs`)

Each is a score the product decides on, never a silent block.

| Signal | Points |
| --- | --- |
| New device, known country and network | 10 |
| New device with a new network (ASN) | 25 |
| New device with a new country | 40 |
| Device unknown (a client without cookies) with a new country, or a new network | 15, 10 |
| 5 or more accounts tried from the address in the product's window; 20 or more | 30; 50 |
| The password used is in a breach | 15 |
| A second-factor, recovery or email change within 7 days of a password reset | 60 |

Scores are capped at 100; 30 and up is `medium`, 60 and up `high`. `assessSignIn({ device, country, network,
addressAccounts, breached })` and `assessChange({ change, lastResetAt, now })` return `{ score, level, signals,
suggest }`.

`suggest` lists responses from a fixed vocabulary (`RESPONSES`), strongest first. A product uses those it has and
ignores the rest, and a new response can be added without the shape changing:

| Response | Meaning | Suggested at |
| --- | --- | --- |
| `second_factor` | ask for a second factor the account has | sign-in, medium and high |
| `notify` | tell the owner ("Was this you?") | sign-in and change, medium and high |
| `approve_on_known_device` | a number-matching approval on a device already signed in | sign-in, high |
| `hold_change` | a waiting period before a recovery or second-factor change takes effect | change, high |
| `revoke_sessions` | end the account's other sessions | change, high |

Remembering what was seen is the product's: `signalTag(secret, kind, value)` is an HMAC-SHA256 under its own secret,
so a stored row or log line holds a tag, not a country, network or device id; `seenState(knownTags, tag)` gives
`known`, `new` or `unknown`. A device is best told by a random id in an HttpOnly cookie set at sign-in.

## 5. Not yet

- **Passkeys** come in the next pull request. `@simplewebauthn/server` (MIT) is the plan, but it brings npm packages
  (its CBOR, ASN.1 and COSE readers) into a folder that has none, and a passkey also needs a credential table, routes
  and screens in each product, which is a change of its own.
- **Device-bound sessions** (DBSC) where the browser supports it, as an extra.
- Built-in responses: the vocabulary in section 4 is ready for number-matching approvals, "Was this you?" notices, a
  waiting period on recovery and second-factor changes, and ending sessions on risk; each product builds the ones it
  offers.

## 6. Changes a product copying the folder must read

`ACCOUNTS_VERSION` in `accounts/index.mjs` goes up with each.

| Version | Change |
| --- | --- |
| 1 | First version: password rules, Pwned Passwords with padding, attempt limits with an emailed unlock after 100 failures and counters per known device, takeover scores |
