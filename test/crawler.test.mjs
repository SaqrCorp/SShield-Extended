/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The crawler's wiring and the promises its design document makes, read from
// the repository. The crawler's own behaviour is tested in crawler/test.
// Run: node --test test/*.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { fetchList } from "../tools/fetch.mjs";
import { BUDGET, CRONS, FREE, REPORTS } from "../crawler-worker/src/limits.mjs";
import { docTest } from "./docs.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = path => JSON.parse(read(path));

test("the crawler has one package, pinned", () => {
  const pkg = json("crawler/package.json");
  assert.deepEqual(Object.keys(pkg.dependencies), ["playwright-core"]);
  assert.match(pkg.dependencies["playwright-core"], /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.devDependencies, undefined);
  const lock = json("crawler/package-lock.json");
  assert.equal(lock.packages["node_modules/playwright-core"].version, pkg.dependencies["playwright-core"]);
});

test("DEPENDENCIES.md names that package, at that version", (t) => {
  const deps = docTest(t, "docs/DEPENDENCIES.md");
  if (deps === null) return;
  const version = json("crawler/package.json").dependencies["playwright-core"];
  assert.match(deps, new RegExp(`\\| playwright-core \\| ${version.replace(/\./g, "\\.")} `));
  for (const name of ["actions/upload-artifact", "Phishing.Database", "Certificate Transparency logs"]) {
    assert.ok(deps.includes(`| ${name} |`), name);
  }
});

test("the crawl workflow runs by hand only, writes nothing and passes inputs through env", () => {
  const text = read(".github/workflows/shield-crawl.yml");
  assert.match(text, /^on:\n {2}workflow_dispatch:\n/m);
  assert.doesNotMatch(text, /^ {2}(schedule|push|pull_request|pull_request_target|workflow_run):/m);
  assert.doesNotMatch(text, /: write\b/);
  assert.doesNotMatch(text, /\b(git push|gh release|gh pr|sign\.mjs)\b/);
  assert.match(text, /LIMIT: \$\{\{ inputs\.limit \}\}/);
});

test("the crawler's data files are valid and every brand is complete", () => {
  const brands = json("crawler/data/brands.json");
  const ids = new Set();
  for (const b of brands.brands) {
    assert.ok(!ids.has(b.id), `duplicate brand ${b.id}`);
    ids.add(b.id);
    assert.ok(b.name && b.names.length && b.domains.length && b.tokens.length, b.id);
    for (const d of b.domains) {
      assert.match(d, /^[a-z0-9-]+(\.[a-z0-9-]+)+$/, `${b.id}: ${d}`);
    }
    for (const t of b.tokens) {
      assert.match(t, /^[a-z0-9]+$/, `${b.id}: ${t}`);
    }
  }
  const allow = json("crawler/data/allowlist.json");
  assert.ok(allow.domains.length > 100);
  assert.equal(new Set(allow.domains).size, allow.domains.length, "no duplicates in the allowlist");
  for (const f of json("crawler/data/feeds.json").feeds) {
    assert.match(f.url, /^https:\/\//);
    assert.ok(["hosts", "urls"].includes(f.format), f.id);
    assert.ok(f.licence, f.id);
    assert.doesNotMatch(f.url, /abuse\.ch|openphish\.com/, f.id);
  }
});

test("the design document and the crawler agree on the numbers", (t) => {
  const doc = docTest(t, "docs/DETECTION.md");
  if (doc === null) return;
  const config = read("crawler/src/config.mjs");
  const num = (name, key) => Number(config.match(new RegExp(`${name} = Object\\.freeze\\(\\{[^}]*?\\b${key}: ([\\d_]+)`, "s"))[1].replace(/_/g, ""));
  assert.match(doc, new RegExp(`score of ${num("SCORING", "malicious")} or more`));
  assert.match(doc, new RegExp(`${num("LIFECYCLE", "minGapMinutes")} minutes`));
  assert.match(doc, new RegExp(`${num("LIFECYCLE", "ttlDays")} days`));
});

test("the Worker has no package, and the browser script is joined, not copied", () => {
  const pkg = json("crawler-worker/package.json");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.match(read(".gitignore"), /^crawler-worker\/src\/generated\/$/m);
  assert.match(read("crawler-worker/wrangler.toml"), /^\[build\]\ncommand = "node build\/bundle\.mjs"$/m);
});

test("the Worker keeps to the free plan: two Cron Triggers, one job each, and the browser cap", () => {
  const toml = read("crawler-worker/wrangler.toml");
  const crons = toml.match(/^crons = \[(.*)\]$/m)[1].split(",").map(c => c.trim());
  assert.equal(crons.length, 2);
  assert.ok(crons.length <= FREE.cronTriggersPerAccount - 3, "the account's other Workers need Cron Triggers too");
  // The visiting trigger and the budget agree on the number of runs; the
  // second half of the same hour only preflights, so it spends no browser
  // minute and is not part of that count (limits.mjs CRONS, 2027-01-02).
  assert.equal(crons[0], `"${CRONS.visit}"`, "the visiting trigger is the one the budget counts");
  assert.equal(crons[1], `"${CRONS.preflight}"`, "the preflight trigger is the other half of the same hour");
  assert.equal(CRONS.visit, `7 */${BUDGET.cronEveryHours} * * *`, "the cron and the budget agree on the number of runs");
  assert.equal(CRONS.preflight, `37 */${BUDGET.cronEveryHours} * * *`, "the two triggers are the same cadence, half an hour apart");
  assert.match(toml, /^\[browser\]\nbinding = "BROWSER"$/m);
  assert.match(toml, /^binding = "DB"$/m);
  assert.ok(BUDGET.dailyCapMs <= FREE.browserMsPerDay * 0.8);
});

test("DETECTION.md quotes the numbers the Worker uses", (t) => {
  const doc = docTest(t, "docs/DETECTION.md");
  if (doc === null) return;
  assert.match(doc, /Eight of the ten free minutes are used/);
  assert.match(doc, new RegExp(`every ${BUDGET.cronEveryHours} hours \\(${24 / BUDGET.cronEveryHours} runs a day\\)`));
  assert.match(doc, new RegExp(`${REPORTS.perAddressPerDay} reports a day for an address .* and ${REPORTS.perDay} for the form`, "s"));
});

test("the Worker holds no signing key and never signs", () => {
  const dir = new URL("../crawler-worker/", import.meta.url);
  const walk = d => readdirSync(new URL(d, dir), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? (e.name == "generated" ? [] : walk(`${d}${e.name}/`)) : [`${d}${e.name}`]));
  for (const file of walk("src/").concat(walk("tools/"), "wrangler.toml")) {
    assert.doesNotMatch(read(`crawler-worker/${file}`), /SIGNING_KEY|sign\.mjs|BEGIN [A-Z ]*PRIVATE KEY|crypto\.subtle\.sign\(\s*\{\s*name: "(?!HMAC)/, file);
  }
  assert.doesNotMatch(read(".github/workflows/shield-crawler-deploy.yml"), /SIGNING_KEY/);
});

test("the deploy workflow is gated, minimal and pinned like the tests", () => {
  const text = read(".github/workflows/shield-crawler-deploy.yml");
  assert.match(text, /^permissions: \{\}$/m);
  assert.match(text, /^ {4}if: vars\.SHIELD_CRAWLER_ENABLED == 'true'$/m);
  assert.match(text, /^ {4}environment: shield$/m);
  assert.match(text, /^ {4}runs-on: ubuntu-24\.04$/m);
  assert.match(text, /^ {6}contents: read$/m);
  assert.doesNotMatch(text, /: write\b|pull_request|workflow_run|schedule:/);
  assert.match(text, /^ {2}push:\n {4}branches: \[main\]\n {4}paths:\n {6}- crawler-worker\/\*\*$/m);
  assert.match(text, /^ {2}workflow_dispatch:$/m);
  assert.equal(text.match(/wrangler@[\d.]+/g).every(w => w == "wrangler@4.173.1"), true);
  const tests = read(".github/workflows/shield-tests.yml");
  for (const action of ["actions/checkout", "actions/setup-node"]) {
    const pin = tests.match(new RegExp(`${action}@[0-9a-f]{40}`))[0];
    assert.ok(text.includes(pin), `${action} is pinned to the same commit as shield-tests.yml`);
  }
  // The database is found by name before it is created, and the migrations run before the deploy.
  assert.ok(text.indexOf("d1 list --json") < text.indexOf("d1 create"));
  assert.ok(text.indexOf("d1 migrations apply") < text.indexOf("wrangler@4.173.1 deploy"));
  // Secrets come from the environment's secrets and are never echoed.
  assert.match(text, /secret put "\$name"/);
  assert.doesNotMatch(text, /echo[^\n]*\$value|set -x/);
});

test("the feed workflow is gated, scheduled, read-only and visits no site", () => {
  const text = read(".github/workflows/shield-crawler-feed.yml");
  assert.match(text, /^permissions: \{\}$/m);
  assert.match(text, /^ {4}if: vars\.SHIELD_CRAWLER_ENABLED == 'true'$/m);
  assert.match(text, /^ {2}schedule:\n {4}- cron: "[^"]+"$/m);
  assert.doesNotMatch(text, /: write\b|pull_request|workflow_run/);
  assert.doesNotMatch(text, /playwright|chromium/i);
  assert.match(text, /SHIELD_CRAWLER_TOKEN: \$\{\{ secrets\.SHIELD_CRAWLER_TOKEN \}\}/);
});

test("the crawl workflow stays the by-hand tool, and the tests workflow runs the Worker's tests", () => {
  assert.match(read(".github/workflows/shield-crawl.yml"), /^on:\n {2}workflow_dispatch:\n/m);
  const tests = read(".github/workflows/shield-crawler-tests.yml");
  assert.match(tests, /- crawler-worker\/\*\*/);
  assert.match(tests, /working-directory: crawler-worker\n {8}env:\n {10}SHIELD_CRAWLER_REQUIRE_BROWSER: "1"\n {8}run: npm test/);
});

test("the warning page's report link is the Worker's page, and the Worker's host is never blocked whole", () => {
  assert.equal(JSON.parse(read("server.json")).reportURL, "https://sadim-shield-crawler.sshield.workers.dev/report?site=");
  const allow = json("crawler/data/allowlist.json").domains;
  assert.ok(allow.includes("sqr.workers.dev"));
});

test("a list source can name a bearer token in the environment, and never writes it anywhere", async () => {
  const source = { id: "crawler-dangerous", category: "dangerous", url: "https://sadim-shield-crawler.sshield.workers.dev/verdicts.txt", tokenEnv: "SHIELD_CRAWLER_TOKEN" };
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push(init.headers);
    return new Response("evil.example\n", { status: 200, headers: { etag: "x" } });
  };
  const got = await fetchList(source, "", fetchImpl, { SHIELD_CRAWLER_TOKEN: "secret-value" });
  assert.equal(got.text, "evil.example\n");
  assert.equal(seen[0].Authorization, "Bearer secret-value");
  await assert.rejects(fetchList(source, "", fetchImpl, {}), /SHIELD_CRAWLER_TOKEN is not set/);
  // Without tokenEnv no header is added: the other sources are unchanged.
  await fetchList({ ...source, tokenEnv: undefined }, "", fetchImpl, { SHIELD_CRAWLER_TOKEN: "secret-value" });
  assert.equal(seen[1].Authorization, undefined);
});

test("the documentation says what the report form keeps", (t) => {
  const doc = docTest(t, "docs/DETECTION.md");
  if (doc === null) return;
  assert.match(doc, /keeps the host, the kind and the date, and keeps the sender's address only as a keyed hash for about two days/);
});

test("the Worker's README names its one-time steps, and so does the workflow", (t) => {
  // The README is in the private repository, so this runs where it is.
  const readme = docTest(t, "crawler-worker/README.md");
  if (readme === null) return;
  const deploy = read(".github/workflows/shield-crawler-deploy.yml");
  for (const name of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "SHIELD_CRAWLER_TOKEN", "TURNSTILE_SECRET_KEY", "SHIELD_TURNSTILE_SITE_KEY", "SHIELD_CRAWLER_ENABLED"]) {
    assert.ok(readme.includes(name), `README: ${name}`);
    assert.ok(deploy.includes(name), `workflow: ${name}`);
  }
});

// The crawler's browser is kept off the runner's network by the answer a name
// gives, never by the name (crawler/src/guard.mjs). Every range that answers
// nothing on the public internet counts as private, so a host that resolves to
// one is never opened (2026-12-24: the documentation and 6to4 ranges were
// missing).
test("an address that answers nothing on the public internet is private, in every spelling", async () => {
  const { isPrivateAddress } = await import("../crawler/src/guard.mjs");
  for (const address of [
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
    "192.0.2.10", "198.51.100.7", "203.0.113.9", "192.88.99.1", "224.0.0.1", "255.255.255.255",
    "::1", "::", "fe80::1", "fd00::1", "ff02::1", "2001:db8::1", "2001:2::1", "2001:20::1", "3fff::1",
    "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::10.0.0.1", "2002:7f00:0001::1", "100::1", "64:ff9b:1::1",
  ]) {
    assert.equal(isPrivateAddress(address), true, address);
  }
  for (const address of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111", "2001:4860:4860::8888"]) {
    assert.equal(isPrivateAddress(address), false, address);
  }
});
