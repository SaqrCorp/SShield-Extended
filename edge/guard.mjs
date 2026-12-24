/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Checks a Worker runs before its own code (docs/SECURITY-BASELINE.md,
// "Websites"): the methods a site answers, a cap on request bodies, paths
// that only a scanner asks for, and a per-address rate limit through
// Cloudflare's Workers rate limiting binding. Plain module, no packages.
//
// Each check returns a Response to send instead, or null to go on.

/** Methods with no body: what a static page answers. */
export const READ_METHODS = Object.freeze(["GET", "HEAD"]);

/** 64 KiB: more than any form on a Saqr Tech page sends. */
export const MAX_BODY_BYTES = 64 * 1024;

// Names a backup or editor copy ends with (index.php.bak, config.old, .swp).
const BACKUP_SUFFIXES = [".bak", ".backup", ".old", ".orig", ".save", ".swp", ".swo", ".tmp", "~", ".sql", ".sqlite", ".db"];
// Files at any depth that hold secrets or server config even without a dot.
const SECRET_NAMES = new Set(["wp-config.php", "web.config", "id_rsa", "id_ed25519", "credentials.json", "secrets.json", "docker-compose.yml", "dump.sql"]);

const plain = (status, body, headers = {}) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers },
  });

// A path is decoded as many times as any layer between the edge and the file
// system is likely to decode it. One pass was not enough: /%252eenv arrives at
// the edge as "%2eenv", passes a single decode as "%2eenv", and a server that
// decodes again sees ".env" (2026-12-24).
const MAX_DECODE_PASSES = 3;
const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * A path as the server behind the edge would see it: percent-decoded until it
 * stops changing (at most three times), backslashes as slashes, dot segments
 * resolved and repeated slashes made one. null when an escape does not decode
 * or the path carries a control character: nothing a page links to.
 *
 * @param {string} pathname
 * @returns {string|null}
 */
export function normalizePath(pathname) {
  let path = String(pathname ?? "");
  for (let pass = 0; pass < MAX_DECODE_PASSES; pass++) {
    let next;
    try {
      next = decodeURIComponent(path);
    } catch {
      // A stray "%" that is not an escape (a page with "50% off" in its
      // address): the text as decoded so far is what the server will see.
      if (pass == 0) {
        return null;
      }
      break;
    }
    if (next === path) {
      break;
    }
    path = next;
  }
  if (CONTROL.test(path)) {
    return null;
  }
  path = path.replace(/\\/g, "/");
  const segments = [];
  for (const segment of path.split("/")) {
    if (segment == "." || segment == "") {
      continue;
    }
    if (segment == "..") {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return `/${segments.join("/")}`;
}

/**
 * Does this path ask for something only a scanner wants: a dot file or
 * folder anywhere (/.git/config, /.env, /a/.DS_Store) except /.well-known/,
 * a backup copy (*.bak, *~, *.sql), a named secrets file, or the same thing
 * written in escapes or dot segments (/%2Egit, /%252eenv, /a/../.env)?
 *
 * @param {string} pathname
 * @param {{allow?: string[]}} [options] path prefixes that stay open (for example "/.well-known/")
 */
export function isSecretPath(pathname, { allow = ["/.well-known/"] } = {}) {
  const path = normalizePath(pathname);
  if (path === null) {
    // Malformed escapes or a control character: nothing a page links to.
    return true;
  }
  const lower = path.toLowerCase();
  if (allow.some(prefix => lower.startsWith(prefix))) {
    return false;
  }
  for (const segment of lower.split("/")) {
    if (!segment) {
      continue;
    }
    if (segment.startsWith(".") || SECRET_NAMES.has(segment)) {
      return true;
    }
    if (BACKUP_SUFFIXES.some(suffix => segment.length > suffix.length && segment.endsWith(suffix))) {
      return true;
    }
  }
  return false;
}

/**
 * The request checks that need no state, in order: method, path, body size.
 * Answers 405 with Allow, 404 for a secrets path (the same as a missing
 * page, so a scanner learns nothing), 413 when Content-Length is over the
 * cap or 411 when a body comes with no length and lengths are required.
 *
 * @param {Request} request
 * @param {object} [o]
 * @param {string[]} [o.methods] allowed methods; HEAD is answered wherever GET is
 * @param {number} [o.maxBodyBytes]
 * @param {boolean} [o.requireLength] refuse a body sent without Content-Length (chunked); read such bodies with readCapped otherwise
 * @param {boolean|{allow?: string[]}} [o.secretPaths] false to skip the path check, or its options
 */
export function guard(request, { methods = READ_METHODS, maxBodyBytes = MAX_BODY_BYTES, requireLength = false, secretPaths = true } = {}) {
  const allowed = new Set(methods.map(m => m.toUpperCase()));
  if (allowed.has("GET")) {
    allowed.add("HEAD");
  }
  if (!allowed.has(request.method)) {
    return plain(405, "Method not allowed\n", { allow: [...allowed].join(", ") });
  }
  if (secretPaths && isSecretPath(new URL(request.url).pathname, secretPaths === true ? undefined : secretPaths)) {
    return plain(404, "Not found\n");
  }
  if (request.body) {
    const length = request.headers.get("content-length");
    if (length === null) {
      if (requireLength) {
        return plain(411, "Length required\n");
      }
    } else if (!/^\d+$/.test(length) || Number(length) > maxBodyBytes) {
      return plain(413, "Request too large\n");
    }
  }
  return null;
}

/**
 * Read a body, stopping at maxBytes. Content-Length can be missing or wrong
 * (chunked uploads), so this counts what arrives and cancels the stream past
 * the cap. Returns the bytes, or null when the body was too large.
 */
export async function readCapped(request, maxBytes = MAX_BODY_BYTES) {
  if (!request.body) {
    return new Uint8Array(0);
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** The visitor's address as Cloudflare saw it, or "unknown" outside Cloudflare. */
export function clientAddress(request) {
  return request.headers.get("cf-connecting-ip") || "unknown";
}

/**
 * The key an address is counted under: IPv4 as it is, IPv6 by its /64. One
 * IPv6 connection usually holds a whole /64, so a count per address would let
 * it send each request from a new one. An IPv4 address written as IPv6 counts
 * as that IPv4 address; other text is kept as it is.
 */
export function addressKey(address) {
  const a = String(address ?? "").toLowerCase();
  if (!a.includes(":")) {
    return a;
  }
  let text = a;
  const dotted = /:(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a);
  if (dotted) {
    // A dotted tail is the last two groups written as IPv4.
    const b = dotted.slice(1).map(Number);
    if (b.some(n => n > 255)) {
      return a;
    }
    const hex = (x, y) => ((x << 8) | y).toString(16);
    text = `${a.slice(0, dotted.index)}:${hex(b[0], b[1])}:${hex(b[2], b[3])}`;
  }
  const halves = text.split("::");
  const part = s => (s ? s.split(":") : []);
  const head = part(halves[0]);
  const tail = halves.length == 2 ? part(halves[1]) : [];
  const groups = halves.length == 2 ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head;
  if (halves.length > 2 || groups.length != 8 || !groups.every(g => /^[0-9a-f]{1,4}$/.test(g))) {
    return a;
  }
  const n = groups.map(g => Number.parseInt(g, 16));
  if (n.slice(0, 5).every(g => g == 0) && n[5] == 0xffff) {
    // ::ffff:192.0.2.1 and ::ffff:c000:201 are that IPv4 address.
    return [n[6] >> 8, n[6] & 0xff, n[7] >> 8, n[7] & 0xff].join(".");
  }
  return `${n.slice(0, 4).map(g => g.toString(16)).join(":")}::/64`;
}

/**
 * A rate limit through the Workers rate limiting binding ([[ratelimits]] in
 * wrangler.toml, a period of 10 or 60 seconds). The count is kept per
 * Cloudflare location and is approximate, so it slows a script hammering one
 * route; it is not an exact quota (Durable Objects are, docs/ROADMAP.md).
 * With no binding (local tests, a Worker that has none) it lets everything
 * through. Answers 429 with Retry-After.
 *
 * @param {Request} request
 * @param {{limit(o: {key: string}): Promise<{success: boolean}>}|undefined} binding
 * @param {{key?: string, scope?: string, period?: number}} [o] key defaults to the address (an IPv6 one by its /64); scope separates routes that share a binding
 */
export async function rateLimit(request, binding, { key, scope = "all", period = 60 } = {}) {
  if (!binding || typeof binding.limit != "function") {
    return null;
  }
  const { success } = await binding.limit({ key: `${scope}:${key ?? addressKey(clientAddress(request))}` });
  return success ? null : plain(429, "Too many requests\n", { "retry-after": String(period) });
}
