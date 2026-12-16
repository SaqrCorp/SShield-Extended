/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The IndexNow ping the page's deploy sends after a deploy on main
// (.github/workflows/shield-site-deploy.yml): which of the sitemap's addresses
// changed, for the engines that share IndexNow (Bing, Yandex, Naver, Seznam and
// others). Google does not use IndexNow; it reads sitemap.xml. Free, with no
// account or secret: the key is public and its file is at the host's root
// (site/build.mjs INDEXNOW_KEY_FILE). Node 24, no packages, no network: this
// only writes the JSON body, and the workflow posts it with curl.
//
//   node site/indexnow.mjs <sitemap.xml> [--changed-on YYYY-MM-DD]
//
// Reads the sitemap the build wrote, so the ping names exactly what was
// deployed. With --changed-on, only the addresses whose lastmod is that day
// (the daily rebuild, when the bundle the main pages count was issued that
// day). Prints the body, or nothing when no address is left, so the workflow
// sends no empty ping.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { INDEXNOW_KEY } from "../lib/hosts.mjs";
import { indexedOrigin, indexNowKeyLocation, isWorkersDev } from "./build.mjs";

/** Each <url> of a sitemap site/build.mjs wrote: its address and lastmod ("" when it has none). */
export function sitemapEntries(xml) {
  return [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, loc, lastmod = ""]) => ({ loc, lastmod }));
}

/** The body IndexNow takes (indexnow.org/documentation), or null when no address is left. */
export function indexNowBody(xml, { changedOn = "" } = {}) {
  const origin = indexedOrigin();
  const host = new URL(origin).host;
  const urlList = sitemapEntries(xml)
    .filter(entry => !changedOn || entry.lastmod == changedOn)
    .map(entry => entry.loc);
  for (const url of urlList) {
    // IndexNow takes only the key's own host; never a workers.dev address.
    if (new URL(url).origin != origin || isWorkersDev(url)) throw new Error(`site/indexnow.mjs: ${url} is not on ${origin}`);
  }
  if (!urlList.length) return null;
  return { host, key: INDEXNOW_KEY, keyLocation: indexNowKeyLocation(), urlList };
}

if (process.argv[1] && resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
  const [file, flag, day] = process.argv.slice(2);
  if (!file || (flag && (flag != "--changed-on" || !/^\d{4}-\d{2}-\d{2}$/.test(day ?? "")))) {
    console.error("usage: node site/indexnow.mjs <sitemap.xml> [--changed-on YYYY-MM-DD]");
    process.exit(2);
  }
  const body = indexNowBody(readFileSync(file, "utf8"), { changedOn: flag ? day : "" });
  if (body) console.log(JSON.stringify(body));
}
