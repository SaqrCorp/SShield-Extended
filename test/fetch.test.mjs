// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

// tools/fetch.mjs: a list upstream has split into parts is fetched from its
// manifest and joined, and a list that cannot be read is recorded as an
// omission rather than passed over in silence (2026-12-23).

import assert from "node:assert/strict";
import test from "node:test";

import { fetchShards, shardParts } from "../tools/fetch.mjs";

const SOURCE = {
  id: "phishing-domains",
  category: "dangerous",
  url: "https://example.test/phishing-domains-ACTIVE.txt",
  manifest: "https://example.test/phishing-domains-ACTIVE/phishing-domains-ACTIVE.manifest.txt",
};

function stubFetch(pages) {
  return async url => {
    const text = pages[url];
    if (text === undefined) {
      return { ok: false, status: 404, text: async () => "" };
    }
    return { ok: true, status: 200, text: async () => text, headers: { get: () => "" } };
  };
}

test("a manifest names its parts once each, in its own order", () => {
  assert.deepEqual(shardParts("one.txt\none.txt\ntwo.txt\n"), ["one.txt", "two.txt"]);
  assert.deepEqual(shardParts("  only.txt  "), ["only.txt"]);
  assert.deepEqual(shardParts(""), []);
});

test("the parts are fetched from the manifest's folder and joined in its order", async () => {
  const pages = {
    [SOURCE.manifest]: "part2.txt\npart1.txt\npart1.txt\n",
    "https://example.test/phishing-domains-ACTIVE/part2.txt": "second\n",
    "https://example.test/phishing-domains-ACTIVE/part1.txt": "first\n",
  };
  const text = await fetchShards(SOURCE, { fetchImpl: stubFetch(pages) });
  assert.equal(text, "second\n\nfirst\n");
});

test("a manifest that is gone reports the 404, so the caller can fall back to the single file", async () => {
  await assert.rejects(
    () => fetchShards(SOURCE, { fetchImpl: stubFetch({}) }),
    e => e.status == 404 && /phishing-domains: HTTP 404/.test(e.message)
  );
});

test("a part that is gone is an error, not a short list", async () => {
  const pages = {
    [SOURCE.manifest]: "part1.txt\npart2.txt\n",
    "https://example.test/phishing-domains-ACTIVE/part1.txt": "first\n",
  };
  await assert.rejects(() => fetchShards(SOURCE, { fetchImpl: stubFetch(pages) }), /HTTP 404/);
});

test("a manifest that names nothing is an error", async () => {
  const pages = { [SOURCE.manifest]: "\n\n" };
  await assert.rejects(() => fetchShards(SOURCE, { fetchImpl: stubFetch(pages) }), /names no parts/);
});
