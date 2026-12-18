/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Measures the page's numbers again and writes site/numbers.json: the rule
// count of every list in the live signed manifest (checked against the pinned
// key), and the rules each list update added and removed in the seven days to
// the manifest's issue time, from the logs of the publish workflow's
// successful runs. The workflow's first run loaded the lists for the first
// time and is not an update, so it is left out; while it falls in the week,
// week.first names it and the page's source line says it is not counted, as
// the runs page lists it. Run by hand, look at the diff, and commit it with
// the page; the page writes each number's date.
//
//   node site/scripts/numbers.mjs        # needs gh, signed in
//
// Node 24 and gh; no packages.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { GITHUB_ORG, LIVE_MANIFEST } from "../../lib/hosts.mjs";
import { LIMITS, PINNED_KEYS, parseManifest, verifyEnvelope } from "../../lib/rules.mjs";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "numbers.json");
const DAY = 86_400_000;

const gh = args => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** A run log's per-list lines, "<list>: +<added> -<removed>", summed. */
export function changesIn(log) {
  let added = 0;
  let removed = 0;
  for (const [, plus, minus] of log.matchAll(/ [a-z0-9-]+: \+(\d+) -(\d+)$/gm)) {
    added += Number(plus);
    removed += Number(minus);
  }
  return { added, removed };
}

async function main() {
  const old = JSON.parse(readFileSync(file, "utf8"));
  const response = await fetch(LIVE_MANIFEST, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${LIVE_MANIFEST} answered ${response.status}`);
  const verified = await verifyEnvelope((await response.text()).trim(), PINNED_KEYS, LIMITS.manifestBytes);
  if (!verified) throw new Error("the live manifest is not signed by a pinned key");
  const manifest = verified.payload;
  parseManifest(manifest, { now: Date.parse(manifest.issued) });

  const { repo, workflow } = old.week;
  const slug = `${new URL(GITHUB_ORG).pathname.slice(1)}/${repo}`;
  const to = manifest.issued;
  const from = new Date(Date.parse(to) - 7 * DAY).toISOString();
  const all = JSON.parse(
    gh(["run", "list", "-R", slug, "--workflow", workflow, "--status", "success", "--limit", "200", "--json", "databaseId,createdAt"])
  ).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const first = all[0];
  const inWeek = run => run.createdAt >= from && run.createdAt <= to;
  const runs = [];
  for (const run of all) {
    if (run == first || !inWeek(run)) continue;
    const log = gh(["run", "view", "-R", slug, String(run.databaseId), "--log"]);
    runs.push({ id: run.databaseId, at: run.createdAt, ...changesIn(log) });
  }

  const next = {
    comment: old.comment,
    measured: new Date().toISOString().slice(0, 10),
    manifest: {
      serial: manifest.serial,
      issued: manifest.issued,
      lists: manifest.lists.map(({ id, category, rules }) => ({ id, category, rules })),
    },
    week: { repo, workflow, from, to, ...(first && inWeek(first) ? { first: { id: first.databaseId, at: first.createdAt } } : {}), runs },
  };
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`site/numbers.json: ${next.manifest.lists.length} lists, ${runs.length} updates in the week to ${to}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(e => {
    console.error(`error: ${e.message}`);
    process.exit(1);
  });
}
