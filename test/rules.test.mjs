/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SShield's bundle rules and publishing tools, with no browser.
// Run: node --test test/

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BundleError,
  LIMITS,
  TEST_PUBLIC_KEY,
  failedCanaries,
  hidingSheet,
  inRollout,
  isNewer,
  listsForLevel,
  parseEmergency,
  parseManifest,
  sha256Hex,
  shrunkLists,
  siteOf,
  splitSelectors,
  updateNotes,
  emergencyNotes,
  verifyEnvelope,
} from "../lib/rules.mjs";
import { rawPublicKey, signPayload, testPrivateKey, verifyFile } from "../tools/sign.mjs";
import {
  DEFAULT_DAYS,
  assertFollows,
  buildManifest,
  diffRules,
  firstHost,
  refuseListUrl,
  ruleDomain,
  ruleLines,
} from "../tools/build.mjs";
import { buildEmergency, emergencyCheck, firstDangerousHost, writeEmergencyCheck } from "../tools/emergency.mjs";
import { buildFeed } from "../tools/feed.mjs";
import { fetchList, readLocalList, refusedHost } from "../tools/fetch.mjs";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const NOW = Date.parse("2026-12-11T12:00:00Z");
const DAY = 86400e3;

const SOURCES = [
  {
    id: "ads",
    title: "Ad list",
    category: "ads",
    trusted: false,
    source: "https://lists.example/",
    licence: "CC0-1.0",
    licenceUrl: "https://lists.example/licence",
  },
  {
    id: "track",
    title: "Tracker list",
    category: "trackers",
    trusted: false,
    source: "https://lists.example/",
    licence: "CC0-1.0",
    licenceUrl: "https://lists.example/licence",
  },
  {
    id: "noise",
    title: "Annoyance list",
    category: "annoyances",
    trusted: true,
    source: "https://lists.example/",
    licence: "CC0-1.0",
    licenceUrl: "https://lists.example/licence",
  },
];
const CANARIES = {
  block: [{ list: "ads", url: "https://ads.example/a.js", source: "https://site.example/", type: "script" }],
  allow: [{ url: "https://site.example/", source: "https://site.example/", type: "document" }],
};

function texts(extra = {}) {
  return new Map(
    Object.entries({
      ads: "! Title: Ads\n||ads.example^\n||banner.example^$image\nsite.example##.ad\n",
      track: "||track.example^$third-party\n",
      noise: "##.cookie-notice\n",
      ...extra,
    })
  );
}

function bundle(opts = {}) {
  return buildManifest({ sources: SOURCES, texts: texts(), canaries: CANARIES, now: NOW, ...opts });
}

test("the TEST key in the rules is the one the tools sign with", () => {
  assert.equal(rawPublicKey(testPrivateKey()), TEST_PUBLIC_KEY);
});

test("a signed manifest verifies with the TEST key and parses", async () => {
  const { manifest } = bundle();
  const text = signPayload(testPrivateKey(), manifest);
  const verified = await verifyEnvelope(text, [TEST_PUBLIC_KEY], LIMITS.manifestBytes);
  assert.deepEqual(verified.payload, manifest);
  assert.equal(parseManifest(verified.payload, { now: NOW }).serial, 1);
  assert.match(await verifyFile(text, { test: true, now: NOW }), /^ok: bundle 1, 3 lists/);
});

test("signatures fail closed", async () => {
  const { manifest } = bundle();
  const text = signPayload(testPrivateKey(), manifest);
  // No keys: nothing verifies, as in a build with no pinned key.
  assert.equal(await verifyEnvelope(text, [], LIMITS.manifestBytes), null);
  // Another key.
  const { privateKey } = generateKeyPairSync("ed25519");
  assert.equal(await verifyEnvelope(text, [rawPublicKey(privateKey)], LIMITS.manifestBytes), null);
  // A changed payload.
  const envelope = JSON.parse(text);
  const tampered = { ...manifest, serial: 99 };
  envelope.payload = Buffer.from(JSON.stringify(tampered)).toString("base64");
  assert.equal(await verifyEnvelope(JSON.stringify(envelope), [TEST_PUBLIC_KEY], LIMITS.manifestBytes), null);
  // Too large, not JSON, wrong version, bad base64, a broken key.
  assert.equal(await verifyEnvelope(text, [TEST_PUBLIC_KEY], 10), null);
  assert.equal(await verifyEnvelope("not json", [TEST_PUBLIC_KEY], 1e6), null);
  assert.equal(await verifyEnvelope(JSON.stringify({ ...JSON.parse(text), v: 2 }), [TEST_PUBLIC_KEY], 1e6), null);
  assert.equal(await verifyEnvelope(JSON.stringify({ v: 1, payload: "%%%", signature: "%%%" }), [TEST_PUBLIC_KEY], 1e6), null);
  assert.ok(await verifyEnvelope(text, ["broken", TEST_PUBLIC_KEY], LIMITS.manifestBytes), "a bad key is skipped");
  await assert.rejects(verifyFile(text, { test: false, now: NOW }), /no pinned key/);
});

test("the signed bundle carries lists only, and a bundle that names resources is ignored", () => {
  // The update key signs the blocking lists and nothing else: the build refuses
  // to put a resources file in a bundle at all, which is where the exclusion
  // lives. The client tolerates the field for the publish interval in which the
  // deployed bundle still carries one, and does nothing with it: the browser
  // compiles the stand-ins and scriptlets that travel with its own build
  // (docs/SHIELD.md section 6.7).
  assert.throws(() => bundle({ resources: "[]" }), /carries lists only/);

  const good = bundle().manifest;
  assert.equal(good.resources, undefined, "a built bundle names no resources");
  assert.deepEqual([...bundle().files.keys()].filter(h => !new Set(good.lists.map(l => l.sha256)).has(h)), []);

  // A well-formed one from the bundle that is still deployed is accepted...
  const carrying = {
    ...structuredClone(good),
    resources: { path: "files/x.json", sha256: "a".repeat(64), bytes: 2, source: "https://x.example/", licence: "GPL-3.0", licenceUrl: "https://x.example/L" },
  };
  assert.equal(parseManifest(carrying, { now: NOW }).serial, good.serial);
  // ...and a malformed one is still refused, so the field is validated rather
  // than waved through.
  assert.throws(
    () => parseManifest({ ...structuredClone(carrying), resources: { path: "files/x.json", bytes: 2 } }, { now: NOW }),
    /resources/
  );
});

test("every dangerous list gets a canary, so the phishing path is proven", () => {
  // The canary is the only end-to-end check that a compiled bundle refuses
  // something, and it runs twice: in the publish job before signing, and in
  // every browser before it installs. A dangerous list with no canary means
  // the phishing path can break and nothing says so (docs/SHIELD.md 6.6).
  const dangerous = {
    id: "phish",
    title: "Phishing hosts",
    category: "dangerous",
    entries: "hosts",
    trusted: true,
    source: "https://lists.example/",
    licence: "CC0-1.0",
    licenceUrl: "https://lists.example/licence",
  };
  const { manifest } = buildManifest({
    sources: [...SOURCES, dangerous],
    texts: texts({ phish: "# header\n# Kept 2; dropped 0\nphish-one.example\nphish-two.example\n" }),
    canaries: CANARIES,
    now: NOW,
  });
  const canary = manifest.canaries.block.find(c => c.list == "phish");
  assert.deepEqual(canary, {
    list: "phish",
    url: "https://phish-one.example/",
    source: "https://example.com/",
    type: "document",
  });
  // The browser's own check understands it: a page load of that host, refused
  // only when the list compiled as a dangerous one.
  const only = { block: [canary], allow: [] };
  const check = (url, source, type) => ({ block: url == canary.url && type == "document" });
  assert.deepEqual(failedCanaries(check, only), []);
  assert.deepEqual(failedCanaries(() => ({ block: false }), only), ["not blocked: https://phish-one.example/"]);
  // The hand-written canaries stay, and a links-only list adds nothing it
  // cannot: its entries are hashes, not hosts.
  assert.ok(manifest.canaries.block.some(c => c.url == "https://ads.example/a.js"));
  assert.equal(firstHost("=abc123\n=def456\n"), null);
  assert.equal(firstHost("# header\nPhish.Example\n"), "Phish.Example");
});

test("the manifest's checks name the first problem", () => {
  const good = bundle().manifest;
  const bad = (change, pattern) =>
    assert.throws(() => parseManifest({ ...structuredClone(good), ...change }, { now: NOW }), e => {
      assert.ok(e instanceof BundleError);
      assert.match(e.message, pattern);
      return true;
    });
  bad({ format: 2 }, /format/);
  bad({ serial: 0 }, /serial/);
  bad({ serial: 1.5 }, /serial/);
  bad({ issued: "yesterday" }, /time/);
  bad({ expires: new Date(NOW - DAY).toISOString() }, /expired|not after/);
  bad({ issued: new Date(NOW + DAY).toISOString(), expires: new Date(NOW + 2 * DAY).toISOString() }, /future/);
  bad({ expires: new Date(NOW + 60 * DAY).toISOString() }, /longer than/);
  bad({ lists: [] }, /lists/);
  bad({ lists: [good.lists[0], good.lists[0]] }, /repeated/);
  bad({ lists: [{ ...good.lists[0], id: "emergency" }] }, /reserved/);
  bad({ lists: [{ ...good.lists[0], category: "politics" }] }, /category/);
  bad({ lists: [{ ...good.lists[0], path: "../../etc/passwd" }] }, /path/);
  bad({ lists: [{ ...good.lists[0], sha256: "abc" }] }, /sha256/);
  bad({ lists: [{ ...good.lists[0], bytes: LIMITS.listBytes + 1 }] }, /size/);
  bad({ lists: [{ ...good.lists[0], licenceUrl: "http://x" }] }, /licence/);
  bad({ lists: [{ ...good.lists[0], trusted: "yes" }] }, /trusted/);
  bad({ canaries: { block: [{ url: "x" }], allow: [] } }, /canary/);
  bad({ canaries: { block: [{ ...CANARIES.block[0], list: "gone" }], allow: [] } }, /canary/);
  bad({ changes: [{ list: "gone", added: 1, removed: 0 }] }, /change/);
  bad({ rollout: 0 }, /rollout/);
  bad({ rollout: 101 }, /rollout/);
  assert.throws(() => parseManifest(null), BundleError);
});

test("levels pick their lists; the user's disabled lists stay out", () => {
  const { manifest } = bundle();
  assert.deepEqual(listsForLevel(manifest, "standard").map(l => l.id), ["ads", "track"]);
  assert.deepEqual(listsForLevel(manifest, "strict").map(l => l.id), ["ads", "track", "noise"]);
  assert.deepEqual(listsForLevel(manifest, "strict", ["track"]).map(l => l.id), ["ads", "noise"]);
  assert.deepEqual(listsForLevel(manifest, "off"), []);
});

test("only a newer serial replaces the installed bundle", () => {
  assert.ok(isNewer(0, 1));
  assert.ok(isNewer(4, 5));
  assert.ok(!isNewer(5, 5));
  assert.ok(!isNewer(5, 4), "an old signed bundle cannot be served again");
  assert.ok(!isNewer(5, "6"));
});

test("a rollout takes the profiles below its percentage", () => {
  assert.ok(inRollout(undefined, 99));
  assert.ok(inRollout(10, 9));
  assert.ok(!inRollout(10, 10));
  assert.ok(inRollout(100, 99));
  assert.ok(!inRollout(10, -1));
});

test("the drop guard refuses a list that lost over 30% of its rules", () => {
  const previous = bundle();
  const before = { manifest: previous.manifest, texts: texts() };
  const lines = n => Array.from({ length: n }, (_, i) => `||r${i}.example^`).join("\n");
  const big = { manifest: bundle({ texts: texts({ ads: lines(100) }) }).manifest, texts: texts({ ads: lines(100) }) };
  assert.deepEqual(shrunkLists(big.manifest, bundle({ texts: texts({ ads: lines(70) }) }).manifest), []);
  assert.deepEqual(shrunkLists(big.manifest, bundle({ texts: texts({ ads: lines(69) }) }).manifest), ["ads"]);
  assert.throws(
    () => buildManifest({ sources: SOURCES, texts: texts({ ads: lines(50) }), previous: big, canaries: CANARIES, now: NOW }),
    /lost more than 30%/
  );
  assert.deepEqual(shrunkLists(null, previous.manifest), []);
  assert.equal(bundle({ previous: before }).manifest.serial, 2);
});

test("a bundle lives 7 days by default and only ever follows the published one", () => {
  const first = bundle({ serial: 1797598207 });
  assert.equal(DEFAULT_DAYS, 7);
  assert.equal(Date.parse(first.manifest.expires) - Date.parse(first.manifest.issued), 7 * DAY);
  assert.ok(DEFAULT_DAYS <= LIMITS.maxAgeDays, "inside what Sadim accepts");
  const previous = { manifest: first.manifest, texts: texts() };
  // The job's serial is the time in seconds; a clock that went back gives a
  // lower one, which every client would ignore.
  for (const serial of [1797598207, 1797598206, 1]) {
    assert.throws(() => bundle({ previous, serial }), /is not above the published bundle's 1797598207/, String(serial));
  }
  assert.equal(bundle({ previous, serial: 1797598208 }).manifest.serial, 1797598208);
  assert.throws(() => bundle({ previous, serial: 1797598208, now: NOW - 60e3 }), /before the published bundle's/);
  assert.doesNotThrow(() => assertFollows(null, first.manifest), "the first publish has nothing to follow");
});

test("the bundle names files by hash and counts changes", async () => {
  const first = bundle();
  const list = first.manifest.lists[0];
  assert.equal(list.path, `files/${list.sha256}.txt`);
  assert.equal(list.sha256, await sha256Hex(first.files.get(list.sha256)));
  assert.equal(list.rules, 3, "comments and headers are not rules");
  const next = bundle({
    previous: { manifest: first.manifest, texts: texts() },
    texts: texts({ ads: "||ads.example^\n||new.example^\n||new.example^$image\nfresh.example##.ad\n" }),
  });
  const change = next.manifest.changes.find(c => c.list == "ads");
  assert.equal(change.added, 3);
  assert.equal(change.removed, 2);
  assert.deepEqual(change.domains, ["new.example", "fresh.example"]);
});

test("rule lines and domains", () => {
  assert.deepEqual([...ruleLines("! c\n[Adblock Plus 2.0]\n# hosts comment\n##.ad\n#@#.ok\n0.0.0.0 x.example\n\n")], [
    "##.ad",
    "#@#.ok",
    "0.0.0.0 x.example",
  ]);
  assert.equal(ruleDomain("||ads.example.com^"), "ads.example.com");
  assert.equal(ruleDomain("@@||ok.example/path"), "ok.example");
  assert.equal(ruleDomain("news.example,other.example##.banner"), "news.example");
  assert.equal(ruleDomain("0.0.0.0 bad.example"), "bad.example");
  assert.equal(ruleDomain("/ads/*"), null);
  assert.deepEqual(diffRules(new Set(["a"]), new Set(["a"])), { added: 0, removed: 0, domains: [] });
});

test("canaries report what failed", () => {
  const check = url => ({ block: url.includes("ads") });
  assert.deepEqual(failedCanaries(check, CANARIES), []);
  assert.deepEqual(failedCanaries(() => ({ block: false }), CANARIES), ["not blocked: https://ads.example/a.js"]);
  assert.deepEqual(failedCanaries(() => ({ block: true }), CANARIES), ["blocked: https://site.example/"]);
});

test("emergency rules carry a reason in both languages and expire soon", () => {
  const reason = { en: "A fake update page spreading malware", ar: "صفحة تحديث مزيفة تنشر برامج ضارة" };
  const e = buildEmergency([{ rule: "||bad.example^", reason }], { serial: 3, now: NOW });
  assert.equal(e.rules, "||bad.example^");
  assert.deepEqual(emergencyNotes(e, "en"), ["Urgent rule: A fake update page spreading malware"]);
  assert.deepEqual(emergencyNotes(e, "ar"), ["قاعدة عاجلة: صفحة تحديث مزيفة تنشر برامج ضارة"]);
  // An empty file withdraws every rule.
  assert.equal(buildEmergency([], { serial: 4, now: NOW }).rules, "");
  assert.throws(() => buildEmergency([{ rule: "||x.example^", reason: { en: "x" } }], { serial: 5, now: NOW }), /ar/);
  assert.throws(() => buildEmergency([], { serial: 5, hours: 24 * 15, now: NOW }), /longer than 14 days/);
  assert.throws(() => buildEmergency([{ rule: "x".repeat(LIMITS.emergencyBytes + 1), reason }], { serial: 6, now: NOW }));
  assert.throws(
    () => parseEmergency({ ...e, entries: [{ rule: "||other.example^", reason }] }, { now: NOW }),
    /does not have/
  );
});

test("update notes in English and Arabic", () => {
  const first = bundle();
  const next = bundle({
    previous: { manifest: first.manifest, texts: texts() },
    texts: texts({ ads: "||ads.example^\n||banner.example^$image\nsite.example##.ad\n||new.example^\n" }),
  }).manifest;
  assert.deepEqual(updateNotes(next, "en"), ["Ad list: 1 new rule. Affects new.example"]);
  assert.deepEqual(updateNotes(next, "ar"), ["Ad list: قاعدة جديدة واحدة. تشمل new.example"]);
  const same = bundle({ previous: { manifest: first.manifest, texts: texts() } }).manifest;
  assert.deepEqual(updateNotes(same, "en"), ["No rule changes; the file was signed again"]);
  assert.deepEqual(updateNotes(same, "ar"), ["لا تغيير في القواعد؛ وُقّع الملف من جديد"]);
  const many = { ...next, changes: [{ list: "ads", added: 1234, removed: 5, domains: [] }] };
  assert.deepEqual(updateNotes(many, "en"), ["Ad list: 1,234 new, 5 removed"]);
  assert.match(updateNotes(many, "ar")[0], /^Ad list: 1,234 جديدة، وحُذفت 5$/);
});

test("the update log writes one number one way, in every branch and both languages", () => {
  const first = bundle();
  const next = bundle({
    previous: { manifest: first.manifest, texts: texts() },
    texts: texts({ ads: "||ads.example^\n||banner.example^$image\nsite.example##.ad\n||new.example^\n" }),
  }).manifest;
  // Added-only and removed-only used to print the bare number while
  // added-and-removed printed it in the reader's digits, so the same 1,234
  // appeared as "1234" or "1,234" depending on whether the bundle happened to
  // drop a rule as well - in the one place a person checks what changed.
  const addedOnly = { ...next, changes: [{ list: "ads", added: 1234, removed: 0, domains: [] }] };
  assert.deepEqual(updateNotes(addedOnly, "en"), ["Ad list: 1,234 new rules"]);
  const removedOnly = { ...next, changes: [{ list: "ads", added: 0, removed: 1234, domains: [] }] };
  assert.deepEqual(updateNotes(removedOnly, "en"), ["Ad list: 1,234 rules removed"]);
  // One rule still reads as one rule in every branch.
  assert.deepEqual(updateNotes(next, "en"), ["Ad list: 1 new rule. Affects new.example"]);
  const oneRemoved = { ...next, changes: [{ list: "ads", added: 0, removed: 1, domains: [] }] };
  assert.deepEqual(updateNotes(oneRemoved, "en"), ["Ad list: 1 rule removed"]);
  // Arabic keeps its own wording and plural form and already formatted the
  // count; what is asserted is that no branch prints the bare number.
  for (const notes of [updateNotes(addedOnly, "ar"), updateNotes(removedOnly, "ar")]) {
    assert.match(notes[0], /1,234/);
    assert.doesNotMatch(notes[0], /\b1234\b/);
  }
});

test("the feed lists updates newest first, in both languages", () => {
  const first = bundle().manifest;
  const reason = { en: "Scam", ar: "احتيال" };
  const e = buildEmergency([{ rule: "||bad.example^", reason }], { serial: 1, now: NOW + 3600e3 });
  const feed = buildFeed([first, e], NOW + 7200e3);
  assert.equal(feed.format, 1);
  assert.deepEqual(feed.updates.map(u => u.kind), ["emergency", "bundle"]);
  assert.deepEqual(Object.keys(feed.updates[1].notes), ["en", "ar"]);
  assert.equal(feed.updates[1].lists.length, 3);
});

test("the fetcher sends the ETag and refuses web pages and plain http", async () => {
  const seen = [];
  const fake = (body, status = 200) => async (url, init) => {
    seen.push(init.headers["If-None-Match"]);
    return new Response(status == 304 ? null : body, { status, headers: { etag: '"v2"' } });
  };
  const source = { id: "x", url: "https://lists.example/x.txt" };
  assert.deepEqual(await fetchList(source, '"v1"', fake("", 304)), { unchanged: true });
  assert.deepEqual(await fetchList(source, "", fake("||a.example^\n")), { text: "||a.example^\n", etag: '"v2"' });
  assert.deepEqual(seen, ['"v1"', undefined]);
  await assert.rejects(fetchList(source, "", fake("<!DOCTYPE html><p>oops")), /web page/);
  await assert.rejects(fetchList(source, "", fake("gone", 404)), /HTTP 404/);
  await assert.rejects(fetchList({ id: "y", url: "http://lists.example/y.txt" }), /https/);
});

test("hiding rules: plain CSS goes into a style sheet, the rest is procedural", () => {
  const { css, procedural } = splitSelectors([".ad", "div:has-text(Sponsored)", "#top > .banner", ".x:upward(2)"]);
  assert.deepEqual(css, [".ad", "#top > .banner"]);
  assert.deepEqual(procedural, ["div:has-text(Sponsored)", ".x:upward(2)"]);
  assert.equal(hidingSheet([".a", ".b"]), ".a,\n.b { display: none !important; }");
  assert.equal(hidingSheet([".a { color: red }", "</style>"]), "", "a rule cannot close the block");
  assert.equal(hidingSheet(Array.from({ length: 130 }, (_, i) => `.c${i}`)).split("}").length - 1, 3);
});

test("the per-site switch keys on scheme and host", () => {
  assert.equal(siteOf("https://news.example:8443/a?b"), "https://news.example:8443");
  assert.equal(siteOf("http://example.com/"), "http://example.com");
  assert.equal(siteOf("about:blank"), null);
  assert.equal(siteOf("not a url"), null);
});

test("the build refuses list URLs on abuse.ch and openphish.com", () => {
  for (const url of [
    "https://urlhaus.abuse.ch/downloads/text_online/",
    "https://abuse.ch/blocklist.txt",
    "https://feodotracker.abuse.ch/list.txt",
    "https://URLHAUS.ABUSE.CH./x",
    "https://openphish.com/feed.txt",
    "https://www.openphish.com/feed.txt",
  ]) {
    assert.throws(() => refuseListUrl("bad", url), /list bad: .* is not allowed/, url);
    assert.throws(
      () => buildManifest({ sources: [{ ...SOURCES[0], url }], texts: texts(), canaries: CANARIES, now: NOW }),
      /is not allowed/,
      url
    );
  }
  for (const url of [
    "https://easylist.to/easylist/easylist.txt",
    "https://ublockorigin.github.io/uAssetsCDN/filters/badware.min.txt",
    "https://notabuse.ch/list.txt",
    "https://abuse.ch.example.com/list.txt",
    "https://example.com/openphish.com",
  ]) {
    assert.doesNotThrow(() => refuseListUrl("ok", url), url);
  }
});

test("a list kept in the repository is read from filters/ only", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const text = readLocalList({ id: "p", file: "filters/sshield-tracking-params.txt" }, root);
  assert.ok(ruleLines(text).has("$removeparam=li_fat_id"));
  for (const file of ["sources.json", "filters/../sources.json", "/etc/passwd", "filters", "filtersx/a.txt"]) {
    assert.throws(() => readLocalList({ id: "p", file }, root), /is not under filters\//, file);
  }
});

test("the shipped sources and canaries are well formed", () => {
  const sources = JSON.parse(readFileSync(new URL("../sources.json", import.meta.url))).lists;
  const ids = new Set(sources.map(s => s.id));
  assert.equal(ids.size, sources.length);
  for (const s of sources) {
    assert.match(s.licenceUrl, /^https:\/\//, s.id);
    assert.ok(["ads", "trackers", "harmful", "annoyances", "fixes", "dangerous"].includes(s.category), s.id);
    // SShield's own lists are files in this repository, read by tools/fetch.mjs.
    if (s.file) {
      assert.equal(s.url, undefined, s.id);
      assert.equal(s.licence, "MPL-2.0", s.id);
      assert.match(readLocalList(s, fileURLToPath(new URL("..", import.meta.url))), /^! License: MPL-2\.0/m, s.id);
      continue;
    }
    assert.match(s.url, /^https:\/\//, s.id);
    assert.equal(refusedHost(s.url), null, s.id);
    if (s.category == "dangerous") {
      assert.ok(["hosts", "links"].includes(s.entries), s.id);
      // Third-party lists are MIT; SShield's own crawler list is Sadim's MPL-2.0.
      assert.match(s.notice, s.licence == "MPL-2.0" ? /Mozilla Public License, v\. 2\.0/ : /Permission is hereby granted/, s.id);
    }
    // Licence choices of docs/SHIELD.md 4.2: these lists are never shipped.
    assert.doesNotMatch(s.url, /pgl\.yoyo|disconnect|duckduckgo|openphish/i, s.id);
    assert.doesNotThrow(() => refuseListUrl(s.id, s.url), s.id);
    // Dropped 2026-12-11: its data comes from URLhaus, whose terms allow
    // not-for-profit use only (docs/SHIELD.md section 4.3).
    assert.notEqual(s.id, "urlhaus");
    assert.doesNotMatch(s.url, /urlhaus/i, s.id);
  }
  const canaries = JSON.parse(readFileSync(new URL("../canaries.json", import.meta.url)));
  for (const c of [...canaries.block, ...canaries.allow]) {
    assert.ok(!c.list || ids.has(c.list), c.url);
  }
});

test("sign-in pages of banks, mail and government stay open: a list that blocks one is refused", () => {
  // A poisoned or broken dangerous or harmful list that names one of these
  // pages fails the build's canary step and every browser's canary check, so
  // nobody is locked out of their bank by a list update (docs/SHIELD.md 6.6).
  const canaries = JSON.parse(readFileSync(new URL("../canaries.json", import.meta.url)));
  const brands = JSON.parse(readFileSync(new URL("../crawler/data/brands.json", import.meta.url))).brands;
  const verified = new Set(brands.flatMap(b => (b.verified ?? []).map(v => v.domain)));
  const pages = canaries.allow.filter(c => c.type == "document" && c.url == c.source && new URL(c.url).pathname != "/search");
  const covered = new Set();
  for (const page of pages) {
    const host = new URL(page.url).hostname;
    const domain = [...verified].find(d => host == d || host.endsWith(`.${d}`));
    if (domain) {
      covered.add(brands.find(b => b.verified?.some(v => v.domain == domain)).category);
    } else {
      assert.ok(["example.com"].includes(host), `${host}: an allow canary names a brand domain verified in crawler/data/brands.json`);
    }
  }
  for (const category of ["bank", "government", "payments", "service", "social"]) {
    assert.ok(covered.has(category), category);
  }
  assert.ok(canaries.block.length + canaries.allow.length <= LIMITS.canaries);
});

test("an emergency file is checked before it is signed, dangerous entries included", () => {
  // The 30-minute path: an urgent site reaches clients as a signed file, and
  // nothing would notice if the engine stopped refusing it. The check runs on
  // a folder shaped as a bundle, so the engine reads it the way it reads one.
  const payload = buildEmergency(
    [
      { dangerous: "phish-one.example", reason: { en: "x", ar: "y" } },
      { rule: "||bad.example^", reason: { en: "a", ar: "b" } },
    ],
    { serial: 1, now: NOW }
  );
  const { manifest, canaries, files } = emergencyCheck(payload);
  assert.deepEqual(
    manifest.lists.map(l => [l.id, l.category]),
    [
      ["emergency", "ads"],
      ["emergency-dangerous", "dangerous"],
    ]
  );
  assert.deepEqual(canaries.block, [
    { list: "emergency-dangerous", url: "https://phish-one.example/", source: "https://example.com/", type: "document" },
  ]);
  assert.equal(files.size, 2);
  assert.equal(firstDangerousHost("=abc123\nphish-two.example\n"), "phish-two.example");

  const rulesOnly = emergencyCheck(buildEmergency([{ rule: "||bad.example^", reason: { en: "a", ar: "b" } }], { serial: 2, now: NOW }));
  assert.deepEqual(rulesOnly.canaries.block, []);
  assert.deepEqual(rulesOnly.manifest.lists.map(l => l.id), ["emergency"]);
  assert.deepEqual(emergencyCheck(buildEmergency([], { serial: 3, now: NOW })).manifest.lists, []);

  // What the check writes is what the canary example reads.
  const dir = mkdtempSync(join(tmpdir(), "shield-emergency-"));
  const written = writeEmergencyCheck(dir, payload);
  assert.deepEqual(written, { lists: 2, canaries: 1 });
  const read = JSON.parse(readFileSync(join(dir, "manifest.payload.json"), "utf8"));
  for (const list of read.lists) {
    assert.ok(readFileSync(join(dir, list.path), "utf8").length > 0, list.id);
  }
  assert.equal(JSON.parse(readFileSync(join(dir, "canaries.json"), "utf8")).block.length, 1);
});

test("a bundle that ships without a list says so, and the reason stays short", () => {
  // Phishing.Database removed both single files on 2026-12-21 and every publish
  // died on the 404. A list that cannot be read no longer stops the bundle: the
  // bundle names it instead, so nobody mistakes a gap for a complete bundle.
  const { manifest, files } = bundle({
    texts: new Map([
      ["ads", "||ads.example^\n"],
      ["noise", "##.cookie-notice\n"],
    ]),
    omitted: [{ id: "track", reason: "track: HTTP 404 after 3 tries", kept: false }],
  });
  assert.deepEqual(manifest.lists.map(l => l.id).sort(), ["ads", "noise"]);
  assert.deepEqual(manifest.omitted, [{ id: "track", reason: "track: HTTP 404 after 3 tries", kept: false }]);
  assert.equal(parseManifest(manifest, { now: NOW }).lists.length, 2);
  assert.equal(files.size, 2);
  // A reason is a sentence, not a log: it is cut to 200 characters.
  const long = bundle({
    omitted: [{ id: "track", reason: "x".repeat(400), kept: false }],
  }).manifest;
  assert.equal(long.omitted[0].reason.length, 200);
});

test("an omission has to match what the bundle carries", () => {
  const gone = { id: "track", reason: "track: HTTP 404", kept: false };
  const kept = { id: "track", reason: "track: HTTP 404", kept: true };
  // Ships without the list, says so.
  const shipped = bundle({
    texts: new Map([["ads", "||ads.example^\n"], ["noise", "##.cookie-notice\n"]]),
    omitted: [gone],
  }).manifest;
  assert.doesNotThrow(() => parseManifest(shipped, { now: NOW }));
  assert.deepEqual(shipped.omitted, [gone]);
  // Kept the last copy, says so.
  assert.doesNotThrow(() => parseManifest({ ...bundle().manifest, omitted: [kept] }, { now: NOW }));
  // Claims a list is missing while carrying it.
  assert.throws(() => parseManifest({ ...bundle().manifest, omitted: [gone] }, { now: NOW }), /does not match/);
  // Claims it kept a copy of a list it does not carry.
  const without = shipped;
  assert.throws(() => parseManifest({ ...without, omitted: [kept] }, { now: NOW }), /does not match/);
  // A list named twice, or a shape that says nothing.
  assert.throws(() => parseManifest({ ...without, omitted: [{ id: "track", reason: "r", kept: false }, { id: "track", reason: "r", kept: false }] }, { now: NOW }));
  assert.throws(() => parseManifest({ ...without, omitted: [{ id: "track", reason: "r" }] }, { now: NOW }), /kept/);
  assert.throws(() => parseManifest({ ...without, omitted: ["track"] }, { now: NOW }));
});

test("a dangerous list that could not be read is left out, and the rest still publish", () => {
  // The 2026-12-21 failure: Phishing.Database removed both single files. One
  // list that cannot be read is a gap the bundle names; every dangerous list
  // failing is a hard stop, which tools/fetch.mjs decides before this runs.
  const sources = [
    { id: "ads", title: "Ad list", category: "ads", trusted: false, source: "https://lists.example/", licence: "CC0-1.0", licenceUrl: "https://lists.example/licence" },
    { id: "phish-a", title: "Phishing A", category: "dangerous", entries: "hosts", trusted: true, source: "https://lists.example/", licence: "CC0-1.0", licenceUrl: "https://lists.example/licence" },
    { id: "phish-b", title: "Phishing B", category: "dangerous", entries: "links", trusted: true, source: "https://lists.example/", licence: "CC0-1.0", licenceUrl: "https://lists.example/licence" },
  ];
  const { manifest } = buildManifest({
    sources,
    texts: new Map([["ads", "||ads.example^\n"], ["phish-a", "bad.example\n"]]),
    canaries: { block: [], allow: [] },
    now: NOW,
    allowlist: { whole: new Set(), shared: new Set(), above: new Set() },
    omitted: [{ id: "phish-b", reason: "phish-b: HTTP 404", kept: false }],
  });
  assert.deepEqual(manifest.lists.map(l => l.id).sort(), ["ads", "phish-a"]);
  assert.deepEqual(manifest.omitted, [{ id: "phish-b", reason: "phish-b: HTTP 404", kept: false }]);
  assert.doesNotThrow(() => parseManifest(manifest, { now: NOW }));
});
