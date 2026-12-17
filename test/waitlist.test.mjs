/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The waitlist for the planned paid terms (site/worker/waitlist.mjs, its pages
// in site/build.mjs, waitlist/features.json): what a join keeps, the hourly
// limit, the confirm and leave links, Wasl's signed API (good, bad, stale and
// replayed signatures, the jobs, marking them sent, the counts), the daily
// prune and both languages' pages. A real SQLite database from the migrations
// stands in for D1.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { page, productsPage, statePage, WAITLIST_STATES, waitlistPage } from "../site/build.mjs";
import { content } from "../site/content.mjs";
import { SETTINGS, SITE } from "../lib/hosts.mjs";
import worker from "../site/worker/index.mjs";
import { CLIENT_IP_HEADER, visitorAddress } from "../site/worker/visitor.mjs";
import {
  APP,
  FEATURES,
  FEATURE_LIST,
  LIMITS,
  PAGE_CSP,
  PAGE_REFERRER,
  SIGNATURE_HEADER,
  WASL_KEY_URL,
  WASL_KEY_URLS,
  base64url,
  cleanEmail,
  handleApi,
  handleConfirm,
  handleJoin,
  handleLeave,
  monthsBefore,
  network,
  prune,
  readJoin,
  signedText,
  waslKeySource,
} from "../site/worker/waitlist.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const MIGRATIONS = ["0001_waitlist.sql", "0002_waitlist_automatic.sql"].map(f => read(`../site/migrations/${f}`));
const NOW = Date.parse("2026-12-13T12:00:00Z");
const DAY = 86_400_000;
// The page's public origin (server.json through lib/hosts.mjs): its canonical
// address, answered by the forwarder, which passes the browser's Origin on.
const ORIGIN = new URL(SITE).origin;
// The page Worker's own host, which the forwarder fetches and old links name.
const WORKER_ORIGIN = new URL(SETTINGS.site).origin;

// A D1-shaped database over node:sqlite: run, first, all and batch.
function makeDb({ migrations = MIGRATIONS } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  for (const sql of migrations) sqlite.exec(sql);
  const statement = (sql, args = []) => {
    const exec = () => {
      const s = sqlite.prepare(sql);
      if (/^\s*select/i.test(sql)) return { results: s.all(...args), meta: { changes: 0 } };
      return { results: [], meta: { changes: Number(s.run(...args).changes) } };
    };
    return {
      bind: (...more) => statement(sql, more),
      run: async () => exec(),
      first: async () => sqlite.prepare(sql).get(...args) ?? null,
      all: async () => exec(),
      exec,
    };
  };
  return {
    sqlite,
    prepare: sql => statement(sql),
    batch: async list => {
      sqlite.exec("BEGIN");
      try {
        const out = list.map(s => s.exec());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
    rows: () => sqlite.prepare("SELECT * FROM waitlist ORDER BY email, feature").all().map(r => ({ ...r })),
  };
}

// The built waitlist and answer pages stand in for the static assets.
const ASSETS = {
  fetch: async request => {
    const path = new URL(request.url).pathname;
    const html = { headers: { "content-type": "text/html" } };
    if (/^(\/ar)?\/waitlist\/$/.test(path)) return new Response(waitlistPage(path.startsWith("/ar/") ? "ar" : "en"), html);
    const m = /^(\/ar)?\/waitlist\/([a-z]+)\/$/.exec(path);
    if (!m || !WAITLIST_STATES.includes(m[2])) return new Response("asset", { status: 200 });
    return new Response(statePage(m[1] ? "ar" : "en", m[2]), { headers: { "content-type": "text/html" } });
  },
};

function post(fields, { ip = "203.0.113.7", origin = ORIGIN } = {}) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of [value].flat()) body.append(key, v);
  }
  const headers = { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip };
  if (origin) headers.origin = origin;
  return new Request(`${ORIGIN}/waitlist/join`, { method: "POST", headers, body });
}

const good = { lang: "en", email: "  Ops@Example.COM ", feature: ["hourly", "dpa"] };
const where = res => new URL(res.headers.get("location")).pathname;

// Wasl's side: an Ed25519 key pair, its public key as Wasl publishes it, and
// a signed request.
async function wasl() {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const published = base64url(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
  const fetches = [];
  const fetchKey = async url => {
    fetches.push(url);
    return new Response(`${published}\n`);
  };
  const key = waslKeySource({ fetch: fetchKey });
  async function signed(method, pathAndQuery, { body = "", at = NOW, sign = pair.privateKey, alter = s => s } = {}) {
    const url = `${ORIGIN}${pathAndQuery}`;
    const seconds = String(Math.floor(at / 1000));
    const text = alter(await signedText(method, url, seconds, body));
    const signature = base64url(new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, sign, new TextEncoder().encode(text))));
    const init = { method, headers: { [SIGNATURE_HEADER]: `${seconds}.${signature}` } };
    if (body) init.body = body;
    return new Request(url, init);
  }
  return { key, signed, fetches, pair };
}

const tokenOf = (db, email, feature) => db.sqlite.prepare("SELECT token FROM waitlist WHERE email = ? AND feature = ?").get(email, feature).token;

test("waitlist/features.json names the app and each feature in both languages, with a link, closed until it ships", () => {
  assert.equal(APP, "sshield");
  assert.deepEqual(FEATURES, ["hourly", "feed", "limits", "badge", "support", "dpa"]);
  assert.equal(new Set(FEATURES).size, FEATURES.length);
  for (const f of FEATURE_LIST) {
    assert.deepEqual(Object.keys(f).sort(), ["id", "link", "name", "open"]);
    assert.ok(f.name.en && f.name.ar, f.id);
    assert.match(f.link, /^https:\/\//, f.id);
    assert.equal(typeof f.open, "boolean", f.id);
    assert.doesNotMatch(f.name.en + f.name.ar, /[\u2013\u2014]/);
  }
  // Nothing is on sale yet; a pull request that ships a feature sets its open.
  assert.ok(FEATURE_LIST.every(f => f.open === false));
});

test("a join keeps one unconfirmed row per feature with its own token, then sends to the thank-you page", async () => {
  const db = makeDb();
  const res = await handleJoin(post(good), { DB: db }, { now: NOW });
  assert.equal(res.status, 303);
  assert.equal(where(res), "/waitlist/thanks/");
  assert.equal(res.headers.get("cache-control"), "no-store");
  const rows = db.rows();
  assert.deepEqual(
    rows.map(({ id, token, ...r }) => r),
    ["dpa", "hourly"].map(feature => ({
      email: "ops@example.com",
      feature,
      lang: "en",
      state: "unconfirmed",
      created_at: NOW,
      confirm_mailed_at: null,
      notified_at: null,
    }))
  );
  for (const r of rows) assert.match(r.token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(rows[0].token, rows[1].token);
  assert.doesNotMatch(JSON.stringify(rows), /203\.0\.113/);
});

test("joining again keeps the first row and answers the same", async () => {
  const db = makeDb();
  const first = await handleJoin(post(good), { DB: db }, { now: NOW });
  const token = tokenOf(db, "ops@example.com", "hourly");
  const again = await handleJoin(post({ ...good, lang: "ar", feature: ["hourly", "feed"] }), { DB: db }, { now: NOW + 60_000 });
  assert.equal(new URL(again.headers.get("location")).pathname.replace(/^\/ar/, ""), where(first));
  const rows = db.rows();
  assert.deepEqual(rows.map(r => r.feature), ["dpa", "feed", "hourly"]);
  const hourly = rows.find(r => r.feature == "hourly");
  assert.equal(hourly.created_at, NOW);
  assert.equal(hourly.lang, "en");
  assert.equal(hourly.token, token);
  assert.equal(rows.find(r => r.feature == "feed").lang, "ar");
});

test("the email and features are checked against fixed rules", async () => {
  assert.equal(cleanEmail(" A.B@Example.org "), "a.b@example.org");
  for (const bad of ["", "no-at", "a@b", "a@@b.com", "a b@c.com", "a@b..com", "<a@b.com>", `${"a".repeat(65)}@b.com`, `a@${"b".repeat(250)}.com`, 42]) {
    assert.equal(cleanEmail(bad), null, String(bad));
  }
  const db = makeDb();
  const env = { DB: db, ASSETS };
  // A field in error brings the form back, filled in, with the error beside
  // the field (WCAG 3.3.1): the field is aria-invalid and described by it.
  const again = async fields => {
    const res = await handleJoin(post(fields), env, { now: NOW });
    assert.equal(res.status, 400);
    assert.equal(res.headers.get("content-security-policy"), PAGE_CSP);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const html = await res.text();
    assert.equal((html.match(/<form /g) ?? []).length, 1);
    return html;
  };
  const emailError = 'aria-invalid="true" aria-describedby="wl-email-error"';
  const featuresError = '<fieldset class="wl-features" aria-describedby="wl-features-error">';

  const badEmail = await again({ ...good, email: "not an email" });
  assert.ok(badEmail.includes(`<p class="wl-error" id="wl-email-error">`));
  assert.ok(badEmail.includes(content.en.waitlist.form.errors.email.split("{example}")[0]));
  assert.ok(badEmail.includes(`value="not an email" ${emailError} autofocus>`));
  assert.ok(!badEmail.includes(featuresError));
  // What was ticked stays ticked.
  for (const f of FEATURES) assert.equal(badEmail.includes(`value="${f}" checked`), good.feature.includes(f), f);

  const noFeature = await again({ ...good, feature: [] });
  assert.ok(noFeature.includes(featuresError));
  assert.ok(noFeature.includes(`<p class="wl-error" id="wl-features-error">`));
  assert.ok(noFeature.includes(content.en.waitlist.form.errors.features));
  assert.ok(noFeature.includes(`value="${FEATURES[0]}" aria-invalid="true" autofocus>`));
  // The email as typed, trimmed.
  assert.ok(noFeature.includes('value="Ops@Example.COM"'));
  assert.ok(!noFeature.includes(emailError));

  const unknown = await again({ ...good, feature: ["hourly", "everything"] });
  assert.ok(unknown.includes(featuresError));
  assert.ok(unknown.includes('value="hourly" checked aria-invalid="true" autofocus>'));

  // Both wrong: both say so, and focus goes to the first, the features.
  const both = await again({ lang: "en", email: "", feature: [] });
  assert.ok(both.includes(featuresError));
  assert.ok(both.includes(`spellcheck="false" id="wl-email" ${emailError}>`));

  // What was typed goes back escaped.
  const hostile = await again({ ...good, email: '"><script>alert(1)</script>' });
  assert.doesNotMatch(hostile, /<script>alert/);
  assert.ok(hostile.includes('value="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"'));
  assert.equal(db.rows().length, 0);

  const ar = await handleJoin(post({ ...good, lang: "ar", feature: "x" }), env, { now: NOW });
  const arHtml = await ar.text();
  assert.match(arHtml, /<html lang="ar" dir="rtl">/);
  assert.ok(arHtml.includes(content.ar.waitlist.form.errors.features));
  // Without the built page to write into, the check page.
  assert.equal(where(await handleJoin(post({ ...good, feature: [] }), { DB: db }, { now: NOW })), "/waitlist/check/");
  // A post that is not the form at all.
  const odd = new Request(`${ORIGIN}/waitlist/join`, { method: "POST", headers: { origin: ORIGIN, "content-type": "text/plain" }, body: "x" });
  assert.equal(where(await handleJoin(odd, env, { now: NOW })), "/waitlist/check/");

  // The form written again posts like the first one: a browser sends Origin
  // only under the assets' Referrer-Policy, never under no-referrer.
  const res = await handleJoin(post({ ...good, email: "still not" }), env, { now: NOW });
  assert.equal(res.headers.get("referrer-policy"), PAGE_REFERRER);
  assert.ok(read("../site/public/_headers").includes(`Referrer-Policy: ${PAGE_REFERRER}\n`));
  // What that browser sends then is taken, and lands on the thanks page.
  const retry = await handleJoin(post(good), env, { now: NOW });
  assert.equal(retry.status, 303);
  assert.match(retry.headers.get("location"), /\/waitlist\/thanks\/$/);
});

test("a form from another origin, or with no Origin, is refused; a filled honeypot keeps nothing", async () => {
  const db = makeDb();
  assert.equal((await handleJoin(post(good, { origin: "https://evil.example" }), { DB: db }, { now: NOW })).status, 403);
  assert.equal((await handleJoin(post(good, { origin: null }), { DB: db }, { now: NOW })).status, 403);
  const trap = await handleJoin(post({ ...good, lang: "ar", website: "https://spam.example" }), { DB: db }, { now: NOW });
  assert.equal(where(trap), "/ar/waitlist/thanks/");
  assert.equal(db.rows().length, 0);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM waitlist_limits").get().n, 0);
  assert.equal(where(await handleJoin(post(good), {}, { now: NOW })), "/waitlist/busy/");
});

test("a network gets five joins an hour, then the busy page, and the counts go with the hour", async () => {
  const db = makeDb();
  for (let i = 0; i < LIMITS.perAddressPerHour; i++) {
    const res = await handleJoin(post({ ...good, email: `p${i}@example.com` }), { DB: db }, { now: NOW + i });
    assert.equal(where(res), "/waitlist/thanks/", `join ${i}`);
  }
  assert.equal(where(await handleJoin(post({ ...good, email: "p6@example.com" }), { DB: db }, { now: NOW + 10 })), "/waitlist/busy/");
  assert.equal(network("2001:db8:1:2::5"), network("2001:db8:1:2:aa::9"));
  assert.equal(where(await handleJoin(post(good, { ip: "198.51.100.1" }), { DB: db }, { now: NOW })), "/waitlist/thanks/");
  assert.equal(db.rows().filter(r => r.email == "p6@example.com").length, 0);
  assert.doesNotMatch(JSON.stringify(db.sqlite.prepare("SELECT * FROM waitlist_limits").all()), /203\.0\.113|198\.51/);
});

test("Wasl's API answers only a good signature, made in the last 5 minutes, once", async () => {
  const db = makeDb();
  const env = { DB: db };
  const w = await wasl();
  const other = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const call = (request, opts = {}) => handleApi(request, env, { now: NOW, key: w.key, ...opts });

  const ok = await w.signed("GET", "/waitlist/api/entries");
  assert.equal((await call(ok)).status, 200);
  // The same request again is a replay.
  assert.equal((await call(ok.clone())).status, 404);
  // Wasl adds a random n, so two alike requests in one second are two signed
  // texts and both answer; the same n again is a replay.
  const n1 = await w.signed("GET", "/waitlist/api/pending?limit=5&n=k3Jq9xLw");
  const n2 = await w.signed("GET", "/waitlist/api/pending?limit=5&n=Zp0eR7mA");
  assert.equal((await call(n1)).status, 200);
  assert.equal((await call(n2)).status, 200);
  assert.equal((await call(await w.signed("GET", "/waitlist/api/pending?limit=5&n=Zp0eR7mA"))).status, 404);
  // The seen record is the signed text's sha256, never the signature.
  const seen = db.sqlite.prepare("SELECT signed FROM waitlist_api_seen").all().map(r => r.signed);
  const want = async q => createHash("sha256").update(await signedText("GET", `${ORIGIN}/waitlist/api/${q}`, String(Math.floor(NOW / 1000)), "")).digest("hex");
  assert.ok(seen.includes(await want("pending?limit=5&n=k3Jq9xLw")));
  assert.ok(seen.includes(await want("entries")));

  const refused = {
    unsigned: new Request(`${ORIGIN}/waitlist/api/entries`),
    malformed: new Request(`${ORIGIN}/waitlist/api/entries`, { headers: { [SIGNATURE_HEADER]: "123.abc" } }),
    otherKey: await w.signed("GET", "/waitlist/api/entries", { sign: other.privateKey }),
    otherPath: await w.signed("GET", "/waitlist/api/entries", { alter: s => s.replace("/entries", "/pending") }),
    otherQuery: await w.signed("GET", "/waitlist/api/pending?limit=5", { alter: s => s.replace("limit=5", "limit=50") }),
    otherMethod: await w.signed("GET", "/waitlist/api/entries", { alter: s => s.replace(/^GET/, "POST") }),
    otherBody: await w.signed("POST", "/waitlist/api/sent", { body: '{"ids":[]}', alter: s => s.replace(/[0-9a-f]{64}$/, "0".repeat(64)) }),
    stale: await w.signed("GET", "/waitlist/api/entries", { at: NOW - LIMITS.skewMs - 1000 }),
    future: await w.signed("GET", "/waitlist/api/entries", { at: NOW + LIMITS.skewMs + 1000 }),
    unknownRoute: await w.signed("GET", "/waitlist/api/everything"),
    unsignedRevenue: new Request(`${ORIGIN}/waitlist/api/revenue`),
  };
  for (const [name, request] of Object.entries(refused)) {
    const res = await call(request);
    assert.equal(res.status, 404, name);
    assert.equal(res.headers.get("cache-control"), "no-store", name);
  }
  // Inside the window is fine.
  assert.equal((await call(await w.signed("GET", "/waitlist/api/entries", { at: NOW - LIMITS.skewMs + 1000 }))).status, 200);
  // Without the database, or when Wasl's key cannot be read, nothing answers.
  assert.equal((await handleApi(await w.signed("GET", "/waitlist/api/entries"), {}, { now: NOW, key: w.key })).status, 404);
  const down = waslKeySource({ fetch: async () => new Response("", { status: 503 }) });
  assert.equal((await call(await w.signed("GET", "/waitlist/api/entries"), { key: down })).status, 404);
  const short = waslKeySource({ fetch: async () => new Response(base64url(new Uint8Array(16))) });
  assert.equal((await call(await w.signed("GET", "/waitlist/api/entries"), { key: short })).status, 404);
  // The public key is fetched from Wasl once an hour.
  assert.deepEqual(w.fetches, [WASL_KEY_URL]);
  await w.key(NOW + LIMITS.keyCacheMs + 1);
  assert.equal(w.fetches.length, 2);
  // Seen texts go after 10 minutes.
  await call(await w.signed("GET", "/waitlist/api/entries", { at: NOW + LIMITS.seenMs + 60_000 }), { now: NOW + LIMITS.seenMs + 60_000 });
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM waitlist_api_seen").get().n, 1);
});

test("the jobs: one confirm mail per sign-up, an open mail per confirmed row once its feature opens, oldest first", async () => {
  const db = makeDb();
  const env = { DB: db, ASSETS };
  const w = await wasl();
  let at = NOW;
  const api = async (method, path, { body = "", features = FEATURE_LIST } = {}) => {
    at += 1000;
    const res = await handleApi(await w.signed(method, path, { body, at }), env, { now: at, key: w.key, features });
    assert.equal(res.status, 200, path);
    return res.json();
  };
  await handleJoin(post({ ...good, lang: "ar", email: "a@example.com", feature: ["hourly", "feed"] }), env, { now: NOW });
  await handleJoin(post({ ...good, email: "b@example.com", feature: ["hourly"] }, { ip: "198.51.100.2" }), env, { now: NOW + 5 });

  const { app, jobs } = await api("GET", "/waitlist/api/pending?limit=10&n=r4nd0m");
  assert.equal(app, "sshield");
  assert.equal(jobs.length, 2);
  const [a, b] = jobs;
  const aRows = db.rows().filter(r => r.email == "a@example.com").sort((x, y) => x.id - y.id);
  const aToken = aRows[0].token;
  // Sadim's job shape: confirm:<row>, feature is the id, featureName and featureLink.
  assert.deepEqual(a, {
    id: `confirm:${aRows[0].id}`,
    kind: "confirm",
    email: "a@example.com",
    lang: "ar",
    feature: aRows[0].feature,
    featureName: new Intl.ListFormat("ar", { type: "conjunction" }).format(["قوائم كل ساعة", "موجز الزاحف"]),
    featureLink: FEATURE_LIST[0].link,
    confirmUrl: `${ORIGIN}/waitlist/confirm?t=${aToken}`,
    leaveUrl: `${ORIGIN}/waitlist/leave?t=${aToken}`,
  });
  assert.match(a.id, /^confirm:\d+$/);
  assert.equal(b.email, "b@example.com");
  assert.equal(b.lang, "en");
  assert.equal(b.feature, "hourly");
  assert.equal(b.featureName, "Hourly lists");
  // The limit, oldest first.
  assert.deepEqual((await api("GET", "/waitlist/api/pending?limit=1")).jobs.map(j => j.email), ["a@example.com"]);

  // A list with an id that is not a job id is refused whole.
  for (const body of ["{}", JSON.stringify({ ids: [a.id, "nonsense"] }), JSON.stringify({ ids: ["confirm:1,2"] }), JSON.stringify({ ids: [7] })]) {
    at += 1000;
    const bad = await handleApi(await w.signed("POST", "/waitlist/api/sent", { body, at }), env, { now: at, key: w.key });
    assert.equal(bad.status, 400, body);
  }
  assert.ok(db.rows().every(r => r.confirm_mailed_at == null));

  // Marked sent, a's one confirm job covers both of a's rows; it is not asked for again.
  assert.deepEqual(await api("POST", "/waitlist/api/sent", { body: JSON.stringify({ ids: [a.id, b.id, "open:999"] }) }), { updated: 3 });
  assert.deepEqual((await api("GET", "/waitlist/api/pending?limit=10")).jobs, []);
  assert.ok(db.rows().every(r => r.confirm_mailed_at != null && r.state == "unconfirmed"));

  // a confirms; b does not. A feature still closed sends nothing.
  const confirmed = await handleConfirm(new Request(a.confirmUrl), env, { now: NOW + DAY });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.headers.get("content-security-policy"), PAGE_CSP);
  assert.match(await confirmed.text(), /<html lang="ar"[\s\S]*أنت في قائمة الانتظار/);
  assert.deepEqual(db.rows().map(r => [r.email, r.feature, r.state]), [
    ["a@example.com", "feed", "confirmed"],
    ["a@example.com", "hourly", "confirmed"],
    ["b@example.com", "hourly", "unconfirmed"],
  ]);
  assert.deepEqual((await api("GET", "/waitlist/api/pending")).jobs, []);

  // hourly opens: one open mail for a's confirmed hourly row, none for b.
  const opened = FEATURE_LIST.map(f => (f.id == "hourly" ? { ...f, open: true } : f));
  const open = (await api("GET", "/waitlist/api/pending", { features: opened })).jobs;
  const aHourly = db.rows().find(r => r.email == "a@example.com" && r.feature == "hourly");
  assert.deepEqual(open, [
    {
      id: `open:${aHourly.id}`,
      kind: "open",
      email: "a@example.com",
      lang: "ar",
      feature: "hourly",
      featureName: "قوائم كل ساعة",
      featureLink: FEATURE_LIST[0].link,
      confirmUrl: `${ORIGIN}/waitlist/confirm?t=${aHourly.token}`,
      leaveUrl: `${ORIGIN}/waitlist/leave?t=${aHourly.token}`,
    },
  ]);
  assert.deepEqual(await api("POST", "/waitlist/api/sent", { body: JSON.stringify({ ids: [open[0].id] }) }), { updated: 1 });
  assert.equal(db.rows().find(r => r.id == aHourly.id).state, "notified");
  const notifiedAt = at;
  assert.equal(db.rows().find(r => r.id == aHourly.id).notified_at, notifiedAt);
  assert.deepEqual((await api("GET", "/waitlist/api/pending", { features: opened })).jobs, []);

  // What SShield could earn, for Wasl's /admin: planned, unpriced, nothing sponsored.
  assert.deepEqual(await api("GET", "/waitlist/api/revenue"), {
    streams: [{ id: "hosted-tiers", state: "planned", switchName: null, priced: false }],
    sponsored: null,
    plans: [],
    keys: [],
  });

  // The counts and rows for Wasl's /admin, in Sadim's shape.
  const list = await api("GET", "/waitlist/api/entries", { features: opened });
  assert.deepEqual(Object.keys(list), ["app", "features", "counts", "rows"]);
  assert.equal(list.app, "sshield");
  assert.deepEqual(list.features, opened);
  assert.deepEqual(list.counts.hourly, { unconfirmed: 1, confirmed: 0, notified: 1 });
  assert.deepEqual(list.counts.feed, { unconfirmed: 0, confirmed: 1, notified: 0 });
  assert.deepEqual(list.counts.dpa, { unconfirmed: 0, confirmed: 0, notified: 0 });
  assert.equal(list.rows.length, 3);
  assert.deepEqual(list.rows.find(r => r.state == "notified"), {
    email: "a@example.com",
    feature: "hourly",
    state: "notified",
    created_at: new Date(NOW).toISOString(),
    confirm_mailed_at: list.rows.find(r => r.state == "notified").confirm_mailed_at,
    notified_at: new Date(notifiedAt).toISOString(),
  });
});

test("the leave link asks on GET and deletes every row of the email on POST, the button's or a one-click", async () => {
  const db = makeDb();
  const env = { DB: db, ASSETS };
  await handleJoin(post({ ...good, lang: "ar", email: "a@example.com", feature: ["hourly", "feed", "dpa"] }), env, { now: NOW });
  await handleJoin(post({ ...good, email: "b@example.com" }, { ip: "198.51.100.2" }), env, { now: NOW });
  const token = tokenOf(db, "a@example.com", "feed");
  const url = `${ORIGIN}/waitlist/leave?t=${token}`;

  // A mail scanner opening the link (GET or HEAD) deletes nothing.
  for (const method of ["GET", "HEAD"]) {
    const ask = await worker.fetch(new Request(url, { method }), env);
    assert.equal(ask.status, 200, method);
    assert.equal(ask.headers.get("cache-control"), "no-store");
    assert.equal(ask.headers.get("content-security-policy"), PAGE_CSP);
  }
  assert.equal(db.rows().length, 5);
  const html = await (await handleLeave(new Request(url), env)).text();
  assert.match(html, /<html lang="ar"/);
  // One button, posting the same token to the same path; nothing else to submit.
  const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map(m => m[0]);
  assert.deepEqual(forms, [
    `<form class="wl-leave" method="post" action="/waitlist/leave?t=${token}"><button class="btn btn-gold" type="submit"><span>${content.ar.waitlist.states.leaving.button}</span></button></form>`,
  ]);
  assert.doesNotMatch(html, /__TOKEN__/);

  // The button posts a form with no fields; the email's rows go at once.
  const leave = await worker.fetch(new Request(url, { method: "POST", headers: { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded" }, body: "" }), env);
  assert.equal(leave.status, 200);
  assert.match(await leave.text(), /<html lang="ar"[\s\S]*لم يعد بريدك في قائمة الانتظار/);
  assert.deepEqual([...new Set(db.rows().map(r => r.email))], ["b@example.com"]);

  // RFC 8058: the mail client posts List-Unsubscribe=One-Click, with no Origin.
  const oneClick = new Request(`${ORIGIN}/waitlist/leave?t=${tokenOf(db, "b@example.com", "dpa")}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "List-Unsubscribe=One-Click",
  });
  const res = await worker.fetch(oneClick, env);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /You left the waitlist\./);
  assert.equal(db.rows().length, 0);

  // A used or unknown link says so, in the browser's language.
  const again = await handleLeave(new Request(oneClick.url, { headers: { "accept-language": "ar-EG,ar;q=0.9" } }), env);
  assert.match(await again.text(), /<html lang="ar"[\s\S]*لم يعد هذا الرابط يعمل/);
  for (const t of ["", "short", "x".repeat(43) + "!"]) {
    assert.match(await (await handleConfirm(new Request(`${ORIGIN}/waitlist/confirm?t=${t}`), env)).text(), /This link no longer works\./);
  }
  assert.equal((await handleConfirm(new Request(`${ORIGIN}/waitlist/confirm?t=x`, { method: "POST" }), env)).status, 405);
  assert.equal((await handleLeave(new Request(`${ORIGIN}/waitlist/leave?t=x`, { method: "PUT" }), env)).status, 405);
});

test("the daily prune deletes unconfirmed rows 7 days after their confirm mail, never before it went, and rows 12 months after their open mail", async () => {
  const db = makeDb();
  const insert = db.sqlite.prepare(
    "INSERT INTO waitlist (email, feature, lang, state, token, created_at, confirm_mailed_at, notified_at) VALUES (?, 'hourly', 'en', ?, ?, ?, ?, ?)"
  );
  const rows = [
    ["mailed-8d@x.com", "unconfirmed", NOW - 9 * DAY, NOW - 8 * DAY, null, false],
    ["mailed-6d@x.com", "unconfirmed", NOW - 30 * DAY, NOW - 6 * DAY, null, true],
    // While Wasl's sender is not live, sign-ups wait however old they are.
    ["never-mailed-8d@x.com", "unconfirmed", NOW - 8 * DAY, null, null, true],
    ["never-mailed-400d@x.com", "unconfirmed", NOW - 400 * DAY, null, null, true],
    ["never-mailed-1d@x.com", "unconfirmed", NOW - DAY, null, null, true],
    ["confirmed-old@x.com", "confirmed", NOW - 400 * DAY, NOW - 400 * DAY, null, true],
    ["notified-13m@x.com", "notified", NOW - 500 * DAY, NOW - 500 * DAY, monthsBefore(NOW, 13), false],
    ["notified-12m-1d@x.com", "notified", NOW - 500 * DAY, NOW - 500 * DAY, monthsBefore(NOW, 12) - DAY, false],
    ["notified-11m@x.com", "notified", NOW - 500 * DAY, NOW - 500 * DAY, monthsBefore(NOW, 11), true],
  ];
  rows.forEach(([email, state, created, mailed, notified], i) => insert.run(email, state, `token-${i}`.padEnd(43, "x"), created, mailed, notified));
  db.sqlite.prepare("INSERT INTO waitlist_api_seen (signed, at) VALUES ('old', ?), ('new', ?)").run(NOW - LIMITS.seenMs - 1, NOW);
  assert.deepEqual(await prune(db, NOW), { unconfirmed: 1, notified: 2 });
  assert.deepEqual(
    db.rows().map(r => r.email).sort(),
    rows.filter(r => r[5]).map(r => r[0]).sort()
  );
  assert.deepEqual(db.sqlite.prepare("SELECT signed FROM waitlist_api_seen").all().map(r => r.signed), ["new"]);
  assert.equal(monthsBefore(Date.parse("2027-03-31T00:00:00Z"), 12), Date.parse("2026-03-31T00:00:00Z"));
});

test("rows from before the migration keep their email, feature, language and date and start unconfirmed", () => {
  const db = makeDb({ migrations: MIGRATIONS.slice(0, 1) });
  db.sqlite
    .prepare("INSERT INTO waitlist (email, feature, tier, company, locale, joined_at, invited_at) VALUES (?, ?, 'business', 'Co', ?, ?, NULL)")
    .run("old@example.com", "dpa", "ar", NOW - DAY);
  db.sqlite.exec(MIGRATIONS[1]);
  const [row] = db.rows();
  assert.deepEqual({ ...row, token: undefined }, {
    id: 1,
    email: "old@example.com",
    feature: "dpa",
    lang: "ar",
    state: "unconfirmed",
    token: undefined,
    created_at: NOW - DAY,
    confirm_mailed_at: null,
    notified_at: null,
  });
  assert.match(row.token, /^[0-9a-f]{64}$/);
  assert.doesNotMatch(JSON.stringify(db.sqlite.prepare("PRAGMA table_info(waitlist)").all()), /tier|company|invited_at/);
});

test("the Worker runs the waitlist's paths and the hourly prune, and leaves the rest to the assets", async () => {
  const db = makeDb();
  const env = { DB: db, ASSETS };
  assert.match(await (await worker.fetch(new Request(`${ORIGIN}/waitlist/`), env)).text(), /<form class="wl-form"/);
  assert.equal(await (await worker.fetch(new Request(`${ORIGIN}/waitlist/entries`), env)).text(), "asset");
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/waitlist/api/entries`), env)).status, 404);
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/waitlist/join`), env)).status, 405);
  const waits = [];
  await worker.scheduled({ scheduledTime: NOW }, env, { waitUntil: p => waits.push(p) });
  assert.equal(waits.length, 1);
  await waits[0];
  const wrangler = read("../site/wrangler.toml");
  // The script runs for every path but the files, so it can move a direct visit to
  // a page; the waitlist's paths are among those it runs for.
  assert.match(wrangler, /run_worker_first = \["\/\*", /);
  assert.doesNotMatch(wrangler, /"!\/waitlist/);
  const forwarded = { "cf-worker": SETTINGS.zone, "cf-connecting-ip": "2a06:98c0:3600::103" };
  assert.equal(await (await worker.fetch(new Request(`${WORKER_ORIGIN}/ar/`, { headers: forwarded }), env)).text(), "asset");
  // Every hour, so a rate-limit key is gone within two hours of its hour even when nobody joins, as the page says.
  assert.match(wrangler, /\[triggers\]\ncrons = \["\d+ \* \* \* \*"\]/);
  assert.doesNotMatch(wrangler, /send_email|RESEND|WAITLIST_READ_TOKEN/);
  // The pages this script answers with carry the assets' policy.
  assert.ok(read("../site/public/_headers").includes(`Content-Security-Policy: ${PAGE_CSP}\n`));
  // Opening a feature deploys the page, so Wasl's next run sees it.
  assert.match(read("../.github/workflows/shield-site-deploy.yml"), /- "waitlist\/\*\*"/);
});

test("both languages show every feature, with no planning status, and a form that works without script and says what is sent", () => {
  const sent = {
    en: ["We send you one email to confirm, then one when each feature you chose opens.", "Every email has a link to leave."],
    ar: ["نرسل إليك رسالةً واحدة لتأكيد بريدك، ثم رسالةً حين تُتاح كل ميزة اخترتها.", "في كل رسالة رابطٌ للخروج من القائمة."],
  };
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = waitlistPage(lang);
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${t.dir}">`));
    assert.match(html, /<form class="wl-form" method="post" action="\/waitlist\/join"/);
    assert.ok(html.includes(`<input type="hidden" name="lang" value="${lang}">`));
    const boxes = [...html.matchAll(/name="feature" value="([a-z]+)"/g)].map(m => m[1]);
    assert.deepEqual(boxes, [...FEATURES]);
    for (const f of FEATURE_LIST) assert.ok(html.includes(`<span class="wl-name">${f.name[lang]}</span>`), f.id);
    // No "not on sale yet" or "once it is built": the page says what the terms hold.
    assert.doesNotMatch(html, /on sale|once it is built|للبيع|حين تُبنى/i);
    assert.match(html, /type="email" name="email" required maxlength="254"/);
    // The email's label names its field; the empty form shows no error.
    assert.match(html, /<label class="wl-label" for="wl-email">/);
    assert.doesNotMatch(html, /aria-invalid|autofocus|wl-error/);
    assert.doesNotMatch(html, /name="(tier|company)"/);
    assert.match(html, /<div class="wl-trap" aria-hidden="true">[\s\S]*name="website" tabindex="-1"/);
    for (const line of sent[lang]) assert.ok(html.includes(line), line);
    // Leaving is a link in every email, not a letter to write.
    assert.doesNotMatch(JSON.stringify(t.waitlist), /write to|اكتب إلى/i);
    assert.doesNotMatch(html, /\son[a-z]+=|[$€£]\s?\d|\bprice:/i);
    for (const state of WAITLIST_STATES) {
      const s = statePage(lang, state);
      assert.match(s, /<meta name="robots" content="noindex">/);
      assert.ok(s.includes(t.waitlist.states[state].title.replaceAll('"', "&quot;")), `${lang} ${state}`);
      assert.ok(s.includes(`href="${t.waitlist.path}"`));
    }
    // The products page links it once, from its links; the home page links
    // the products page from one line, never the waitlist from the first
    // screen or a bar under the header (owner, 2026-12-16 and 2026-12-17).
    const home = page(lang);
    assert.ok(!home.includes(`href="${t.waitlist.path}"`), lang);
    assert.ok(home.indexOf(`href="${t.use.path}"`, home.indexOf('id="use"')) > 0, lang);
    assert.doesNotMatch(home, /notice-link|class="notice/, lang);
    const products = productsPage(lang);
    assert.equal(products.split(`href="${t.waitlist.path}"`).length - 1, 1, lang);
    assert.ok(products.includes(t.use.waitlist), lang);
  }
  assert.equal(content.en.waitlist.path, "/waitlist/");
  assert.equal(content.ar.waitlist.path, "/ar/waitlist/");
});

test("task first: the form says the minimum readJoin checks before it is sent, not only in the error after (owner, 2026-12-16)", () => {
  // The Worker refuses a join with no feature ticked.
  const none = readJoin(new URLSearchParams({ lang: "en", email: "ops@example.com" }));
  assert.equal(none.problems.features, true);
  const said = { en: /at least one/, ar: /واحدةً على الأقل/ };
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    assert.match(t.waitlist.form.features, said[lang], lang);
    // The empty form shows it as the features' legend, before any box and the button.
    const html = waitlistPage(lang);
    const legend = html.indexOf(`<legend class="wl-legend">${t.waitlist.form.features}</legend>`);
    assert.ok(legend > 0, lang);
    assert.ok(legend < html.indexOf('name="feature"') && legend < html.indexOf('class="btn btn-gold wl-submit"'), lang);
    assert.doesNotMatch(html, /wl-error/, lang);
  }
});

test("a join through the forwarder or on the workers.dev host is accepted and stays on the host it came from", async () => {
  for (const [at, origin] of [
    [ORIGIN, ORIGIN],
    [WORKER_ORIGIN, WORKER_ORIGIN],
    // The forwarder fetches the workers.dev host and passes the browser's Origin on.
    [WORKER_ORIGIN, ORIGIN],
  ]) {
    const db = makeDb();
    const body = new URLSearchParams({ lang: "ar", email: "a@example.com", feature: "dpa" });
    const headers = { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "203.0.113.9", origin };
    const res = await handleJoin(new Request(`${at}/waitlist/join`, { method: "POST", headers, body }), { DB: db }, { now: NOW });
    assert.equal(res.status, 303, `${at} from ${origin}`);
    assert.equal(res.headers.get("location"), `${origin}/ar/waitlist/thanks/`);
    assert.equal(db.rows().length, 1);
  }
});

test("x-saqr-client-ip counts only on a subrequest from a Worker on Saqr Tech's zone", async () => {
  const zone = SETTINGS.zone;
  const ask = headers => visitorAddress(new Request(`${WORKER_ORIGIN}/waitlist/join`, { headers }));
  const workers = "2a06:98c0:3600::103";
  assert.match(zone, /^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  assert.equal(ask({ "cf-connecting-ip": "203.0.113.7" }), "203.0.113.7");
  assert.equal(ask({ "cf-connecting-ip": workers, "cf-worker": zone, [CLIENT_IP_HEADER]: "198.51.100.4" }), "198.51.100.4");
  // Sent by a visitor, or by a Worker on another zone: not trusted.
  assert.equal(ask({ "cf-connecting-ip": "203.0.113.7", [CLIENT_IP_HEADER]: "198.51.100.4" }), "203.0.113.7");
  assert.equal(ask({ "cf-connecting-ip": workers, "cf-worker": "other.example", [CLIENT_IP_HEADER]: "198.51.100.4" }), workers);
  assert.equal(ask({ "cf-connecting-ip": workers, "cf-worker": `x.${zone}`, [CLIENT_IP_HEADER]: "198.51.100.4" }), workers);
  // CF-Worker on a connection from outside Cloudflare's Workers range: not trusted either.
  assert.equal(ask({ "cf-connecting-ip": "203.0.113.7", "cf-worker": zone, [CLIENT_IP_HEADER]: "198.51.100.4" }), "203.0.113.7");
  assert.equal(ask({ "cf-connecting-ip": "2a06:98d0::1", "cf-worker": zone, [CLIENT_IP_HEADER]: "198.51.100.4" }), "2a06:98d0::1");
  assert.equal(ask({ "cf-connecting-ip": "2a06:98c7:ffff::1", "cf-worker": zone, [CLIENT_IP_HEADER]: "198.51.100.4" }), "198.51.100.4");
  // Forwarded without the header: the address Cloudflare gave.
  assert.equal(ask({ "cf-connecting-ip": workers, "cf-worker": zone }), workers);

  // Through the forwarder, two visitors are two networks; without the zone they would share one.
  const db = makeDb();
  const join = async (ip, i) => {
    const body = new URLSearchParams({ lang: "en", email: `v${i}@example.com`, feature: "dpa" });
    const headers = { "content-type": "application/x-www-form-urlencoded", origin: ORIGIN, "cf-connecting-ip": workers, "cf-worker": zone, [CLIENT_IP_HEADER]: ip };
    return where(await handleJoin(new Request(`${WORKER_ORIGIN}/waitlist/join`, { method: "POST", headers, body }), { DB: db }, { now: NOW }));
  };
  for (let i = 0; i < LIMITS.perAddressPerHour; i++) assert.equal(await join("203.0.113.50", i), "/waitlist/thanks/");
  assert.equal(await join("203.0.113.50", 99), "/waitlist/busy/");
  assert.equal(await join("198.51.100.60", 100), "/waitlist/thanks/");
});

test("a direct visit to a page on the workers.dev host moves to the canonical address; the forwarder's request, files and the waitlist stay", async () => {
  const env = { DB: makeDb(), ASSETS };
  const ask = (path, init = {}) => worker.fetch(new Request(`${WORKER_ORIGIN}${path}`, init), env);
  const zone = SETTINGS.zone;
  const forwarder = { "cf-worker": zone, "cf-connecting-ip": "2a06:98c0:3600::103" };
  assert.notEqual(ORIGIN, WORKER_ORIGIN);

  for (const method of ["GET", "HEAD"]) {
    const res = await ask("/ar/?ref=a&b=2", { method });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("location"), `${ORIGIN}/ar/?ref=a&b=2`);
    assert.equal(res.headers.get("cache-control"), "public, max-age=3600");
  }
  assert.equal((await ask("/")).headers.get("location"), `${ORIGIN}/`);
  assert.equal((await ask("/waitlist/thanks/")).headers.get("location"), `${ORIGIN}/waitlist/thanks/`);

  // The forwarder's own request is served, so nothing loops; a visitor cannot pass as it.
  assert.equal(await (await ask("/ar/", { headers: forwarder })).text(), "asset");
  assert.equal((await ask("/ar/", { headers: { "cf-worker": zone, "cf-connecting-ip": "203.0.113.7" } })).status, 301);
  assert.equal((await ask("/ar/", { headers: { "cf-worker": "other.example", "cf-connecting-ip": "2a06:98c0:3600::103" } })).status, 301);
  assert.equal((await ask("/ar/", { headers: { "cf-worker": zone, "cf-connecting-ip": "2a06:98d0::1" } })).status, 301);
  // On the canonical address (as a test or a later route would ask it): never moved.
  assert.equal(await (await worker.fetch(new Request(`${ORIGIN}/ar/`), env)).text(), "asset");

  // Files, /.well-known/ and the badge keep answering on the old host.
  for (const path of ["/styles.css", "/badge/secured-by-sshield.svg", "/.well-known/security.txt", "/robots.txt", "/ar/manifest.webmanifest"]) {
    assert.equal(await (await ask(path)).text(), "asset", path);
  }
  // Other methods are never moved.
  assert.notEqual((await ask("/ar/", { method: "POST" })).status, 301);
  // The waitlist answers on the old host: the links in emails already sent and Wasl's signed API.
  assert.equal((await ask("/waitlist/join")).status, 405);
  assert.equal((await ask("/waitlist/api/entries")).status, 404);
  for (const path of ["/waitlist/confirm", "/waitlist/leave"]) assert.notEqual((await ask(path)).status, 301, path);
});

test("Wasl's key is read at its address on the domain, and at its workers.dev address when that cannot be read", async () => {
  assert.equal(WASL_KEY_URL, new URL(".well-known/saqr-waitlist-key", SETTINGS.wasl).href);
  assert.deepEqual(WASL_KEY_URLS, [WASL_KEY_URL, new URL(".well-known/saqr-waitlist-key", SETTINGS.previous.wasl).href]);
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const published = base64url(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
  const asked = [];
  const key = waslKeySource({
    fetch: async url => {
      asked.push(url);
      return url == WASL_KEY_URLS[0] ? new Response("", { status: 522 }) : new Response(published);
    },
  });
  assert.ok(await key(NOW));
  assert.deepEqual(asked, WASL_KEY_URLS);
});
