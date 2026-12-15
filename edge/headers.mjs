/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Security headers for a Worker's responses (docs/SECURITY-BASELINE.md,
// "Websites"). Plain module: Workers and Node, no packages.
//
//   securityHeaders(options)        the baseline as a plain object
//   withSecurityHeaders(res, opts)  a copy of a Response with them set
//   csp(directives)                 a Content-Security-Policy value
//   hsts(options)                   a Strict-Transport-Security value
//
// Each header can be turned off with false, or replaced with a string.

/** One year: the shortest max-age the HSTS preload list accepts (hstspreload.org). */
export const HSTS_MAX_AGE = 31_536_000;

/** Features no Saqr Tech page uses; a page that needs one passes its own value. */
export const PERMISSIONS = Object.freeze([
  "accelerometer=()",
  "browsing-topics=()",
  "camera=()",
  "display-capture=()",
  "geolocation=()",
  "gyroscope=()",
  "hid=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "serial=()",
  "usb=()",
  "xr-spatial-tracking=()",
]);

/** What a page may load when it says nothing: its own scripts, styles, fonts and images, and nothing else. */
export const CSP_BASE = Object.freeze({
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "style-src": ["'self'"],
  "img-src": ["'self'"],
  "font-src": ["'self'"],
  "connect-src": ["'self'"],
  "manifest-src": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
});

const DIRECTIVE = /^[a-z][a-z-]*$/;
// A source expression has no space, semicolon, comma or control character.
const SOURCE = /^[^\s;,\u0000-\u001f\u007f]+$/;

/**
 * A Content-Security-Policy value. Directives are merged over CSP_BASE (pass
 * { base: false } to start empty); a directive set to false is left out, true
 * writes it with no value (upgrade-insecure-requests). Throws on a malformed
 * name or source, so a typo never ships a policy that means something else.
 *
 * @param {Record<string, string[]|string|boolean>} directives
 * @param {{base?: boolean}} [options]
 */
export function csp(directives = {}, { base = true } = {}) {
  const merged = { ...(base ? CSP_BASE : {}), ...directives };
  const parts = [];
  for (const [name, value] of Object.entries(merged)) {
    if (!DIRECTIVE.test(name)) {
      throw new Error(`csp: bad directive ${JSON.stringify(name)}`);
    }
    if (value === false || value == null) {
      continue;
    }
    if (value === true) {
      parts.push(name);
      continue;
    }
    const sources = Array.isArray(value) ? value : String(value).split(/\s+/).filter(Boolean);
    if (!sources.length) {
      throw new Error(`csp: ${name} has no source`);
    }
    for (const s of sources) {
      if (!SOURCE.test(s)) {
        throw new Error(`csp: bad source ${JSON.stringify(s)} in ${name}`);
      }
    }
    parts.push(`${name} ${[...new Set(sources)].join(" ")}`);
  }
  return parts.join("; ");
}

/**
 * A Strict-Transport-Security value. preload needs a year and subdomains, as
 * the preload list requires; asking for it with less throws.
 */
export function hsts({ maxAge = HSTS_MAX_AGE, includeSubDomains = true, preload = false } = {}) {
  if (!Number.isInteger(maxAge) || maxAge < 0) {
    throw new Error("hsts: maxAge must be a whole number of seconds");
  }
  if (preload && (maxAge < HSTS_MAX_AGE || !includeSubDomains)) {
    throw new Error("hsts: preload needs maxAge of a year or more and includeSubDomains");
  }
  return [`max-age=${maxAge}`, includeSubDomains && "includeSubDomains", preload && "preload"].filter(Boolean).join("; ");
}

/**
 * The baseline headers, as a plain object with lower-case names.
 *
 * @param {object} [o]
 * @param {Record<string, string[]|string|boolean>|string|false} [o.csp] directives for csp(), a whole value, or false
 * @param {object|string|false} [o.hsts] options for hsts(), a whole value, or false
 * @param {"DENY"|"SAMEORIGIN"|false} [o.frame] X-Frame-Options, for browsers older than frame-ancestors
 * @param {string|false} [o.referrer]
 * @param {string[]|string|false} [o.permissions]
 * @param {string|false} [o.coop] Cross-Origin-Opener-Policy; same-origin-allow-popups for a sign-in popup
 * @param {string|false} [o.corp] Cross-Origin-Resource-Policy; false or cross-origin for files other sites embed
 */
export function securityHeaders({
  csp: policy = {},
  hsts: transport = {},
  frame = "DENY",
  referrer = "strict-origin-when-cross-origin",
  permissions = PERMISSIONS,
  coop = "same-origin",
  corp = "same-origin",
} = {}) {
  const out = { "x-content-type-options": "nosniff" };
  if (transport !== false) {
    out["strict-transport-security"] = typeof transport == "string" ? transport : hsts(transport);
  }
  if (policy !== false) {
    out["content-security-policy"] = typeof policy == "string" ? policy : csp(policy);
  }
  if (frame) {
    out["x-frame-options"] = frame;
  }
  if (referrer) {
    out["referrer-policy"] = referrer;
  }
  if (permissions) {
    out["permissions-policy"] = Array.isArray(permissions) ? permissions.join(", ") : permissions;
  }
  if (coop) {
    out["cross-origin-opener-policy"] = coop;
  }
  if (corp) {
    out["cross-origin-resource-policy"] = corp;
  }
  return out;
}

/**
 * A copy of the response with the baseline headers set. A header the
 * response already carries is kept unless override is true, so a route that
 * chose its own CSP keeps it. Responses from fetch() have immutable headers,
 * hence the copy; the body is streamed, not read.
 */
export function withSecurityHeaders(response, options = {}, { override = false } = {}) {
  const res = new Response(response.body, response);
  for (const [name, value] of Object.entries(securityHeaders(options))) {
    if (override || !res.headers.has(name)) {
      res.headers.set(name, value);
    }
  }
  return res;
}
