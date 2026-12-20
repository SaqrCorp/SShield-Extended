/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's move off its workers.dev host (site/worker/index.mjs). A direct
// GET or HEAD for a page there answers 301 to the same path and query on the
// canonical address (server.json canonical.site), cached an hour so a browser
// never keeps it for good. Never moved, on either host: a request through the
// forwarder (viaForwarder), the waitlist's paths (its form, the links in
// emails already sent, and the signed API Wasl calls), /.well-known/, the
// badges other sites embed, every other file, and every method but GET and
// HEAD (canonicalRedirect in lib/hosts.mjs).

import { SETTINGS, canonicalRedirect } from "../../lib/hosts.mjs";
import { viaForwarder } from "./visitor.mjs";

/** The page Worker's own workers.dev origin, the only one that moves. */
const WORKER_ORIGIN = new URL(SETTINGS.site).origin;
/** Paths that keep answering on the workers.dev host, besides files. */
export const KEEP = Object.freeze(["/waitlist/join", "/waitlist/confirm", "/waitlist/leave", "/waitlist/api/", "/.well-known/", "/badge/"]);

const isFile = path => path.slice(path.lastIndexOf("/") + 1).includes(".");

/** The 301 for a direct visit to a page on the workers.dev host, or null. */
export function moved(request) {
  const url = new URL(request.url);
  if (url.origin != WORKER_ORIGIN || isFile(url.pathname) || viaForwarder(request)) return null;
  // The page's own referrer policy goes with the move, as it does on every page
  // of this site (site/public/_headers).
  return canonicalRedirect(request, "site", { keep: KEEP, headers: { "referrer-policy": "strict-origin-when-cross-origin" } });
}
