/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Publishing SShield's bundle: the server's address, its Worker config, the
// sources it ships, and the tool that fetches the last bundle for the drop
// guard (tools/previous.mjs, .github/workflows/shield-publish.yml).
// Run: node --test test/

import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TEST_PUBLIC_KEY } from "../lib/rules.mjs";
import { buildManifest } from "../tools/build.mjs";
import { buildEmergency } from "../tools/emergency.mjs";
import { fetchPrevious } from "../tools/previous.mjs";
import { listLive } from "../tools/check-live.mjs";
import { signPayload, testPrivateKey } from "../tools/sign.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const KEYS = [TEST_PUBLIC_KEY];
const NOW = Date.parse("2026-12-11T12:00:00Z");
const ALLOW = { whole: new Set(), shared: new Set(), above: new Set() };

test("the server every client reads is the shield Worker, at the host where the signed bundle is live", () => {
  const { server } = JSON.parse(read("server.json"));
  assert.equal(server, "https://sadim-shield.sqr.workers.dev/");
  const config = read("wrangler.toml");
  assert.match(config, /^name = "sadim-shield"$/m);
  assert.match(config, /^workers_dev = true$/m);
  assert.match(config, /^directory = "\.\/dist"$/m);
  // Assets only: no script that could run, no database.
  assert.doesNotMatch(config, /^\s*main\s*=/m);
  assert.doesNotMatch(config, /d1_databases|kv_namespaces|r2_buckets/);
});

test("the dangerous sources are Phishing.Database and SShield's own crawler", () => {
  const sources = JSON.parse(read("sources.json")).lists;
  const dangerous = sources.filter(s => s.category == "dangerous");
  assert.ok(dangerous.some(s => s.url.startsWith("https://raw.githubusercontent.com/Phishing-Database/")));
  for (const s of dangerous) {
    assert.match(
      s.url,
      /^https:\/\/(raw\.githubusercontent\.com\/Phishing-Database\/Phishing\.Database\/|sadim-shield-crawler\.sshield\.workers\.dev\/verdicts\.txt$)/,
      s.id
    );
  }
  // The crawler's list adds to the others: a crawler that is down never stops
  // a publish.
  const crawler = dangerous.find(s => s.id == "crawler-dangerous");
  assert.equal(crawler.optional, true);
  assert.equal(crawler.tokenEnv, "SHIELD_CRAWLER_TOKEN");
});

test("an empty optional list is left out of the bundle, and a filled one ships", () => {
  const source = (id, extra = {}) => ({
    id,
    title: id,
    category: "dangerous",
    trusted: false,
    entries: "hosts",
    source: "https://lists.example/",
    licence: "MIT",
    licenceUrl: "https://lists.example/LICENSE",
    ...extra,
  });
  const build = crawlerText =>
    buildManifest({
      sources: [source("phish"), source("crawler", { optional: true })],
      texts: new Map([
        ["phish", "bad.example\n"],
        ["crawler", crawlerText],
      ]),
      canaries: { block: [], allow: [] },
      now: NOW,
      serial: 1,
      allowlist: ALLOW,
    }).manifest.lists.map(l => l.id);
  assert.deepEqual(build(""), ["phish"]);
  assert.deepEqual(build("worse.example\n"), ["phish", "crawler"]);
});

/** A server holding one bundle signed with the TEST key, as fetch sees it. */
function served({ tamper = false, key = testPrivateKey(), now = NOW, emergency, emergencyKey = key } = {}) {
  const sources = [
    {
      id: "phish",
      title: "Phish",
      category: "dangerous",
      trusted: false,
      entries: "hosts",
      source: "https://lists.example/",
      licence: "MIT",
      licenceUrl: "https://lists.example/LICENSE",
    },
  ];
  const { manifest, files } = buildManifest({
    sources,
    texts: new Map([["phish", "bad.example\n"]]),
    canaries: { block: [], allow: [] },
    now,
    serial: 7,
    allowlist: ALLOW,
  });
  const byPath = new Map(manifest.lists.map(l => [`/${l.path}`, files.get(l.sha256) + (tamper ? "x\n" : "")]));
  byPath.set("/manifest.json", signPayload(key, manifest));
  if (emergency) {
    byPath.set("/emergency.json", signPayload(emergencyKey, buildEmergency(emergency.entries, { serial: 3, now: NOW, ...emergency.options })));
  }
  return {
    manifest,
    fetchImpl: async url => {
      const body = byPath.get(new URL(url).pathname);
      return body === undefined
        ? { status: 404, ok: false }
        : { status: 200, ok: true, text: async () => body };
    },
  };
}

const tmp = () => mkdtempSync(join(tmpdir(), "shield-previous-"));

test("the last bundle is downloaded for build.mjs --previous", async () => {
  const { manifest, fetchImpl } = served();
  const dir = tmp();
  const got = await fetchPrevious({ server: "https://shield.test/", dir, keys: KEYS, fetchImpl });
  assert.equal(got.serial, 7);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "manifest.payload.json"), "utf8")), manifest);
  assert.match(readFileSync(join(dir, manifest.lists[0].path), "utf8"), /^# Sadim SShield dangerous list phish/);
});

test("a server with no bundle yet is not an error", async () => {
  const dir = tmp();
  const fetchImpl = async () => ({ status: 404, ok: false });
  assert.equal(await fetchPrevious({ server: "https://shield.test/", dir, keys: KEYS, fetchImpl }), null);
});

test("an unsigned, wrongly signed or altered bundle is refused", async () => {
  const dir = tmp();
  await assert.rejects(
    fetchPrevious({ server: "https://shield.test/", dir, keys: [], fetchImpl: served().fetchImpl }),
    /not signed by a pinned key/
  );
  await assert.rejects(
    fetchPrevious({ server: "https://shield.test/", dir, keys: KEYS, fetchImpl: served({ tamper: true }).fetchImpl }),
    /does not match its manifest/
  );
  await assert.rejects(
    fetchPrevious({ server: "http://shield.test/", dir, keys: KEYS, fetchImpl: served().fetchImpl }),
    /not https/
  );
});

const RULE = [{ rule: "||bad.example^", reason: { en: "Bad", ar: "سيئ" } }];

test("an emergency file in force with rules is kept for the next deploy", async () => {
  const { fetchImpl } = served({ emergency: { entries: RULE } });
  const dir = tmp();
  await fetchPrevious({ server: "https://shield.test/", dir, keys: KEYS, fetchImpl, now: NOW });
  assert.match(readFileSync(join(dir, "emergency.json"), "utf8"), /"signature"/);
});

test("an empty, expired or missing emergency file is not kept", async () => {
  for (const [emergency, now] of [
    [{ entries: [] }, NOW],
    [{ entries: RULE }, NOW + 30 * 86400e3],
    [undefined, NOW],
  ]) {
    const dir = tmp();
    await fetchPrevious({ server: "https://shield.test/", dir, keys: KEYS, fetchImpl: served({ emergency }).fetchImpl, now });
    assert.throws(() => readFileSync(join(dir, "emergency.json")), /ENOENT/);
  }
});

test("an emergency file not signed by a pinned key is refused", async () => {
  const emergencyKey = generateKeyPairSync("ed25519").privateKey;
  const { fetchImpl } = served({ emergency: { entries: RULE }, emergencyKey });
  await assert.rejects(
    fetchPrevious({ server: "https://shield.test/", dir: tmp(), keys: KEYS, fetchImpl }),
    /not signed by a pinned key/
  );
});

test("the workflow runs as often as a client checks, on main", () => {
  const hours = JSON.parse(read("server.json")).checkHours;
  assert.equal(hours, 6);
  const workflow = read(".github/workflows/shield-publish.yml");
  assert.match(workflow, /^    - cron: "17 0,6,12,18 \* \* \*"$/m);
  assert.match(workflow, /^  workflow_dispatch:$/m);
});

test("the bundle server answers with headers that let nothing in a list load or be framed", () => {
  const workflow = read(".github/workflows/shield-publish.yml");
  const lines = /printf '%s\\n' '\/\*' \\\n([\s\S]*?) > dist\/_headers/.exec(workflow)?.[1];
  assert.ok(lines, "the publish job writes dist/_headers");
  assert.match(lines, /X-Content-Type-Options: nosniff/);
  assert.match(lines, /Content-Security-Policy: default-src 'none'; frame-ancestors 'none'/);
  assert.ok(workflow.indexOf("> dist/_headers") < workflow.indexOf("wrangler@4.173.1 deploy"));
});

test("the list host's root answers with one static page, and the bundle the browser reads is unchanged by it", () => {
  const workflow = read(".github/workflows/shield-publish.yml");
  const page = read("tools/root-page.html");
  // It reaches the root of what is deployed, before wrangler runs.
  assert.match(workflow, /^ +cp tools\/root-page\.html dist\/index\.html$/m);
  assert.ok(workflow.indexOf("cp tools/root-page.html dist/index.html") < workflow.indexOf("wrangler@4.173.1 deploy"));
  // Static under a policy that loads nothing: no script, no style, no fetch.
  assert.doesNotMatch(page, /<script/i);
  assert.doesNotMatch(page, /\son[a-z]+=/i);
  assert.doesNotMatch(page, /\ssrc=/i);
  assert.doesNotMatch(page, /<link/i);
  assert.doesNotMatch(page, /<style/i);
  assert.doesNotMatch(page, /style=/i);
  // It points at the product, in both languages.
  const site = new URL(JSON.parse(read("server.json")).canonical.site).origin;
  assert.ok(page.includes(`href="${site}/"`), "the page links to the site");
  assert.ok(page.includes(`href="${site}/ar/"`), "and to its Arabic side");
  // And it is not part of the bundle: the manifest lists only what sources.json
  // names, built into files/, so the page never enters the artifact the client's
  // reads are checked against (edge/danger.mjs, tools/check-live.mjs).
  assert.ok(!read("sources.json").includes("root-page"), "the page is not a list");
  assert.doesNotMatch(workflow, /cp tools\/root-page\.html bundle\//, "it never enters the bundle artifact");
});

test("a feed that stopped is caught by the publishing window, not by the 7-day rule", async () => {
  // The manifest answers 200 whether it is an hour old or six days old, so the
  // 7-day rule alone says nothing for a week. The live check passes a window
  // sized to the publishing cadence; a release gate does not, because a release
  // may legitimately be built against yesterday's bundle.
  const { manifest, fetchImpl } = served();
  const read = async path => {
    const response = await fetchImpl(new URL(path, "https://shield.test/"));
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.text();
  };
  const issued = Date.parse(manifest.issued);
  const at = hours => issued + hours * 3600e3;

  const keys = [TEST_PUBLIC_KEY];
  const fresh = await listLive({ read, keys, now: at(9), publishingHours: 30 });
  assert.equal(fresh.ok, true, fresh.reason);

  const stale = await listLive({ read, keys, now: at(31), publishingHours: 30 });
  assert.equal(stale.ok, false);
  assert.match(stale.reason, /issued 31 hours ago/);
  assert.match(stale.reason, /publishing runs every 6 hours/);

  // With no window given the same bundle at 31 hours is accepted: that is the
  // release gate's behaviour and it must not change.
  assert.equal((await listLive({ read, keys, now: at(31) })).ok, true);
});

test("an old bundle can still be the previous one", async () => {
  // A pause in publishing longer than a bundle's life must not stop the next publish.
  const { fetchImpl } = served({ now: Date.parse("2020-01-01T00:00:00Z") });
  const got = await fetchPrevious({ server: "https://shield.test/", dir: tmp(), keys: KEYS, fetchImpl });
  assert.ok(Date.parse(got.expires) < Date.now());
});
