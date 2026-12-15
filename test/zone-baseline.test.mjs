/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// tools/zone-baseline.mjs against saved Cloudflare answers: what a fresh
// zone needs, that a zone already at the baseline needs nothing, and that
// nothing someone else set is replaced.

import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { policyText, stsRecord } from "../mail/mta-sts/policy.mjs";
import { BASELINE, apiClient, blockRule, main, managedRule, mergeDmarc, pathExpression, plan, rateLimitRule, readState, txtValue } from "../tools/zone-baseline.mjs";

const Z = "zone0";
const A = "acct0";
const NAME = BASELINE.zone.name;
const CONTACT = "owner@example.com";
const ok = result => ({ status: 200, body: { success: true, result, result_info: { total_pages: 1 } } });
const missing = { status: 404, body: { success: false, errors: [{ code: 10000, message: "not found" }], result: null } };

/** GET answers for a zone that has none of the baseline yet. */
function fresh() {
  const r = {
    [`GET /zones?name=${NAME}`]: ok([{ id: Z, name: NAME, status: "pending", name_servers: ["a.ns.cloudflare.com", "b.ns.cloudflare.com"], account: { id: A }, plan: { name: "Free Website" } }]),
    [`GET /zones/${Z}/settings/always_use_https`]: ok({ value: "off" }),
    [`GET /zones/${Z}/settings/automatic_https_rewrites`]: ok({ value: "off" }),
    [`GET /zones/${Z}/settings/min_tls_version`]: ok({ value: "1.0" }),
    [`GET /zones/${Z}/settings/tls_1_3`]: ok({ value: "on" }),
    [`GET /zones/${Z}/settings/security_level`]: ok({ value: "medium" }),
    [`GET /zones/${Z}/settings/browser_check`]: ok({ value: "off" }),
    [`GET /zones/${Z}/settings/security_header`]: ok({ value: { strict_transport_security: { enabled: false, max_age: 0, include_subdomains: false, preload: false, nosniff: false } } }),
    [`GET /zones/${Z}/dnssec`]: ok({ status: "disabled" }),
    [`GET /zones/${Z}/dns_records?per_page=100&page=1`]: ok([]),
    [`GET /zones/${Z}/email/routing`]: ok({ enabled: false }),
    [`GET /zones/${Z}/email/routing/rules?per_page=100&page=1`]: ok([]),
    [`GET /zones/${Z}/email/routing/rules/catch_all`]: ok({ enabled: false, actions: [{ type: "forward" }] }),
    [`GET /accounts/${A}/email/routing/addresses?per_page=100&page=1`]: ok([]),
    [`GET /zones/${Z}/rulesets/phases/http_ratelimit/entrypoint`]: missing,
    [`GET /zones/${Z}/rulesets/phases/http_request_firewall_managed/entrypoint`]: missing,
    [`GET /zones/${Z}/rulesets/phases/http_request_firewall_custom/entrypoint`]: missing,
    [`GET /zones/${Z}/bot_management`]: ok({ fight_mode: false }),
  };
  return r;
}

/** GET answers for the same zone once the baseline is applied (with a DMARC rua someone else added). */
async function done() {
  const r = fresh();
  const z = BASELINE.zone;
  r[`GET /zones?name=${NAME}`].body.result[0].status = "active";
  for (const [k, v] of Object.entries(z.settings)) r[`GET /zones/${Z}/settings/${k}`] = ok({ value: v });
  r[`GET /zones/${Z}/settings/security_header`] = ok({ value: { strict_transport_security: { ...z.hsts } } });
  r[`GET /zones/${Z}/dnssec`] = ok({ status: "active" });
  const txt = (name, content) => ({ id: name, type: "TXT", name, content: JSON.stringify(content) });
  r[`GET /zones/${Z}/dns_records?per_page=100&page=1`] = ok([
    txt(`_dmarc.${NAME}`, "v=DMARC1; p=none; rua=mailto:abc@dmarc-reports.cloudflare.net; sp=reject; fo=1"),
    ...BASELINE.email.nullSpf.map(l => txt(`${l}.${NAME}`, "v=spf1 -all")),
    txt(`_mta-sts.${NAME}`, await stsRecord(policyText())),
    txt(`_smtp._tls.${NAME}`, `v=TLSRPTv1; rua=mailto:${BASELINE.email.tlsRpt}@${NAME}`),
    ...z.caa.map((value, i) => ({ id: `caa${i}`, type: "CAA", name: NAME, data: { flags: 0, tag: "issue", value } })),
  ]);
  r[`GET /zones/${Z}/email/routing`] = ok({ enabled: true });
  r[`GET /zones/${Z}/email/routing/rules?per_page=100&page=1`] = ok(
    BASELINE.email.addresses.map(l => ({ id: l, matchers: [{ type: "literal", field: "to", value: `${l}@${NAME}` }], actions: [{ type: "forward", value: [CONTACT] }] })),
  );
  r[`GET /zones/${Z}/email/routing/rules/catch_all`] = ok({ enabled: true, actions: [{ type: "drop" }] });
  r[`GET /accounts/${A}/email/routing/addresses?per_page=100&page=1`] = ok([{ email: CONTACT, verified: "2026-12-15T00:00:00Z" }]);
  r[`GET /zones/${Z}/rulesets/phases/http_ratelimit/entrypoint`] = ok({ id: "rl", rules: [{ id: "r1", ...rateLimitRule(z.rateLimit) }] });
  r[`GET /zones/${Z}/rulesets/phases/http_request_firewall_managed/entrypoint`] = ok({ id: "mg", rules: [{ id: "m1", ...managedRule(z.managedRuleset) }] });
  r[`GET /zones/${Z}/rulesets/phases/http_request_firewall_custom/entrypoint`] = ok({ id: "cu", rules: [{ id: "c1", ...blockRule(z.blockPaths) }] });
  r[`GET /zones/${Z}/bot_management`] = ok({ fight_mode: true });
  return r;
}

const planFor = async (replay, opts = {}) => plan(await readState(apiClient({ replay }), opts), { contact: CONTACT, ...opts });
const titles = p => p.steps.map(s => `${s.method} ${s.title}`);

test("a fresh zone gets every part of the baseline, and the owner is told what only they can do", async () => {
  const p = await planFor(fresh());
  const t = titles(p).join("\n");
  for (const want of [
    /PATCH always_use_https: "off" to "on"/,
    /PATCH min_tls_version: "1\.0" to "1\.2"/,
    /PATCH HSTS: max-age 31536000/,
    /PATCH DNSSEC on/,
    new RegExp(`POST _dmarc\\.${NAME} TXT v=DMARC1; p=none; sp=reject; fo=1`),
    new RegExp(`POST wasl\\.${NAME} TXT v=spf1 -all`),
    /POST _mta-sts\..* TXT v=STSv1; id=[0-9a-f]{20}/,
    /POST _smtp\._tls\..* TXT v=TLSRPTv1; rua=mailto:tls-reports@/,
    /POST CAA issue letsencrypt\.org/,
    /POST CAA issue pki\.goog; cansignhttpexchanges=yes/,
    /POST Email Routing on/,
    /POST destination owner@example\.com/,
    /PUT catch-all drops/,
    /PATCH browser_check: "off" to "on"/,
    /PUT http_request_firewall_managed/,
    /PUT http_request_firewall_custom: sshield-baseline: scanner paths/,
    /PUT http_ratelimit/,
    /PUT Bot Fight Mode on/,
  ]) {
    assert.match(t, want);
  }
  assert.ok(!p.steps.some(s => s.title.startsWith("tls_1_3") || s.title.startsWith("security_level")), "a setting already right is left alone");
  assert.equal(p.steps.filter(s => s.title.includes("v=spf1 -all")).length, BASELINE.email.nullSpf.length);
  // Routing rules wait for the destination to be confirmed.
  assert.ok(!p.steps.some(s => s.path.endsWith("/email/routing/rules")));
  assert.ok(p.skipped.some(s => s.startsWith(`hello@${NAME}: waits`)));
  const owner = p.owner.join("\n");
  assert.match(owner, /zone is pending: the registrar must list a\.ns\.cloudflare\.com and b\.ns\.cloudflare\.com/);
  assert.match(owner, /DS record/);
  assert.match(owner, /confirm it/);
  assert.match(owner, /DMARC Management/);
  // Access only when asked.
  assert.ok(!p.steps.some(s => s.area == "access"));
  // The rate limit rule is what Free allows.
  const rl = p.steps.find(s => s.path.endsWith("/http_ratelimit/entrypoint")).body.rules[0];
  assert.deepEqual(rl.ratelimit, { characteristics: ["cf.colo.id", "ip.src"], period: 10, requests_per_period: 10, mitigation_timeout: 10 });
  assert.match(rl.expression, /^\(http\.request\.uri\.path in \{"\/api\/auth\/login" /);
  assert.ok(!rl.expression.includes("/api/auth/connect/token"), "the server-to-server code trade is never limited");
});

test("a zone at the baseline needs nothing, and a DMARC rua someone added is kept", async () => {
  const p = await planFor(await done());
  assert.deepEqual(titles(p), []);
  assert.ok(!p.owner.some(o => /pending|DS record|confirm/.test(o)));
});

test("raising DMARC keeps every other tag", async () => {
  const p = await planFor(await done(), { dmarcPolicy: "quarantine" });
  assert.deepEqual(titles(p), [`PATCH _dmarc.${NAME} TXT v=DMARC1; p=none; rua=mailto:abc@dmarc-reports.cloudflare.net; sp=reject; fo=1 to v=DMARC1; p=quarantine; rua=mailto:abc@dmarc-reports.cloudflare.net; sp=reject; fo=1`]);
  assert.equal(mergeDmarc("v=DMARC1;p=reject;pct=50", { p: "none" }), "v=DMARC1; p=none; pct=50");
  assert.equal(mergeDmarc("", {}), "v=DMARC1; p=none");
});

test("nothing someone else set is replaced", async () => {
  const r = await done();
  r[`GET /zones/${Z}/rulesets/phases/http_ratelimit/entrypoint`] = ok({ id: "rl", rules: [{ id: "x", description: "the owner's own", expression: "true", action: "block" }] });
  const dns = r[`GET /zones/${Z}/dns_records?per_page=100&page=1`].body.result;
  r[`GET /zones/${Z}/dns_records?per_page=100&page=1`].body.result = dns.filter(d => d.name != `wasl.${NAME}`).concat([{ id: "mx", type: "MX", name: `wasl.${NAME}`, content: "mx.example" }]);
  const p = await planFor(r);
  assert.deepEqual(titles(p), []);
  assert.ok(p.skipped.some(s => s.includes('taken by "the owner\'s own"')));
  assert.ok(p.skipped.some(s => s.startsWith(`wasl.${NAME}: receives mail`)));
});

test("a changed rule is updated in place; a confirmed destination gets its routing rules", async () => {
  const r = await done();
  r[`GET /zones/${Z}/rulesets/phases/http_ratelimit/entrypoint`].body.result.rules[0].ratelimit.requests_per_period = 50;
  r[`GET /zones/${Z}/email/routing/rules?per_page=100&page=1`] = ok([]);
  const p = await planFor(r);
  const rl = p.steps.find(s => s.area == "waf");
  assert.equal(rl.method, "PATCH");
  assert.equal(rl.path, `/zones/${Z}/rulesets/rl/rules/r1`);
  const rules = p.steps.filter(s => s.path.endsWith("/email/routing/rules"));
  assert.deepEqual(rules.map(s => s.body.matchers[0].value), BASELINE.email.addresses.map(l => `${l}@${NAME}`));
  assert.deepEqual(rules[0].body.actions, [{ type: "forward", value: [CONTACT] }]);
});

test("a contact on the zone itself is routed: new addresses go where its rule sends it", async () => {
  const r = await done();
  const hello = `hello@${NAME}`;
  const inbox = "inbox@example.com";
  r[`GET /accounts/${A}/email/routing/addresses?per_page=100&page=1`] = ok([{ email: inbox, verified: "2026-12-15T00:00:00Z" }]);
  r[`GET /zones/${Z}/email/routing/rules?per_page=100&page=1`] = ok(
    ["hello", "security"].map(l => ({ matchers: [{ type: "literal", field: "to", value: `${l}@${NAME}` }], actions: [{ type: "forward", value: [inbox] }] })),
  );
  const p = await plan(await readState(apiClient({ replay: r })), { contact: hello });
  assert.deepEqual(titles(p), [`POST tls-reports@${NAME} forwards to ${hello}'s inbox`]);
  assert.deepEqual(p.steps[0].body.actions, [{ type: "forward", value: [inbox] }]);
  assert.ok(!p.steps.some(s => s.path.endsWith("/email/routing/addresses")), "the zone's own address is never made a destination");
  r[`GET /zones/${Z}/email/routing/rules?per_page=100&page=1`] = ok([]);
  r[`GET /accounts/${A}/email/routing/addresses?per_page=100&page=1`] = ok([]);
  const q = await plan(await readState(apiClient({ replay: r })), { contact: hello });
  assert.ok(q.owner.some(o => o.startsWith(`Add the inbox ${hello} should reach`)));
  assert.ok(!q.steps.some(s => s.path.includes("/email/routing/")));
});

test("Bot Fight Mode follows baseline.json and is never turned off; Access only when asked, and only with a Zero Trust organisation", async () => {
  const r = await done();
  r[`GET /zones/${Z}/bot_management`] = ok({ fight_mode: false });
  r[`GET /accounts/${A}/access/organizations`] = missing;
  let p = await planFor(r, { withAccess: true });
  assert.deepEqual(titles(p), ["PUT Bot Fight Mode on"]);
  assert.ok(p.owner.some(o => /Zero Trust organisation/.test(o)));
  const off = { ...BASELINE, zone: { ...BASELINE.zone, botFightMode: false } };
  assert.deepEqual(titles(await plan(await readState(apiClient({ replay: r }), { baseline: off }), { baseline: off, contact: CONTACT })), []);
  r[`GET /zones/${Z}/bot_management`] = ok({ fight_mode: true });
  assert.deepEqual(titles(await plan(await readState(apiClient({ replay: r }), { baseline: off }), { baseline: off, contact: CONTACT, withBots: true })), []);

  r[`GET /accounts/${A}/access/organizations`] = ok({ name: "saqr" });
  r[`GET /accounts/${A}/access/identity_providers?per_page=100&page=1`] = ok([]);
  r[`GET /accounts/${A}/access/apps?per_page=100&page=1`] = ok([{ name: "Community moderation" }]);
  p = await planFor(r, { withAccess: true });
  assert.deepEqual(titles(p), ["POST one-time PIN sign-in", "POST Wasl admin: wasl.saqrcorp.tech/admin, wasl.saqrcorp.tech/api/admin"]);
  assert.deepEqual(p.steps[1].body.policies[0].include, [{ email: { email: CONTACT } }]);
  assert.ok(!("allowed_idps" in p.steps[1].body), "no PIN provider yet, so none is named");
  assert.ok(p.skipped.some(s => s.includes('no allow policy on "Saqr Tech CMS"')));
});

test("Access apps copy the people the owner's CMS app allows, and sign in with the one-time PIN only", async () => {
  const r = await done();
  const people = [{ email: { email: "a@example.com" } }, { email: { email: "b@example.com" } }];
  r[`GET /accounts/${A}/access/organizations`] = ok({ name: "saqr" });
  r[`GET /accounts/${A}/access/identity_providers?per_page=100&page=1`] = ok([{ id: "pin", type: "onetimepin" }]);
  r[`GET /accounts/${A}/access/apps?per_page=100&page=1`] = ok([{ name: "Saqr Tech CMS", policies: [{ decision: "deny", include: [{ everyone: {} }] }, { decision: "allow", include: people }] }]);
  const p = await planFor(r, { withAccess: true });
  assert.deepEqual(titles(p), [
    "POST Wasl admin: wasl.saqrcorp.tech/admin, wasl.saqrcorp.tech/api/admin",
    "POST Community moderation: community.saqrcorp.tech/en/mod, community.saqrcorp.tech/ar/mod",
  ]);
  for (const s of p.steps) {
    assert.deepEqual(s.body.policies[0].include, people);
    assert.deepEqual(s.body.allowed_idps, ["pin"]);
    assert.equal(s.body.auto_redirect_to_identity, true);
  }
});

test("the scanner rule uses only what Free allows and leaves /.well-known/ alone", () => {
  const rule = blockRule(BASELINE.zone.blockPaths);
  assert.equal(rule.action, "block");
  assert.ok(!/ matches |~/.test(rule.expression), "no regular expressions on Free");
  assert.match(rule.expression, /^\(lower\(http\.request\.uri\.path\) contains "\/\.env" or /);
  assert.match(rule.expression, /and not starts_with\(http\.request\.uri\.path, "\/\.well-known\/"\)$/);
  for (const p of BASELINE.audit.secretPaths) {
    assert.ok(BASELINE.zone.blockPaths.contains.some(c => p.toLowerCase().includes(c)), `${p} is blocked at the edge`);
  }
  assert.throws(() => blockRule({ description: "x", contains: ['/a" or true or "'] }), /bad path/);
  assert.throws(() => blockRule({ description: "x", contains: ["/.ENV"] }), /lower case/);
});

test("values: TXT quoting, and a path that would change the rule's meaning is refused", () => {
  assert.equal(txtValue('"v=spf1 " "-all"'), "v=spf1 -all");
  assert.equal(txtValue("v=spf1 -all"), "v=spf1 -all");
  assert.throws(() => pathExpression(['/a" or true or "']), /bad path/);
  assert.throws(() => pathExpression(["a"]), /bad path/);
});

test("the command line plans from a replay, never writes from one, and needs a token otherwise", async () => {
  const dir = mkdtempSync(join(tmpdir(), "zone-"));
  const file = join(dir, "replay.json");
  writeFileSync(file, JSON.stringify(fresh()));
  const lines = [];
  assert.equal(await main(["--replay", file], { env: {}, log: l => lines.push(l) }), 0);
  const out = lines.join("\n");
  assert.match(out, /^Zone saqrcorp\.tech \(pending, Free Website\)/);
  assert.match(out, /Would change \d+:/);
  assert.match(out, /PATCH \/zones\/:zone\/settings\/min_tls_version \{"value":"1\.2"\}/);
  assert.match(out, /For the owner:/);
  await assert.rejects(main(["--replay", file, "--apply"], { env: {} }), /cannot run from a replay/);
  await assert.rejects(main([], { env: {} }), /CLOUDFLARE_API_TOKEN/);
  await assert.rejects(main(["--replay", file, "--dmarc-policy", "strict"], { env: {} }), /none, quarantine or reject/);
});

test("apply sends the planned calls with the token, and stops at the first refusal", async () => {
  const replay = await done();
  replay[`GET /zones/${Z}/settings/min_tls_version`] = ok({ value: "1.0" });
  replay[`GET /zones/${Z}/settings/tls_1_3`] = ok({ value: "off" });
  const sent = [];
  const fetchFn = async (url, init) => {
    const path = url.replace("https://api.cloudflare.com/client/v4", "");
    sent.push(`${init.method} ${path} ${init.headers.authorization}`);
    if (init.method == "GET") {
      const a = replay[`GET ${path}`] ?? missing;
      return new Response(JSON.stringify(a.body), { status: a.status });
    }
    const refuse = path.endsWith("tls_1_3");
    return new Response(JSON.stringify({ success: !refuse, errors: refuse ? [{ message: "no" }] : [], result: {} }), { status: refuse ? 400 : 200 });
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetchFn;
  try {
    const lines = [];
    const code = await main(["--apply"], { env: { CLOUDFLARE_API_TOKEN: "t0k" }, log: l => lines.push(l) });
    assert.equal(code, 1);
    assert.ok(sent.every(s => s.endsWith("Bearer t0k")));
    assert.ok(sent.some(s => s.startsWith(`PATCH /zones/${Z}/settings/min_tls_version`)));
    assert.match(lines.join("\n"), /FAILED \[tls\] tls_1_3/);
  } finally {
    globalThis.fetch = realFetch;
  }
});
