#!/usr/bin/env node
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Check the Cloudflare account the deploy workflows use, before anything is
// deployed. Node 24, no packages.
//
//   node tools/cloudflare.mjs check
//   node tools/cloudflare.mjs turnstile <file>
//
// Both read CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID from the
// environment (a repository or `shield` environment secret, or a variable for
// the account ID).
//
// `check` fails when either is missing, when the token cannot reach the
// account, or when the account's workers.dev subdomain is not the one the hosts
// in server.json name: a deploy there would serve SShield at an address no
// client reads. It then says which command makes them match
// (`node tools/set-host.mjs <subdomain>`).
//
// `turnstile` finds the Turnstile widget for the crawler Worker's host, or
// creates it, and writes `{ "sitekey", "secret" }` to <file> (mode 600). The
// token needs Account, Turnstile, Edit. Without it, it warns and writes
// nothing, and the report form stays off.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const API = "https://api.cloudflare.com/client/v4";
const root = new URL("../", import.meta.url);

/** The workers.dev subdomain both served hosts in server.json share. */
export function serverSubdomain(server = JSON.parse(readFileSync(new URL("server.json", root), "utf8"))) {
  const subs = new Set();
  for (const address of [server.server, server.reportURL]) {
    const match = /^([a-z0-9-]+)\.([a-z0-9-]+)\.workers\.dev$/.exec(new URL(address).hostname);
    if (!match) throw new Error(`${address} in server.json is not a workers.dev address.`);
    subs.add(match[2]);
  }
  if (subs.size !== 1) throw new Error("server.json's server and reportURL name different workers.dev subdomains.");
  return [...subs][0];
}

/** The crawler Worker's host, from server.json's reportURL. */
export function crawlerHost(server = JSON.parse(readFileSync(new URL("server.json", root), "utf8"))) {
  return new URL(server.reportURL).hostname;
}

async function call(fetchImpl, token, method, path, body) {
  const response = await fetchImpl(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await response.json();
  } catch {
    // Not JSON: the status says enough.
  }
  return { status: response.status, ok: response.ok && json?.success !== false, result: json?.result };
}

/** Returns `{ ok, subdomain?, reason? }`. */
export async function checkAccount({ token, account, expected, fetchImpl = fetch }) {
  if (!token) return { ok: false, reason: "CLOUDFLARE_API_TOKEN is empty. Add it as a repository secret (or a secret of the shield environment)." };
  if (!account) {
    return { ok: false, reason: "CLOUDFLARE_ACCOUNT_ID is empty. Add it as a repository variable or secret (or one of the shield environment)." };
  }
  if (!/^[0-9a-f]{32}$/.test(account)) return { ok: false, reason: "CLOUDFLARE_ACCOUNT_ID is not a 32-character account ID." };
  const reach = await call(fetchImpl, token, "GET", `/accounts/${account}`);
  if (!reach.ok) {
    return { ok: false, reason: `The token cannot reach the account in CLOUDFLARE_ACCOUNT_ID (HTTP ${reach.status}). Check that both come from the same Cloudflare account.` };
  }
  const sub = await call(fetchImpl, token, "GET", `/accounts/${account}/workers/subdomain`);
  const subdomain = sub.result?.subdomain;
  if (!sub.ok || !subdomain) {
    return {
      ok: false,
      reason: `The account's workers.dev subdomain could not be read (HTTP ${sub.status}). Open Workers & Pages once in the dashboard to pick one, and give the token Workers Scripts, Edit.`,
    };
  }
  if (subdomain !== expected) {
    return {
      ok: false,
      subdomain,
      reason: `This account's workers.dev subdomain is "${subdomain}", but server.json names "${expected}". Run node tools/set-host.mjs ${subdomain}, then merge it, so the deploy and every client name the same host.`,
    };
  }
  return { ok: true, subdomain };
}

/** Returns `{ ok, sitekey?, secret?, created?, reason? }`. */
export async function turnstileWidget({ token, account, host, fetchImpl = fetch }) {
  const list = await call(fetchImpl, token, "GET", `/accounts/${account}/challenges/widgets?per_page=50`);
  if (!list.ok) return { ok: false, reason: `Turnstile widgets could not be listed (HTTP ${list.status}); the token needs Account, Turnstile, Edit.` };
  const found = (list.result ?? []).find(widget => (widget.domains ?? []).includes(host));
  const widget = found
    ? await call(fetchImpl, token, "GET", `/accounts/${account}/challenges/widgets/${found.sitekey}`)
    : await call(fetchImpl, token, "POST", `/accounts/${account}/challenges/widgets`, { name: "SShield report form", domains: [host], mode: "managed" });
  if (!widget.ok || !widget.result?.sitekey || !widget.result?.secret) {
    return { ok: false, reason: `The Turnstile widget for ${host} could not be ${found ? "read" : "created"} (HTTP ${widget.status}).` };
  }
  return { ok: true, sitekey: widget.result.sitekey, secret: widget.result.secret, created: !found };
}

async function main(args) {
  const token = process.env.CLOUDFLARE_API_TOKEN ?? "";
  const account = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
  if (args[0] === "check") {
    const got = await checkAccount({ token, account, expected: serverSubdomain() });
    if (!got.ok) {
      console.log(`::error title=Cloudflare account::${got.reason}`);
      return 1;
    }
    console.log(`Cloudflare account reachable; workers.dev subdomain ${got.subdomain} matches server.json.`);
    return 0;
  }
  if (args[0] === "turnstile" && args[1]) {
    const host = crawlerHost();
    const got = await turnstileWidget({ token, account, host });
    if (!got.ok) {
      console.log(`::warning title=No Turnstile widget::${got.reason} The report form stays off.`);
      return 0;
    }
    console.log(`::add-mask::${got.secret}`);
    writeFileSync(args[1], JSON.stringify({ sitekey: got.sitekey, secret: got.secret }), { mode: 0o600 });
    console.log(`Turnstile widget for ${host} ${got.created ? "created" : "found"}.`);
    return 0;
  }
  console.error("usage: node tools/cloudflare.mjs check | turnstile <file>");
  return 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
