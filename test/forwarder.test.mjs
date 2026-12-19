/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The forwarder (forwarder/index.mjs) passes every request to the page Worker
// as it came, sets x-saqr-client-ip to the visitor's address, streams, and
// hands redirects to the browser.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import forwarder, { CLIENT_IP_HEADER, forwarded } from "../forwarder/index.mjs";
import { CLIENT_IP_HEADER as READ_HEADER } from "../site/worker/visitor.mjs";
import { SETTINGS } from "../lib/hosts.mjs";

const PUBLIC = new URL(SETTINGS.canonical.site).origin;
const TARGET = new URL(SETTINGS.site).origin;

test("the forwarder keeps method, path, query, headers and body, and only changes the host", () => {
  const body = new ReadableStream();
  const request = {
    url: `${PUBLIC}/waitlist/join?a=1&b=%20`,
    method: "POST",
    headers: new Headers({ host: new URL(PUBLIC).host, origin: PUBLIC, cookie: "c=1", "cf-connecting-ip": "203.0.113.7", [CLIENT_IP_HEADER]: "198.51.100.1" }),
    body,
  };
  const { url, init } = forwarded(request, TARGET);
  assert.equal(url, `${TARGET}/waitlist/join?a=1&b=%20`);
  assert.equal(init.method, "POST");
  assert.equal(init.body, body, "the body stream is passed on, not read");
  assert.equal(init.redirect, "manual");
  assert.equal(init.headers.get("origin"), PUBLIC);
  assert.equal(init.headers.get("cookie"), "c=1");
  assert.equal(init.headers.get("host"), null);
  // The visitor's own value is replaced.
  assert.equal(init.headers.get(CLIENT_IP_HEADER), "203.0.113.7");
  assert.equal(CLIENT_IP_HEADER, READ_HEADER);
  const bare = forwarded({ url: `${PUBLIC}/`, method: "GET", headers: new Headers({ [CLIENT_IP_HEADER]: "198.51.100.1" }), body: null }, TARGET);
  assert.equal(bare.init.headers.get(CLIENT_IP_HEADER), null);
});

test("the forwarder returns the page Worker's answer as it is", async t => {
  const answer = new Response(null, { status: 303, headers: { location: `${PUBLIC}/waitlist/thanks/` } });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, init });
    return answer;
  });
  const request = new Request(`${PUBLIC}/ar/?x=1`, { headers: { "cf-connecting-ip": "2001:db8::1" } });
  assert.equal(await forwarder.fetch(request, { TARGET }), answer);
  assert.equal(calls[0].url, `${TARGET}/ar/?x=1`);
  assert.equal(calls[0].init.headers.get(CLIENT_IP_HEADER), "2001:db8::1");
});

test("the forwarder's config answers the canonical address and targets server.json's site", () => {
  const config = readFileSync(new URL("../forwarder/wrangler.toml", import.meta.url), "utf8");
  assert.ok(config.includes(`pattern = "${new URL(SETTINGS.canonical.site).hostname}", custom_domain = true`));
  assert.ok(config.includes(`TARGET = "${TARGET}"`));
  assert.match(config, /^main = "index\.mjs"$/m);
});
