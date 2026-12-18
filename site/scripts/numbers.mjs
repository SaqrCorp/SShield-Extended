/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Measures the page's numbers again and writes site/numbers.json: the rule
// count of every list in the live signed manifest (checked against the pinned
// key), and the rules each list update added and removed in the seven days to
// the manifest's issue time, from the logs of the publish workflow's
// successful runs. Only the updates the live bundle is built on count: from
// the run that printed the live serial, each run names the bundle it started
// from ("previous bundle <serial>, issued <time>"), and the chain is followed
// back to the window's start across every publisher that may have published
// it (the one the last snapshot counted and this repository), so a publishing
// cutover neither keeps counting the old publisher nor drops the handoff. The
// first publish ("no bundle published yet") loaded the lists and is not an
// update; while it falls in the week, week.first names it and the page's
// source line says it is not counted, as the runs page lists it. A run log without one change line per list, a link missing inside
// the window or a run list cut short stops the script: it never writes a
// partial total. Run by hand, look at the diff, and commit it with the page;
// the page writes each number's date.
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

/**
 * What a publish run's log says: the bundle it built (its serial), the bundle
 * it started from (null on the first publish, which is not an update), and
 * the rules its lists added and removed. tools/build.mjs prints one change
 * line "<list>: +<added> -<removed>" per list, then "bundle <serial>: <n>
 * lists"; tools/previous.mjs prints the bundle it started from. A log that
 * does not say all of it is refused, never counted as zero or as part.
 */
export function readRun(log) {
  const bundles = [...log.matchAll(/ bundle (\d+): (\d+) lists$/gm)];
  if (bundles.length != 1) throw new Error(`${bundles.length} "bundle <serial>: <n> lists" lines, want 1`);
  const [, serial, count] = bundles[0];
  const lists = new Set();
  let added = 0;
  let removed = 0;
  for (const [, list, plus, minus] of log.matchAll(/ ([a-z0-9-]+): \+(\d+) -(\d+)$/gm)) {
    if (lists.has(list)) throw new Error(`two change lines for ${list}`);
    lists.add(list);
    added += Number(plus);
    removed += Number(minus);
  }
  if (lists.size != Number(count)) throw new Error(`${lists.size} change lines for ${count} lists`);
  const from = log.match(/ previous bundle (\d+), issued (\S+)$/m);
  if (!from && !/ no bundle published yet$/m.test(log)) throw new Error("no line naming the bundle it started from");
  return { serial: Number(serial), previous: from ? { serial: Number(from[1]), issued: from[2] } : null, added, removed };
}

/**
 * The updates the bundle `serial` is built on, newest first, from the runs of
 * every candidate publisher (each {repo, id, at, serial, previous, added,
 * removed}, or {repo, id, at, error} for a log readRun refused, with the
 * serial when its bundle line could be read). An update is in the window when
 * the bundle it built was issued at or after `from`; the live bundle is
 * issued at the window's end. Only the chain is checked: a refused log, or a
 * serial published twice, stops the count when the chain reaches it, and a
 * run outside the chain never does. Throws when a link inside the window has
 * no run, naming the refused logs that could have been it.
 */
export function lineage(runs, serial, from) {
  const bySerial = new Map();
  for (const run of runs) if (run.serial !== undefined) bySerial.set(run.serial, [...(bySerial.get(run.serial) ?? []), run]);
  const unread = runs.filter(run => run.serial === undefined);
  const at = (wanted, what) => {
    const found = bySerial.get(wanted);
    if (!found) {
      const why = unread.map(run => `${run.repo} run ${run.id}: ${run.error}`).join("; ");
      throw new Error(`${what} has no successful run${why ? ` (refused: ${why})` : ""}`);
    }
    if (found.length > 1) throw new Error(`bundle ${wanted} was published twice (${found.map(run => `${run.repo} run ${run.id}`).join(", ")})`);
    if (found[0].error) throw new Error(`${found[0].repo} run ${found[0].id}: ${found[0].error}; no partial total is written`);
    return found[0];
  };
  const chain = [];
  for (let run = at(serial, `the live bundle ${serial}`); run.previous; ) {
    chain.push(run);
    const before = run.previous;
    if (Date.parse(before.issued) < Date.parse(from)) break;
    run = at(before.serial, `bundle ${before.serial}, issued ${before.issued} inside the window,`);
  }
  return chain;
}

/**
 * A successful run that published nothing: only the workflow's "Nothing to
 * publish" job ran (publishing off, or not main). Its log has no bundle line,
 * so it is left out before its log is read, which saves a download; any
 * other run that published nothing is refused by readRun and so can only
 * stop the count if the chain needs it.
 */
export function nothingPublished(jobs) {
  const ran = jobs.filter(job => job.conclusion != "skipped");
  return ran.length > 0 && ran.every(job => job.name == "Nothing to publish");
}

const LIMIT = 1000;

async function main() {
  const old = JSON.parse(readFileSync(file, "utf8"));
  const response = await fetch(LIVE_MANIFEST, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${LIVE_MANIFEST} answered ${response.status}`);
  const verified = await verifyEnvelope((await response.text()).trim(), PINNED_KEYS, LIMITS.manifestBytes);
  if (!verified) throw new Error("the live manifest is not signed by a pinned key");
  const manifest = verified.payload;
  parseManifest(manifest, { now: Date.parse(manifest.issued) });

  const { workflow } = old.week;
  const org = new URL(GITHUB_ORG).pathname.slice(1);
  const here = gh(["repo", "view", "--json", "name", "--jq", ".name"]).trim();
  const to = manifest.issued;
  const from = new Date(Date.parse(to) - 7 * DAY).toISOString();
  // A run that built a bundle issued just after `from` may have started just
  // before it, so the runs are listed from a day earlier.
  const since = new Date(Date.parse(from) - DAY).toISOString().slice(0, 10);
  // A publisher a counted run names stays a candidate while its runs are in
  // the window, so a handoff week is still followed after the first refresh.
  const repos = new Set([old.week.repo, here, ...old.week.runs.map(run => run.repo).filter(Boolean)]);
  const runs = [];
  for (const repo of repos) {
    const slug = `${org}/${repo}`;
    const listed = JSON.parse(
      gh(["run", "list", "-R", slug, "--workflow", workflow, "--status", "success", "--created", `>=${since}`, "--limit", String(LIMIT), "--json", "databaseId,createdAt"])
    );
    if (listed.length >= LIMIT) throw new Error(`${slug}: ${LIMIT} or more runs since ${since}, so the list may be cut short`);
    for (const run of listed) {
      if (Date.parse(run.createdAt) > Date.parse(to)) continue;
      if (nothingPublished(JSON.parse(gh(["run", "view", "-R", slug, String(run.databaseId), "--json", "jobs"])).jobs)) continue;
      const log = gh(["run", "view", "-R", slug, String(run.databaseId), "--log"]);
      const seen = { repo, id: run.databaseId, at: run.createdAt };
      try {
        runs.push({ ...seen, ...readRun(log) });
      } catch (e) {
        // Kept, refused: lineage stops on it only if the live bundle is built on it.
        const bundles = [...log.matchAll(/ bundle (\d+): \d+ lists$/gm)];
        runs.push({ ...seen, ...(bundles.length == 1 ? { serial: Number(bundles[0][1]) } : {}), error: e.message });
      }
    }
  }
  const chain = lineage(runs, manifest.serial, from);
  // The figure links to the publisher of the live bundle; a run from another
  // (a handoff inside the window) names its own.
  const repo = runs.find(run => run.serial == manifest.serial).repo;
  // The first publish the chain reaches inside the week (it started from no
  // bundle): not an update, but named, since the runs page lists it.
  const oldest = chain.at(-1);
  const root = oldest && runs.find(run => run.serial == oldest.previous.serial && !run.error);
  const first =
    root && root.previous === null && Date.parse(oldest.previous.issued) >= Date.parse(from)
      ? { ...(root.repo == repo ? {} : { repo: root.repo }), id: root.id, at: root.at }
      : null;
  const week = chain
    .reverse()
    .map(run => ({ ...(run.repo == repo ? {} : { repo: run.repo }), id: run.id, at: run.at, added: run.added, removed: run.removed }));

  const next = {
    comment: old.comment,
    measured: new Date().toISOString().slice(0, 10),
    manifest: {
      serial: manifest.serial,
      issued: manifest.issued,
      lists: manifest.lists.map(({ id, category, rules }) => ({ id, category, rules })),
    },
    week: { repo, workflow, from, to, ...(first ? { first } : {}), runs: week },
  };
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`site/numbers.json: ${next.manifest.lists.length} lists, ${week.length} updates to bundle ${manifest.serial} (${repo}) in the week to ${to}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(e => {
    console.error(`error: ${e.message}`);
    process.exit(1);
  });
}
