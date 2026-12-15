/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The visitor's network address, for the waitlist's hourly limit per network.
//
// A request on the page's canonical address reaches this Worker through the
// forwarder (forwarder/), a Worker on Saqr Tech's domain. Its subrequest
// arrives from another zone, so Cloudflare sets cf-connecting-ip to the
// Workers address 2a06:98c0:3600::103, the same for every visitor. The
// forwarder copies the visitor's cf-connecting-ip into x-saqr-client-ip.
//
// Anyone can send x-saqr-client-ip, so it counts only when CF-Worker names
// Saqr Tech's zone (server.json zone). Cloudflare adds CF-Worker to every
// Worker subrequest, set to the zone that owns the Worker, and a Worker cannot
// set or remove it
// (https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-worker).
// Every other request is counted by cf-connecting-ip, as before.

import { ZONE } from "../../lib/hosts.mjs";

export const CLIENT_IP_HEADER = "x-saqr-client-ip";

/** The address to count a request under. */
export function visitorAddress(request, zone = ZONE) {
  const headers = request.headers;
  const direct = headers.get("cf-connecting-ip") ?? "";
  if (!zone || headers.get("cf-worker") != zone) return direct;
  return headers.get(CLIENT_IP_HEADER)?.trim() || direct;
}
