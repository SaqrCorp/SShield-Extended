/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PINNED_KEYS } from "../lib/rules.mjs";
import { assertPinned, keyText, rawPublicKey, readPrivateKey } from "../tools/sign.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// A throwaway key: never one that is pinned.
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const PEM = privateKey.export({ format: "pem", type: "pkcs8" });
const HALF = rawPublicKey(privateKey);

test("a signing key is read from the PEM file keygen writes, also as a secret often stores it", () => {
  for (const text of [PEM, PEM.replace(/\n/g, "\r\n"), PEM.trim().replace(/\n/g, "\\n"), PEM.trim().replace(/\n/g, " "), `"${PEM.trim()}"`]) {
    assert.equal(rawPublicKey(readPrivateKey(text)), HALF);
  }
});

test("a key that is not one says what it is, names the secret and never repeats the key", () => {
  const body = PEM.split("\n")[1];
  const cases = [
    ["", /is empty/],
    [body, /is not a PEM file/],
    [Buffer.from(PEM).toString("base64"), /is not a PEM file/],
    [PINNED_KEYS[0], /the public key in PINNED_KEYS/],
    [publicKey.export({ format: "pem", type: "spki" }), /is a public key/],
    ["-----BEGIN OPENSSH PRIVATE KEY-----\nAAAA\n-----END OPENSSH PRIVATE KEY-----", /"OPENSSH PRIVATE KEY" file/],
    ["-----BEGIN ENCRYPTED PRIVATE KEY-----\nAAAA\n-----END ENCRYPTED PRIVATE KEY-----", /encrypted/],
    [`-----BEGIN PRIVATE KEY-----\n${body.slice(0, 20)}\n-----END PRIVATE KEY-----`, /does not decode/],
    [generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ format: "pem", type: "pkcs8" }), /rsa key/],
  ];
  for (const [text, reason] of cases) {
    assert.throws(
      () => readPrivateKey(text),
      e => reason.test(e.message) && e.message.includes("SADIM_SHIELD_SIGNING_KEY") && !e.message.includes(body),
      String(reason)
    );
  }
});

test("the key comes from an environment variable with env:NAME, or else from a file", () => {
  assert.equal(rawPublicKey(readPrivateKey(keyText("env:SHIELD_TEST_KEY", { SHIELD_TEST_KEY: PEM }))), HALF);
  assert.throws(() => readPrivateKey(keyText("env:SHIELD_TEST_KEY", {})), /is empty/, "an unset variable is an empty key");
  assert.throws(() => keyText("env:no-such/file"), { code: "ENOENT" }, "a name that is not a variable name is a file");
});

test("only a key whose public half is pinned signs", () => {
  assert.throws(() => assertPinned(privateKey), e => e.message.includes(HALF) && /not in PINNED_KEYS/.test(e.message));
  assert.doesNotThrow(() => assertPinned(privateKey, [HALF]));
});

test("the publish workflow signs through tools/sign.mjs and deploys only where clients read the bundle", () => {
  const text = read(".github/workflows/shield-publish.yml");
  assert.match(text, /node tools\/sign\.mjs sign env:KEY bundle\/manifest\.payload\.json dist\/manifest\.json/);
  // The key is read from the step's environment, never written to a file.
  assert.doesNotMatch(text, /\$KEY"? *>|tee .*\$KEY|shield-key\.pem/);
  assert.ok(text.indexOf("node tools/cloudflare.mjs check bundle") < text.indexOf("wrangler@4.173.1 deploy"));
});
