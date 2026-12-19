/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// tools/site-audit.mjs with no network: every fetch, certificate and crt.sh
// answer is made up here.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CANARY, MAIL, audit, behindAccess, canaryUrl, compare, headerFindings, issueBody, mailFindings, main, servesSecret, sites, syncIssues, toCanary } from "../tools/site-audit.mjs";

const GOOD = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=()",
  "cross-origin-opener-policy": "same-origin",
};
const HEADERS = Object.keys(GOOD);
const site = { name: "s", headers: HEADERS };

test("sites come from baseline.json, addresses from server.json by key", () => {
  const list = sites({ headers: HEADERS, sites: [{ name: "a", from: "wasl" }, { name: "b", url: "https://b.example/x", paths: ["/en/"], headers: ["x-content-type-options"] }] }, { wasl: "https://w.example/" });
  assert.deepEqual(
    list.map(s => [s.name, s.origin, s.paths, s.headers.length]),
    [
      ["a", "https://w.example", ["/"], HEADERS.length],
      ["b", "https://b.example", ["/en/"], 1],
    ],
  );
  assert.throws(() => sites({ headers: [], sites: [{ name: "c", from: "nothing" }] }, {}), /no address/);
  // A dotted key reads a nested one: the SShield page is checked on its canonical address, since its workers.dev pages move there.
  assert.equal(sites({ headers: [], sites: [{ name: "d", from: "canonical.site" }] }, { canonical: { site: "https://d.example/" } })[0].origin, "https://d.example");
  assert.throws(() => sites({ headers: [], sites: [{ name: "e", from: "canonical.nothing" }] }, { canonical: {} }), /no address/);
  // The real list reads: every site has an origin.
  assert.ok(sites().every(s => s.origin.startsWith("https://")));
});

test("headers: what is missing, a short HSTS, framing and inline script", () => {
  assert.deepEqual(headerFindings(site, "/", new Headers(GOOD)), []);
  const bare = headerFindings(site, "/", new Headers({ "content-security-policy": "script-src 'self' 'unsafe-inline'" }));
  const keys = bare.map(f => `${f.severity} ${f.key}`);
  assert.ok(keys.includes("medium s:header:strict-transport-security"));
  assert.ok(keys.includes("low s:header:referrer-policy"));
  assert.ok(keys.includes("medium s:header:framing"));
  assert.ok(keys.includes("low s:csp-unsafe"));
  const nonce = headerFindings(site, "/", new Headers({ ...GOOD, "content-security-policy": "script-src 'nonce-abc' 'unsafe-inline'; frame-ancestors 'none'" }));
  assert.deepEqual(nonce, [], "unsafe-inline next to a nonce is ignored by browsers that know nonces");
  const short = headerFindings(site, "/", new Headers({ ...GOOD, "strict-transport-security": "max-age=300" }));
  assert.deepEqual(short.map(f => f.key), ["s:hsts-short"]);
  const xfo = headerFindings(site, "/", new Headers({ ...GOOD, "content-security-policy": "default-src 'self'", "x-frame-options": "DENY" }));
  assert.deepEqual(xfo, []);
});

test("a page behind Cloudflare Access is not judged by Access's redirect", () => {
  const to = location => new Response(null, { status: 302, headers: { location } });
  assert.ok(behindAccess(to("https://team.cloudflareaccess.com/cdn-cgi/access/login/wasl.example?kid=1")));
  assert.ok(!behindAccess(to("https://wasl.example/admin/")), "a redirect on the site is still checked");
  assert.ok(!behindAccess(to("https://cloudflareaccess.com.evil.example/")));
  assert.ok(!behindAccess(to("http://team.cloudflareaccess.com/")));
  assert.ok(!behindAccess(new Response("ok", { headers: { location: "https://team.cloudflareaccess.com/" } })), "only a redirect");
});

test("secrets are recognised by content, never by a 200 alone", () => {
  const b = s => Buffer.from(s);
  assert.equal(servesSecret("/.git/config", 200, b("[core]\n\trepositoryformatversion = 0\n")), true);
  assert.equal(servesSecret("/.git/config", 200, b("<!doctype html><title>App</title>")), false);
  assert.equal(servesSecret("/.git/config", 404, b("[core]")), false);
  assert.equal(servesSecret("/.env", 200, b("API_KEY=abc\n")), true);
  assert.equal(servesSecret("/.dev.vars", 200, b("<html>A=B</html>")), false);
  assert.equal(servesSecret("/wrangler.toml", 200, b('name = "x"\n')), true);
  assert.equal(servesSecret("/.DS_Store", 200, Buffer.from([0, 0, 0, 1, 0x42, 0x75, 0x64, 0x31, 0])), true);
  assert.equal(servesSecret("/.DS_Store", 200, b("<!doctype html>")), false);
});

test("redirects: the canary in every parameter, and every way a Location can reach it", () => {
  const url = new URL(canaryUrl("https://a.example", "/auth/signin"));
  assert.equal(url.searchParams.get("next"), `https://${CANARY}/x`);
  assert.equal(url.searchParams.get("redirect_uri"), `https://${CANARY}/x`);
  for (const loc of [`https://${CANARY}/x`, `//${CANARY}/x`, `/\\${CANARY}/x`]) {
    assert.equal(toCanary(loc, url.href), true, loc);
  }
  for (const loc of ["/home", "https://a.example/next", null, `https://a.example/?next=https://${CANARY}/`]) {
    assert.equal(toCanary(loc, url.href), false, String(loc));
  }
});

const D = MAIL.domain;
function mailDns(over = {}) {
  const txt = {
    [D]: ["v=spf1 include:_spf.mx.cloudflare.net ~all"],
    [`_dmarc.${D}`]: ["v=DMARC1; p=none; sp=reject; fo=1"],
    [`_mta-sts.${D}`]: ["v=STSv1; id=abc"],
    [`_smtp._tls.${D}`]: [`v=TLSRPTv1; rua=mailto:tls-reports@${D}`],
  };
  for (const h of MAIL.hosts) txt[`${h}.${D}`] = ["v=spf1 -all"];
  return { ns: ["dara.ns.cloudflare.com."], mx: ["10 route1.mx.cloudflare.net."], caa: ['0 issue "letsencrypt.org"'], ad: true, txt, ...over };
}

test("mail: a domain at the baseline has only the DMARC reminder; each gap is named", () => {
  assert.deepEqual(mailFindings(MAIL, mailDns(), { stsId: "abc", policyOk: true }).map(f => f.key), ["mail:dmarc-none"]);
  const dns = mailDns({ mx: [], caa: [], ad: false });
  dns.txt[`_dmarc.${D}`] = [];
  dns.txt[`wasl.${D}`] = [];
  const keys = mailFindings(MAIL, dns, { stsId: "zzz", policyOk: false }).map(f => `${f.severity} ${f.key}`);
  for (const k of ["medium mail:mx", "high mail:dmarc", "low mail:null-spf:wasl", "medium mail:mta-sts-policy", "low mail:mta-sts-id", "low mail:caa", "medium mail:dnssec"]) {
    assert.ok(keys.includes(k), k);
  }
  // Before the name servers are Cloudflare's, nothing is serious.
  const pending = mailFindings(MAIL, { ...dns, ns: ["ns1.registrar.example."] });
  assert.ok(pending.every(f => f.severity == "info"));
  assert.ok(pending.some(f => f.key == "mail:zone"));
});

/** A fake internet: one good site, one with problems. */
function fakeFetch(extra = {}) {
  return async (url, init = {}) => {
    const u = new URL(url);
    const key = `${u.origin}${u.pathname}`;
    const r = extra[key] ?? extra[url];
    if (r) return typeof r == "function" ? r(u, init) : r();
    if (u.origin == "https://cloudflare-dns.com") {
      const name = u.searchParams.get("name");
      const type = u.searchParams.get("type");
      const dns = mailDns();
      const answers = { NS: dns.ns.map(d => [2, d]), MX: dns.mx.map(d => [15, d]), CAA: dns.caa.map(d => [257, d]), SOA: [], TXT: (dns.txt[name] ?? []).map(t => [16, `"${t}"`]) }[type];
      return Response.json({ AD: true, Answer: answers.map(([t, data]) => ({ name: `${name}.`, type: t, data })) });
    }
    if (u.hostname == `mta-sts.${D}`) return new Response("version: STSv1\r\nmode: testing\r\n");
    if (u.origin == "https://good.example") return new Response("<!doctype html>", { headers: GOOD });
    if (u.origin == "https://bad.example") {
      if (u.pathname == "/.git/config") return new Response("[core]\n");
      if (u.pathname == "/login") return new Response(null, { status: 302, headers: { location: u.searchParams.get("next") } });
      if (u.pathname == "/gone") return new Response("no", { status: 500 });
      return new Response("<!doctype html>", { headers: { "x-content-type-options": "nosniff" } });
    }
    throw new Error(`unexpected ${url}`);
  };
}

const CFG = {
  headers: HEADERS,
  certDays: 21,
  secretPaths: ["/.git/config", "/.env"],
  sites: [
    { name: "good", url: "https://good.example/", redirects: ["/login"] },
    { name: "bad", url: "https://bad.example/", paths: ["/", "/gone"], redirects: ["/login"] },
  ],
  lookalikes: { brand: "saqr", days: 7 },
};
const BRANDS = { brands: [{ id: "saqr", name: "Saqr Tech", domains: ["saqrtech.example"], tokens: ["saqrtech"] }] };

test("a run finds the bad site's problems and nothing on the good one", async () => {
  const report = await audit({
    fetchFn: fakeFetch(),
    certDays: async host => (host == "bad.example" ? 5 : 80),
    crtSh: async () => [{ name: "saqrtech-login.top", notBefore: "2026-12-14T00:00:00.000Z", log: "crt.sh" }],
    audit: CFG,
    brands: BRANDS,
    stsId: "abc",
    now: Date.parse("2026-12-15T05:00:00Z"),
  });
  const keys = report.findings.map(f => f.key);
  assert.ok(!keys.some(k => k.startsWith("good:")), keys.join(" "));
  for (const k of ["bad:status:/gone", "bad:cert", "bad:secret:/.git/config", "bad:open-redirect:/login", "bad:header:strict-transport-security", "lookalike:saqrtech-login.top"]) {
    assert.ok(keys.includes(k), k);
  }
  assert.ok(!keys.includes("bad:secret:/.env"), "an app shell at /.env is not a secret");
  assert.ok(!keys.some(k => k.endsWith(":http")), ".example is not preloaded, but the fake answers no http; see the next test");
  assert.equal(report.findings[0].severity, "high", "most serious first");
});

test("one check failing is reported as an error and the rest still run", async () => {
  const report = await audit({
    fetchFn: fakeFetch({ "https://good.example/": () => Promise.reject(new Error("reset")), "http://good.example/": () => new Response("plain"), "http://bad.example/": () => new Response(null, { status: 301, headers: { location: "https://bad.example/" } }) }),
    certDays: async () => 80,
    crtSh: async () => {
      throw new Error("HTTP 502");
    },
    audit: CFG,
    brands: BRANDS,
  });
  assert.ok(report.errors.some(e => e.startsWith("good /: reset")));
  assert.ok(report.errors.some(e => e.startsWith("crt.sh saqrtech")));
  const keys = report.findings.map(f => f.key);
  assert.ok(keys.includes("good:http"), "plain http with no redirect");
  assert.ok(!keys.includes("bad:http"));
  assert.ok(keys.includes("bad:secret:/.git/config"));
});

test("only new serious findings are regressions", () => {
  const f = (key, severity) => ({ key, severity, site: "s", check: "c", message: key });
  const prev = { findings: [f("a", "high"), f("gone", "medium")] };
  const cur = { findings: [f("a", "high"), f("b", "medium"), f("c", "low")] };
  const d = compare(prev, cur);
  assert.deepEqual(d.regressions.map(x => x.key), ["b"]);
  assert.deepEqual(d.resolved.map(x => x.key), ["gone"]);
  assert.deepEqual(compare(null, cur).regressions, [], "the first run sets the baseline");
});

test("issues: opened once, edited not commented, closed when resolved", async () => {
  const calls = [];
  const f = (key, severity, message = key) => ({ key, severity, site: "s", check: "c", message });
  const existing = [
    { number: 1, body: issueBody(f("same", "high")) },
    { number: 2, body: issueBody(f("changed", "medium", "old text")) },
    { number: 3, body: issueBody(f("fixed", "high")) },
    { number: 4, body: "a pull request", pull_request: {} },
  ];
  const fetchFn = async (url, init) => {
    calls.push(`${init.method} ${url.replace("https://api.github.com/repos/o/r", "")}`);
    assert.equal(init.headers.authorization, "Bearer tok");
    return init.method == "GET" ? Response.json(existing) : Response.json({});
  };
  const report = { generated: "2026-12-15T00:00:00Z", findings: [f("same", "high"), f("changed", "medium", "new text"), f("new", "high"), f("minor", "low")] };
  const done = await syncIssues(report, { token: "tok", repo: "o/r", fetchFn });
  assert.deepEqual(done, { opened: 1, edited: 1, closed: 1 });
  assert.deepEqual(calls, ["GET /issues?labels=site-audit&state=open&per_page=100", "PATCH /issues/2", "POST /issues", "PATCH /issues/3"]);
  assert.ok(!calls.some(c => c.includes("/comments")));
});

test("the command line writes the report and fails only on a regression", async () => {
  const dir = mkdtempSync(join(tmpdir(), "audit-"));
  const f = (key, severity) => ({ key, severity, site: "s", check: "c", message: key });
  let findings = [f("a", "high"), f("b", "low")];
  const run = async () => ({ format: 1, generated: "2026-12-15T05:00:00.000Z", sites: ["s"], findings, errors: ["crt.sh x: HTTP 502"] });
  const lines = [];
  assert.equal(await main(["--out", dir], { env: {}, log: l => lines.push(l), run }), 0, "first run");
  const latest = JSON.parse(readFileSync(join(dir, "latest.json"), "utf8"));
  assert.equal(latest.findings.length, 2);
  assert.match(readFileSync(join(dir, "latest.md"), "utf8"), /1 high, 0 medium, 1 low, 0 info/);
  assert.ok(readFileSync(join(dir, "reports", "2026-12-15.json"), "utf8"));
  assert.equal(await main(["--out", dir], { env: {}, log: () => {}, run }), 0, "nothing new");
  findings = [...findings, f("c", "medium")];
  const out = [];
  assert.equal(await main(["--out", dir], { env: {}, log: l => out.push(l), run }), 1);
  assert.match(out.join("\n"), /REGRESSION medium c/);
  await assert.rejects(main(["--issues"], { env: {}, log: () => {}, run }), /GITHUB_TOKEN/);
});

test("the workflow: daily, least privilege, pinned actions, and it never comments", () => {
  const wf = readFileSync(new URL("../.github/workflows/site-audit.yml", import.meta.url), "utf8");
  assert.match(wf, /^permissions: \{\}$/m);
  assert.match(wf, /schedule:\n\s+- cron: "\d+ \d+ \* \* \*"/);
  assert.match(wf, /permissions:\n\s+contents: write\n\s+issues: write/);
  for (const [, ref] of wf.matchAll(/uses: (\S+)/g)) assert.match(ref, /@[0-9a-f]{40}$/, ref);
  assert.match(wf, /node tools\/site-audit\.mjs --out audit-data --issues/);
  assert.doesNotMatch(wf, /comment/i);
  assert.doesNotMatch(wf, /CLOUDFLARE_API_TOKEN/, "the watcher only reads");
});

test("the alerts workflow edits and closes only the issues it opened, never one with a copied title", () => {
  const wf = readFileSync(new URL("../.github/workflows/shield-alerts.yml", import.meta.url), "utf8");
  assert.match(wf, /gh issue list --state open --limit 200 --json number,title,author \|/);
  assert.match(wf, /select\(\.title == \$t and \.author\.login == "app\/github-actions"\)/);
  assert.match(wf, /^permissions: \{\}$/m);
  for (const [, ref] of wf.matchAll(/uses: (\S+)/g)) assert.match(ref, /@[0-9a-f]{40}$/, ref);
});
