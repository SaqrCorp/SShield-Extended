/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page Worker `secure` (site/wrangler.toml). Static assets answer every
// path but those in run_worker_first, so a page view never runs this script
// and never counts against the free plan's Worker requests. Those paths are
// the waitlist's (site/worker/waitlist.mjs), and the hourly Cron Trigger prunes
// its rows.
//
// The page's canonical address (server.json canonical.site) is answered by
// the forwarder (forwarder/), which passes every request to this Worker's
// workers.dev host. So this Worker never redirects one host to the other: the
// forwarder's own request would come back to it. Both hosts serve the same
// pages; every canonical tag, link and email names the canonical address.

import { handleApi, handleConfirm, handleJoin, handleLeave, prune } from "./waitlist.mjs";

export default {
  async fetch(request, env) {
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
