/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The MTA-STS policy for Saqr Tech's mail domain (RFC 8461;
// docs/SECURITY-BASELINE.md, "Email"). One module, read by the Worker that
// serves the policy (mail/mta-sts/index.mjs) and by tools/zone-baseline.mjs,
// which writes the _mta-sts TXT record. The record's id is a hash of the
// policy text, so changing the policy here changes the id, and sending
// servers fetch the new policy; nobody has to remember to bump it.
//
// Mail for the domain is received by Cloudflare Email Routing, whose MX hosts
// are route1, route2 and route3.mx.cloudflare.net
// (developers.cloudflare.com/email-routing/setup/email-routing-dns-records/,
// read 2026-12-15).

/** Starts in testing: failures are reported (TLS-RPT), mail still arrives. enforce is the owner's call. */
export const MTA_STS = Object.freeze({
  mode: "testing",
  mx: Object.freeze(["*.mx.cloudflare.net"]),
  // One day while testing; raise to weeks once in enforce (RFC 8461 section 3.2).
  maxAge: 86_400,
});

const MODES = new Set(["testing", "enforce", "none"]);
// RFC 8461 section 3.2: max_age is at most 31557600 seconds.
const MAX_AGE_LIMIT = 31_557_600;
const MX = /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/**
 * The policy file's text, lines ending in CRLF as RFC 8461 section 3.2 writes
 * them. Throws on a mode, MX pattern or max_age the RFC does not allow.
 */
export function policyText({ mode, mx, maxAge } = MTA_STS) {
  if (!MODES.has(mode)) {
    throw new Error(`mta-sts: mode must be testing, enforce or none, not ${JSON.stringify(mode)}`);
  }
  if (!mx.length || !mx.every(m => MX.test(m))) {
    throw new Error("mta-sts: every mx must be a host name, optionally starting with *.");
  }
  if (!Number.isInteger(maxAge) || maxAge < 0 || maxAge > MAX_AGE_LIMIT) {
    throw new Error(`mta-sts: max_age must be 0 to ${MAX_AGE_LIMIT}`);
  }
  return ["version: STSv1", `mode: ${mode}`, ...mx.map(m => `mx: ${m}`), `max_age: ${maxAge}`, ""].join("\r\n");
}

/** The policy's id: the first 20 hex digits of its SHA-256 (RFC 8461 allows 1 to 32 letters and digits). */
export async function policyId(text = policyText()) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 20);
}

/** The _mta-sts TXT record's value for this policy. */
export async function stsRecord(text = policyText()) {
  return `v=STSv1; id=${await policyId(text)}`;
}

/** Where the policy is served (RFC 8461 section 3.3). */
export const POLICY_PATH = "/.well-known/mta-sts.txt";
