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
// Anyone can send x-saqr-client-ip, so it counts only on a request that came
// through the forwarder: CF-Worker names Saqr Tech's zone (server.json zone)
// and cf-connecting-ip is in Cloudflare's Workers range 2a06:98c0::/29.
// Cloudflare adds CF-Worker to every Worker subrequest, set to the zone that
// owns the Worker, and a Worker cannot set or remove it
// (https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-worker),
// and it writes cf-connecting-ip itself, so a visitor can claim neither
// (https://www.cloudflare.com/ips-v6, read 2026-12-16). This is Nour's test
// (SaqrCorp/NourSearch worker/src/forwarded.ts). Every other request is
// counted by cf-connecting-ip, as before, and is a direct visit, which
// index.mjs moves to the canonical address.

import { ZONE } from "../../lib/hosts.mjs";

export const CLIENT_IP_HEADER = "x-saqr-client-ip";

/** Inside 2a06:98c0::/29: the first group is 2a06 and the second's top 13 bits are those of 98c0. */
function workerSubrequestAddress(ip) {
  const [first = "", second = ""] = ip.toLowerCase().split(":");
  if (first != "2a06" || !/^[0-9a-f]{1,4}$/.test(second)) return false;
  return (Number.parseInt(second, 16) & 0xfff8) == 0x98c0;
}

/** True when the request came through the forwarder on Saqr Tech's zone. */
export function viaForwarder(request, zone = ZONE) {
  const headers = request.headers;
  return Boolean(zone) && headers.get("cf-worker") == zone && workerSubrequestAddress(headers.get("cf-connecting-ip") ?? "");
}

/** The address to count a request under. */
export function visitorAddress(request, zone = ZONE) {
  const direct = request.headers.get("cf-connecting-ip") ?? "";
  if (!viaForwarder(request, zone)) return direct;
  return request.headers.get(CLIENT_IP_HEADER)?.trim() || direct;
}
