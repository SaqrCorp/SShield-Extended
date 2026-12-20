/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SShield's account protection (accounts/): password rules, Pwned Passwords,
// failed-attempt limits, takeover signals. No network: the API is faked.
// Run: node --test test/

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import * as accounts from "../accounts/index.mjs";
import {
  ACCOUNT_BACKOFF,
  ATTEMPT_LIMITS,
  PASSWORD_RULES,
  PWNED_RANGE_URL,
  RESPONSES,
  TAKEOVER_POLICY,
  accountCounterKey,
  accountGate,
  addressBucket,
  assessChange,
  assessSignIn,
  backoffMs,
  chargeAccount,
  chargeCounters,
  checkBreached,
  checkPasswordRules,
  failureCounters,
  memoryStore,
  minimumLength,
  network48,
  passwordLength,
  rangeCount,
  seenState,
  sha1Hex,
  signalTag,
} from "../accounts/index.mjs";

const root = new URL("../accounts/", import.meta.url);

test("password rules follow NIST SP 800-63B-4: 15 alone, 8 with a second factor, no composition", () => {
  assert.equal(PASSWORD_RULES.minAlone, 15);
  assert.equal(PASSWORD_RULES.minWithSecondFactor, 8);
  assert.ok(PASSWORD_RULES.max >= 64);
  assert.equal(minimumLength(), 15);
  assert.equal(minimumLength({ secondFactor: true }), 8);
  assert.equal(minimumLength({ secondFactor: true, min: 12 }), 12);
  assert.equal(minimumLength({ min: 4 }), 15, "a product can raise the floor, never lower it");

  assert.deepEqual(checkPasswordRules("short phrase"), { ok: false, reason: "too_short", min: 15 });
  assert.deepEqual(checkPasswordRules("short phrase", { secondFactor: true }), { ok: true });
  // All lower case, no digits or symbols: fine, since only length counts.
  assert.deepEqual(checkPasswordRules("correct horse battery"), { ok: true });
  assert.deepEqual(checkPasswordRules("صقر يحلّق فوق النيل"), { ok: true });
  assert.deepEqual(checkPasswordRules("x".repeat(129) + "y"), { ok: false, reason: "too_long", max: 128 });
  assert.deepEqual(checkPasswordRules("falcon over the nile river", { max: 10 }), { ok: true }, "the ceiling never goes below 64");
  assert.deepEqual(checkPasswordRules("x".repeat(150) + "y", { max: 200 }), { ok: true }, "a product may allow longer");
});

test("lengths count code points, as NIST asks", () => {
  assert.equal(passwordLength("😀😀😀"), 3);
  assert.equal("😀😀😀".length, 6);
  assert.equal(checkPasswordRules("😀".repeat(7) + "a", { secondFactor: true }).ok, true);
  assert.equal(checkPasswordRules("😀a😀b😀c😀", { secondFactor: true }).ok, false);
});

test("repeated characters, repeated groups and straight runs are refused", () => {
  for (const p of ["aaaaaaaaaaaaaaaa", "abcabcabcabcabcabc", "121212121212121212", "abcdefghijklmnop", "987654321098765", "7890123456789012"]) {
    assert.deepEqual(checkPasswordRules(p), { ok: false, reason: "predictable" }, p);
  }
  assert.equal(checkPasswordRules("abcdefghijklmnoq").ok, true);
});

test("passwords made mostly of the product's own words are refused", () => {
  const context = ["Saqr ID", "karim@example.com", "karim", "Karim"];
  assert.deepEqual(checkPasswordRules("karim@example.com", { context }), { ok: false, reason: "context" });
  assert.deepEqual(checkPasswordRules("Karim@Example.com!!", { context }), { ok: false, reason: "context" });
  assert.deepEqual(checkPasswordRules("saqr idsaqr idsaqr id", { context }), { ok: false, reason: "context" });
  assert.deepEqual(checkPasswordRules("karim keeps a falcon on the roof", { context }), { ok: true });
  assert.deepEqual(checkPasswordRules("nothing to do with it", { context: [null, "", "ab"] }), { ok: true });
});

// A fake of the range API: answers `lines` for any prefix and records what was asked.
function fakeRange(lines, { status = 200 } = {}) {
  const asked = [];
  const fetch = async (url, init) => {
    asked.push({ url, init });
    return new Response(lines.join("\r\n"), { status });
  };
  return { fetch, asked };
}

test("only five hex characters of the SHA-1 leave, with Add-Padding on", async () => {
  const hash = createHash("sha1").update("password123456789").digest("hex").toUpperCase();
  assert.equal(await sha1Hex("password123456789"), hash);
  const api = fakeRange([`${hash.slice(5)}:42`, `${"0".repeat(35)}:0`]);
  const result = await checkBreached("password123456789", { fetch: api.fetch });
  assert.deepEqual(result, { status: "breached", count: 42 });
  assert.equal(api.asked.length, 1);
  assert.equal(api.asked[0].url, PWNED_RANGE_URL + hash.slice(0, 5));
  assert.match(api.asked[0].url, /\/range\/[0-9A-F]{5}$/);
  assert.equal(api.asked[0].init.headers["Add-Padding"], "true");
  assert.ok(!JSON.stringify(api.asked[0]).includes(hash.slice(5)), "the suffix never leaves");
});

test("a padded answer with no match, and padding lines counted 0, read as clean", async () => {
  const hash = await sha1Hex("a long passphrase nobody used");
  const api = fakeRange([`${"A".repeat(35)}:3`, `${hash.slice(5)}:0`]);
  assert.deepEqual(await checkBreached("a long passphrase nobody used", { fetch: api.fetch }), { status: "clean" });
  assert.equal(rangeCount(`${"B".repeat(35)}:7\n`, "B".repeat(35)), 7);
  assert.equal(rangeCount("<html>not the API</html>", "B".repeat(35)), null);
});

test("an outage fails open with a reason and never throws", async () => {
  const reasons = [];
  const onUnchecked = (r) => reasons.push(r);
  const down = async () => {
    throw new TypeError("fetch failed");
  };
  const slow = async () => {
    throw new DOMException("timed out", "TimeoutError");
  };
  assert.deepEqual(await checkBreached("x", { fetch: down, onUnchecked }), { status: "unchecked", reason: "network" });
  assert.deepEqual(await checkBreached("x", { fetch: slow, onUnchecked }), { status: "unchecked", reason: "timeout" });
  assert.deepEqual(await checkBreached("x", { fetch: fakeRange([], { status: 503 }).fetch, onUnchecked }), {
    status: "unchecked",
    reason: "http_503",
  });
  assert.deepEqual(await checkBreached("x", { fetch: fakeRange(["<html>"]).fetch, onUnchecked }), { status: "unchecked", reason: "bad_answer" });
  assert.deepEqual(reasons, ["network", "timeout", "http_503", "bad_answer"]);
  const throwing = () => {
    throw new Error("logger down");
  };
  assert.equal((await checkBreached("x", { fetch: down, onUnchecked: throwing })).status, "unchecked");
});

test("a real timeout aborts the request", async () => {
  // The timer keeps the event loop alive: AbortSignal.timeout's own timer does not.
  const hang = (_url, init) =>
    new Promise((_resolve, reject) => {
      const alive = setTimeout(() => reject(new Error("never aborted")), 5000);
      init.signal.addEventListener("abort", () => {
        clearTimeout(alive);
        reject(init.signal.reason);
      });
    });
  const result = await checkBreached("x", { fetch: hang, timeoutMs: 20, onUnchecked: () => {} });
  assert.deepEqual(result, { status: "unchecked", reason: "timeout" });
});

test("address limits: address first, a refused attempt writes one row", async () => {
  const store = memoryStore();
  const counters = failureCounters({ account: "a@example.com", address: addressBucket("203.0.113.9"), network48: null });
  assert.deepEqual(
    counters.map((c) => c.limit),
    [ATTEMPT_LIMITS.address, ATTEMPT_LIMITS.accountAddress],
  );
  for (let i = 0; i < ATTEMPT_LIMITS.accountAddress.max; i++) assert.equal(await chargeCounters(store, counters, 1000), null);
  assert.equal(await chargeCounters(store, counters, 1000), ATTEMPT_LIMITS.accountAddress.windowMs);
  assert.equal(await chargeCounters(store, counters, 1000 + ATTEMPT_LIMITS.accountAddress.windowMs), null, "a new window");
  const v6 = failureCounters({ account: "a", address: addressBucket("2001:db8:1:2::5"), network48: network48("2001:db8:1:2::5") });
  assert.equal(v6.length, 3);
  assert.equal(v6[1].limit, ATTEMPT_LIMITS.network48);
});

test("address buckets: IPv4 as is, IPv6 by /64 and /48, odd text shares unknown", () => {
  assert.equal(addressBucket("203.0.113.9"), "203.0.113.9");
  assert.equal(addressBucket("203.0.113.9:5678"), "203.0.113.9");
  assert.equal(addressBucket("::ffff:203.0.113.9"), "203.0.113.9");
  assert.equal(addressBucket("::ffff:cb00:7109"), "203.0.113.9");
  assert.equal(addressBucket("2001:DB8:0:1:aaaa::1"), "2001:db8:0:1::/64");
  assert.equal(addressBucket("[2001:db8::1]:443"), "2001:db8:0:0::/64");
  assert.equal(network48("2001:db8:7:1::1"), "2001:db8:7::/48");
  assert.equal(network48("203.0.113.9"), null);
  assert.equal(addressBucket(undefined), "unknown");
  assert.equal(addressBucket("not an address"), "unknown");
});

test("account backoff: 20 free, doubling to 15 minutes, then an emailed unlock at 100 instead of a timed lock", async () => {
  assert.equal(backoffMs(19), 0);
  assert.equal(backoffMs(20), 30_000);
  assert.equal(backoffMs(21), 60_000);
  assert.equal(backoffMs(40), ACCOUNT_BACKOFF.maxMs);
  assert.equal(ACCOUNT_BACKOFF.unlockAfter, 100);

  const store = memoryStore();
  let now = 0;
  for (let i = 0; i < ACCOUNT_BACKOFF.free; i++) assert.deepEqual(await chargeAccount(store, "k", now), { action: "go" });
  assert.deepEqual(await chargeAccount(store, "k", now), { action: "wait", waitMs: 30_000 });
  // Keep trying at the pace the backoff allows until the unlock.
  let made = ACCOUNT_BACKOFF.free;
  while (made < ACCOUNT_BACKOFF.unlockAfter) {
    const gate = accountGate(await store.get("k"), now);
    now += gate.action === "wait" ? gate.waitMs : 1;
    if ((await chargeAccount(store, "k", now)).action === "go") made++;
  }
  assert.equal((await store.get("k")).count, 100);
  assert.deepEqual(await chargeAccount(store, "k", now + ACCOUNT_BACKOFF.maxMs), { action: "unlock" });
  assert.equal((await store.get("k")).count, 100, "a refused attempt is not recorded");
  // No timed lock: a quiet day does not open it, only an unlock (the product clears the counter) or 90 quiet days.
  assert.deepEqual(accountGate(await store.get("k"), now + ACCOUNT_BACKOFF.resetMs), { action: "unlock" });
  assert.deepEqual(await chargeAccount(store, "k", now + ACCOUNT_BACKOFF.holdMs), { action: "go" });
  assert.equal((await store.get("k")).count, 1);
  // Below the unlock, a quiet day starts the count again.
  assert.deepEqual(accountGate({ count: 50, lastAt: 0 }, ACCOUNT_BACKOFF.resetMs), { action: "go" });
});

test("account backoff: a known device keeps its own counter, so failures elsewhere never stop it", async () => {
  const store = memoryStore();
  const stranger = accountCounterKey("ada@example.com");
  const owner = accountCounterKey("ada@example.com", "device-1");
  assert.equal(stranger, "ada@example.com");
  assert.notEqual(owner, stranger);
  assert.equal(accountCounterKey("ada@example.com", null), stranger);
  await store.put(stranger, { count: ACCOUNT_BACKOFF.unlockAfter, lastAt: 0 });
  assert.deepEqual(await chargeAccount(store, stranger, 1), { action: "unlock" });
  assert.deepEqual(await chargeAccount(store, owner, 1), { action: "go" });
});

test("takeover: a new device counts more with a new country or network", () => {
  assert.deepEqual(assessSignIn({ device: "known", country: "known", network: "known" }), {
    score: 0,
    level: "low",
    signals: [],
    suggest: [],
  });
  assert.deepEqual(assessSignIn({ device: "new", country: "known", network: "known" }).signals, ["new_device"]);
  const travelled = assessSignIn({ device: "new", country: "new", network: "new" });
  assert.deepEqual(travelled.signals, ["new_country_new_device"]);
  assert.equal(travelled.level, "medium");
  assert.deepEqual(travelled.suggest, [RESPONSES.secondFactor, RESPONSES.notify]);
  assert.deepEqual(assessSignIn({ device: "new", country: "known", network: "new" }).signals, ["new_network_new_device"]);
  assert.deepEqual(assessSignIn({ device: "unknown", country: "new" }).signals, ["new_country"]);
  assert.deepEqual(assessSignIn({ device: "known", country: "new" }).signals, [], "a known device abroad is the owner travelling");
});

test("takeover: many accounts from one address and a breached password add up to high, never a block", () => {
  const sprayed = assessSignIn({ device: "new", country: "new", addressAccounts: TAKEOVER_POLICY.veryManyAccounts, breached: true });
  assert.deepEqual(sprayed.signals, ["new_country_new_device", "very_many_accounts", "breached_password"]);
  assert.equal(sprayed.score, 100);
  assert.equal(sprayed.level, "high");
  assert.deepEqual(sprayed.suggest, [RESPONSES.secondFactor, RESPONSES.approve, RESPONSES.notify]);
  assert.ok(!("block" in sprayed));
  assert.deepEqual(assessSignIn({ addressAccounts: TAKEOVER_POLICY.manyAccounts }).signals, ["many_accounts"]);
});

test("takeover: a reset followed by a second-factor change scores high", () => {
  const now = 10 * 24 * 60 * 60 * 1000;
  const after = assessChange({ change: "second_factor", lastResetAt: now - 60_000, now });
  assert.deepEqual(after.signals, ["reset_then_change"]);
  assert.equal(after.level, "high");
  assert.deepEqual(after.suggest, [RESPONSES.hold, RESPONSES.notify, RESPONSES.revoke]);
  assert.equal(assessChange({ change: "second_factor", lastResetAt: now - TAKEOVER_POLICY.resetWindowMs, now }).level, "low");
  assert.equal(assessChange({ change: "password", lastResetAt: now - 60_000, now }).level, "low");
  assert.equal(assessChange({ change: "email", lastResetAt: null, now }).level, "low");
});

test("signal tags compare without holding the value", async () => {
  const a = await signalTag("secret", "country", "EG");
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(await signalTag("secret", "country", "EG"), a);
  assert.notEqual(await signalTag("secret", "network", "EG"), a);
  assert.notEqual(await signalTag("other", "country", "EG"), a);
  assert.equal(await signalTag("secret", "device", ""), null);
  assert.equal(seenState([a], a), "known");
  assert.equal(seenState([a], "b"), "new");
  assert.equal(seenState([a], null), "unknown");
});

test("the folder stays runtime-neutral, MPL-headed, and its types name every export", async () => {
  const files = (await readdir(root)).sort();
  assert.deepEqual(files, ["attempts.mjs", "breach.mjs", "generated.mjs", "index.d.mts", "index.mjs", "password.mjs", "signals.mjs"]);
  for (const file of files) {
    const text = await readFile(new URL(file, root), "utf8");
    assert.ok(text.startsWith("/* This Source Code Form is subject to the terms of the Mozilla Public"), `${file}: MPL header`);
    assert.doesNotMatch(text, /from ["']node:|require\(|process\.|Buffer\b|cloudflare:/, `${file}: no Node or Workers API`);
    assert.doesNotMatch(text, /[\u2013\u2014]/, `${file}: no en or em dashes`);
    for (const m of text.matchAll(/from ["']([^"']+)["']/g)) assert.match(m[1], /^\.\/\w+\.mjs$/, `${file}: only its own files`);
  }
  const types = await readFile(new URL("index.d.mts", root), "utf8");
  for (const name of Object.keys(accounts)) assert.match(types, new RegExp(`export declare (const|function) ${name}\\b`), name);
});

test("a generated password is offered only when the rules accept it", () => {
  assert.equal(accounts.GENERATED_FLOOR, 15);
  const strong = "vT7#kq2LmZ9!pWx";
  assert.equal(accounts.acceptGenerated(strong), strong);
  // A site that caps the length below the floor gets no generated password
  // instead of a short one a product would then tell the person to change.
  assert.equal(accounts.acceptGenerated(strong.slice(0, 12)), null);
  assert.equal(accounts.generatedRefusal(strong.slice(0, 12)), "too_short");
  assert.equal(accounts.acceptGenerated("aaaaaaaaaaaaaaaa"), null);
  assert.equal(accounts.generatedRefusal("aaaaaaaaaaaaaaaa"), "predictable");
  assert.equal(accounts.acceptGenerated("saqrcorpsaqrcorp1", { context: ["saqrcorp"] }), null);
  assert.equal(accounts.generatedRefusal("saqrcorpsaqrcorp1", { context: ["saqrcorp"] }), "context");
  for (const value of [null, undefined, "", 42, {}]) {
    assert.equal(accounts.acceptGenerated(value), null);
    assert.equal(accounts.generatedRefusal(value), "missing");
  }
});
