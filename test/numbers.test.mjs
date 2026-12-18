/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// site/scripts/numbers.mjs: the weekly figure counts only the updates the live
// bundle is built on, across a publishing cutover, and refuses a run log that
// does not say every list's change rather than counting it as zero or as part.

import assert from "node:assert/strict";
import test from "node:test";

import { otherPublishers } from "../site/numbers.mjs";
import { lineage, nothingPublished, readRun } from "../site/scripts/numbers.mjs";

// A publish run's log as gh prints it: job, step, time, line.
const log = ({ serial, previous = null, changes = { easylist: [3, 1], easyprivacy: [2, 0] }, lists = Object.keys(changes).length }) =>
  [
    previous ? `Fetch and build\tBundle published now\t2026-12-18T22:00:50Z previous bundle ${previous[0]}, issued ${previous[1]}` : "Fetch and build\tBundle published now\t2026-12-12T00:13:39Z no bundle published yet",
    ...Object.entries(changes).map(([list, [plus, minus]]) => `Fetch and build\tBuild\t2026-12-18T22:01:03Z ${list}: +${plus} -${minus}`),
    "Fetch and build\tBuild\t2026-12-18T22:01:03Z ubo-filters: kept 10, 200 bytes; dropped long 1",
    `Fetch and build\tBuild\t2026-12-18T22:01:03Z bundle ${serial}: ${lists} lists`,
  ].join("\n");

test("a run log is read whole, or refused", () => {
  assert.deepEqual(readRun(log({ serial: 7, previous: [6, "2026-12-18T12:50:08.041Z"] })), {
    serial: 7,
    previous: { serial: 6, issued: "2026-12-18T12:50:08.041Z" },
    added: 5,
    removed: 1,
  });
  // The first publish loaded the lists: it names no bundle it started from.
  assert.equal(readRun(log({ serial: 1 })).previous, null);
  // A missing or changed per-list line, no bundle line, or no start: refused.
  assert.throws(() => readRun(log({ serial: 7, previous: [6, "2026-12-18T12:50:08Z"], lists: 3 })), /2 change lines for 3 lists/);
  assert.throws(() => readRun(log({ serial: 7, previous: [6, "2026-12-18T12:50:08Z"] }).replace(/ bundle 7: .*/, "")), /want 1/);
  assert.throws(() => readRun(log({ serial: 7, previous: [6, "2026-12-18T12:50:08Z"] }).replace(/ previous bundle .*/, " previous: 6")), /started from/);
  assert.throws(() => readRun(log({ serial: 7, previous: [6, "2026-12-18T12:50:08Z"] }).replace("easyprivacy:", "easylist:")), /two change lines/);
});

test("the week is the live bundle's own updates, across a publisher handoff, never the old publisher's runs after it", () => {
  const from = "2026-12-11T00:00:00.000Z";
  const run = (repo, serial, at, previous, issued = at) => ({ repo, id: serial, at, serial, previous: previous && { serial: previous, issued }, added: 1, removed: 0 });
  const runs = [
    run("old", 1, "2026-12-01T00:00:00Z", null),
    run("old", 2, "2026-12-10T00:00:00Z", 1),
    run("old", 3, "2026-12-12T00:00:00Z", 2, "2026-12-10T00:00:00Z"),
    run("old", 4, "2026-12-14T00:00:00Z", 3),
    // The cutover: the new publisher starts from the old one's bundle 4 ...
    run("new", 5, "2026-12-15T00:00:00Z", 4),
    run("new", 6, "2026-12-16T00:00:00Z", 5),
    // ... while the old one still runs for a day; its bundle is not served.
    run("old", 50, "2026-12-15T12:00:00Z", 4),
  ];
  assert.deepEqual(lineage(runs, 6, from).map(r => r.serial), [6, 5, 4, 3]);
  assert.deepEqual(lineage(runs, 50, from).map(r => r.serial), [50, 4, 3]);
  // The first publish inside the window is not an update.
  assert.deepEqual(lineage(runs.slice(0, 2), 2, "2026-11-30T00:00:00Z").map(r => r.serial), [2]);
  // A link inside the window with no run stops the count; the live bundle must have one.
  assert.throws(() => lineage(runs.filter(r => r.serial != 4), 6, from), /bundle 4, .* has no successful run/);
  assert.throws(() => lineage(runs, 99, from), /live bundle 99/);
  // A run outside the chain never stops it: a refused log with or without a
  // bundle line (another job name, a branch, a different log), or a serial
  // another publisher's run also printed.
  const noise = [
    { repo: "new", id: 70, at: "2026-12-15T06:00:00Z", error: '0 "bundle <serial>: <n> lists" lines, want 1' },
    { repo: "old", id: 71, at: "2026-12-15T18:00:00Z", serial: 51, error: "13 change lines for 14 lists" },
    run("old", 52, "2026-12-16T00:00:00Z", 50),
    { ...run("new", 52, "2026-12-16T01:00:00Z", 5), id: 72 },
  ];
  assert.deepEqual(lineage([...runs, ...noise], 6, from).map(r => r.serial), [6, 5, 4, 3]);
  // Every ancestor is still read whole: a refused log, or a serial published twice, on the chain stops it.
  const broken = runs.map(r => (r.serial == 4 ? { repo: r.repo, id: r.id, at: r.at, serial: 4, error: "13 change lines for 14 lists" } : r));
  assert.throws(() => lineage(broken, 6, from), /old run 4: 13 change lines/);
  assert.throws(() => lineage([...runs, { ...run("new", 4, "2026-12-14T01:00:00Z", 3), id: 73 }], 6, from), /bundle 4 was published twice/);
  // A missing ancestor names the refused logs that could have been it.
  assert.throws(() => lineage([...runs.filter(r => r.serial != 4), noise[0]], 6, from), /bundle 4, .* has no successful run \(refused: new run 70/);
  // A run started before the window whose bundle was issued inside it counts;
  // one whose bundle was issued before the window does not.
  const edge = [
    run("new", 8, "2026-12-10T23:59:00Z", 7, "2026-12-10T23:30:00Z"),
    run("new", 9, "2026-12-12T00:00:00Z", 8, "2026-12-11T00:01:00Z"),
  ];
  assert.deepEqual(lineage(edge, 9, from).map(r => r.serial), [9, 8]);
});

test("a run that only said there was nothing to publish is left out; any other run is read", () => {
  const job = (name, conclusion) => ({ name, conclusion });
  assert.equal(nothingPublished([job("Nothing to publish", "success"), job("Crawler list", "skipped"), job("Fetch and build", "skipped"), job("Sign and deploy", "skipped")]), true);
  assert.equal(nothingPublished([job("Nothing to publish", "skipped"), job("Crawler list", "success"), job("Fetch and build", "success"), job("Sign and deploy", "success")]), false);
  assert.equal(nothingPublished([]), false);
});

test("a week counted across a cutover links every publisher it counts", () => {
  const week = { repo: "SShield-Extended", workflow: "shield-publish.yml", runs: [{ repo: "SadimBrowser" }, { repo: "SadimBrowser" }, {}] };
  assert.deepEqual(otherPublishers(week).map(url => new URL(url).pathname.split("/").slice(2).join("/")), ["SadimBrowser/actions/workflows/shield-publish.yml"]);
  assert.deepEqual(otherPublishers({ ...week, runs: [{}] }), []);
});
