/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's numbers come from the bundle every client downloads: the live
// manifest (LIVE_MANIFEST in site/content.mjs), checked with the clients' own
// code and pinned keys (lib/rules.mjs), so the page states only what a signed,
// current bundle says. When the manifest cannot be read or verified, the build
// leaves the numbers out and says why on stderr; the rest of the page does not
// depend on them. site/build.mjs reads them once per build, and
// .github/workflows/shield-site-deploy.yml builds every day.

import { readFileSync } from "node:fs";

import { LIMITS, PINNED_KEYS, parseManifest, verifyEnvelope } from "../lib/rules.mjs";

// Every list in sources.json, in compile order, with its kind and licence.
export function sourceLists() {
  const { lists } = JSON.parse(readFileSync(new URL("../sources.json", import.meta.url), "utf8"));
  return lists.map(({ id, title, category, licence }) => ({ id, title, category, licence }));
}

// The figures the page shows, from a verified manifest payload.
export function statsFrom(manifest) {
  const sum = pick => manifest.lists.filter(pick).reduce((n, list) => n + list.rules, 0);
  return {
    issued: manifest.issued.slice(0, 10),
    lists: manifest.lists.length,
    blockRules: sum(list => list.category == "ads" || list.category == "trackers"),
    dangerous: sum(list => list.category == "dangerous"),
    // The lists a browser uses at Standard: all but the annoyances.
    standard: manifest.lists.filter(list => list.category != "annoyances").length,
    rules: Object.fromEntries(manifest.lists.map(list => [list.id, list.rules])),
  };
}

// Verified figures, or null with a warning.
export async function fetchStats(url, { fetchImpl = fetch, keys = PINNED_KEYS, now = Date.now() } = {}) {
  try {
    // A stalled server must not hold the deploy until its job times out.
    const res = await fetchImpl(url, { headers: { "user-agent": "sshield-site-build" }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`the server answered ${res.status}`);
    const verified = await verifyEnvelope((await res.text()).trim(), keys, LIMITS.manifestBytes);
    if (!verified) throw new Error("no pinned key verifies the manifest");
    return statsFrom(parseManifest(verified.payload, { now }));
  } catch (error) {
    console.warn(`site/build.mjs: numbers left out: ${error.message}`);
    return null;
  }
}
