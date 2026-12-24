# SShield at the edge

Plain modules for Cloudflare Workers (and Node): no packages, WebCrypto and `fetch` only. Import them from a Worker's
entry; never make one of these files an entry, since workerd treats every named export of an entry as an entrypoint.
Why each default is what it is: `docs/SECURITY-BASELINE.md`.

```js
import { secure } from "./edge/index.mjs";

export default secure(
  { fetch: (request, env, ctx) => handle(request, env, ctx) },
  {
    guard: { methods: ["GET", "POST"], maxBodyBytes: 32 * 1024 },
    rateLimit: { binding: "SIGNIN_LIMIT", paths: ["/auth/"], methods: ["POST"], period: 60 },
    headers: { csp: { "img-src": ["'self'", "data:"] }, coop: "same-origin-allow-popups" },
  },
);
```

`secure()` runs the guard, then the rate limit, then the handler, and sets the security headers on whatever comes
back, refusals included. A header the handler set itself is kept unless `override: true`. WebSocket upgrades pass
through untouched; `scheduled`, `queue` and `email` handlers are kept as they are.

| Module | Exports | What it does |
| --- | --- | --- |
| `headers.mjs` | `securityHeaders`, `withSecurityHeaders`, `csp`, `hsts`, `CSP_BASE`, `PERMISSIONS`, `HSTS_MAX_AGE` | HSTS, CSP (merged over a `default-src 'none'` base; a malformed directive or source throws), nosniff, `X-Frame-Options`, referrer, permissions, COOP and CORP. Any header can be `false` or a whole string |
| `guard.mjs` | `guard`, `isSecretPath`, `normalizePath`, `readCapped`, `rateLimit`, `addressKey`, `clientAddress`, `READ_METHODS`, `MAX_BODY_BYTES` | 405 for other methods, 404 for scanner paths (`/.git/`, `/.env`, `*.bak`, ...; `/.well-known/` stays open), 413 past the body cap, and a per-address limit through the Workers rate limiting binding, an IPv6 address counted by its /64 (429 with `Retry-After`; no binding means no limit) |
| `danger.mjs` | `loadDangerLists`, `DangerCheck`, `dangerousLinks`, `linksIn` | SShield's signed dangerous-site lists, verified against the pinned keys, to refuse links to phishing pages in what people post. Lists over `maxBytes` (1 MiB by default) are skipped to stay inside Workers Free's 10 ms of CPU |

`isSecretPath` reads a path the way the server behind the edge would: it decodes escapes until the text stops
changing (at most three passes), turns backslashes into slashes, and resolves dot segments, so `/%252eenv`,
`/%2Egit/config` and `/a/../.env` are refused while `/.well-known/` stays open and an ordinary `%` in an address
stays text (`normalizePath`, `test/edge.test.mjs`, audit of 2026-12-24). It is a filter in front of a server, not a
reason for a server to serve dot files.

The rate limiting binding goes in the Worker's `wrangler.toml`:

```toml
[[ratelimits]]
name = "SIGNIN_LIMIT"
namespace_id = "1001"

[ratelimits.simple]
limit = 10
period = 60
```

Counts are per Cloudflare location and approximate (developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/,
read 2026-12-15). Whether the binding is offered on Workers Free is not verified; the zone's WAF rule
(`tools/zone-baseline.mjs`) is the limit that is.

`mail/mta-sts/index.mjs` is a whole Worker built on `secure()`. Tests: `test/edge.test.mjs`, `test/mta-sts.test.mjs`.
