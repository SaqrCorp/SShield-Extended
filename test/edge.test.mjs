/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The edge module (edge/): headers, the CSP builder, the request guard, the
// rate limit over a fake binding, the dangerous-link check against a signed
// test bundle, and the wrapper end to end.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { CSP_BASE, DangerCheck, addressKey, csp, dangerousLinks, guard, hsts, isSecretPath, linksIn, loadDangerLists, normalizePath, rateLimit, readCapped, secure, securityHeaders, withSecurityHeaders } from "../edge/index.mjs";
import { TEST_PUBLIC_KEY } from "../lib/rules.mjs";
import { buildEmergency } from "../tools/emergency.mjs";
import { DangerSet, linkHash, linkKey } from "../tools/dangerous.mjs";
import { signPayload, testPrivateKey } from "../tools/sign.mjs";

const NOW = Date.parse("2026-12-15T12:00:00Z");
const req = (path, init = {}) => new Request(`https://site.example${path}`, init);

test("csp merges over the base and refuses malformed input", () => {
  const value = csp({ "img-src": ["'self'", "data:"], "upgrade-insecure-requests": true, "manifest-src": false });
  assert.match(value, /^default-src 'none'; script-src 'self';/);
  assert.match(value, /img-src 'self' data:/);
  assert.match(value, /; upgrade-insecure-requests$/);
  assert.doesNotMatch(value, /manifest-src/);
  assert.equal(csp({ "script-src": "'self' 'self' https://a.example" }, { base: false }), "script-src 'self' https://a.example");
  assert.throws(() => csp({ "script-src": ["'self'; object-src *"] }), /bad source/);
  assert.throws(() => csp({ "Script Src": ["'self'"] }), /bad directive/);
  assert.throws(() => csp({ "script-src": [] }), /no source/);
  for (const d of ["object-src", "base-uri", "frame-ancestors", "form-action"]) {
    assert.ok(CSP_BASE[d], d);
  }
});

test("hsts needs a year and subdomains before preload", () => {
  assert.equal(hsts(), "max-age=31536000; includeSubDomains");
  assert.equal(hsts({ preload: true }), "max-age=31536000; includeSubDomains; preload");
  assert.throws(() => hsts({ preload: true, maxAge: 86400 }), /preload/);
  assert.throws(() => hsts({ preload: true, includeSubDomains: false }), /preload/);
  assert.equal(hsts({ includeSubDomains: false, maxAge: 300 }), "max-age=300");
});

test("securityHeaders gives the baseline and each header can be turned off", () => {
  const h = securityHeaders();
  assert.equal(h["x-content-type-options"], "nosniff");
  assert.equal(h["strict-transport-security"], "max-age=31536000; includeSubDomains");
  assert.equal(h["x-frame-options"], "DENY");
  assert.equal(h["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(h["cross-origin-opener-policy"], "same-origin");
  assert.equal(h["cross-origin-resource-policy"], "same-origin");
  assert.match(h["permissions-policy"], /camera=\(\), /);
  assert.match(h["content-security-policy"], /frame-ancestors 'none'/);
  const off = securityHeaders({ corp: false, frame: false, csp: "default-src 'self'", hsts: false });
  assert.equal(off["cross-origin-resource-policy"], undefined);
  assert.equal(off["x-frame-options"], undefined);
  assert.equal(off["strict-transport-security"], undefined);
  assert.equal(off["content-security-policy"], "default-src 'self'");
});

test("withSecurityHeaders keeps a header the route chose unless told to replace it", async () => {
  const route = new Response("hi", { headers: { "content-security-policy": "default-src 'self'", "x-a": "1" } });
  const res = withSecurityHeaders(route);
  assert.equal(res.headers.get("content-security-policy"), "default-src 'self'");
  assert.equal(res.headers.get("x-a"), "1");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(await res.text(), "hi");
  const replaced = withSecurityHeaders(new Response("", { headers: { "x-frame-options": "SAMEORIGIN" } }), {}, { override: true });
  assert.equal(replaced.headers.get("x-frame-options"), "DENY");
});

test("isSecretPath names what scanners ask for and nothing a site links to", () => {
  for (const p of ["/.git/config", "/.git/HEAD", "/.env", "/.env.local", "/a/b/.DS_Store", "/%2Egit/config", "/.GIT/config", "/index.php.bak", "/config.old", "/site.tar.gz~", "/backup.sql", "/wp-config.php", "/x/id_rsa", "/%E0%A4%A", "/.svn/entries", "/.aws/credentials"]) {
    assert.equal(isSecretPath(p), true, p);
  }
  for (const p of ["/", "/en/", "/ar/products/sadim/", "/.well-known/security.txt", "/.well-known/mta-sts.txt", "/styles.css", "/fonts/inter.woff2", "/files/0891.txt", "/badge/secured-by-sshield.svg", "/manifest.json"]) {
    assert.equal(isSecretPath(p), false, p);
  }
  assert.equal(isSecretPath("/.well-known/x", { allow: [] }), true);
});

// A scanner writes a secret path as escapes and dot segments, and each layer
// between the edge and the file may decode it once more (2026-12-24).
test("isSecretPath reads a path the way the server behind the edge will, whatever the escapes and dot segments", () => {
  for (const p of [
    "/%252eenv",
    "/%25252eenv",
    "/%252Egit/config",
    "/a/../.env",
    "/a/b/../../.git/HEAD",
    "/.well-known/../.env",
    "/assets/..%2f.env",
    "/assets/%2e%2e/.env",
    "/%2e%2e/%2e%2e/.ssh/id_rsa",
    "/.ENV",
    "/backup.SQL",
    "/a%00.txt",
    "/index.php%00.bak",
  ]) {
    assert.equal(isSecretPath(p), true, p);
  }
  // A "%" that is not an escape is ordinary text, and a page keeps its address.
  for (const p of ["/50%25-discount", "/en/notes%20today/", "/a/./b/", "/a//b//", "/prices/100%25/"]) {
    assert.equal(isSecretPath(p), false, p);
  }
  assert.equal(normalizePath("/a/../b/./c//"), "/b/c");
  assert.equal(normalizePath("/%252eenv"), "/.env");
});

test("guard refuses methods, secrets paths and large bodies", async () => {
  assert.equal(guard(req("/")), null);
  assert.equal(guard(req("/", { method: "HEAD" })), null);
  const post = guard(req("/", { method: "POST", body: "x" }));
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
  assert.equal(guard(req("/.env")).status, 404);
  assert.equal(guard(req("/.env"), { secretPaths: false }), null);
  const methods = ["GET", "POST"];
  assert.equal(guard(req("/form", { method: "POST", body: "a=1", headers: { "content-length": "3" } }), { methods }), null);
  assert.equal(guard(req("/form", { method: "POST", body: "a=1", headers: { "content-length": "99999999" } }), { methods }).status, 413);
  assert.equal(guard(req("/form", { method: "POST", body: "a=1", headers: { "content-length": "abc" } }), { methods }).status, 413);
});

test("readCapped stops at the cap whatever Content-Length says", async () => {
  const body = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array(40));
      c.enqueue(new Uint8Array(40));
      c.close();
    },
  });
  assert.equal(await readCapped(new Request("https://a.example/", { method: "POST", body, duplex: "half" }), 64), null);
  const ok = await readCapped(new Request("https://a.example/", { method: "POST", body: "hello" }), 64);
  assert.equal(new TextDecoder().decode(ok), "hello");
});

function fakeLimiter(limit) {
  const seen = new Map();
  return {
    keys: seen,
    async limit({ key }) {
      seen.set(key, (seen.get(key) ?? 0) + 1);
      return { success: seen.get(key) <= limit };
    },
  };
}

test("rateLimit keys by address and scope and answers 429 past the limit", async () => {
  const binding = fakeLimiter(2);
  const from = ip => req("/auth/signin", { method: "POST", headers: { "cf-connecting-ip": ip } });
  assert.equal(await rateLimit(from("192.0.2.1"), binding), null);
  assert.equal(await rateLimit(from("192.0.2.1"), binding), null);
  const third = await rateLimit(from("192.0.2.1"), binding, { period: 10 });
  assert.equal(third.status, 429);
  assert.equal(third.headers.get("retry-after"), "10");
  assert.equal(await rateLimit(from("192.0.2.2"), binding), null);
  assert.ok(binding.keys.has("all:192.0.2.1"));
  assert.equal(await rateLimit(from("192.0.2.1"), undefined), null);
});

test("rateLimit counts an IPv6 address by its /64, so a new address in the same network does not start again", async () => {
  const binding = fakeLimiter(2);
  const from = ip => req("/auth/signin", { method: "POST", headers: { "cf-connecting-ip": ip } });
  assert.equal(await rateLimit(from("2001:db8:1:2:aaaa::1"), binding), null);
  assert.equal(await rateLimit(from("2001:DB8:1:2:bbbb:cccc:dddd:9"), binding), null);
  assert.equal((await rateLimit(from("2001:db8:1:2::77"), binding)).status, 429);
  assert.equal(await rateLimit(from("2001:db8:1:3::1"), binding), null, "the next /64 is another network");
  assert.ok(binding.keys.has("all:2001:db8:1:2::/64"));
  assert.equal(addressKey("2001:db8::1"), addressKey("2001:db8:0:0:ffff::2"));
  assert.equal(addressKey("::ffff:192.0.2.1"), "192.0.2.1");
  assert.equal(addressKey("::ffff:c000:201"), "192.0.2.1");
  assert.equal(addressKey("::ffff:c000:202"), "192.0.2.2");
  assert.equal(addressKey("2001:db8:1:2::192.0.2.1"), "2001:db8:1:2::/64");
  assert.equal(addressKey("2001:db8:1:2::192.0.2.1"), addressKey("2001:db8:1:2::192.0.2.2"));
  assert.equal(addressKey("192.0.2.1"), "192.0.2.1");
  assert.equal(addressKey("unknown"), "unknown");
});

test("secure guards, limits and adds headers around a handler", async () => {
  const limiter = fakeLimiter(1);
  const worker = secure(
    {
      fetch: () => new Response("<p>ok</p>", { headers: { "content-type": "text/html" } }),
      scheduled: () => "kept",
    },
    { guard: { methods: ["GET", "POST"] }, rateLimit: { binding: "RL", paths: ["/auth/"], methods: ["POST"] }, headers: { csp: { "img-src": ["'self'", "data:"] } } }
  );
  const env = { RL: limiter };
  const page = await worker.fetch(req("/"), env, {});
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /img-src 'self' data:/);
  assert.equal(page.headers.get("strict-transport-security"), "max-age=31536000; includeSubDomains");
  const scan = await worker.fetch(req("/.git/config"), env, {});
  assert.equal(scan.status, 404);
  assert.equal(scan.headers.get("x-frame-options"), "DENY");
  const signIn = () => worker.fetch(req("/auth/signin", { method: "POST", headers: { "cf-connecting-ip": "198.51.100.7" } }), env, {});
  assert.equal((await signIn()).status, 200);
  assert.equal((await signIn()).status, 429);
  assert.equal((await worker.fetch(req("/other", { method: "POST" }), env, {})).status, 200);
  assert.equal((await worker.fetch(req("/", { method: "DELETE" }), env, {})).status, 405);
  assert.equal(worker.scheduled(), "kept");
});

test("linksIn reads links in linear time and keeps them whole", () => {
  const text = "see https://bad.example/login?x=1, and (http://a.example/b). Not ftp://c.example or httpx://d.";
  assert.deepEqual(linksIn(text), ["https://bad.example/login?x=1", "http://a.example/b"]);
  assert.deepEqual(linksIn("http".repeat(50_000)), []);
  assert.equal(linksIn(Array.from({ length: 80 }, (_, i) => `https://h${i}.example/`).join(" ")).length, 50);
  const long = linksIn(`https://a.example/${"x".repeat(5000)}`)[0];
  assert.equal(long.length, 2048);
});

test("DangerCheck matches hosts, parents and link hashes as the Node lookup does", async () => {
  const link = "https://shared.example/phish/login.html";
  const lists = [{ id: "test", text: `# test\nbad.example\n${linkHash(linkKey(link))}\n` }];
  const edge = new DangerCheck(lists);
  const node = new DangerSet(lists);
  for (const url of ["https://bad.example/", "https://www.bad.example/x", link, `${link}?utm=1`, "https://shared.example/other", "https://good.example/"]) {
    const host = new URL(url).hostname;
    assert.deepEqual(await edge.find(url), node.find(host, url), url);
  }
  const hits = await dangerousLinks(`Hi, open ${link} or https://good.example/ now`, edge);
  assert.deepEqual(hits, [{ url: link, list: "test" }]);
  assert.equal(edge.size, 2);
});

test("loadDangerLists verifies the bundle and leaves out large or tampered lists", async () => {
  const key = testPrivateKey();
  const small = "crawler.example\n";
  const big = "x.example\n".repeat(200);
  const sha = t => createHash("sha256").update(t).digest("hex");
  const entry = (id, text, over = {}) => ({
    id,
    title: id,
    category: "dangerous",
    trusted: false,
    path: `files/${sha(text)}.txt`,
    sha256: sha(text),
    bytes: Buffer.byteLength(text),
    rules: 1,
    licence: "MIT",
    licenceUrl: "https://licence.example/",
    source: "https://source.example/",
    ...over,
  });
  const tampered = "real.example\n";
  const manifest = {
    format: 1,
    serial: 1,
    issued: new Date(NOW - 3600e3).toISOString(),
    expires: new Date(NOW + 30 * 86400e3).toISOString(),
    lists: [entry("crawler-dangerous", small), entry("phishing-domains", big), entry("tampered", tampered)],
    canaries: { block: [], allow: [] },
    changes: [],
  };
  const emergency = buildEmergency([{ dangerous: "urgent.example", reason: { en: "Phishing", ar: "تصيّد" } }], { serial: 2, now: NOW });
  const files = {
    "manifest.json": signPayload(key, manifest),
    "emergency.json": signPayload(key, emergency),
    [`files/${sha(small)}.txt`]: small,
    [`files/${sha(big)}.txt`]: big,
    [`files/${sha(tampered)}.txt`]: "evil.example\n",
  };
  const fetchImpl = async url => {
    const path = new URL(url).pathname.slice(1);
    return path in files ? new Response(files[path]) : new Response("no", { status: 404 });
  };
  const server = "https://lists.example/";
  const { check, lists, skipped } = await loadDangerLists({ server, maxBytes: 1000, keys: [TEST_PUBLIC_KEY], fetchImpl, now: NOW });
  assert.deepEqual(lists, ["crawler-dangerous", "emergency-dangerous"]);
  assert.deepEqual(skipped, ["phishing-domains", "tampered"]);
  assert.equal((await check.find("https://crawler.example/")).list, "crawler-dangerous");
  assert.equal((await check.find("https://a.urgent.example/")).list, "emergency-dangerous");
  assert.equal(await check.find("https://evil.example/"), null);
  const wrongKey = await loadDangerLists({ server, keys: ["myqBM2PFZZqmMxoXoJkGwJt2v+AqPxOT6gKuCO8Cdb8="], fetchImpl, now: NOW });
  assert.deepEqual(wrongKey.lists, []);
  const down = await loadDangerLists({ server, keys: [TEST_PUBLIC_KEY], fetchImpl: async () => new Response("", { status: 503 }), now: NOW });
  assert.equal(down.check.size, 0);
});
