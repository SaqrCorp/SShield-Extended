/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page Worker `secure` (site/wrangler.toml). It runs first for every path
// but the static files (run_worker_first): the waitlist's paths
// (site/worker/waitlist.mjs), and the pages, which come from the assets. The
// hourly Cron Trigger prunes the waitlist's rows.
//
// The page's canonical address (server.json canonical.site) is answered by
// the forwarder (forwarder/), which passes every request to this Worker's
// workers.dev host. Since the owner asked on 2026-12-16 for every workers.dev
// page to move, a direct visit to that host (GET or HEAD for a page) answers
// 301 to the same path and query on the canonical address, cached an hour. A
// request through the forwarder is never moved: viaForwarder
// (site/worker/visitor.mjs) knows it by CF-Worker naming Saqr Tech's zone and
// cf-connecting-ip in Cloudflare's Workers range, which no visitor can send,
// so the forwarder's own request is served and nothing loops. What never moves
// is in site/worker/moved.mjs.

import { moved } from "./moved.mjs";
import { handleApi, handleConfirm, handleJoin, handleLeave, prune } from "./waitlist.mjs";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname == "/waitlist/join") return handleJoin(request, env);
    if (pathname == "/waitlist/confirm") return handleConfirm(request, env);
    if (pathname == "/waitlist/leave") return handleLeave(request, env);
    if (pathname.startsWith("/waitlist/api/")) return handleApi(request, env);
    return moved(request) ?? env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    if (env.DB) ctx.waitUntil(prune(env.DB, controller.scheduledTime));
  },
};
