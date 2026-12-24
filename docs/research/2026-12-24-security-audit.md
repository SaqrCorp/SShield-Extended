# Security audit, 2026-12-24

An audit of this repository by an outside reader: what an attacker could do
with it as it stands, what was changed, and what is left open. It covers the
code that runs in a browser, on a Worker, on the crawler's machine and on the
publish job, not Saqr Tech's live zone or the Sadim browser's own patches.

How it was done: the documents first (`README.md`, `AGENTS.md`,
`docs/SHIELD.md`, `docs/ACCOUNTS.md`, `docs/DETECTION.md`,
`docs/SECURITY-BASELINE.md`, `docs/ROADMAP.md`), then the code each one
describes, then the Node suite as CI runs it. Every finding below says how it
was found and whether it was reproduced. Nothing was fuzzed, the Rust engine
was not rebuilt, and nothing was deployed.

Baseline when the audit started: `node --test test/*.test.mjs` passed 260 of
260 tests on `f1bde20`. After the changes in this audit: 280 of 280.

## Findings

| # | Where | What | Severity | Status |
| --- | --- | --- | --- | --- |
| 1 | `tools/fetch.mjs` | A list address could redirect the fetcher to a host the licence rules refuse, and the tool followed it | High for a licence and supply-chain promise, medium for an attacker | Fixed |
| 2 | `tools/fetch.mjs` | The answer was read with no bound on what it decodes to, so a compressed answer could exhaust the publish job | Medium | Fixed |
| 3 | `edge/guard.mjs` | `isSecretPath` decoded once and resolved no dot segments, so `/%252eenv` and `/a/../.env` passed it | Medium | Fixed |
| 4 | `crawler/src/guard.mjs` | `isPrivateAddress` did not know the documentation ranges, the 6to4 relay prefix, or 2001:20::/28 and 2001:2::/48 | Low to medium | Fixed |
| 5 | `docs/SHIELD.md`, `lib/rules.mjs` | One signing key, no revocation, and a bundle's `resources` field is accepted but ignored | Medium (design) | Open, with the cost stated |
| 6 | `accounts/breach.mjs` | A breach check that cannot answer lets the password through | Low (a stated trade-off) | Accepted |
| 7 | `crawler-worker/src/report.mjs` | The Turnstile secret is also the key that salts the report limits, so rotating it resets every limit | Low | Accepted, documented here |
| 8 | `crawler-worker`, `edge/` | Limits are approximate per Cloudflare location, not exact | Low | Open, planned (`docs/ROADMAP.md`) |
| 9 | `crawler/src/browser.mjs` | The name is resolved, then the browser connects: the answer can change in between | Low | Accepted, with the reason |
| 10 | `edge/guard.mjs` | `isSecretPath` is a mitigation in front of a server, not a replacement for one that serves dot files | Low | Accepted, stated |

### 1. A redirect walked around the refused-host rule, and `fetch` followed it

`tools/fetch.mjs` refuses any list whose address is on abuse.ch, openphish.com
or Google's Safe Browsing host, because those terms do not allow a product to
ship the data (`docs/SHIELD.md` sections 4.2 and 4.3). The check read
`sources.json`'s address only. Node's `fetch` follows redirects by default, so
a list host that answered `302 Location: https://urlhaus.abuse.ch/...` would
have its bytes downloaded, cleaned and signed into every client's bundle. The
same applied to a shard manifest naming an absolute address, and to a redirect
down to `http`.

Reproduced in a test before the fix: the fetcher made a second request to the
refused host and returned its body. Fixed by following redirects in the tool
(`redirect: "manual"`, at most five hops), checking every hop against the same
two rules (https, and not a refused host), and refusing a redirect with no
address. `MAX_REDIRECTS` and `readCapped` are exported so the tests hold the
tool to them.

### 2. A list's body was read without a bound on what it decodes to

`get()` returned `await response.text()` and the size was checked afterwards,
against the decoded text. A host could answer with a small gzip or brotli body
that decodes to gigabytes, and the publish job would hold it in memory before
the limit was ever consulted. A broken upstream could do the same without
meaning to (Phishing.Database's full link file was 65.8 MB on 2026-12-11 and
the dangerous-source limit is 128 MiB).

Fixed with `readCapped`: the body is counted as it arrives, and the stream is
cancelled the moment it passes the source's cap. A response with no stream (a
test stub, an older runtime) is measured after reading, so the rule holds
everywhere.

### 3. `isSecretPath` read a path the way one decoder would, not the way a server does

The edge module answers 404 to dot files, backup copies and named secrets
files (`/.git/config`, `/.env`, `wp-config.php`) so a scanner learns nothing.
It decoded the path once. A request for `/%252eenv` arrives as `/%252eenv`,
decodes once to `/%2eenv`, and the segment is `%2eenv`, which is not a dot
file. A server behind the edge that decodes again sees `/.env`. `/a/../.env`
and `/assets/..%2f.env` passed for the same reason. This is defence in depth:
whether it is exploitable depends on the origin, which is exactly why the edge
should not depend on the origin's decoding.

Fixed with `normalizePath`, exported and tested: the path is decoded until it
stops changing (at most three passes), backslashes become slashes, dot segments
are resolved, repeated slashes are made one, and a control character refuses
the path. A `%` that is not an escape (`/50%25-discount` becomes
`/50%-discount`) is kept as text, so the fix cannot hide an ordinary page.

### 4. `isPrivateAddress` had holes at the edges of the public space

The crawler refuses any name that answers with an address that is not public
(`docs/DETECTION.md` section 8). The check knew loopback, RFC 1918, CGNAT,
link-local, multicast, unique-local and the NAT64, 6to4 and Teredo prefixes,
but not `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, the 6to4 relay
anycast `192.88.99.0/24`, `2001:2::/48` (benchmarking), `2001:20::/28`
(ORCHIDv2) or `3fff::/20` (documentation). None of these reaches anything
useful, but a name answering with one proves the resolver is being steered, and
the rule is "the answer, never the name". Fixed, with a test that walks 29
addresses in both directions.

### 5. One signing key, no revocation, and a field that is accepted and ignored

The client trusts any bundle signed by a key in `PINNED_KEYS`
(`lib/rules.mjs`). There is no key id in the envelope, no revocation list, and
no way to say "bundles below serial N are refused" other than the client's own
installed serial. A stolen signing key therefore buys an attacker every client
that has not yet moved past the serial they sign, and the remedy is a browser
release that drops the key. `docs/SHIELD.md` section 11 describes rotation, and
`docs/ROADMAP.md` lists a serial floor and a shorter accepted life.

The bundle's `resources` field (the stand-ins and scriptlets that run in pages)
is validated for shape and size, then ignored by every client
(`lib/rules.mjs`, `parseManifest`). That is deliberate and commented: the live
bundle still carries it. It is recorded here because a reader of the manifest
would otherwise believe the update key signs the scriptlets, and it does.

Cost of closing these: a key id and a `minSerial` in the envelope, both
accepted only from format 2, and a browser change to read them. That is a
release, not a patch, which is why it is not in this audit's changes.

### 6. The breach check fails open

`accounts/breach.mjs` answers `unchecked` and lets the password through when
Pwned Passwords is slow, down or odd. The module says so. The alternative (fail
closed) turns a third party's outage into a sign-up outage. What is missing is
a way for a product to choose: a profile setting `blockBreachedPasswords` says
what to do with a hit, not what to do with no answer. A product that wants the
stricter rule can treat `unchecked` as a refusal; that is a caller's decision
and is left to the caller.

### 7. One secret, two jobs

`crawler-worker/src/report.mjs` uses `TURNSTILE_SECRET_KEY` both to verify
Turnstile and, through `limitKey`, as the HMAC key over the reporting
address and the day. It is not a weakness in itself (the key never leaves the
Worker), but rotating Turnstile's secret silently resets every daily report
limit, and the two duties have different lifetimes. Recorded, not changed: a
second secret is a deployment decision for the owner, and the Worker refuses
reports when the secret is missing, which is the safe direction.

### 8. Approximate, not exact, limits

`edge/guard.mjs` uses the Workers rate limiting binding: per Cloudflare
location, approximate, a period of 10 or 60 seconds. It slows a script
hammering one route and is not a quota. Sign-in, sign-up and code entry need
exact counts, which is `docs/ROADMAP.md`'s Durable Object work; the services
profile now carries `exactLimits` so a product can say it needs them.

### 9. Resolve, then connect

The crawler resolves a name and refuses a private answer
(`crawler-worker/src/network.mjs`, `crawler/src/browser.mjs`). Between the
answer and the connection the name can answer differently (DNS rebinding).
Closing it needs the connection to be pinned to the address that was checked,
which the browser API used here does not expose. The reason it is accepted: the
crawler's browser runs in a locked-down environment with no route to the
runner's own network, so a rebound name reaches nothing that matters. A reader
should verify that the environment really is isolated before relying on it.

### 10. What the edge can and cannot promise

`isSecretPath` and the rest of `guard()` are a filter in front of a server. They
make a scanner's life harder and a mistake quieter. They do not make a server
that serves `/.env` safe, and a static host that answers dot files directly to
an address the Worker does not front is untouched by any of it. `edge/README.md`
should keep saying so, and does.

## What was reviewed and found sound

Each of these was read line by line, and where a test exists it was run.

- **Bundle verification** (`lib/rules.mjs`): Ed25519 over the payload's bytes,
  the manifest size capped before parsing, every list file checked against the
  manifest's SHA-256, ids and paths constrained by regular expressions,
  `..` refused in a path, category and licence fields required, canaries
  bounded, serial monotonic on the client (`isNewer`), a bundle that lives
  longer than 45 days refused, and time compared with five minutes of skew.
  `verifyEnvelope` returns null rather than throwing on anything malformed.
- **Emergency rules**: a second, smaller signed file, its own lifetime (14
  days), every entry required to name a rule or dangerous site that the file
  actually carries, so the update log cannot describe something else.
- **Hiding** (`hidingSheet`): a selector group is dropped if it holds `{`, `}`
  or `</`, so a selector cannot close the style sheet or the element it is in.
- **Dangerous lists** (`lib/danger.mjs`, `engine/src/danger.rs`): one shape in
  two languages, with shared vectors in `test/vectors/url-expressions.json`.
  Host lines are restricted to a hostname alphabet, link lines to 16 hex
  characters.
- **The report form** (`crawler-worker/src/report.mjs`): host only, never a
  path or a query; Turnstile verified with the hostname and the action;
  a salted, day-scoped HMAC of the address instead of the address; a per-address
  and a daily cap; the host's DNS answer checked before anything is queued; the
  queue entry only ever a `https://host/` the crawler built itself.
- **The waitlist** (`site/worker/waitlist.mjs`): Ed25519 over Wasl's requests
  with the signed time bounded and a signature remembered so it cannot be
  replayed, one-click unsubscribe that deletes nothing on a GET, a honeypot
  answered like a join, tokens of 32 random bytes, and a row kept for a year at
  most.
- **Headers** (`edge/headers.mjs`): a CSP that starts at `default-src 'none'`
  and throws on a malformed directive or source, HSTS at a year, permissions
  policy closed, `frame-ancestors 'none'`.
- **Secrets** (`tools/sign.mjs`, `.github/workflows/`): the private key is read
  from the environment as `env:NAME`; the key is never written to disk; error
  messages describe the key's shape without repeating it; and no private key,
  token or password is committed (`git grep` over the tree finds only the
  prose that explains where the key lives).
- **No dynamic code**: no `eval`, no `new Function`, no `innerHTML`, no
  `document.cookie` in the runtime modules; every child process is
  `execFileSync` with an argument array, never a shell string.
- **Workflows**: `permissions: {}` at the top with grants per job, actions
  pinned by commit, `npm ci --ignore-scripts`, no `${{ }}` inside a `run:`
  script (values come through `env:`), and no token kept in a checkout
  (`test/workflows.test.mjs`).

## What an attacker would try next

In the order I would try them, with the reason each is hard here.

1. **The signing key.** Everything else is downstream of it. It lives in one
   environment on one account. The cheapest real improvement is a second key
   the client also trusts, so a rotation is possible without a release, and a
   `minSerial` the client enforces.
2. **The list server's account.** A compromised Worker account can serve any
   bytes, but not a valid signature, so the client keeps its old lists until
   they expire (45 days). That is the intended failure, and the expiry is the
   clock an attacker races.
3. **The crawler.** It opens hostile pages on purpose. The interesting targets
   are the environment around the browser (a shared runner, a cloud metadata
   address) and the database the reports land in. Both are addressed above;
   the environment's isolation is the assumption to check first.
4. **The report form.** Unauthenticated input that reaches a database and a
   queue. It holds: host only, a person check, two caps, a hashed address, and
   a queue entry the Worker builds. The next step is cost: a script that solves
   Turnstile cheaply spends the day's cap and denies reports to everyone. The
   daily cap is the right shape (a fixed loss), and a proof of work would make
   each report costlier (`docs/ROADMAP.md`).
5. **The browser's own settings surface.** `sadim.shield.*` preferences are
   read by browser code that is not in this repository. A profile file that a
   product applies is data (this audit's `profiles/`), and a product should
   refuse a profile whose digest it does not expect, which is what the digest is
   for.

## What this audit did not cover

- Saqr Tech's live Cloudflare zone, DNS and mail records
  (`docs/SECURITY-BASELINE.md` describes them; `tools/site-audit.mjs` watches
  them).
- The Sadim browser's patches, its C++ service and its actor code, which live
  in the browser's repository.
- The Rust engine's memory safety beyond reading it: `cargo test --locked` was
  not run here, and no fuzzing was done. The crate it wraps is Brave's, vendored
  by Firefox ESR.
- Denial of service against the live hosts, and anything that would send
  traffic to a third party.
