/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The waitlist for SShield's planned Business and Enterprise terms
// (COMMERCIAL.md). Nothing is on sale. It runs by itself: this Worker keeps
// the rows and Wasl (SaqrCorp/Wasl) sends every email from Saqr Tech's address
// and shows the lists in its /admin. This Worker sends no email and holds no
// email secret.
//
//   POST /waitlist/join      the form on /waitlist/ and /ar/waitlist/: one
//                            unconfirmed row per feature, then 303 to the
//                            thanks or busy page in the form's language; a
//                            field in error brings the form back (400) with
//                            the error beside it. Joining again keeps the
//                            first row and answers the same. A filled
//                            honeypot answers like a join and stores nothing.
//   GET  /waitlist/confirm?t=   confirms the email's unconfirmed rows.
//   GET  /waitlist/leave?t=  a page with one "Leave the waitlist" button that
//                            posts the same token; it deletes nothing, so a
//                            mail scanner that opens links removes no one.
//   POST /waitlist/leave?t=  deletes every row of the email at once: the
//                            button, or RFC 8058's one-click
//                            List-Unsubscribe-Post from the mail client.
//   /waitlist/api/*          Wasl's API, every request signed with Wasl's
//                            Ed25519 key; 404 for anything else:
//     GET  pending?limit=N   the emails to send, oldest first
//     POST sent {ids}        marks them sent
//     GET  entries           counts per feature and state, and the rows
//     GET  revenue           what SShield could earn, for Wasl's /admin
//                            "Revenue and marketing" (REVENUE): nothing
//                            is on sale and nothing is sponsored
//
// waitlist/features.json names each feature in both languages, its link and
// whether it is open; whoever ships a feature sets open: true in that pull
// request, and Wasl's next run mails every confirmed row for it. The daily
// Cron Trigger (prune) deletes unconfirmed rows 7 days after their confirm
// email and every row 12 months after its open email. A row whose confirm
// email has not gone yet is never pruned, so sign-ups wait for Wasl.
//
// Kept per row: the email (trimmed, lowercased), the feature, the page's
// language, the state, a random token for its links and three dates. To limit
// tries the network address (site/worker/visitor.mjs) is counted under a keyed
// hash whose key is made each hour, and the key and the counts are deleted
// within two hours.

import { canonicalOrigin, linkOrigin, WASL, WASL_ORIGIN, WASL_PREVIOUS } from "../../lib/hosts.mjs";
import FEATURE_FILE from "../../waitlist/features.json" with { type: "json" };
import { content } from "../content.mjs";
import { FORM_IN_PAGE, waitlistForm } from "../waitlist-form.mjs";
import { visitorAddress } from "./visitor.mjs";

export const APP = FEATURE_FILE.app;
export const FEATURE_LIST = Object.freeze(FEATURE_FILE.features);
export const FEATURES = Object.freeze(FEATURE_LIST.map(f => f.id));
export const LOCALES = Object.freeze(["en", "ar"]);
export const STATES = Object.freeze(["unconfirmed", "confirmed", "notified"]);

// Wasl publishes its waitlist key here: the raw 32-byte Ed25519 public key in
// base64url. Wasl's address is server.json's wasl (lib/hosts.mjs); its
// workers.dev address before the move (previous.wasl) keeps answering and is
// asked when the first cannot be read.
const KEY_PATH = ".well-known/saqr-waitlist-key";
export const WASL_KEY_URL = new URL(KEY_PATH, WASL).href;
export const WASL_KEY_URLS = Object.freeze([...new Set([WASL_KEY_URL, new URL(KEY_PATH, WASL_PREVIOUS).href])]);
export const SIGNATURE_HEADER = "x-saqr-waitlist";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const LIMITS = Object.freeze({
  emailChars: 254,
  localChars: 64,
  bodyBytes: 4 * 1024,
  apiBodyBytes: 64 * 1024,
  // Joins from one network in a clock hour, and from everyone: the second
  // keeps the form well inside D1's 100,000 row writes a day.
  perAddressPerHour: 5,
  perHour: 300,
  // Wasl's requests: the signed time may be this far from ours, and a
  // signature is remembered twice as long so it cannot be sent again.
  skewMs: 5 * MINUTE,
  seenMs: 10 * MINUTE,
  keyCacheMs: HOUR,
  pendingDefault: 50,
  pendingMax: 200,
  sentIds: 500,
  unconfirmedMs: 7 * DAY,
  keepMonths: 12,
});

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/;
const TOKEN = /^[A-Za-z0-9_-]{43,64}$/;

const encoder = new TextEncoder();
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");

export function base64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function fromBase64url(text) {
  if (typeof text != "string" || !/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const s = atob(text.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (text.length % 4)) % 4));
    return Uint8Array.from(s, c => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/** 32 random bytes, base64url: a row's confirm and leave token. */
export const newToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

const sha256hex = async text => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text))));

/** An email as stored, or null when its shape or length is wrong. */
export function cleanEmail(value) {
  if (typeof value != "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > LIMITS.emailChars || !EMAIL.test(email)) return null;
  if (email.split("@")[0].length > LIMITS.localChars || email.includes("..")) return null;
  return email;
}

/**
 * The fields of a form post, checked against the fixed lists. When one is
 * wrong: `problems` names each field in error and `typed` keeps what was sent,
 * so the form comes back filled in.
 */
export function readJoin(form) {
  const lang = LOCALES.includes(form.get("lang")) ? form.get("lang") : "en";
  if (form.get("website")) return { lang, trap: true };
  const email = cleanEmail(form.get("email"));
  const features = [...new Set(form.getAll("feature"))];
  const known = features.filter(f => FEATURES.includes(f));
  const problems = { email: !email, features: known.length == 0 || known.length != features.length };
  if (problems.email || problems.features) {
    const typed = String(form.get("email") ?? "").trim().slice(0, LIMITS.emailChars);
    return { lang, problems, typed: { email: typed, features: known } };
  }
  return { lang, email, features };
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

async function keyedHash(salt, text) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(text))).slice(0, 16));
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

/** One unconfirmed row per feature, each with its own token; a row already there is kept as it is. */
export async function join(db, entry, now) {
  await db.batch(
    entry.features.map(feature =>
      db
        .prepare("INSERT OR IGNORE INTO waitlist (email, feature, lang, state, token, created_at) VALUES (?1, ?2, ?3, 'unconfirmed', ?4, ?5)")
        .bind(entry.email, feature, entry.lang, newToken(), now)
    )
  );
}

// HSTS as site/public/_headers sends it (docs/SECURITY-BASELINE.md, "Websites").
const NO_STORE = { "cache-control": "no-store", "strict-transport-security": "max-age=31536000; includeSubDomains", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
// The same policy as site/public/_headers, for the pages this script answers with.
// connect-src names Wasl's origin (server.json wasl): the main page's script
// reads the panel's words from Wasl's /api/panels (site/public/motion.js).
export const PAGE_CSP = `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; manifest-src 'self'; connect-src 'self' ${WASL_ORIGIN}; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;

const notFound = () => new Response("Not found", { status: 404, headers: NO_STORE });
const statePath = (lang, state) => `${lang == "ar" ? "/ar" : ""}/waitlist/${state}/`;

// `at` is the origin the form was posted from: the page's canonical address
// (through the forwarder) or its workers.dev host, so the reader stays on it.
function see(at, lang, state) {
  return new Response(null, { status: 303, headers: { location: new URL(statePath(lang, state), at).href, ...NO_STORE } });
}

/**
 * The origins a form on this page is posted from: the host the request came
 * to, and the canonical address, whose forwarder passes the browser's Origin
 * on unchanged.
 */
export const formOrigins = url => [new URL(url).origin, canonicalOrigin("site")].filter(Boolean);

const pageHeaders = { "content-type": "text/html; charset=utf-8", "content-security-policy": PAGE_CSP, ...NO_STORE };
// The form written again keeps the waitlist page's Referrer-Policy
// (site/public/_headers): under no-referrer a browser posts it with
// Origin: null, handleJoin refuses that, and the corrected email is lost.
export const PAGE_REFERRER = "strict-origin-when-cross-origin";
const formHeaders = { ...pageHeaders, "referrer-policy": PAGE_REFERRER };

// A post with a field in error: the built waitlist page in the form's
// language, its form written again with each error beside its field and what
// was typed (site/waitlist-form.mjs). Without the page, the check page.
async function formAgain(url, origin, env, entry) {
  const asset = env.ASSETS && (await env.ASSETS.fetch(new Request(new URL(content[entry.lang].waitlist.path, url))));
  const html = asset?.ok ? await asset.text() : "";
  if (!FORM_IN_PAGE.test(html)) return see(origin, entry.lang, "check");
  const form = waitlistForm(content[entry.lang], entry);
  return new Response(html.replace(FORM_IN_PAGE, () => form), { status: 400, headers: formHeaders });
}

/**
 * @param {Request} request
 * @param {{DB?: object}} env
 */
export async function handleJoin(request, env, { now = Date.now() } = {}) {
  const url = new URL(request.url);
  if (request.method != "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST", ...NO_STORE } });
  // A browser sends Origin with every form post; a missing or foreign one is not this page.
  const origin = request.headers.get("origin");
  if (!formOrigins(url).includes(origin)) return new Response("Forbidden", { status: 403, headers: NO_STORE });
  const type = request.headers.get("content-type") ?? "";
  const text = await request.text();
  if (!/^application\/x-www-form-urlencoded\b/i.test(type) || text.length > LIMITS.bodyBytes) {
    return see(origin, "en", "check");
  }
  const entry = readJoin(new URLSearchParams(text));
  if (entry.trap) return see(origin, entry.lang, "thanks");
  if (entry.problems) return formAgain(url, origin, env, entry);
  if (!env.DB) return see(origin, entry.lang, "busy");
  if (!(await countJoin(env.DB, visitorAddress(request), now))) return see(origin, entry.lang, "busy");
  await join(env.DB, entry, now);
  return see(origin, entry.lang, "thanks");
}

// The slot in the built leave page's form action (site/build.mjs statePage)
// that the row's token fills.
export const TOKEN_SLOT = "__TOKEN__";

// The confirm and leave answers are the built pages (site/build.mjs statePage)
// in the row's language, served from the assets with this script's headers.
// A token is only [A-Za-z0-9_-], so it goes into the page as it is.
async function statePageResponse(request, env, lang, state, token = "") {
  const asset = await env.ASSETS.fetch(new Request(new URL(statePath(lang, state), request.url)));
  const html = (await asset.text()).replaceAll(TOKEN_SLOT, token);
  return new Response(request.method == "HEAD" ? null : html, { status: 200, headers: pageHeaders });
}

// A link whose token is not on the list: the language the browser asks for.
const askedLang = request => (/^\s*ar\b/i.test(request.headers.get("accept-language") ?? "") ? "ar" : "en");

async function rowFor(db, url) {
  const token = url.searchParams.get("t") ?? "";
  if (!db || !TOKEN.test(token)) return null;
  const row = await db.prepare("SELECT email, lang FROM waitlist WHERE token = ?1").bind(token).first();
  return row && { ...row, token };
}

/** GET /waitlist/confirm?t=: confirms every unconfirmed row of the token's email. */
export async function handleConfirm(request, env, { now = Date.now() } = {}) {
  if (request.method != "GET" && request.method != "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD", ...NO_STORE } });
  }
  const row = await rowFor(env.DB, new URL(request.url));
  if (!row) return statePageResponse(request, env, askedLang(request), "gone");
  await env.DB.prepare(
    "UPDATE waitlist SET state = 'confirmed', confirm_mailed_at = COALESCE(confirm_mailed_at, ?2) WHERE email = ?1 AND state = 'unconfirmed'"
  )
    .bind(row.email, now)
    .run();
  return statePageResponse(request, env, row.lang, "confirmed");
}

/**
 * /waitlist/leave?t=: GET asks, with one button that posts the same token;
 * POST (that button, or a mail client's one-click) deletes every row of the
 * token's email at once.
 */
export async function handleLeave(request, env) {
  if (!["GET", "HEAD", "POST"].includes(request.method)) {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD, POST", ...NO_STORE } });
  }
  const row = await rowFor(env.DB, new URL(request.url));
  if (!row) return statePageResponse(request, env, askedLang(request), "gone");
  if (request.method != "POST") return statePageResponse(request, env, row.lang, "leaving", row.token);
  await env.DB.prepare("DELETE FROM waitlist WHERE email = ?1").bind(row.email).run();
  return statePageResponse(request, env, row.lang, "left");
}

// ---- Wasl's API -----------------------------------------------------------

/**
 * Wasl's public key, fetched from the first of WASL_KEY_URLS that answers
 * with one and kept an hour. Returns null when none can be fetched or none is
 * 32 bytes, so every request is refused.
 */
export function waslKeySource({ fetch: get = (...a) => fetch(...a), urls = WASL_KEY_URLS } = {}) {
  let cached = null;
  const read = async url => {
    try {
      const res = await get(url, { headers: { accept: "text/plain" } });
      if (!res.ok) return null;
      const raw = fromBase64url((await res.text()).trim());
      if (!raw || raw.length != 32) return null;
      return await crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
    } catch {
      return null;
    }
  };
  return async now => {
    if (cached && now - cached.at < LIMITS.keyCacheMs) return cached.key;
    for (const url of urls) {
      const key = await read(url);
      if (key) {
        cached = { key, at: now };
        return key;
      }
    }
    return null;
  };
}

const defaultKey = waslKeySource();

/** What Wasl signs: "<method> <path+query> <seconds> <sha256 hex of body>". */
export async function signedText(method, url, seconds, body) {
  const u = new URL(url);
  return `${method} ${u.pathname}${u.search} ${seconds} ${await sha256hex(body)}`;
}

/**
 * True when the request carries Wasl's signature, made in the last 5 minutes
 * and never seen before. The signed text that passes is remembered (as its
 * sha256), so the same request a second time is refused. Ed25519 signs the
 * same text the same way, so Wasl adds a random query parameter `n` to every
 * request: it is part of the signed path and query, and no route reads it,
 * so two alike requests in one second differ.
 */
export async function verifyWasl(request, body, db, { now, key }) {
  const header = request.headers.get(SIGNATURE_HEADER) ?? "";
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{86})$/.exec(header);
  if (!m || !db) return false;
  const seconds = Number(m[1]);
  if (Math.abs(now - seconds * 1000) > LIMITS.skewMs) return false;
  const publicKey = await key(now);
  const signature = fromBase64url(m[2]);
  if (!publicKey || !signature || signature.length != 64) return false;
  const text = await signedText(request.method, request.url, m[1], body);
  const data = encoder.encode(text);
  let ok = false;
  try {
    ok = await crypto.subtle.verify({ name: "Ed25519" }, publicKey, signature, data);
  } catch {
    ok = false;
  }
  if (!ok) return false;
  const [, seen] = await db.batch([
    db.prepare("DELETE FROM waitlist_api_seen WHERE at < ?1").bind(now - LIMITS.seenMs),
    db.prepare("INSERT OR IGNORE INTO waitlist_api_seen (signed, at) VALUES (?1, ?2)").bind(await sha256hex(text), now),
  ]);
  return seen.meta.changes == 1;
}

const json = (value, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json; charset=utf-8", ...NO_STORE } });
const iso = ms => (ms == null ? null : new Date(ms).toISOString());
const featureIn = (features, id) => features.find(f => f.id == id);
const listOf = (names, lang) => new Intl.ListFormat(lang, { type: "conjunction" }).format(names);

/**
 * Up to `limit` emails to send, oldest first, in the jobs' shape every Saqr
 * Tech app gives Wasl (SaqrCorp/SadimBrowser worker/src/waitlist.js): id
 * `confirm:<row>` or `open:<row>`, kind, email, lang, feature (its id),
 * featureName in the row's language, featureLink, confirmUrl, leaveUrl.
 *
 * A confirm job covers every unconfirmed, never-mailed row of one email, so a
 * sign-up for three features gets one confirm email: its id names the first
 * row, featureName lists the features, and marking it sent marks them all. An
 * open job is one confirmed row whose feature is open.
 */
export async function pendingJobs(db, origin, limit, features = FEATURE_LIST) {
  const link = (path, token) => `${origin}/waitlist/${path}?t=${encodeURIComponent(token)}`;
  const nameOf = (id, lang) => featureIn(features, id)?.name[lang] ?? id;
  const linkOf = id => featureIn(features, id)?.link ?? `${origin}/`;
  const job = (kind, row, lang, featureName) => ({
    at: row.created_at,
    id: `${kind}:${row.id}`,
    kind,
    email: row.email,
    lang,
    feature: row.feature,
    featureName,
    featureLink: linkOf(row.feature),
    confirmUrl: link("confirm", row.token),
    leaveUrl: link("leave", row.token),
  });
  const open = features.filter(f => f.open).map(f => f.id);
  const confirmRows = await db
    .prepare(
      `SELECT id, email, feature, lang, token, created_at FROM waitlist
       WHERE state = 'unconfirmed' AND confirm_mailed_at IS NULL AND email IN (
         SELECT email FROM waitlist WHERE state = 'unconfirmed' AND confirm_mailed_at IS NULL
         GROUP BY email ORDER BY MIN(created_at), email LIMIT ?1)
       ORDER BY created_at, id`
    )
    .bind(limit)
    .all();
  const groups = new Map();
  for (const r of confirmRows.results ?? []) {
    if (!groups.has(r.email)) groups.set(r.email, []);
    groups.get(r.email).push(r);
  }
  const jobs = [];
  for (const rows of groups.values()) {
    // The language of the latest sign-up; the first row's id and token.
    const lang = rows.at(-1).lang;
    jobs.push(job("confirm", rows[0], lang, listOf(rows.map(r => nameOf(r.feature, lang)), lang)));
  }
  if (open.length) {
    const openRows = await db
      .prepare(
        `SELECT id, email, feature, lang, token, created_at FROM waitlist
         WHERE state = 'confirmed' AND feature IN (SELECT value FROM json_each(?1))
         ORDER BY created_at, id LIMIT ?2`
      )
      .bind(JSON.stringify(open), limit)
      .all();
    for (const r of openRows.results ?? []) jobs.push(job("open", r, r.lang, nameOf(r.feature, r.lang)));
  }
  jobs.sort((a, b) => a.at - b.at || (a.kind == b.kind ? 0 : a.kind == "confirm" ? -1 : 1));
  return jobs.slice(0, limit).map(({ at, ...rest }) => rest);
}

export const JOB_ID = /^(confirm|open):(\d{1,15})$/;

/**
 * Marks the jobs Wasl sent. confirm:<row>: confirm_mailed_at on every
 * unconfirmed, never-mailed row of that row's email (the one confirm email
 * covered them). open:<row>: that row is notified. Returns the rows changed;
 * null when an id is not a job id.
 */
export async function markSent(db, ids, now) {
  if (!ids.every(id => typeof id == "string" && JOB_ID.test(id))) return null;
  const statements = ids.map(id => {
    const [, kind, row] = JOB_ID.exec(id);
    return kind == "confirm"
      ? db
          .prepare(
            `UPDATE waitlist SET confirm_mailed_at = ?1 WHERE state = 'unconfirmed' AND confirm_mailed_at IS NULL
             AND email = (SELECT email FROM waitlist WHERE id = ?2)`
          )
          .bind(now, Number(row))
      : db.prepare("UPDATE waitlist SET state = 'notified', notified_at = ?1 WHERE id = ?2 AND state = 'confirmed'").bind(now, Number(row));
  });
  if (!statements.length) return 0;
  const results = await db.batch(statements);
  return results.reduce((n, r) => n + (r.meta?.changes ?? 0), 0);
}

/**
 * Counts per feature and state, and every row, for Wasl's /admin, in the
 * shape every Saqr Tech app gives: app, features (waitlist/features.json's),
 * counts[feature][state], rows with ISO dates.
 */
export async function entries(db, features = FEATURE_LIST) {
  const [counts, rows] = await db.batch([
    db.prepare("SELECT feature, state, COUNT(*) AS n FROM waitlist GROUP BY feature, state"),
    db.prepare("SELECT email, feature, state, created_at, confirm_mailed_at, notified_at FROM waitlist ORDER BY created_at, id"),
  ]);
  const zero = () => Object.fromEntries(STATES.map(s => [s, 0]));
  const byFeature = Object.fromEntries(features.map(f => [f.id, zero()]));
  for (const { feature, state, n } of counts.results ?? []) {
    byFeature[feature] ??= zero();
    byFeature[feature][state] = n;
  }
  return {
    app: APP,
    features,
    counts: byFeature,
    rows: (rows.results ?? []).map(r => ({
      email: r.email,
      feature: r.feature,
      state: r.state,
      created_at: iso(r.created_at),
      confirm_mailed_at: iso(r.confirm_mailed_at),
      notified_at: iso(r.notified_at),
    })),
  };
}

/**
 * /waitlist/api/*: Wasl's signed requests. Anything unsigned, stale, replayed
 * or unknown is 404, so the API does not show it is there.
 * @param {Request} request
 * @param {{DB?: object}} env
 */
export async function handleApi(request, env, { now = Date.now(), key = defaultKey, features = FEATURE_LIST } = {}) {
  const url = new URL(request.url);
  const body = request.method == "GET" || request.method == "HEAD" ? "" : await request.text();
  if (body.length > LIMITS.apiBodyBytes) return notFound();
  if (!(await verifyWasl(request, body, env.DB, { now, key }))) return notFound();
  const route = `${request.method} ${url.pathname}`;
  if (route == "GET /waitlist/api/pending") {
    const asked = Number.parseInt(url.searchParams.get("limit") ?? "", 10);
    const limit = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), LIMITS.pendingMax) : LIMITS.pendingDefault;
    // The emails' links name the page's canonical host once server.json has one.
    return json({ app: APP, jobs: await pendingJobs(env.DB, linkOrigin(url, "site"), limit, features) });
  }
  if (route == "POST /waitlist/api/sent") {
    let ids;
    try {
      ids = JSON.parse(body).ids;
    } catch {
      ids = null;
    }
    const updated = Array.isArray(ids) && ids.length <= LIMITS.sentIds ? await markSent(env.DB, ids, now) : null;
    if (updated == null) return json({ error: `ids: up to ${LIMITS.sentIds} job ids, each confirm:<row> or open:<row>` }, 400);
    return json({ updated });
  }
  if (route == "GET /waitlist/api/entries") return json(await entries(env.DB, features));
  if (route == "GET /waitlist/api/revenue") return json(REVENUE);
  return notFound();
}

/**
 * What SShield could earn, in the shape every app answers Wasl with
 * (SaqrCorp/Wasl packages/core/src/revenue.ts): the planned Business and
 * Enterprise terms (COMMERCIAL.md), with no price and no switch, since
 * nothing is on sale. SShield shows no sponsored content, has no API plans
 * and no keys.
 */
export const REVENUE = Object.freeze({
  streams: [{ id: "hosted-tiers", state: "planned", switchName: null, priced: false }],
  sponsored: null,
  plans: [],
  keys: [],
});

/** The calendar date `months` before `now`, in ms. */
export function monthsBefore(now, months) {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.getTime();
}

/**
 * The hourly Cron Trigger: unconfirmed rows 7 days after their confirm mail
 * (never before it went, however long Wasl takes), notified rows 12 months
 * after the open email, and the API's and the join limit's old records.
 */
export async function prune(db, now) {
  const hour = Math.floor(now / HOUR);
  const [unconfirmed, notified] = await db.batch([
    db.prepare("DELETE FROM waitlist WHERE state = 'unconfirmed' AND confirm_mailed_at IS NOT NULL AND confirm_mailed_at < ?1").bind(now - LIMITS.unconfirmedMs),
    db.prepare("DELETE FROM waitlist WHERE state = 'notified' AND notified_at < ?1").bind(monthsBefore(now, LIMITS.keepMonths)),
    db.prepare("DELETE FROM waitlist_api_seen WHERE at < ?1").bind(now - LIMITS.seenMs),
    db.prepare("DELETE FROM waitlist_limits WHERE hour < ?1").bind(hour - 1),
    db.prepare("DELETE FROM waitlist_salts WHERE hour < ?1").bind(hour),
  ]);
  return { unconfirmed: unconfirmed.meta.changes, notified: notified.meta.changes };
}
