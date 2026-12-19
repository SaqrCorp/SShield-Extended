/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The forwarder: the Worker that answers the SShield page's canonical address
// (server.json canonical.site) on the account that holds Saqr Tech's domain,
// and passes every request to the page Worker at TARGET (forwarder/wrangler.toml,
// server.json site), which stays on its own account. Plain module, no packages.
//
//   - Every method, path, query, header and body goes on as it came, and the
//     answer comes back as it is, streamed both ways: nothing is buffered,
//     cached or rewritten. Redirects are passed to the browser, not followed,
//     so the waitlist's 303 after a join lands in the browser.
//   - x-saqr-client-ip is set to the visitor's cf-connecting-ip, replacing any
//     value the visitor sent. The page Worker sees the request from another
//     zone, so its own cf-connecting-ip is Cloudflare's Workers address; it
//     reads x-saqr-client-ip only when CF-Worker names this Worker's zone,
//     which Cloudflare sets and no Worker can (site/worker/visitor.mjs).
//   - Host is left out: fetch takes the host from TARGET.

export const CLIENT_IP_HEADER = "x-saqr-client-ip";

/** The request to send to the page Worker for one that came to the forwarder. */
export function forwarded(request, target) {
  const url = new URL(request.url);
  const to = new URL(target);
  url.protocol = to.protocol;
  url.host = to.host;
  const headers = new Headers(request.headers);
  headers.delete("host");
  const visitor = request.headers.get("cf-connecting-ip");
  if (visitor) headers.set(CLIENT_IP_HEADER, visitor);
  else headers.delete(CLIENT_IP_HEADER);
  return { url: url.href, init: { method: request.method, headers, body: request.body, redirect: "manual" } };
}

export default {
  async fetch(request, env) {
    const { url, init } = forwarded(request, env.TARGET);
    return fetch(url, init);
  },
};
