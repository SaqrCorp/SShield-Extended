/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The Worker at mta-sts.<mail domain>: serves the MTA-STS policy and nothing
// else (mail/mta-sts/policy.mjs; docs/SECURITY-BASELINE.md, "Email").
// Wrapped in SShield's edge module, so only GET and HEAD are answered and
// every response carries the security headers. Exports only default.

import { secure } from "../../edge/index.mjs";
import { POLICY_PATH, policyText } from "./policy.mjs";

const TEXT = "text/plain; charset=utf-8";

export default secure(
  {
    fetch(request) {
      if (new URL(request.url).pathname != POLICY_PATH) {
        return new Response("Not found\n", { status: 404, headers: { "content-type": TEXT, "cache-control": "no-store" } });
      }
      return new Response(request.method == "HEAD" ? null : policyText(), {
        headers: { "content-type": TEXT, "cache-control": "public, max-age=3600" },
      });
    },
  },
  {
    // A text file: nothing may run, load or frame it.
    headers: { csp: "default-src 'none'; frame-ancestors 'none'", corp: "cross-origin" },
  },
);
