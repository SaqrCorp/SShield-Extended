/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// server.json is the one place for Saqr Tech's public addresses, contact and
// operator (lib/hosts.mjs, docs/LAUNCH-RUNBOOK.md): code reads them from there,
// a canonical address moves pages with a 301 and never lists or endpoints,
// each canonical address has its route on its Worker while the old host stays
// on, Saqr Tech's own hosts are never blocked whole, and no file claims a
// registered company.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { COMPANY_LOGO, COMPANY_ORG_ID, CONTACT, CRAWLER_WORKER, GITHUB_ORG, LIST_SERVER, LIVE_MANIFEST, OPERATOR, REPORT_URL, SETTINGS, SITE, canonicalOrigin, canonicalRedirect, linkOrigin, publicAddresses } from "../lib/hosts.mjs";
import { allowlisted, parseAllowlist } from "../tools/dangerous.mjs";
import { SECURITY_TXT_EXPIRES, securityTxt } from "../site/build.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const tracked = () => execFileSync("git", ["ls-files"], { cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8" }).split("\n").filter(Boolean);

// The Worker config that serves each service's workers.dev host, and the one
// whose route answers its canonical address: for the page, the forwarder on the
// domain's account, which passes every request to the page Worker.
const CONFIGS = { site: "site/wrangler.toml", server: "wrangler.toml", reportURL: "crawler-worker/wrangler.toml" };
const ROUTED = { ...CONFIGS, site: "forwarder/wrangler.toml" };
const TODAY = { ...SETTINGS, canonical: { site: "", server: "", reportURL: "" } };
const DOMAIN = {
  ...SETTINGS,
  canonical: { site: "https://sshield.saqr.example/", server: "https://shield.saqr.example/", reportURL: "https://shield-report.saqr.example/report?site=" },
};
const hostOf = address => new URL(address).hostname;

test("server.json holds the addresses, the contact and the operator in both languages", () => {
  for (const key of ["server", "site", "wasl", "company", "nour", "community"]) {
    assert.match(SETTINGS[key], /^https:\/\/[a-z0-9.-]+\/$/, key);
  }
  assert.match(SETTINGS.reportURL, /^https:\/\/[a-z0-9.-]+\/report\?site=$/);
  assert.match(CONTACT, /^[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}$/);
  assert.ok(OPERATOR.en.trim() && OPERATOR.ar.trim());
  assert.match(OPERATOR.ar, /[\u0600-\u06ff]/, "the Arabic operator name is written in Arabic");
  // The company node every Saqr Tech site shares: its GitHub organisation (no
  // trailing slash, as the company site writes it) and its logo on the company site.
  assert.match(SETTINGS.github, /^https:\/\/github\.com\/[A-Za-z0-9-]+$/);
  assert.equal(GITHUB_ORG, SETTINGS.github);
  assert.match(SETTINGS.companyLogo.path, /^[a-z0-9/-]+\.png$/);
  assert.equal(COMPANY_LOGO.url, new URL(SETTINGS.companyLogo.path, SETTINGS.company).href);
  assert.equal(COMPANY_ORG_ID, `${SETTINGS.company}#organization`);
  assert.ok(Number.isInteger(COMPANY_LOGO.width) && COMPANY_LOGO.width >= 112 && COMPANY_LOGO.height == COMPANY_LOGO.width);
  assert.match(SETTINGS.indexNow.key, /^[A-Za-z0-9-]{8,128}$/);
  assert.deepEqual(Object.keys(SETTINGS.canonical).sort(), ["reportURL", "server", "site"]);
  for (const [kind, address] of Object.entries(SETTINGS.canonical)) {
    if (!address) continue;
    assert.doesNotMatch(hostOf(address), /\.workers\.dev$/, `canonical.${kind} is Saqr Tech's own domain`);
    if (kind == "reportURL") assert.match(address, /^https:\/\/[a-z0-9.-]+\/report\?site=$/, kind);
    else assert.match(address, /^https:\/\/[a-z0-9.-]+\/$/, kind);
  }
});

test("the public addresses are the workers.dev ones until a canonical one is set", () => {
  assert.deepEqual({ ...publicAddresses(TODAY) }, { site: SETTINGS.site, server: SETTINGS.server, reportURL: SETTINGS.reportURL });
  assert.deepEqual({ ...publicAddresses(DOMAIN) }, DOMAIN.canonical);
  assert.deepEqual({ ...publicAddresses() }, { site: SITE, server: LIST_SERVER, reportURL: REPORT_URL });
  // The figure's link is the evidence for the claim beside it, so it names the
  // address that answers today: the server's own host, not canonical.server,
  // which has no DNS record yet. Change this back when that record exists.
  assert.equal(LIVE_MANIFEST, `${SETTINGS.server}manifest.json`);
  assert.equal(LIST_SERVER, SETTINGS.canonical.server);
  // The crawler's token endpoints are always called at its deploy host, by the feed job and the publish job.
  assert.equal(CRAWLER_WORKER, new URL(SETTINGS.reportURL).origin);
  assert.match(CRAWLER_WORKER, /\.workers\.dev$/);
  const verdicts = JSON.parse(read("sources.json")).lists.find(list => list.id == "crawler-dangerous");
  assert.equal(new URL(verdicts.url).origin, CRAWLER_WORKER, "sources.json reads the verdicts at server.json's reportURL host");
  assert.equal(canonicalOrigin("site", TODAY), "");
  assert.equal(canonicalOrigin("site", DOMAIN), "https://sshield.saqr.example");
  assert.equal(linkOrigin("https://secure.one.workers.dev/waitlist/api/pending", "site", TODAY), "https://secure.one.workers.dev");
  assert.equal(linkOrigin("https://secure.one.workers.dev/waitlist/api/pending", "site", DOMAIN), "https://sshield.saqr.example");
});

test("a page moves with a 301 only once its canonical host is set; posts and kept paths never move", () => {
  const old = "https://secure.one.workers.dev";
  const get = (url, method = "GET") => new Request(url, { method });
  assert.equal(canonicalRedirect(get(`${old}/ar/`), "site", { settings: TODAY }), null);
  const moved = canonicalRedirect(get(`${old}/ar/waitlist/?x=1`), "site", { settings: DOMAIN });
  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get("location"), "https://sshield.saqr.example/ar/waitlist/?x=1");
  assert.equal(canonicalRedirect(get(`${old}/`, "HEAD"), "site", { settings: DOMAIN }).status, 301);
  assert.equal(canonicalRedirect(get(`${old}/waitlist/join`, "POST"), "site", { settings: DOMAIN }), null);
  assert.equal(canonicalRedirect(get(`${old}/waitlist/api/pending`), "site", { settings: DOMAIN, keep: ["/waitlist/api/"] }), null);
  assert.equal(canonicalRedirect(get("https://sshield.saqr.example/ar/"), "site", { settings: DOMAIN }), null);
  const report = canonicalRedirect(get("https://sadim-shield-crawler.one.workers.dev/report?site=a.example"), "reportURL", { settings: DOMAIN });
  assert.equal(report.headers.get("location"), "https://shield-report.saqr.example/report?site=a.example");
  // A page's own headers ride on the redirect, and cannot replace its target.
  const withPolicy = canonicalRedirect(get(`${old}/ar/`), "site", { settings: DOMAIN, headers: { "referrer-policy": "no-referrer", location: "https://elsewhere.example/" } });
  assert.equal(withPolicy.headers.get("referrer-policy"), "no-referrer");
  assert.equal(withPolicy.headers.get("location"), "https://sshield.saqr.example/ar/", "location stays this function's");
  // The list Worker has no script, so the lists can never be redirected.
  assert.doesNotMatch(read("wrangler.toml"), /^\s*main\s*=/m);
});

test("each canonical address has its route, and the old workers.dev host stays on", () => {
  for (const [kind, file] of Object.entries(CONFIGS)) {
    assert.match(read(file), /^workers_dev = true$/m, `${file} keeps the old host answering`);
    const address = SETTINGS.canonical[kind];
    // The report host and the list host are bound from SadimBrowser's deploy,
    // which holds the saqorc.tech zone; this repository's token cannot place
    // them, and asking here failed every deploy with Cloudflare 10082 (both
    // wrangler.toml files say so). One Worker, one place that owns its domain,
    // so there is no route in this repository to check for either.
    if (!address || kind == "reportURL" || kind == "server") continue;
    const routed = read(ROUTED[kind]);
    assert.ok(routed.includes(`pattern = "${hostOf(address)}"`), `${ROUTED[kind]} routes ${hostOf(address)}`);
    assert.match(routed, /custom_domain = true/, ROUTED[kind]);
  }
  // Neither of the two Workers this repository deploys may claim a custom
  // domain again: a claim here is a deploy that cannot succeed (10082), which
  // is how the publish path sat red and unnoticed for four days (2026-12-21).
  for (const file of ["wrangler.toml", "crawler-worker/wrangler.toml"]) {
    assert.doesNotMatch(read(file), /custom_domain/, `${file} leaves the domain to Sadim`);
  }
  // The forwarder fetches the page Worker's workers.dev host, so the page Worker
  // moves only a direct visit (site/worker/moved.mjs) and serves the forwarder's
  // request, which would otherwise loop. Its script runs for the pages and the
  // waitlist, never for a file.
  assert.match(read("forwarder/wrangler.toml"), new RegExp(`^TARGET = "${new URL(SETTINGS.site).origin}"$`, "m"));
  assert.match(read(CONFIGS.site), /^run_worker_first = \["\/\*", "!\/styles\.css",/m);
  for (const file of ["badge/*", "fonts/*", "robots.txt", "sitemap.xml", "llms.txt", ".well-known/*", "manifest.webmanifest"]) {
    assert.ok(read(CONFIGS.site).includes(`"!/${file}"`), `${file} is served without the script`);
  }
  assert.match(read("site/worker/moved.mjs"), /viaForwarder\(request\)/);
});

test("the security contact and the zone the forwarder runs on are Saqr Tech's domain", () => {
  assert.match(SETTINGS.security, /^[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}$/);
  assert.equal(SETTINGS.security.split("@")[1], SETTINGS.zone);
  assert.equal(CONTACT.split("@")[1], SETTINGS.zone);
  assert.ok(hostOf(SETTINGS.canonical.site).endsWith(`.${SETTINGS.zone}`));
  assert.match(SETTINGS.previous.wasl, /^https:\/\/[a-z0-9.-]+\.workers\.dev\/$/);
  assert.match(read("SECURITY.md"), new RegExp(`Email ${SETTINGS.security.replaceAll(".", "\\.")}`));
  // security.txt (RFC 9116) names the same address, on the canonical host, and has not expired.
  const txt = securityTxt();
  assert.ok(txt.startsWith(`Contact: mailto:${SETTINGS.security}\n`));
  assert.ok(txt.includes(`Canonical: ${SITE}.well-known/security.txt\n`));
  assert.ok(Date.parse(SECURITY_TXT_EXPIRES) > Date.now());
});

test("Saqr Tech's own hosts are never blocked whole, nor crawled", () => {
  const allow = parseAllowlist(read("allowlist.txt"));
  const crawlerNever = JSON.parse(read("crawler/data/allowlist.json")).domains;
  const own = [SETTINGS.site, SETTINGS.server, SETTINGS.wasl, ...Object.values(SETTINGS.canonical).filter(Boolean)].map(hostOf);
  for (const host of own) {
    assert.ok(allowlisted(host, allow), `allowlist.txt keeps ${host}`);
  }
  for (const host of [...own, hostOf(SETTINGS.reportURL)]) {
    assert.ok(
      crawlerNever.some(domain => host == domain || host.endsWith(`.${domain}`)),
      `crawler/data/allowlist.json keeps ${host}`,
    );
  }
});

test("code reads the addresses and the contact from server.json", () => {
  const literals = [CONTACT, ...["server", "site", "wasl", "company", "nour", "community", "reportURL"].map(key => hostOf(SETTINGS[key]))];
  // lib/brands.mjs is made from the allowlists; tests use the hosts as sample data.
  const code = tracked().filter(f => f.endsWith(".mjs") && !/(^|\/)test\//.test(f) && f != "lib/brands.mjs");
  for (const file of code) {
    const text = read(file);
    for (const literal of literals) assert.ok(!text.includes(literal), `${file} writes ${literal}; read it from lib/hosts.mjs`);
  }
});

test("no file claims a registered company: Saqr Tech is the trade name until the operator is set", () => {
  const claims = [
    /Software and Technology Development/i,
    /لتطوير البرمجيات/,
    /\b(LLC|Ltd|S\.A\.E)\b/,
    /registered (company|in)\b|commercial regist/i,
    /السجل التجاري|شركة مسجلة/,
  ];
  const binary = /\.(png|woff2|der\.b64)$/;
  for (const file of tracked().filter(f => !binary.test(f) && f != "test/hosts.test.mjs")) {
    const text = read(file);
    for (const claim of claims) assert.doesNotMatch(text, claim, file);
  }
  assert.match(read("NOTICE"), /^Copyright 2026 Saqr Tech\.$/m);
});
