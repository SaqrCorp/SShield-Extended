/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page Worker `secure` (site/wrangler.toml). Static assets answer every
// path but those in run_worker_first, so a page view never runs this script
// and never counts against the free plan's Worker requests. Those paths are
// the waitlist's (site/worker/waitlist.mjs), and the hourly Cron Trigger prunes
// its rows.
//
// Once server.json names the page's canonical address (canonical.site), a page
// asked for on another host answers 301 to it. That needs run_worker_first =
// true in site/wrangler.toml, so the script sees page views too
// (docs/LAUNCH-RUNBOOK.md). Wasl's API, the badge files and every post keep
// answering on the old host.

import { canonicalRedirect } from "../../lib/hosts.mjs";
import { handleApi, handleConfirm, handleJoin, handleLeave, prune } from "./waitlist.mjs";

// Called by Wasl and embedded by other sites: never redirected. (Not exported:
// workerd treats a named export of the entry module as an entrypoint.)
const KEEP = ["/waitlist/api/", "/badge/"];

export default {
  async fetch(request, env) {
    const moved = canonicalRedirect(request, "site", { keep: KEEP });
    if (moved) return moved;
    const { pathname } = new URL(request.url);
    if (pathname == "/waitlist/join") return handleJoin(request, env);
    if (pathname == "/waitlist/confirm") return handleConfirm(request, env);
    if (pathname == "/waitlist/leave") return handleLeave(request, env);
    if (pathname.startsWith("/waitlist/api/")) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    if (env.DB) ctx.waitUntil(prune(env.DB, controller.scheduledTime));
  },
};
