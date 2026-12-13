/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The waitlist for the planned paid terms (site/worker/waitlist.mjs and its
// pages in site/build.mjs): what a join keeps, that joining again changes
// nothing, the honeypot, the hourly limit, the owner's read route, and both
// languages' pages. A real SQLite database from the migration stands in for D1.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { statePage, waitlistPage, WAITLIST_STATES, page } from "../site/build.mjs";
import { content } from "../site/content.mjs";
import worker from "../site/worker/index.mjs";
import { FEATURES, LIMITS, cleanEmail, handleEntries, handleJoin, network } from "../site/worker/waitlist.mjs";

const MIGRATION = readFileSync(new URL("../site/migrations/0001_waitlist.sql", import.meta.url), "utf8");
const NOW = Date.parse("2026-12-13T12:00:00Z");
const ORIGIN = "https://secure.sshield.workers.dev";
const TOKEN = "t".repeat(40);

// A D1-shaped database over node:sqlite: run, first, all and batch.
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(MIGRATION);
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
    rows: () => sqlite.prepare("SELECT * FROM waitlist ORDER BY email, feature").all(),
  };
}

function post(fields, { ip = "203.0.113.7", origin = ORIGIN } = {}) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of [value].flat()) body.append(key, v);
  }
  const headers = { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip };
  if (origin) headers.origin = origin;
  return new Request(`${ORIGIN}/waitlist/join`, { method: "POST", headers, body });
}

const good = { lang: "en", email: "  Ops@Example.COM ", tier: "business", feature: ["hourly", "dpa"], company: "Example Ltd" };
const where = res => new URL(res.headers.get("location")).pathname;

test("a join keeps the email, tier, company, features, language and date, then sends to the thank-you page", async () => {
  const db = makeDb();
  const res = await handleJoin(post(good), { DB: db }, { now: NOW });
  assert.equal(res.status, 303);
  assert.equal(where(res), "/waitlist/thanks/");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(
    db.rows().map(r => ({ ...r })),
    ["dpa", "hourly"].map(feature => ({
      email: "ops@example.com",
      feature,
      tier: "business",
      company: "Example Ltd",
      locale: "en",
      joined_at: NOW,
      invited_at: null,
    }))
  );
  // Nothing about the sender is kept with the rows.
  assert.doesNotMatch(JSON.stringify(db.rows()), /203\.0\.113/);
});

test("joining again keeps the first date and answers the same", async () => {
  const db = makeDb();
  const first = await handleJoin(post(good), { DB: db }, { now: NOW });
  const again = await handleJoin(post({ ...good, tier: "enterprise", feature: ["hourly", "feed"] }), { DB: db }, { now: NOW + 60_000 });
  assert.equal(again.status, first.status);
  assert.equal(where(again), where(first));
  const rows = db.rows();
  assert.deepEqual(rows.map(r => r.feature), ["dpa", "feed", "hourly"]);
  const hourly = rows.find(r => r.feature == "hourly");
  assert.equal(hourly.joined_at, NOW);
  assert.equal(hourly.tier, "business");
  assert.equal(rows.find(r => r.feature == "feed").joined_at, NOW + 60_000);
});

test("the email, tier and features are checked against fixed rules", async () => {
  assert.equal(cleanEmail(" A.B@Example.org "), "a.b@example.org");
  for (const bad of ["", "no-at", "a@b", "a@@b.com", "a b@c.com", "a@b..com", "<a@b.com>", `${"a".repeat(65)}@b.com`, `a@${"b".repeat(250)}.com`, 42]) {
    assert.equal(cleanEmail(bad), null, String(bad));
  }
  const db = makeDb();
  const cases = [
    { ...good, email: "not an email" },
    { ...good, tier: "gold" },
    { ...good, tier: undefined },
    { ...good, feature: [] },
    { ...good, feature: ["hourly", "everything"] },
  ];
  for (const fields of cases) {
    const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
    const res = await handleJoin(post(clean), { DB: db }, { now: NOW });
    assert.equal(res.status, 303);
    assert.equal(where(res), "/waitlist/check/");
  }
  assert.equal(db.rows().length, 0);
  const ar = await handleJoin(post({ ...good, lang: "ar", tier: "x" }), { DB: db }, { now: NOW });
  assert.equal(where(ar), "/ar/waitlist/check/");
});

test("a form from another origin, or with no Origin, is refused", async () => {
  const db = makeDb();
  assert.equal((await handleJoin(post(good, { origin: "https://evil.example" }), { DB: db }, { now: NOW })).status, 403);
  assert.equal((await handleJoin(post(good, { origin: null }), { DB: db }, { now: NOW })).status, 403);
  assert.equal(db.rows().length, 0);
});

test("a filled honeypot answers like a join and keeps nothing", async () => {
  const db = makeDb();
  const res = await handleJoin(post({ ...good, lang: "ar", website: "https://spam.example" }), { DB: db }, { now: NOW });
  assert.equal(res.status, 303);
  assert.equal(where(res), "/ar/waitlist/thanks/");
  assert.equal(db.rows().length, 0);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM waitlist_limits").get().n, 0);
});

test("a network gets five joins an hour, then the busy page, and the counts go with the hour", async () => {
  const db = makeDb();
  for (let i = 0; i < LIMITS.perAddressPerHour; i++) {
    const res = await handleJoin(post({ ...good, email: `p${i}@example.com` }), { DB: db }, { now: NOW + i });
    assert.equal(where(res), "/waitlist/thanks/", `join ${i}`);
  }
  const sixth = await handleJoin(post({ ...good, email: "p6@example.com" }), { DB: db }, { now: NOW + 10 });
  assert.equal(where(sixth), "/waitlist/busy/");
  // Another address in the same IPv6 /64 is the same network.
  assert.equal(network("2001:db8:1:2::5"), network("2001:db8:1:2:aa::9"));
  const v6 = { ip: "2001:db8:1:2::5" };
  for (let i = 0; i < LIMITS.perAddressPerHour; i++) await handleJoin(post({ ...good, email: `v${i}@example.com` }, v6), { DB: db }, { now: NOW });
  assert.equal(where(await handleJoin(post(good, { ip: "2001:db8:1:2:aa::9" }), { DB: db }, { now: NOW })), "/waitlist/busy/");
  // Another network is not held back.
  assert.equal(where(await handleJoin(post(good, { ip: "198.51.100.1" }), { DB: db }, { now: NOW })), "/waitlist/thanks/");
  assert.equal(db.rows().filter(r => r.email == "p6@example.com").length, 0);
  // The address is never stored, only a keyed hash; old hours and their keys go.
  const kept = JSON.stringify(db.sqlite.prepare("SELECT * FROM waitlist_limits").all());
  assert.doesNotMatch(kept, /203\.0\.113|2001:db8|198\.51/);
  const later = await handleJoin(post({ ...good, email: "late@example.com" }), { DB: db }, { now: NOW + 2 * 3_600_000 });
  assert.equal(where(later), "/waitlist/thanks/");
  const hours = db.sqlite.prepare("SELECT DISTINCT hour FROM waitlist_salts").all().map(r => r.hour);
  assert.deepEqual(hours, [Math.floor((NOW + 2 * 3_600_000) / 3_600_000)]);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM waitlist_limits WHERE hour < ?").get(Math.floor(NOW / 3_600_000) + 1).n, 0);
});

test("without a database the form says it could not be saved", async () => {
  assert.equal(where(await handleJoin(post(good), {}, { now: NOW })), "/waitlist/busy/");
});

test("the read route is 404 without the secret, and JSON or CSV with it", async () => {
  const db = makeDb();
  await handleJoin(post({ ...good, company: "=HYPERLINK(1)" }), { DB: db }, { now: NOW });
  const get = (auth, query = "") =>
    new Request(`${ORIGIN}/waitlist/entries${query}`, { headers: auth ? { authorization: auth } : {} });
  for (const [env, auth] of [
    [{ DB: db, WAITLIST_READ_TOKEN: TOKEN }, null],
    [{ DB: db, WAITLIST_READ_TOKEN: TOKEN }, "Bearer wrong-token-of-a-good-length-xxxxxxxx"],
    [{ DB: db, WAITLIST_READ_TOKEN: TOKEN }, `Basic ${TOKEN}`],
    [{ DB: db }, `Bearer ${TOKEN}`],
    [{ DB: db, WAITLIST_READ_TOKEN: "short" }, "Bearer short"],
  ]) {
    const res = await handleEntries(get(auth), env);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  const env = { DB: db, WAITLIST_READ_TOKEN: TOKEN };
  const json = await handleEntries(get(`Bearer ${TOKEN}`), env);
  assert.equal(json.status, 200);
  assert.equal(json.headers.get("cache-control"), "no-store");
  const body = await json.json();
  assert.equal(body.people, 1);
  assert.equal(body.rows, 2);
  assert.deepEqual(body.entries[0], {
    email: "ops@example.com",
    company: "=HYPERLINK(1)",
    tier: "business",
    feature: "dpa",
    locale: "en",
    joinedAt: "2026-12-13T12:00:00.000Z",
    invitedAt: null,
  });
  const csv = await handleEntries(get(`Bearer ${TOKEN}`, "?format=csv"), env);
  assert.match(csv.headers.get("content-type"), /^text\/csv/);
  const lines = (await csv.text()).trim().split("\r\n");
  assert.equal(lines[0], "email,company,tier,feature,locale,joined_at,invited_at");
  // A cell a spreadsheet would run is written as text.
  assert.equal(lines[1], `ops@example.com,'=HYPERLINK(1),business,dpa,en,${NOW},`);
});

test("the Worker runs the two waitlist routes and leaves the rest to the assets", async () => {
  const db = makeDb();
  const env = { DB: db, ASSETS: { fetch: async () => new Response("asset") } };
  assert.equal(await (await worker.fetch(new Request(`${ORIGIN}/waitlist/`), env)).text(), "asset");
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/waitlist/entries`), env)).status, 404);
  assert.equal((await worker.fetch(new Request(`${ORIGIN}/waitlist/join`), env)).status, 405);
  const wrangler = readFileSync(new URL("../site/wrangler.toml", import.meta.url), "utf8");
  assert.match(wrangler, /run_worker_first = \["\/waitlist\/join", "\/waitlist\/entries"\]/);
});

test("both languages show every feature, not on sale, with a form that works without script", () => {
  for (const lang of ["en", "ar"]) {
    const t = content[lang];
    const html = waitlistPage(lang);
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${t.dir}">`));
    assert.match(html, /<form class="wl-form" method="post" action="\/waitlist\/join"/);
    assert.ok(html.includes(`<input type="hidden" name="lang" value="${lang}">`));
    const boxes = [...html.matchAll(/name="feature" value="([a-z]+)"/g)].map(m => m[1]);
    assert.deepEqual(boxes, [...FEATURES]);
    assert.equal(html.split(t.waitlist.status).length - 1, FEATURES.length);
    assert.match(html, /name="tier" value="business" required/);
    assert.match(html, /name="tier" value="enterprise"/);
    assert.match(html, /type="email" name="email" required maxlength="254"/);
    assert.match(html, /name="company" maxlength="120"/);
    assert.match(html, /<div class="wl-trap" aria-hidden="true">[\s\S]*name="website" tabindex="-1"/);
    assert.ok(html.includes("saqrcorp@gmail.com"));
    assert.doesNotMatch(html, /\son[a-z]+=|[$€£]\s?\d|\bprice:/i);
    assert.ok(html.includes(`hreflang="${lang == "en" ? "ar" : "en"}" lang`));
    for (const state of WAITLIST_STATES) {
      const s = statePage(lang, state);
      assert.match(s, /<meta name="robots" content="noindex">/);
      assert.ok(s.includes(t.waitlist.states[state].title.replaceAll('"', "&quot;")), `${lang} ${state}`);
      assert.ok(s.includes(`href="${t.waitlist.path}"`));
    }
    // The main page links the waitlist from the planned and licence sections, and the privacy section says what it keeps.
    const home = page(lang);
    assert.equal(home.split(`href="${t.waitlist.path}"`).length - 1, 2, lang);
    assert.ok(home.includes(t.privacy.waitlist), lang);
  }
  assert.equal(content.en.waitlist.path, "/waitlist/");
  assert.equal(content.ar.waitlist.path, "/ar/waitlist/");
});
