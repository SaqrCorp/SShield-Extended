/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SShield's edge module for Cloudflare Workers (edge/README.md,
// docs/SECURITY-BASELINE.md). Import it from a Worker's entry; never make
// this file an entry itself (workerd treats every named export of an entry as
// an entrypoint).
//
//   import { secure } from "../SShield-Extended/edge/index.mjs";
//   export default secure({ fetch(request, env, ctx) { ... } }, {
//     guard: { methods: ["GET", "POST"] },
//     rateLimit: { binding: "RATE_LIMITER", paths: ["/auth/"], methods: ["POST"] },
//     headers: { csp: { "img-src": ["'self'", "data:"] } },
//   });

import { guard, rateLimit } from "./guard.mjs";
import { withSecurityHeaders } from "./headers.mjs";

export { DangerCheck, dangerousLinks, linksIn, loadDangerLists } from "./danger.mjs";
export { MAX_BODY_BYTES, READ_METHODS, addressKey, clientAddress, guard, isSecretPath, normalizePath, rateLimit, readCapped } from "./guard.mjs";
export { CSP_BASE, HSTS_MAX_AGE, PERMISSIONS, csp, hsts, securityHeaders, withSecurityHeaders } from "./headers.mjs";

/** Does the rate limit apply to this request? No paths or methods given means every request. */
function limited(request, { paths, methods }) {
  if (methods?.length && !methods.includes(request.method)) {
    return false;
  }
  return !paths?.length || paths.some(p => new URL(request.url).pathname.startsWith(p));
}

/**
 * Wrap a Worker's handler object: guard() first, then the rate limit when
 * configured, then the handler, then the security headers on whatever comes
 * back (refusals included). A WebSocket upgrade (101) is returned untouched.
 * Other handlers (scheduled, queue, email) pass through as they are.
 *
 * @param {{fetch(request: Request, env: object, ctx: object): Response|Promise<Response>}} handler
 * @param {object} [options]
 * @param {Parameters<typeof guard>[1]} [options.guard]
 * @param {{binding: string, paths?: string[], methods?: string[], period?: number, scope?: string}} [options.rateLimit] binding names the env key of a [[ratelimits]] binding
 * @param {Parameters<typeof withSecurityHeaders>[1]} [options.headers]
 * @param {boolean} [options.override] replace headers the handler set itself
 */
export function secure(handler, options = {}) {
  const finish = res => (res.status == 101 || res.webSocket ? res : withSecurityHeaders(res, options.headers, { override: options.override }));
  return {
    ...handler,
    async fetch(request, env, ctx) {
      const refused = guard(request, options.guard);
      if (refused) {
        return finish(refused);
      }
      const rl = options.rateLimit;
      if (rl && limited(request, rl)) {
        const slowed = await rateLimit(request, env?.[rl.binding], { period: rl.period, scope: rl.scope });
        if (slowed) {
          return finish(slowed);
        }
      }
      return finish(await handler.fetch(request, env, ctx));
    },
  };
}
