/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The MTA-STS policy and the Worker that serves it (mail/mta-sts/).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import worker from "../mail/mta-sts/index.mjs";
import * as entry from "../mail/mta-sts/index.mjs";
import { MTA_STS, POLICY_PATH, policyId, policyText, stsRecord } from "../mail/mta-sts/policy.mjs";

test("the policy is RFC 8461's format, in testing, for Cloudflare's MX hosts", async () => {
  assert.equal(policyText(), "version: STSv1\r\nmode: testing\r\nmx: *.mx.cloudflare.net\r\nmax_age: 86400\r\n");
  assert.match(await policyId(), /^[0-9a-f]{20}$/);
  assert.equal(await stsRecord(), `v=STSv1; id=${await policyId()}`);
  const enforce = policyText({ ...MTA_STS, mode: "enforce" });
  assert.notEqual(await policyId(enforce), await policyId(), "a changed policy gets a new id");
  assert.throws(() => policyText({ ...MTA_STS, mode: "on" }), /mode/);
  assert.throws(() => policyText({ ...MTA_STS, mx: ["bad host"] }), /mx/);
  assert.throws(() => policyText({ ...MTA_STS, maxAge: 40_000_000 }), /max_age/);
});

test("the Worker serves the policy and nothing else, with the security headers", async () => {
  const res = await worker.fetch(new Request(`https://mta-sts.example${POLICY_PATH}`));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.equal(await res.text(), policyText());
  assert.match(res.headers.get("strict-transport-security"), /max-age=31536000/);
  assert.equal(res.headers.get("content-security-policy"), "default-src 'none'; frame-ancestors 'none'");
  assert.equal((await worker.fetch(new Request("https://mta-sts.example/"))).status, 404);
  assert.equal((await worker.fetch(new Request(`https://mta-sts.example${POLICY_PATH}`, { method: "POST", body: "x" }))).status, 405);
  const head = await worker.fetch(new Request(`https://mta-sts.example${POLICY_PATH}`, { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.deepEqual(Object.keys(entry), ["default"], "a Worker entry exports only default");
  const config = readFileSync(new URL("../mail/mta-sts/wrangler.toml", import.meta.url), "utf8");
  assert.doesNotMatch(config, /^\s*account_id\s*=/m);
  assert.match(config, /custom_domain = true/);
});
