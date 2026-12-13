/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkAccount, crawlerHost, deploySubdomain, serverSubdomain, turnstileWidget } from "../tools/cloudflare.mjs";
import { addAllowAfter, addAllowDomain, addAllowLine, rewrite } from "../tools/set-host.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ACCOUNT = "0123456789abcdef0123456789abcdef";

// A fake Cloudflare API: `routes` maps "METHOD path" to [status, result].
function api(routes) {
  const seen = [];
  const fetchImpl = async (url, init) => {
    const key = `${init.method} ${url.replace("https://api.cloudflare.com/client/v4", "")}`;
    seen.push({ key, body: init.body && JSON.parse(init.body), auth: init.headers.Authorization });
    const [status, result] = routes[key] ?? [404, null];
    return new Response(JSON.stringify({ success: status < 400, result }), { status });
  };
  return { fetchImpl, seen };
}

test("server.json's hosts are workers.dev addresses, and each deploy checks the one it serves", () => {
  assert.match(serverSubdomain(), /^[a-z0-9-]+$/);
  const sub = deploySubdomain();
  assert.match(sub, /^[a-z0-9-]+$/);
  assert.equal(crawlerHost(), `sadim-shield-crawler.${sub}.workers.dev`);
  const split = { server: "https://a.one.workers.dev/", reportURL: "https://b.two.workers.dev/r" };
  assert.equal(serverSubdomain(split), "one");
  assert.equal(deploySubdomain(split), "two");
  assert.throws(() => serverSubdomain({ server: "https://shield.example/", reportURL: "https://b.two.workers.dev/r" }), /not a workers\.dev/);
  assert.throws(() => deploySubdomain({ server: "https://a.one.workers.dev/", reportURL: "https://shield.example/r" }), /not a workers\.dev/);
  assert.match(read(".github/workflows/shield-publish.yml"), /node tools\/cloudflare\.mjs check bundle\n/);
  for (const file of ["shield-crawler-deploy.yml", "shield-site-deploy.yml"]) {
    assert.match(read(`.github/workflows/${file}`), /node tools\/cloudflare\.mjs check\n/, file);
  }
  for (const file of ["shield-publish.yml", "shield-crawler-deploy.yml"]) {
    const text = read(`.github/workflows/${file}`);
    assert.match(text, /CLOUDFLARE_ACCOUNT_ID: \$\{\{ vars\.CLOUDFLARE_ACCOUNT_ID \|\| secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/, file);
    assert.ok(text.indexOf("node tools/cloudflare.mjs check") < text.indexOf("wrangler@4.173.1 deploy"), file);
  }
});

test("the account check names what is missing or wrong, and passes only on server.json's subdomain", async () => {
  assert.match((await checkAccount({ token: "", account: ACCOUNT, expected: "sqr" })).reason, /CLOUDFLARE_API_TOKEN is empty/);
  assert.match((await checkAccount({ token: "t", account: "", expected: "sqr" })).reason, /CLOUDFLARE_ACCOUNT_ID is empty/);
  assert.match((await checkAccount({ token: "t", account: "kimo", expected: "sqr" })).reason, /32-character/);

  const denied = api({});
  assert.match((await checkAccount({ token: "t", account: ACCOUNT, expected: "sqr", fetchImpl: denied.fetchImpl })).reason, /cannot reach/);

  const routes = { [`GET /accounts/${ACCOUNT}`]: [200, { id: ACCOUNT }], [`GET /accounts/${ACCOUNT}/workers/subdomain`]: [200, { subdomain: "newsub" }] };
  const other = await checkAccount({ token: "t", account: ACCOUNT, expected: "sqr", fetchImpl: api(routes).fetchImpl });
  assert.equal(other.ok, false);
  assert.equal(other.subdomain, "newsub");
  assert.match(other.reason, /node tools\/set-host\.mjs newsub/);

  const bundle = await checkAccount({ token: "t", account: ACCOUNT, expected: "sqr", bundle: true, fetchImpl: api(routes).fetchImpl });
  assert.equal(bundle.ok, false);
  assert.match(bundle.reason, /where clients read the bundle, names "sqr"/);
  assert.match(bundle.reason, /node tools\/set-host\.mjs newsub/);

  const same = api(routes);
  assert.deepEqual(await checkAccount({ token: "t", account: ACCOUNT, expected: "newsub", fetchImpl: same.fetchImpl }), { ok: true, subdomain: "newsub" });
  assert.equal(same.seen[0].auth, "Bearer t");
});

test("the Turnstile widget for the crawler's host is reused, else created for that host only", async () => {
  const host = "sadim-shield-crawler.newsub.workers.dev";
  const list = `GET /accounts/${ACCOUNT}/challenges/widgets?per_page=50`;
  const found = api({
    [list]: [200, [{ sitekey: "0xOther", domains: ["else.example"] }, { sitekey: "0xKey", domains: [host] }]],
    [`GET /accounts/${ACCOUNT}/challenges/widgets/0xKey`]: [200, { sitekey: "0xKey", secret: "s1" }],
  });
  assert.deepEqual(await turnstileWidget({ token: "t", account: ACCOUNT, host, fetchImpl: found.fetchImpl }), { ok: true, sitekey: "0xKey", secret: "s1", created: false });

  const made = api({ [list]: [200, []], [`POST /accounts/${ACCOUNT}/challenges/widgets`]: [200, { sitekey: "0xNew", secret: "s2" }] });
  assert.equal((await turnstileWidget({ token: "t", account: ACCOUNT, host, fetchImpl: made.fetchImpl })).sitekey, "0xNew");
  assert.deepEqual(made.seen[1].body, { name: "SShield report form", domains: [host], mode: "managed" });

  assert.match((await turnstileWidget({ token: "t", account: ACCOUNT, host, fetchImpl: api({}).fetchImpl })).reason, /Turnstile, Edit/);
});

test("set-host moves only SShield's three Workers, and the allowlists keep both subdomains", () => {
  const text = "https://sadim-shield.sqr.workers.dev/ https://sadim-shield-crawler.sqr.workers.dev/report wasl.sqr.workers.dev sadimbrowser.sqr.workers.dev";
  assert.equal(
    rewrite(text, "sqr", "newsub"),
    "https://sadim-shield.newsub.workers.dev/ https://sadim-shield-crawler.newsub.workers.dev/report wasl.sqr.workers.dev sadimbrowser.sqr.workers.dev",
  );
  assert.equal(
    rewrite(String.raw`/sadim-shield-crawler\.sqr\.workers\.dev\/x/ wasl\.sqr\.workers\.dev`, "sqr", "newsub"),
    String.raw`/sadim-shield-crawler\.newsub\.workers\.dev\/x/ wasl\.sqr\.workers\.dev`,
  );
  const allow = addAllowLine(read("allowlist.txt"), "sqr", "newsub");
  assert.ok(allow.includes("sadim-shield.sqr.workers.dev\nsadim-shield.newsub.workers.dev\n"));
  assert.equal(addAllowLine(allow, "sqr", "newsub"), allow);
  const domains = JSON.parse(addAllowDomain(read("crawler/data/allowlist.json"), "sqr", "newsub")).domains;
  assert.equal(domains[domains.indexOf("sqr.workers.dev") + 1], "newsub.workers.dev");
  // The page moves with the crawler, and its old host stays allowlisted beside the new one.
  assert.equal(rewrite("https://secure.sshield.workers.dev/ insecure.sshield.workers.dev", "sshield", "newsub"), "https://secure.newsub.workers.dev/ insecure.sshield.workers.dev");
  const page = addAllowAfter(read("allowlist.txt"), "secure.sshield.workers.dev", "secure.newsub.workers.dev");
  assert.ok(page.includes("secure.sshield.workers.dev\nsecure.newsub.workers.dev\n"));
  assert.equal(addAllowAfter(page, "secure.sshield.workers.dev", "secure.newsub.workers.dev"), page);
  assert.equal(addAllowAfter(page, "secure.absent.workers.dev", "secure.other.workers.dev"), page);
});
