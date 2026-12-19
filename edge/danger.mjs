/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SShield's dangerous-site lists at the edge (docs/SECURITY-BASELINE.md,
// "Websites"): refuse links to known phishing pages in what people submit.
// The lists are the signed bundle's, verified with lib/rules.mjs against the
// pinned keys, and matched as the browser matches them (lib/danger.mjs).
// WebCrypto and fetch only.
//
// Cost on Workers Free (10 ms of CPU a request): parsing a list is the
// expensive part, done once per isolate and kept; a lookup is a few hashes.
// The two Phishing.Database lists are about 10 MB each, too large to parse
// inside one request's CPU, so loadDangerLists takes only lists under
// maxBytes (default 1 MiB): today that is the emergency file's dangerous
// sites and, once it ships, SShield's own crawler list. A Worker on a paid
// plan, or Node, can raise maxBytes and take them all.

import { findHost, parseDangerLists, urlExpressions } from "../lib/danger.mjs";
import { LIMITS, PINNED_KEYS, emergencyDangerousList, parseEmergency, parseManifest, sha256Hex, verifyEnvelope } from "../lib/rules.mjs";

/** The first 16 hex digits of SHA-256 of a URL expression, as a list's "=" line holds it. */
async function expressionHash(expression) {
  return (await sha256Hex(expression)).slice(0, 16);
}

/** Dangerous lists parsed for lookups. */
export class DangerCheck {
  #parsed;

  /** @param {Iterable<{id: string, text: string}>} lists */
  constructor(lists) {
    this.#parsed = parseDangerLists(lists);
  }

  get size() {
    return this.#parsed.hosts.size + this.#parsed.links.size;
  }

  /** The list that names this address (its host or a parent, then its URL expressions), or null. */
  async find(url) {
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      return null;
    }
    const named = findHost(this.#parsed, host);
    if (named) {
      return named;
    }
    if (!this.#parsed.links.size) {
      return null;
    }
    for (const expression of urlExpressions(url)) {
      const index = this.#parsed.links.get(await expressionHash(expression));
      if (index !== undefined) {
        return { list: this.#parsed.ids[index], entry: "link" };
      }
    }
    return null;
  }
}

const LINK_END = new Set([" ", "\t", "\r", "\n", "<", ">", '"', "'", "`", "(", ")", "[", "]", "{", "}", "|", "\\", "^"]);

/**
 * The http and https links in a text, in order, without duplicates: at most
 * max links of at most 2,048 characters each. One pass with indexOf, no
 * regular expression over the text, so a long submission costs linear time.
 */
export function linksIn(text, { max = 50 } = {}) {
  const out = new Set();
  const lower = text.toLowerCase();
  let at = 0;
  while (out.size < max) {
    const http = lower.indexOf("http", at);
    if (http == -1) {
      break;
    }
    const scheme = lower.startsWith("https://", http) ? 8 : lower.startsWith("http://", http) ? 7 : 0;
    if (!scheme) {
      at = http + 4;
      continue;
    }
    let end = http + scheme;
    while (end < text.length && end - http < 2048 && !LINK_END.has(text[end])) {
      end++;
    }
    const link = text.slice(http, end).replace(/[.,;:!?]+$/, "");
    if (link.length > scheme) {
      out.add(link);
    }
    at = end;
  }
  return [...out];
}

/** The links in a text that a dangerous list names: [{ url, list }]. */
export async function dangerousLinks(text, check, options) {
  const found = [];
  for (const url of linksIn(text, options)) {
    const hit = await check.find(url);
    if (hit) {
      found.push({ url, list: hit.list });
    }
  }
  return found;
}

/**
 * Read the signed bundle and build a DangerCheck from its dangerous lists
 * under maxBytes and the emergency file's dangerous sites. Every file is
 * checked: the manifest's and emergency file's signatures against keys, each
 * list's SHA-256 against the manifest. A file that fails is left out, never
 * trusted; with nothing verified the check is empty and names nothing.
 *
 * @param {object} o
 * @param {string} o.server the list server, with a trailing slash (server.json's server)
 * @param {string[]} [o.ids] only these list ids
 * @param {number} [o.maxBytes]
 * @param {string[]} [o.keys]
 * @param {typeof fetch} [o.fetchImpl]
 * @param {number} [o.now]
 * @returns {Promise<{check: DangerCheck, lists: string[], skipped: string[]}>}
 */
export async function loadDangerLists({ server, ids, maxBytes = 1024 * 1024, keys = PINNED_KEYS, fetchImpl = fetch, now = Date.now() }) {
  const get = fetchImpl;
  const lists = [];
  const skipped = [];
  const text = async (path, limit) => {
    const res = await get(new URL(path, server).href);
    if (!res.ok) {
      throw new Error(`${path}: HTTP ${res.status}`);
    }
    const body = await res.text();
    if (body.length > limit) {
      throw new Error(`${path}: too large`);
    }
    return body;
  };
  try {
    const verified = await verifyEnvelope((await text("manifest.json", LIMITS.manifestBytes)).trim(), keys, LIMITS.manifestBytes);
    if (verified) {
      const manifest = parseManifest(verified.payload, { now });
      for (const list of manifest.lists) {
        if (list.category != "dangerous" || (ids && !ids.includes(list.id))) {
          continue;
        }
        if (list.bytes > maxBytes) {
          skipped.push(list.id);
          continue;
        }
        const body = await text(list.path, list.bytes);
        if ((await sha256Hex(body)) == list.sha256) {
          lists.push({ id: list.id, text: body });
        } else {
          skipped.push(list.id);
        }
      }
    }
  } catch {
    // An unreachable server or a bad manifest: the emergency file may still verify.
  }
  try {
    const verified = await verifyEnvelope((await text("emergency.json", LIMITS.emergencyBytes)).trim(), keys, LIMITS.emergencyBytes);
    const extra = verified && emergencyDangerousList(parseEmergency(verified.payload, { now }));
    if (extra && (!ids || ids.includes(extra.id))) {
      lists.push({ id: extra.id, text: extra.text });
    }
  } catch {
    // No emergency file, or an expired one: nothing to add.
  }
  return { check: new DangerCheck(lists), lists: lists.map(l => l.id), skipped };
}
