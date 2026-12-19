/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's measured numbers (owner, 2026-12-17: only measured numbers, each
// with its source; the count's period is this week). site/numbers.json holds
// what was measured and when; site/scripts/numbers.mjs measures it again.
// Each number here keeps its source and the moment it was true, and the page
// writes both beside it. A number of zero is never shown (AGENTS.md, "Site").

import DATA from "./numbers.json" with { type: "json" };
import { GITHUB_ORG, LIVE_MANIFEST } from "../lib/hosts.mjs";

const rules = category => DATA.manifest.lists.filter(l => l.category == category).reduce((n, l) => n + l.rules, 0);

const workflowRuns = (repo, workflow) => `${GITHUB_ORG}/${repo}/actions/workflows/${workflow}`;

/** Where the week's figures come from: the live bundle's publish workflow and its runs. */
export const PUBLISH_RUNS = workflowRuns(DATA.week.repo, DATA.week.workflow);

/**
 * The other publishers a week counts runs from (a run that names its repo:
 * the publisher before a cutover), each its workflow's runs, so every part of
 * the figure can be checked.
 */
export const otherPublishers = week =>
  [...new Set(week.runs.map(run => run.repo).filter(repo => repo && repo != week.repo))].map(repo => workflowRuns(repo, week.workflow));

// In the order the page shows them: this week first, then what the lists in
// force hold. at: when the number was true. lists: the lists it counts, by id.
export const NUMBERS = [
  {
    id: "week",
    value: DATA.week.runs.reduce((n, run) => n + run.added + run.removed, 0),
    source: PUBLISH_RUNS,
    also: otherPublishers(DATA.week),
    at: DATA.week.to,
  },
  ...[
    ["ads", "ads"],
    ["trackers", "trackers"],
    ["phishing", "dangerous"],
  ].map(([id, category]) => ({ id, value: rules(category), source: LIVE_MANIFEST, at: DATA.manifest.issued, category })),
].filter(n => n.value > 0);

// Arabic copy writes Arabic-Indic digits (owner, 2026-12-15).
const locale = lang => (lang == "ar" ? "ar-u-nu-arab" : "en-GB");

export const formatNumber = (n, lang) => new Intl.NumberFormat(locale(lang)).format(n);

/** A day as the page writes it: 17 December 2026, ١٧ ديسمبر ٢٠٢٦. */
export const formatDay = (iso, lang) =>
  new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

export { DATA as MEASURED };
