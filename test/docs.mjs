/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The internal documents moved to the private repository on 2026-12-31
// (SaqrCorp/SShield-Extended 8e6c442), which left the checks that hold code to
// those documents failing on main. They still run wherever the documents are:
// this repository's docs/ if it is there, or a private checkout named by
// SSHIELD_PRIVATE_DOCS. Without either they skip and say why, because a red
// main teaches everyone to ignore CI and a skip that names itself does not.

import { existsSync, readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const PRIVATE = process.env.SSHIELD_PRIVATE_DOCS ?? "";

export function readDoc(path) {
  const candidates = [new URL(path, ROOT)];
  if (PRIVATE) {
    const base = `file://${PRIVATE.replace(/\/?$/, "/")}`;
    candidates.push(new URL(path, base), new URL(path.replace(/^docs\//, ""), base));
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return readFileSync(candidate, "utf8");
  }
  return null;
}

/** The document's text, or null after marking the test skipped. */
export function docTest(t, path) {
  const text = readDoc(path);
  if (text === null) {
    t.skip(`${path} is in the private repository; set SSHIELD_PRIVATE_DOCS to a checkout to run this`);
    return null;
  }
  return text;
}
