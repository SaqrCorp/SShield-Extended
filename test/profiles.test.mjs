/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Protection profiles (profiles/, docs/PROFILES.md): every surface has a
// catalogue whose values are the type and range they say, a profile that
// names a key outside it is refused by name and path, the settings in force
// are the level's then the surface's then each matching target's in order,
// and the digest is the same for two profiles that mean the same thing.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { docTest, readDoc } from "./docs.mjs";

import {
  LEVELS,
  PROFILE_FORMAT,
  SETTINGS,
  SURFACES,
  canonicalJson,
  changedSettings,
  definitionOf,
  matches,
  parseProfile,
  presetFor,
  profileDigest,
  profileFor,
  resolveSettings,
  settingsOf,
  summarizeProfile,
  validateProfile,
} from "../profiles/index.mjs";
import { APP_RULE, HTTP_METHODS } from "../profiles/schema.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(join(root, path), "utf8");

const valid = extra => ({
  format: PROFILE_FORMAT,
  name: "A profile",
  surfaces: { websites: { level: "strict" } },
  ...extra,
});

test("the catalogue covers five surfaces, each with the settings that surface needs", () => {
  assert.deepEqual(Object.keys(SURFACES), ["websites", "apps", "systems", "accounts", "services"]);
  for (const [surface, settings] of Object.entries(SETTINGS)) {
    assert.ok(settings.length >= 10, `${surface}: ${settings.length} settings`);
    const keys = settings.map(s => s.key);
    assert.equal(new Set(keys).size, keys.length, surface);
    for (const s of settings) {
      assert.equal(s.surface, surface, s.key);
      assert.ok(["boolean", "choice", "number", "list"].includes(s.type), s.key);
      assert.ok(s.note.length > 20, `${s.key} says what it does`);
      assert.ok(s.sources.length, `${s.key} names a source`);
      assert.deepEqual(Object.keys(s).filter(k => LEVELS.includes(k)), LEVELS, s.key);
      if (s.type == "number") {
        assert.ok(Number.isSafeInteger(s.min) && Number.isSafeInteger(s.max) && s.min < s.max, s.key);
        for (const level of LEVELS) assert.ok(s[level] >= s.min && s[level] <= s.max, `${s.key} ${level}`);
      }
      if (s.type == "choice") {
        for (const level of LEVELS) assert.ok(s.choices.includes(s[level]), `${s.key} ${level}`);
      }
      if (s.type == "list") {
        for (const level of LEVELS) {
          for (const item of s[level]) {
            if (s.item == "httpMethod") assert.ok(HTTP_METHODS.includes(item), item);
            if (s.item == "appRule") assert.match(item, APP_RULE, item);
          }
        }
      }
    }
  }
  // Strict is never weaker than Standard, and Locked never weaker than Strict,
  // for the two settings where a number is a limit a person may only lower.
  const stricter = (a, b) => a <= b;
  for (const s of settingsOf("services")) {
    if (s.type == "number" && s.key != "logRetentionDays" && s.key != "hstsMaxAgeDays") {
      assert.ok(stricter(s.strict, s.standard) && stricter(s.locked, s.strict), s.key);
    }
  }
  for (const s of settingsOf("accounts")) {
    if (s.type == "number" && ["freeAttempts", "unlockAfter", "sessionMinutes", "knownDeviceDays"].includes(s.key)) {
      assert.ok(stricter(s.strict, s.standard) && stricter(s.locked, s.strict), s.key);
    }
  }
});

test("a level is a whole set of valid settings, and only a level the catalogue knows", () => {
  for (const surface of Object.keys(SURFACES)) {
    for (const level of LEVELS) {
      const preset = presetFor(surface, level);
      assert.deepEqual(Object.keys(preset).sort(), settingsOf(surface).map(s => s.key).sort(), `${surface} ${level}`);
      // A preset is a profile body the validator accepts as it is.
      assert.deepEqual(validateProfile({ format: PROFILE_FORMAT, surfaces: { [surface]: { level, settings: preset } } }), []);
    }
  }
  assert.throws(() => presetFor("browsers", "strict"), /unknown surface/);
  assert.throws(() => presetFor("websites", "maximum"), /unknown level/);
  // The presets are copies: changing one does not change the catalogue.
  const preset = presetFor("apps", "standard");
  preset.rules.push("org.example.app:block");
  assert.deepEqual(presetFor("apps", "standard").rules, []);
});

test("a profile outside the catalogue is refused, naming where and why", () => {
  const problems = value => validateProfile(value).map(p => `${p.path}: ${p.message}`).join("\n");
  assert.match(problems(null), /a profile is an object/);
  assert.match(problems({ ...valid(), format: 2 }), /^format: is 2, not 1/);
  assert.match(problems(valid({ extra: true })), /^extra: is not part of a profile/);
  assert.match(problems(valid({ surfaces: {} })), /^surfaces: names no surface/);
  assert.match(problems(valid({ surfaces: { browsers: {} } })), /^browsers: is not a surface/);
  assert.match(
    problems(valid({ surfaces: { websites: { settings: { blockAdverts: true } } } })),
    /^surfaces\.websites\.settings\.blockAdverts: is not a websites setting/
  );
  assert.match(
    problems(valid({ surfaces: { websites: { level: "maximum" } } })),
    /^surfaces\.websites\.level: is one of standard, strict, locked/
  );
  assert.match(
    problems(valid({ surfaces: { websites: { settings: { cookies: "sometimes" } } } })),
    /cookies takes one of keep, partition, block/
  );
  assert.match(problems(valid({ surfaces: { websites: { settings: { blockAds: "yes" } } } })), /blockAds takes true or false/);
  assert.match(problems(valid({ surfaces: { websites: { settings: { newDomainDays: 400 } } } })), /takes a number from 0 to 365/);
  assert.match(problems(valid({ surfaces: { websites: { settings: { newDomainDays: 1.5 } } } })), /takes a whole number/);
  assert.match(problems(valid({ surfaces: { services: { settings: { methods: ["get"] } } } })), /takes httpMethod items/);
  assert.match(problems(valid({ surfaces: { services: { settings: { methods: ["FETCH"] } } } })), /takes a method from GET, HEAD/);
  assert.match(problems(valid({ surfaces: { services: { settings: { methods: [] } } } })), /names no method/);
  assert.match(
    problems(valid({ surfaces: { apps: { settings: { rules: ["mail:allow", "mail:block"] } } } })),
    /names ":allow" twice|names "mail" twice/
  );
  assert.match(problems(valid({ targets: [{ surface: "websites", match: "a b", settings: { blockAds: true } }] })), /match: is a name or pattern/);
  assert.match(problems(valid({ targets: [{ surface: "websites", match: "a.example", settings: {} }] })), /settings: is an object of at least one setting/);
  assert.match(
    problems(valid({ targets: [{ surface: "websites", match: "a.example", settings: { nope: true } }] })),
    /is not a websites setting/
  );
  assert.match(
    problems(valid({ surfaces: { accounts: { settings: { minPasswordLength: 30, maxPasswordLength: 20 } } } })),
    /maxPasswordLength: is shorter than minPasswordLength/
  );
  assert.match(
    problems(valid({ surfaces: { accounts: { settings: { passkeysOnly: true, allowPasskeys: false } } } })),
    /passkeysOnly: needs allowPasskeys on/
  );
  // Every problem is reported, not only the first.
  const many = validateProfile({ format: 9, surfaces: { websites: { level: "x", settings: { blockAds: 1 } } }, targets: "no" });
  assert.ok(many.length >= 4, JSON.stringify(many));
  // Nothing makes the validator throw, however strange the input.
  for (const value of [[], 0, "text", true, { format: 1, surfaces: null }, { format: 1, surfaces: { websites: null } }, { format: 1, surfaces: { apps: { settings: { rules: { a: 1 } } } } }]) {
    assert.ok(Array.isArray(validateProfile(value)), JSON.stringify(value));
  }
});

test("parseProfile takes a profile or its JSON text and throws the first problem with its path", () => {
  assert.deepEqual(parseProfile(valid()), valid());
  assert.deepEqual(parseProfile(JSON.stringify(valid())), valid());
  assert.throws(() => parseProfile("{"), /is not JSON/);
  assert.throws(
    () => parseProfile(valid({ surfaces: { websites: { settings: { cookies: "sometimes" } } } })),
    error => error.name == "ProfileError" && error.path == "surfaces.websites.settings.cookies" && /takes one of/.test(error.message)
  );
});

test("what is in force is the level, then the surface's settings, then each matching target in order", () => {
  const profile = parseProfile({
    format: PROFILE_FORMAT,
    name: "Order",
    surfaces: {
      websites: {
        level: "strict",
        settings: { cookies: "partition", scriptlets: true },
      },
    },
    targets: [
      { surface: "websites", match: "*.example.com", settings: { cookies: "keep", scriptlets: false } },
      { surface: "websites", match: "shop.example.com", settings: { cookies: "block" } },
      { surface: "apps", match: "shop.example.com", settings: { defaultPolicy: "block" } },
    ],
  });
  // The surface's own setting beats the level.
  assert.equal(resolveSettings(profile, "websites").cookies, "partition");
  // A target beats the surface, and a later target beats an earlier one.
  assert.equal(resolveSettings(profile, "websites", "shop.example.com").cookies, "block");
  assert.equal(resolveSettings(profile, "websites", "shop.example.com").scriptlets, false);
  assert.equal(resolveSettings(profile, "websites", "blog.example.com").cookies, "keep");
  assert.equal(resolveSettings(profile, "websites", "example.org").cookies, "partition");
  // A target on one surface never reaches another.
  assert.equal(resolveSettings(profile, "apps", "example.org").defaultPolicy, "allow");
  // Everything the surface does not name is the level's.
  assert.equal(resolveSettings(profile, "websites", "example.org").hideCookieNotices, true);
  // A surface the profile does not name is Standard, and a target name left
  // out asks the surface alone.
  assert.equal(resolveSettings(profile, "systems").dns, "opportunistic");
  assert.throws(() => resolveSettings(profile, "browsers"), /is not a surface/);
});

test("a target's pattern matches a whole name, any run of characters, in either case", () => {
  assert.equal(matches("*.example.com", "shop.example.com"), true);
  assert.equal(matches("*.example.com", "a.b.example.com"), true);
  assert.equal(matches("*.example.com", "example.com"), false);
  assert.equal(matches("example.com", "example.com"), true);
  assert.equal(matches("example.com", "EXAMPLE.COM"), true);
  assert.equal(matches("example.com", "notexample.com"), false);
  assert.equal(matches("shop?.example.com", "shop1.example.com"), true);
  assert.equal(matches("shop?.example.com", "shop12.example.com"), false);
  // A pattern's own dots are not "any character".
  assert.equal(matches("a.example.com", "axexample.com"), false);
  // An app's id and a route are matched the same way.
  assert.equal(matches("org.example.*:block", "org.example.mail:block"), true);
});

test("the digest is the same for two profiles that mean the same thing, and a change moves it", async () => {
  const one = { format: 1, name: "Same", surfaces: { websites: { level: "strict" }, accounts: { level: "standard" } } };
  const two = { surfaces: { accounts: { level: "standard" }, websites: { level: "strict" } }, name: "Same", format: 1 };
  assert.equal(canonicalJson(one), canonicalJson(two));
  assert.equal(await profileDigest(one), await profileDigest(two));
  assert.match(await profileDigest(one), /^[0-9a-f]{64}$/);
  const three = { ...one, surfaces: { websites: { level: "locked" } } };
  assert.notEqual(await profileDigest(one), await profileDigest(three));
  // The digest of a known profile, so a change to the canonical form or to a
  // Standard value is noticed here first.
  assert.equal(await profileDigest(profileFor("websites", "standard", "Known")), "a40cc2af61d183b694c523c893c159dbeb3417f4bb8a885e9d3662e968ca6608");
});

test("a summary says what a screen shows: the level, how many settings differ from Standard, and the targets", () => {
  const profile = parseProfile({
    format: 1,
    name: "Summary",
    surfaces: { websites: { level: "strict" }, services: { settings: { rateLimitPerMinute: 30 } } },
    targets: [{ surface: "websites", match: "shop.example.com", settings: { scriptlets: true, cookies: "keep" } }],
  });
  const summary = summarizeProfile(profile);
  assert.equal(summary.name, "Summary");
  assert.equal(summary.surfaces.websites.level, "strict");
  assert.equal(summary.surfaces.websites.total, settingsOf("websites").length);
  assert.ok(summary.surfaces.websites.changed > 0);
  assert.ok(summary.surfaces.websites.keys.includes("cookies"));
  assert.deepEqual(summary.surfaces.services.keys, ["rateLimitPerMinute"]);
  assert.deepEqual(summary.targets, [{ surface: "websites", match: "shop.example.com", keys: ["scriptlets", "cookies"] }]);
  const changed = changedSettings(profile, "websites", "shop.example.com");
  assert.deepEqual(changed.cookies, { value: "keep", standard: "partition" });
  assert.equal(changed.scriptlets, undefined, "the Standard value is not a change");
});

test("a profile is data: it survives a round trip through JSON unchanged", () => {
  for (const surface of Object.keys(SURFACES)) {
    const profile = profileFor(surface, "locked", `Data ${surface}`);
    assert.deepEqual(JSON.parse(JSON.stringify(profile)), profile);
    assert.deepEqual(parseProfile(JSON.stringify(profile)), profile);
  }
});

test("every setting is written down in docs/PROFILES.md, with the levels it takes", (t) => {
  const doc = docTest(t, "docs/PROFILES.md");
  if (doc === null) return;
  for (const surface of Object.keys(SURFACES)) {
    assert.ok(doc.includes(`\`${surface}\``), `${surface} is named in the document`);
    for (const s of settingsOf(surface)) {
      // A key may be on two surfaces (a local network switch on apps and on
      // systems), so its rows are read together and one must carry its values.
      const rows = [...doc.matchAll(new RegExp(`^\\| \`${s.key}\` \\|.*$`, "gm"))].map(m => m[0]);
      assert.ok(rows.length, `${s.key} has its row`);
      assert.ok(
        rows.some(row => LEVELS.every(level => row.includes(`\`${JSON.stringify(s[level])}\``))),
        `${s.key} ${LEVELS.map(level => JSON.stringify(s[level])).join(" ")}`
      );
      assert.ok(doc.includes(s.note), `${s.key} says what it does in the document`);
    }
  }
  // The document says what a profile does not do, so a reader is not told a
  // setting is enforced when it is not.
  assert.match(doc, /## What a profile does not do/);
  assert.match(doc, /profiles\/schema\.mjs/);
});

// The command line (tools/profiles.mjs), the way a build uses it.
const cli = args => {
  try {
    return { code: 0, out: execFileSync(process.execPath, ["tools/profiles.mjs", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (error) {
    return { code: error.status, out: `${error.stdout ?? ""}${error.stderr ?? ""}` };
  }
};

test("the command line prints the catalogue and a profile, and refuses a bad file with its path", () => {
  const dir = mkdtempSync(join(tmpdir(), "sshield-profiles-"));
  test.after(() => rmSync(dir, { recursive: true, force: true }));
  const catalogue = cli(["catalogue", "accounts"]);
  assert.equal(catalogue.code, 0);
  for (const s of settingsOf("accounts")) assert.ok(catalogue.out.includes(s.key), s.key);
  assert.match(catalogue.out, /source: NIST/);

  const created = cli(["new", "services", "locked", "Payments"]);
  assert.equal(created.code, 0);
  const profile = JSON.parse(created.out);
  assert.deepEqual(profile, { format: 1, name: "Payments", surfaces: { services: { level: "locked" } } });

  const good = join(dir, "good.json");
  writeFileSync(good, created.out);
  assert.equal(cli(["check", good]).code, 0);
  assert.match(cli(["resolve", good, "services"]).out, /"aiCrawlers": "block"/);

  const bad = join(dir, "bad.json");
  writeFileSync(bad, JSON.stringify({ format: 1, surfaces: { websites: { settings: { blockAdverts: true } } } }));
  const refused = cli(["check", bad]);
  assert.equal(refused.code, 1);
  assert.match(refused.out, /surfaces\.websites\.settings\.blockAdverts/);

  const notJson = join(dir, "not.json");
  writeFileSync(notJson, "{");
  assert.equal(cli(["check", notJson]).code, 1);

  assert.equal(cli(["match", "*.example.com", "shop.example.com"]).out.trim(), "yes");
  assert.equal(cli(["match", "*.example.com", "example.com"]).out.trim(), "no");
  assert.match(cli(["digest", good]).out, /^[0-9a-f]{64}\n$/);
  assert.equal(cli(["nothing"]).code, 2);
});

test("the profile catalogue is the same file the account and edge modules describe", (t) => {
  // A setting that names code in this repository names a file that is there.
  // A document is the one exception: the internal ones are private now, so a
  // citation of docs/ is checked where the private checkout is, and skipped
  // here rather than failing for a file this repository is not meant to have.
  let privateDocs = 0;
  for (const s of settingsOf("accounts")) {
    for (const source of s.sources) {
      for (const [, path] of source.matchAll(/((?:docs|accounts|profiles|edge|lib|crawler|crawler-worker)\/[\w./-]+\.(?:md|mjs|rs))/g)) {
        if (path.startsWith("docs/")) {
          if (readDoc(path) === null) {
            privateDocs++;
            continue;
          }
          continue;
        }
        assert.doesNotThrow(() => read(path), `${s.key}: ${path}`);
      }
    }
  }
  if (privateDocs) t.diagnostic(`${privateDocs} citations are of documents in the private repository`);
  assert.equal(definitionOf("accounts", "minPasswordLength").standard, 15);
  assert.equal(definitionOf("accounts", "nope"), null);
});
