/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The waitlist for SShield's planned Business and Enterprise terms
// (COMMERCIAL.md). Nothing is on sale; the list only holds an email Saqr Tech
// writes to once, by hand, when a chosen feature opens.
//
//   POST /waitlist/join      the form on /waitlist/ and /ar/waitlist/: answers
//                            303 to a thank-you, check or busy page in the
//                            form's language. Joining again keeps the first
//                            date and answers the same, so the page never says
//                            whether an address was already there. A filled
//                            honeypot answers like a join and stores nothing.
//   GET  /waitlist/entries   the owner's read, with the bearer secret
//                            WAITLIST_READ_TOKEN: JSON, or CSV with
//                            ?format=csv. 404 without the secret, and 404 for
//                            everyone while it is unset.
//
// Kept per join: the email (trimmed, lowercased), the company if given, the
// tier, each feature, the page's language and the date. To limit tries the
// network address is counted under a keyed hash whose key is made each hour,
// and the key and the counts are deleted within two hours. No address, user
// agent or anything else is kept.

export const FEATURES = Object.freeze(["hourly", "feed", "limits", "badge", "support", "dpa"]);
export const TIERS = Object.freeze(["business", "enterprise"]);
export const LOCALES = Object.freeze(["en", "ar"]);

export const LIMITS = Object.freeze({
  emailChars: 254,
  localChars: 64,
  companyChars: 120,
  bodyBytes: 4 * 1024,
  // Joins from one network in a clock hour, and from everyone: the second
  // keeps the form well inside D1's 100,000 free row writes a day.
  perAddressPerHour: 5,
  perHour: 300,
  tokenMinChars: 24,
});

const HOUR = 3_600_000;
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/;

/** An email as stored, or null when its shape or length is wrong. */
export function cleanEmail(value) {
  if (typeof value != "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > LIMITS.emailChars || !EMAIL.test(email)) return null;
  if (email.split("@")[0].length > LIMITS.localChars || email.includes("..")) return null;
  return email;
}

/** The optional company name or domain: one line, trimmed, or null. */
export function cleanCompany(value) {
  if (typeof value != "string") return null;
  const text = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.slice(0, LIMITS.companyChars) : null;
}

/** The fields of a form post, checked against the fixed lists; `problem` when one is wrong. */
export function readJoin(form) {
  const locale = LOCALES.includes(form.get("lang")) ? form.get("lang") : "en";
  if (form.get("website")) return { locale, trap: true };
  const email = cleanEmail(form.get("email"));
  const tier = form.get("tier");
  const picked = form.getAll("feature");
  const features = [...new Set(picked)];
  const ok = email && TIERS.includes(tier) && features.length > 0 && features.every(f => FEATURES.includes(f));
  if (!ok) return { locale, problem: true };
  return { locale, email, tier, features, company: cleanCompany(form.get("company")) };
}

/** An IPv6 address by its /64, so one network counts once. */
export function network(address) {
  const a = String(address ?? "").toLowerCase();
  if (!a.includes(":")) return a;
  const [head, tail] = a.split("::");
  const groups = s => (s ? s.split(":") : []);
  const h = groups(head);
  const t = tail === undefined ? [] : groups(tail);
  const all = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return all.slice(0, 4).map(g => (Number.parseInt(g, 16) || 0).toString(16)).join(":");
}

const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");

async function keyedHash(salt, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))).slice(0, 16));
}

/** Counts one join for this network and in all; false when either limit for the hour is reached. */
export async function countJoin(db, address, now) {
  const hour = Math.floor(now / HOUR);
  const fresh = hex(crypto.getRandomValues(new Uint8Array(32)));
  const [, , , saltRow] = await db.batch([
    db.prepare("DELETE FROM waitlist_limits WHERE hour < ?1").bind(hour - 1),
    db.prepare("DELETE FROM waitlist_salts WHERE hour < ?1").bind(hour),
    db.prepare("INSERT OR IGNORE INTO waitlist_salts (hour, salt) VALUES (?1, ?2)").bind(hour, fresh),
    db.prepare("SELECT salt FROM waitlist_salts WHERE hour = ?1").bind(hour),
  ]);
  const salt = saltRow.results?.[0]?.salt ?? fresh;
  const who = await keyedHash(salt, network(address));
  const bump = (key, limit) =>
    db
      .prepare("INSERT INTO waitlist_limits (hour, who, n) VALUES (?1, ?2, 1) ON CONFLICT (hour, who) DO UPDATE SET n = n + 1 WHERE n < ?3")
      .bind(hour, key, limit)
      .run();
  if ((await bump(who, LIMITS.perAddressPerHour)).meta.changes != 1) return false;
  return (await bump("all", LIMITS.perHour)).meta.changes == 1;
}

/** One row per feature; a row already there keeps its first date, tier and company. */
export async function join(db, entry, now) {
  await db.batch(
    entry.features.map(feature =>
      db
        .prepare("INSERT OR IGNORE INTO waitlist (email, feature, tier, company, locale, joined_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)")
        .bind(entry.email, feature, entry.tier, entry.company, entry.locale, now)
    )
  );
}

const NO_STORE = { "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };

const statePath = (locale, state) => `${locale == "ar" ? "/ar" : ""}/waitlist/${state}/`;

function see(url, locale, state) {
  return new Response(null, { status: 303, headers: { location: new URL(statePath(locale, state), url).href, ...NO_STORE } });
}

/**
 * @param {Request} request
 * @param {{DB?: object}} env
 */
export async function handleJoin(request, env, { now = Date.now() } = {}) {
  const url = new URL(request.url);
  if (request.method != "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST", ...NO_STORE } });
  // A browser sends Origin with every form post; a missing or foreign one is not this page.
  if (request.headers.get("origin") != url.origin) return new Response("Forbidden", { status: 403, headers: NO_STORE });
  const type = request.headers.get("content-type") ?? "";
  const text = await request.text();
  if (!/^application\/x-www-form-urlencoded\b/i.test(type) || text.length > LIMITS.bodyBytes) {
    return see(url, "en", "check");
  }
  const entry = readJoin(new URLSearchParams(text));
  if (entry.trap) return see(url, entry.locale, "thanks");
  if (entry.problem) return see(url, entry.locale, "check");
  if (!env.DB) return see(url, entry.locale, "busy");
  const address = request.headers.get("cf-connecting-ip") ?? "";
  if (!(await countJoin(env.DB, address, now))) return see(url, entry.locale, "busy");
  await join(env.DB, entry, now);
  return see(url, entry.locale, "thanks");
}

async function digest(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** The bearer secret, compared in constant time (both sides hashed, so the length does not leak). */
export async function authorized(request, token) {
  if (typeof token != "string" || token.length < LIMITS.tokenMinChars) return false;
  const given = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!given) return false;
  const [a, b] = await Promise.all([digest(given), digest(token)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff == 0;
}

const COLUMNS = ["email", "company", "tier", "feature", "locale", "joined_at", "invited_at"];

// A spreadsheet runs a cell that starts with = + - @; the company is free text.
const cell = value => {
  if (value == null) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/**
 * @param {Request} request
 * @param {{DB?: object, WAITLIST_READ_TOKEN?: string}} env
 */
export async function handleEntries(request, env) {
  if (request.method != "GET" || !env.DB || !(await authorized(request, env.WAITLIST_READ_TOKEN))) {
    return new Response("Not found", { status: 404, headers: NO_STORE });
  }
  const { results } = await env.DB.prepare(`SELECT ${COLUMNS.join(", ")} FROM waitlist ORDER BY joined_at, email, feature`).all();
  const rows = results ?? [];
  const url = new URL(request.url);
  if (url.searchParams.get("format") == "csv") {
    const csv = [COLUMNS.join(","), ...rows.map(r => COLUMNS.map(c => cell(r[c])).join(","))].join("\r\n") + "\r\n";
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", ...NO_STORE } });
  }
  const entries = rows.map(r => ({
    email: r.email,
    company: r.company,
    tier: r.tier,
    feature: r.feature,
    locale: r.locale,
    joinedAt: new Date(r.joined_at).toISOString(),
    invitedAt: r.invited_at == null ? null : new Date(r.invited_at).toISOString(),
  }));
  const people = new Set(rows.map(r => r.email)).size;
  return new Response(JSON.stringify({ people, rows: entries.length, entries }), {
    headers: { "content-type": "application/json; charset=utf-8", ...NO_STORE },
  });
}
