/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// tools/resources.mjs on a small tree laid out as uBlock Origin's.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { UBLOCK, buildResources, resourcesModule, scriptlets } from "../tools/resources.mjs";

function checkout() {
  const root = mkdtempSync(join(tmpdir(), "shield-resources-"));
  mkdirSync(join(root, "src", "js", "resources"), { recursive: true });
  mkdirSync(join(root, "src", "web_accessible_resources"));
  writeFileSync(join(root, "package.json"), '{"type": "module"}');
  writeFileSync(
    join(root, "src", "js", "redirect-resources.js"),
    `export default new Map([
       ["noop.js", { alias: "noopjs", data: "text" }],
       ["1x1.gif", { alias: ["1x1-transparent.gif"], data: "blob" }],
       ["noop-0.1s.mp3", {}],
       ["empty", {}],
       ["google-ima.js", { requiresTrust: true }],
     ]);`
  );
  const war = join(root, "src", "web_accessible_resources");
  writeFileSync(join(war, "noop.js"), "(function() {})();");
  writeFileSync(join(war, "1x1.gif"), Buffer.from([71, 73, 70]));
  writeFileSync(join(war, "noop-0.1s.mp3"), "");
  writeFileSync(join(war, "empty"), "");
  writeFileSync(join(war, "google-ima.js"), "ima();");
  writeFileSync(
    join(root, "src", "js", "resources", "scriptlets.js"),
    `class Helper {}
     function safeSelf() { return scriptletGlobals; }
     export function setConstant(...args) { safeSelf(); }
     function isolated() {}
     function usesIsolated() { isolated(); }
     function trusted() {}
     export const builtinScriptlets = [
       { name: "safe-self.fn", fn: safeSelf },
       { name: "helper.fn", fn: Helper },
       { name: "set-constant.js", aliases: ["set.js"], fn: setConstant, dependencies: ["safe-self.fn", "helper.fn"] },
       { name: "isolated.fn", fn: isolated, world: "ISOLATED" },
       { name: "uses-isolated.js", fn: usesIsolated, dependencies: ["isolated.fn"] },
       { name: "trusted-set.js", fn: trusted, requiresTrust: true },
     ];`
  );
  return root;
}

const decode = r => Buffer.from(r.content, "base64").toString();

test("stand-ins and scriptlets in the adblock crate's format", async () => {
  const resources = await buildResources(checkout());
  const by = Object.fromEntries(resources.map(r => [r.name, r]));

  assert.deepEqual(by["noop.js"], {
    name: "noop.js",
    aliases: ["noopjs"],
    kind: { mime: "application/javascript" },
    content: Buffer.from("(function() {})();").toString("base64"),
    permission: 0,
  });
  assert.deepEqual(by["1x1.gif"].aliases, ["1x1-transparent.gif"]);
  assert.equal(by["1x1.gif"].kind.mime, "image/gif");
  assert.equal(by["noop-0.1s.mp3"].kind.mime, "audio/mp3");
  assert.equal(by.empty.kind.mime, "text/plain");
  assert.equal(by["google-ima.js"].permission, 1);

  assert.equal(by["set-constant.js"].kind.mime, "application/javascript");
  assert.match(decode(by["set-constant.js"]), /^function setConstant\(\.\.\.args\)/);
  assert.deepEqual(by["set-constant.js"].dependencies, ["safe-self.fn", "helper.fn"]);
  assert.deepEqual(by["set-constant.js"].aliases, ["set.js"]);
  assert.equal(by["safe-self.fn"].kind.mime, "fn/javascript");
  assert.match(decode(by["helper.fn"]), /^class Helper/);
  assert.equal(by["trusted-set.js"].permission, 1);
});

test("isolated-world scriptlets ship too, to run in the page's world", async () => {
  const by = Object.fromEntries((await buildResources(checkout())).map(r => [r.name, r]));
  assert.equal(by["isolated.fn"].kind.mime, "fn/javascript");
  assert.deepEqual(by["uses-isolated.js"].dependencies, ["isolated.fn"]);
});

test("a scriptlet with no function is refused", () => {
  assert.throws(() => scriptlets([{ name: "broken.js" }]), /broken\.js has no function/);
});

test("a scriptlet whose helper needs a missing helper is left out too", () => {
  const fn = () => {};
  const names = scriptlets([
    { name: "middle.fn", fn, dependencies: ["missing.fn"] },
    { name: "top.js", fn, dependencies: ["middle.fn"] },
    { name: "isolated.js", fn, world: "ISOLATED" },
    { name: "plain.js", fn },
  ]).map(r => r.name);
  assert.deepEqual(names, ["isolated.js", "plain.js"]);
});

test("the scriptlets travel with the browser build, as a module it imports", async () => {
  const resources = await buildResources(checkout());
  const text = resourcesModule(resources);
  assert.match(text, /From uBlock Origin 1\.77\.4 \(107ff911/);
  assert.match(text, /GPL-3\.0/);
  assert.match(text, /Licence: https:\/\/github\.com\/gorhill\/uBlock\/blob\/1\.77\.4\/LICENSE\.txt/);
  const dir = mkdtempSync(join(tmpdir(), "shield-module-"));
  writeFileSync(join(dir, "r.mjs"), text);
  assert.deepEqual((await import(pathToFileURL(join(dir, "r.mjs")).href)).default, resources, "the module carries the same resources as the file");

  // The copy the browser imports, checked in and generated. The update key
  // does not sign these (docs/SHIELD.md section 6.7), so this file is how they
  // reach a browser: delete the generation, empty it, or stop naming a
  // scriptlet the lists use and this test fails.
  const path = fileURLToPath(new URL("../resources/generated.mjs", import.meta.url));
  const shipped = (await import(pathToFileURL(path).href)).default;
  assert.ok(Array.isArray(shipped) && shipped.length, "the browser's copy is generated and present");
  const names = new Set(shipped.map(r => r.name));
  for (const name of ["set-constant.js", "noop.js", "1x1.gif", "abort-on-property-read.js"]) {
    assert.ok(names.has(name), `${name} is in the copy the browser imports`);
  }
  for (const r of shipped) {
    assert.equal(typeof r.name, "string");
    assert.equal(typeof r.kind?.mime, "string");
    assert.equal(typeof r.content, "string");
  }
  const header = readFileSync(path, "utf8").slice(0, 1200);
  assert.match(header, /Generated by tools\/resources\.mjs/);
  assert.match(header, new RegExp(`From uBlock Origin ${UBLOCK.tag} \\(${UBLOCK.commit}\\)`));
});
