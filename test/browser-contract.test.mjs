/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// What the Sadim browser copies of SShield (browser.json, tools/browser-contract.mjs):
// that this repository's own contract holds, that a folder nobody accounted
// for or a module that cannot run in Gecko is refused, and that a browser
// checkout whose mapping differs is caught in both directions.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { check, compare, contract } from "../tools/browser-contract.mjs";

const HEADER = `/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

`;

/** A throwaway repository: browser.json, and the files it names. */
function repo({ contract: c = contract(), files = {}, dirs = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), "browser-contract-"));
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "browser.json"), `${JSON.stringify(c, null, 2)}\n`);
  for (const dir of dirs) {
    mkdirSync(join(root, dir), { recursive: true });
  }
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const SMALL = {
  browser: "SaqrCorp/SadimBrowser",
  script: "scripts/sync-sshield.mjs",
  trees: [{ from: "lib/", to: "shield/lib/" }],
  modules: { rules: "Rules" },
  loads: ["lib/rules.mjs"],
  never: ["README.md", "browser.json"],
};

test("this repository's browser.json holds", () => {
  assert.deepEqual(check(), []);
});

test("a folder neither copied nor refused is caught: it is how accounts/ stayed out of the browser", () => {
  const root = repo({ contract: SMALL, files: { "lib/rules.mjs": HEADER, "README.md": "# x\n", "accounts/index.mjs": HEADER }, dirs: ["accounts"] });
  const problems = check(root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /"accounts" is neither copied to the browser nor listed in never/);
});

test("a module the browser loads is refused when it cannot run there", () => {
  for (const [text, says] of [
    [`${HEADER}import { readFileSync } from "node:fs";\n`, /uses node:/],
    [`${HEADER}import chalk from "chalk";\n`, /takes no packages/],
    [`${HEADER}const x = Buffer.byteLength("a");\n`, /uses Buffer\./],
    [`${HEADER}import data from "./data.json" with { type: "json" };\n`, /import attribute/],
    ["// no header at all\n", /no MPL-2\.0 header/],
  ]) {
    const root = repo({ contract: SMALL, files: { "lib/rules.mjs": text, "README.md": "# x\n" } });
    const problems = check(root);
    assert.ok(problems.some(p => says.test(p)), `${says}: ${problems.join(" | ")}`);
  }
});

test("a module that imports a file no tree copies is caught before the browser build is", () => {
  const root = repo({ contract: SMALL, files: { "lib/rules.mjs": `${HEADER}import { a } from "../accounts/index.mjs";\n`, "README.md": "# x\n", "accounts/index.mjs": HEADER } });
  const problems = check(root);
  assert.ok(problems.some(p => /no tree copies, so the browser would not have it/.test(p)), problems.join(" | "));
});

test("a lib module the browser loads may import only the siblings modules names", () => {
  const root = repo({ contract: SMALL, files: { "lib/rules.mjs": `${HEADER}import { a } from "./other.mjs";\n`, "lib/other.mjs": HEADER, "README.md": "# x\n" } });
  const problems = check(root);
  assert.ok(problems.some(p => /modules has no browser name for "other"/.test(p)), problems.join(" | "));
});

test("never may not name what is not here, so an exemption cannot outlive its file", () => {
  const root = repo({ contract: { ...SMALL, never: ["README.md", "gone/"] }, files: { "lib/rules.mjs": HEADER, "README.md": "# x\n" } });
  assert.ok(check(root).some(p => /never names "gone\/"/.test(p)));
});

test("a browser checkout's mapping is compared both ways, modules included", () => {
  const c = contract();
  assert.deepEqual(compare(c, { trees: c.trees.map(t => [t.from, t.to]), modules: c.modules }), []);

  const missing = compare(c, { trees: c.trees.filter(t => t.from != "accounts/").map(t => [t.from, t.to]), modules: c.modules });
  assert.deepEqual(missing, [`browser.json copies "accounts/" and the browser's script does not: add it there (components/sadimshield/accounts/)`]);

  const extra = compare(c, { trees: [...c.trees.map(t => [t.from, t.to]), ["site/", "shield/site/"]], modules: c.modules });
  assert.deepEqual(extra, [`the browser copies "site/" and browser.json does not name it: add it here`]);

  const moved = compare(c, { trees: c.trees.map(t => [t.from, t.from == "lib/" ? "elsewhere/" : t.to]), modules: c.modules });
  assert.deepEqual(moved, [`"lib/" goes to "elsewhere/" in the browser and "shield/lib/" in browser.json: one of them is wrong`]);

  const names = compare(c, { trees: c.trees.map(t => [t.from, t.to]), modules: { ...c.modules, rules: "Rules2" } });
  assert.deepEqual(names, [`modules.rules: browser.json says "Rules", the browser's script says "Rules2"`]);
});
