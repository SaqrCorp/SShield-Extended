/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page Worker `secure` (site/wrangler.toml). Static assets answer every
// path but the two in run_worker_first, so a page view never runs this script
// and never counts against the free plan's Worker requests. The two are the
// waitlist's (site/worker/waitlist.mjs).

import { handleEntries, handleJoin } from "./waitlist.mjs";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname == "/waitlist/join") return handleJoin(request, env);
    if (pathname == "/waitlist/entries") return handleEntries(request, env);
    return env.ASSETS.fetch(request);
  },
};
