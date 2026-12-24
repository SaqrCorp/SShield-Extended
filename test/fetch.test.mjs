// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

// tools/fetch.mjs: a list upstream has split into parts is fetched from its
// manifest and joined, and a list that cannot be read is recorded as an
// omission rather than passed over in silence (2026-12-23).

import assert from "node:assert/strict";
import test from "node:test";

import { MAX_REDIRECTS, fetchList, fetchShards, readCapped, shardParts } from "../tools/fetch.mjs";

const SOURCE = {
  id: "phishing-domains",
  category: "dangerous",
  url: "https://example.test/phishing-domains-ACTIVE.txt",
  manifest: "https://example.test/phishing-domains-ACTIVE/phishing-domains-ACTIVE.manifest.txt",
};

/** A list source that is not dangerous, so the 8 MiB cap applies. */
const PLAIN = { id: "easylist", category: "ads", url: "https://example.test/easylist.txt" };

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

// A list host answers with a redirect. Its own address is allowed; the host it
// points at is not, and the licence rule is about where the bytes come from
// (docs/SHIELD.md 4.2). fetch follows no redirect by itself: the tool reads
// each hop and holds it to the same rule (2026-12-24).
function redirectingFetch(location, { status = 302, text = "" } = {}) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url, options });
    if (calls.length == 1) {
      return { ok: false, status, headers: { get: (name) => (name.toLowerCase() == "location" ? location : "") } };
    }
    return { ok: true, status: 200, text: async () => text, headers: { get: () => "" } };
  };
  return { impl, calls };
}

test("a redirect to a host lists are never shipped from is refused, and no second request is made", async () => {
  const { impl, calls } = redirectingFetch("https://urlhaus.abuse.ch/downloads/text/");
  await assert.rejects(() => fetchList(PLAIN, "", impl), /lists from abuse\.ch are not shipped/);
  assert.equal(calls.length, 1);
});

test("a redirect carried by a shard manifest is refused too", async () => {
  const { impl } = redirectingFetch("https://openphish.com/feed.txt");
  await assert.rejects(() => fetchShards(SOURCE, { fetchImpl: impl }), /lists from openphish\.com are not shipped/);
});

test("a redirect down to plain http is refused, as the address's own scheme is", async () => {
  const { impl } = redirectingFetch("http://example.test/easylist.txt");
  await assert.rejects(() => fetchList(PLAIN, "", impl), /must be https/);
});

test("a redirect chain ends at the host it names, and a chain longer than the limit is refused", async () => {
  // Each hop answers with the next one, for as many hops as the limit allows.
  const hops = [];
  const chain = (n) => async (url, options) => {
    hops.push(url);
    if (hops.length <= n) {
      return { ok: false, status: 302, headers: { get: () => `${url.replace(/\/hop-\d+$/, "")}/hop-${hops.length}` } };
    }
    return { ok: true, status: 200, text: async () => "||example.test^\n", headers: { get: () => "" } };
  };
  const short = chain(MAX_REDIRECTS);
  assert.equal((await fetchList(PLAIN, "", short)).text, "||example.test^\n");
  assert.equal(hops.length, MAX_REDIRECTS + 1);
  hops.length = 0;
  await assert.rejects(() => fetchList(PLAIN, "", chain(MAX_REDIRECTS + 1)), /more than 5 redirects/);
});

test("the tool reads redirects itself, so a fetch that follows them cannot take a list somewhere else", async () => {
  const { impl, calls } = redirectingFetch("https://example.test/elsewhere.txt");
  await fetchList(PLAIN, "", impl);
  assert.equal(calls[0].options.redirect, "manual");
});

test("a body is counted as it arrives and cut off past the cap, not trusted to Content-Length", async () => {
  const stream = (sizes, chunk) => ({
    getReader() {
      let i = 0;
      return {
        read: async () => (i < sizes.length ? { done: false, value: new Uint8Array(sizes[i++]) } : { done: true }),
        cancel: async () => {},
      };
    },
    text: async () => chunk,
  });
  const response = { body: stream([4, 4, 4], "x") };
  await assert.rejects(() => readCapped(response, 10, "easylist"), /easylist: over 10 bytes/);
  assert.equal(await readCapped({ body: stream([4, 4], "") }, 10, "easylist"), "\u0000".repeat(8));
  // A response with no stream (a test stub, a small runtime) is measured after reading.
  assert.equal(await readCapped({ text: async () => "short" }, 10, "easylist"), "short");
  await assert.rejects(() => readCapped({ text: async () => "far too long" }, 4, "easylist"), /over 4 bytes/);
});
