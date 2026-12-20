/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// What every workflow in .github/workflows must keep, read from the files:
// the habits that stopped the 2025 attacks on CI (a compromised action that
// printed the runner's memory, tj-actions/changed-files; an npm worm that ran
// from install scripts and stole tokens, Shai-Hulud), and the one rule that
// matters most here: the signing key is named by one job, which runs no
// package (docs/research/2026-12-18-sshield-hardening.md, section 2).
// Run: node --test test/*.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";

const DIR = new URL("../.github/workflows/", import.meta.url);
const FILES = readdirSync(DIR).filter(f => /\.ya?ml$/.test(f));
const read = file => readFileSync(new URL(file, DIR), "utf8");

/** The jobs of a workflow, each as the text of its block. */
function jobs(text) {
  const lines = text.slice(text.search(/^jobs:$/m)).split("\n").slice(1);
  const out = {};
  let id = null;
  for (const line of lines) {
    const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) {
      id = m[1];
      out[id] = [];
    } else if (/^\S/.test(line)) {
      break;
    } else if (id) {
      out[id].push(line);
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join("\n")]));
}

/** The shell of every `run:`, one string each. */
function runScripts(text) {
  const lines = text.split("\n");
  const scripts = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(?:- )?run:\s*(.*)$/.exec(lines[i]);
    if (!m) {
      continue;
    }
    if (m[2] && !/^[|>][-+]?$/.test(m[2])) {
      scripts.push(m[2]);
      continue;
    }
    const body = [];
    while (i + 1 < lines.length && (!lines[i + 1].trim() || /^\s*/.exec(lines[i + 1])[0].length > m[1].length)) {
      body.push(lines[++i]);
    }
    scripts.push(body.join("\n"));
  }
  return scripts;
}

/** The step that starts at a line, up to the next step or the job's end. */
function stepAt(lines, i) {
  const indent = /^\s*/.exec(lines[i])[0].length;
  const step = [lines[i]];
  for (let j = i + 1; j < lines.length; j++) {
    const own = /^\s*/.exec(lines[j])[0].length;
    if (lines[j].trim() && (own < indent || (own == indent && /^\s*- /.test(lines[j])))) {
      break;
    }
    step.push(lines[j]);
  }
  return step.join("\n");
}

/** The names of the secrets a block of a workflow reads. */
const secretsIn = text => new Set([...text.matchAll(/\bsecrets\.([A-Z0-9_]+)/g)].map(m => m[1]));

test("the helpers read jobs, scripts and steps as GitHub does", () => {
  const text = [
    "on: push",
    "jobs:",
    "  a:",
    "    steps:",
    "      - run: echo one",
    "      - name: Two",
    "        run: |",
    "          echo two",
    "",
    "          echo three",
    "      - uses: actions/checkout@x",
    "        with:",
    "          persist-credentials: false",
    "  b:",
    "    steps: []",
  ].join("\n");
  assert.deepEqual(Object.keys(jobs(text)), ["a", "b"]);
  assert.deepEqual(runScripts(text), ["echo one", "          echo two\n\n          echo three"]);
  const lines = text.split("\n");
  assert.match(stepAt(lines, 10), /persist-credentials: false/);
  assert.doesNotMatch(stepAt(lines, 4), /Two/);
});

test("every workflow: no permission by default, pinned actions, GitHub's Ubuntu 24.04", () => {
  assert.ok(FILES.length >= 10);
  for (const file of FILES) {
    const text = read(file);
    assert.match(text, /^permissions: \{\}$/m, file);
    for (const [, ref] of text.matchAll(/uses: (\S+)/g)) {
      assert.match(ref, /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/, `${file}: ${ref}`);
    }
    for (const [, runner] of text.matchAll(/runs-on: (.+)/g)) {
      assert.equal(runner.trim(), "ubuntu-24.04", file);
    }
    // A fork's pull request runs with the base repository's secrets under it.
    assert.doesNotMatch(text, /pull_request_target/, file);
    // toJSON(secrets) sends every secret to the runner, named or not, and
    // `secrets: inherit` hands every secret to a called workflow.
    assert.doesNotMatch(text, /toJSON\(\s*secrets\s*\)/i, file);
    assert.doesNotMatch(text, /secrets:\s*inherit/, file);
  }
});

test("no expression is pasted into a shell script: values reach it through env", () => {
  for (const file of FILES) {
    for (const script of runScripts(read(file))) {
      assert.doesNotMatch(script, /\$\{\{/, `${file}: ${script.trim().split("\n")[0]}`);
    }
  }
});

test("every checkout leaves no token in the working copy", () => {
  for (const file of FILES) {
    const lines = read(file).split("\n");
    lines.forEach((line, i) => {
      if (/uses: actions\/checkout@/.test(line)) {
        assert.match(stepAt(lines, i), /persist-credentials: false/, `${file}:${i + 1}`);
      }
    });
  }
});

test("npm runs no install script, and Wrangler is always the pinned one", () => {
  for (const file of FILES) {
    const text = read(file);
    for (const script of runScripts(text)) {
      for (const [command] of script.matchAll(/\bnpm (?:ci|install|i)\b[^\n]*/g)) {
        assert.match(command, /--ignore-scripts/, `${file}: ${command}`);
      }
    }
    for (const wrangler of text.match(/wrangler@[\w.-]+/g) ?? []) {
      assert.equal(wrangler, "wrangler@4.173.1", file);
    }
  }
});

test("the signing key is named by one job, which runs no package and holds no other secret", () => {
  for (const file of FILES.filter(f => f != "shield-publish.yml")) {
    assert.doesNotMatch(read(file), /SIGNING_KEY/, file);
  }
  const publish = jobs(read("shield-publish.yml"));
  const holders = Object.keys(publish).filter(id => secretsIn(publish[id]).has("SADIM_SHIELD_SIGNING_KEY"));
  assert.deepEqual(holders, ["sign"]);
  const sign = publish.sign;
  assert.deepEqual([...secretsIn(sign)], ["SADIM_SHIELD_SIGNING_KEY"]);
  assert.match(sign, /^ {4}environment: shield$/m);
  assert.match(sign, /^ {4}needs: build$/m);
  for (const script of runScripts(sign)) {
    // This repository's Node scripts and the shell only: nothing fetched and run.
    assert.doesNotMatch(script, /\b(npx|npm|yarn|pnpm|bunx?|pip3?|cargo|curl|wget|wrangler)\b/, script);
    for (const [, tool] of script.matchAll(/\bnode (\S+)/g)) {
      assert.match(tool, /^tools\/[a-z-]+\.mjs$/, tool);
    }
  }
  for (const [, action] of sign.matchAll(/uses: ([^@\s]+)@/g)) {
    assert.ok(["actions/checkout", "actions/setup-node", "actions/download-artifact", "actions/upload-artifact"].includes(action), action);
  }
});

test("the deploy job holds the Cloudflare token, never the key, and checks the signature before it uploads", () => {
  const publish = jobs(read("shield-publish.yml"));
  const deploy = publish.deploy;
  assert.match(deploy, /^ {4}needs: sign$/m);
  assert.doesNotMatch(deploy, /SIGNING_KEY|sign\.mjs sign\b/);
  assert.deepEqual([...secretsIn(deploy)].sort(), ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"]);
  const verify = deploy.indexOf("node tools/sign.mjs verify dist/manifest.json");
  assert.ok(verify > 0 && verify < deploy.indexOf("wrangler@4.173.1 deploy"));
  // The other jobs hold no Cloudflare token.
  for (const id of Object.keys(publish).filter(id => id != "deploy")) {
    assert.ok(!secretsIn(publish[id]).has("CLOUDFLARE_API_TOKEN"), id);
  }
});

test("the build job, which holds no secret, runs the bundle's canaries with the tests' Rust before it is signed", () => {
  const build = jobs(read("shield-publish.yml")).build;
  assert.deepEqual(secretsIn(build), new Set());
  const canaries = build.indexOf("--example canaries -- bundle canaries.json");
  assert.ok(canaries > build.indexOf("node tools/build.mjs") && canaries < build.indexOf("name: shield-bundle"));
  assert.match(build, /cargo run [^\n]*--locked/);
  const versions = FILES.flatMap(f => [...read(f).matchAll(/RUST_VERSION: ([\d.]+)/g)].map(m => m[1]));
  assert.ok(versions.length >= 2);
  assert.equal(new Set(versions).size, 1, "one Rust version in every workflow");
});

test("an urgent site is published in one dispatch, and the engine refuses it before it is signed", () => {
  // The 30-minute path had no way in: the publish job signed an empty
  // emergency file every run, or carried the last one, so nothing urgent could
  // be published at all. The dispatch supplies the entries, the job with the
  // engine builds and checks the file, and only then does the job with the key
  // sign it (docs/SHIELD.md section 6.3).
  const text = read("shield-publish.yml");
  const dispatch = text.slice(text.search(/^  workflow_dispatch:$/m), text.search(/^permissions:/m));
  assert.match(dispatch, /^ {6}emergency_entries:$/m, "a dispatch takes the entries");
  const job = jobs(text);
  assert.match(job.build, /- name: Emergency rules/);
  assert.match(job.build, /if: github\.event_name == 'workflow_dispatch' && inputs\.emergency_entries != ''/);
  assert.match(job.build, /node tools\/emergency\.mjs/);
  assert.match(job.build, /--verify "\$RUNNER_TEMP\/emergency-check"/);
  assert.match(job.build, /example canaries --/);
  assert.match(job.build, /"\$RUNNER_TEMP\/emergency-check"/);
  const signed = job.sign.indexOf("bundle/emergency.payload.json");
  assert.ok(signed > 0, "the sign job signs the checked payload");
  assert.ok(signed < job.sign.indexOf("bundle/emergency.carried.json"), "a dispatch wins over the carried file");
});

test("what the publish job signs lives briefly: the bundle as build.mjs says, an empty emergency file 3 days", () => {
  const text = read("shield-publish.yml");
  assert.doesNotMatch(text, /--days/, "the bundle's life is DEFAULT_DAYS in tools/build.mjs");
  const empty = /node tools\/emergency\.mjs [^\n]*--hours (\d+)/.exec(jobs(text).sign);
  assert.equal(Number(empty?.[1]), 72);
  assert.match(text, /--serial "\$\(date \+%s\)"/, "the serial is the time, so it only goes up");
});
