/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The home page's three scenes (docs/MOTION.md; adopted from the motion study
// of 2026-12-19, docs/research/2026-12-19-motion-study.md): Lists in the
// lists section, Warning beside the warning, Levels under Settings. Each is
// inline SVG of filled shapes, 640 by 360, and one timeline of CSS keyframes
// that move only transform and opacity (scenes-<lang>.css, written by
// sceneCss()).
//
// The markup is the last frame: every part is drawn where it ends, and the
// keys are written from there, so the last key of every part is no transform
// and its opacity is the part's own. With less motion, without script or
// before a scene is in view the reader sees that frame, which tells the whole
// story. page.js plays a scene once when it is nearly all in view. A
// timeline (T) ends 100 to 200 ms after its last part rests, so the button
// reads Play again, and the next scene starts, as it stops.
//
// Arabic is drawn, not turned: every point is placed from the other side and
// every move goes the other way, so the scene runs in the reading direction,
// while SShield's mark and the pointer stay as they are. Colours are roles
// (classes): a light set by default and a dark set under the dark scheme,
// each drawn for its scheme; what sits on the page's ink keeps one colour.

import { readFileSync } from "node:fs";

const W = 640;

// SShield's mark (brand/sshield-icon.svg), written without its repeated L.
const MARK = readFileSync(new URL("../brand/sshield-icon.svg", import.meta.url), "utf8")
  .match(/ d="([^"]+)"/)[1]
  .replace(/ L /g, " ")
  .replace(/,/g, " ")
  .replace(/M /g, "M")
  .replace(/ Z/g, "Z");

// What sits on the page's ink, the same in both schemes.
const INK = { ink: "#14171d", edge: "#3a414c", muted: "#aab1bc", gold: "#daa842", goldDeep: "#8a6420", warn: "#a4000f", shadow: "#050608" };

// The roles, light and dark: f a window, a page or a card; r a raised card;
// c chrome (a head, a pill, a notice); d a field or a picture; g a well or a
// screen; b a band; e an edge; m muted words; t words; x a device's frame;
// k1 and k2 the cards behind; n the notch; dg a match; sh a shadow; ey an
// eye. z- roles are strokes.
export const PALETTE = {
  light: { f: "#fff", r: "#fff", c: "#efefea", d: "#efefea", g: "#e4e4df", b: "#e5e5df", e: "#b8b9b2", m: "#535b68", t: "#14171d", x: "#d6d7d1", k1: "#efefea", k2: "#e5e5df", n: "#c9cac4", dg: "#d92d20", sh: ["#14171d", 0.16], ey: ["#9a9fa8", 1], ze: "#b8b9b2", zm: "#535b68", zt: "#14171d", zk: "#fff" },
  dark: { f: "#232831", r: "#2c323c", c: "#2c323c", d: "#1b1f26", g: "#14171d", b: "#353c47", e: "#3a414c", m: "#aab1bc", t: "#f3f3ef", x: "#0b0d10", k1: "#232831", k2: "#1c2027", n: "#1b1f26", dg: "#f97066", sh: ["#050608", 0.5], ey: ["#aab1bc", 0.8], ze: "#3a414c", zm: "#aab1bc", zt: "#f3f3ef", zk: "#14171d" },
};

// The curves (docs/MOTION.md): arrive on --ease-out, cross on
// --ease-standard, leave or stamp on exit.
const EASE = { out: "cubic-bezier(.215,.61,.355,1)", std: "cubic-bezier(.4,0,.2,1)", exit: "cubic-bezier(.4,0,1,1)" };

// A number as short as it reads: two decimals at most, no leading zero.
const n = v => String(+(+v).toFixed(2)).replace(/^(-?)0\./, "$1.");

// The scene being drawn: its prefix, whether it is Arabic, and where each
// part ends (fin, from its track).
let S = { p: "", rtl: false, fin: {} };
const X = x => (S.rtl ? W - x : x);
const XW = (x, w) => (S.rtl ? W - x - w : x);

// A fill and a stroke: a colour is an attribute, a role is a class.
function paint(fill, stroke, width) {
  const cls = [];
  let a = "";
  if (fill) /^(#|none|url)/.test(fill) ? (a += ` fill="${fill}"`) : cls.push(fill);
  if (stroke) {
    stroke[0] == "#" ? (a += ` stroke="${stroke}"`) : cls.push(`z${stroke}`);
    a += ` stroke-width="${width}"`;
  }
  return (cls.length ? ` class="${cls.join(" ")}"` : "") + a;
}

// A path's points placed from the other side in Arabic; an arc keeps its
// shape by turning its sweep. upright moves only where it starts.
function path(d, fill, more = "", { stroke, width = 1.75, upright = false } = {}) {
  let out = d;
  if (S.rtl) {
    out = "";
    let first = true;
    for (const [, cmd, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const v = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const abs = cmd == cmd.toUpperCase();
      const flip = upright ? (first && cmd == "M" ? [0] : []) : { h: [0], v: [], a: [5], m: [0], l: [0], c: [0, 2, 4], s: [0, 2], q: [0, 2], t: [0], z: [] }[cmd.toLowerCase()];
      const size = { h: 1, v: 1, a: 7, m: 2, l: 2, c: 6, s: 4, q: 4, t: 2, z: 1 }[cmd.toLowerCase()];
      for (let i = 0; i < v.length; i++) {
        const k = i % size;
        if (!upright && cmd.toLowerCase() == "a") {
          if (k == 2) v[i] = -v[i];
          if (k == 4) v[i] = 1 - v[i];
        }
        if (flip.includes(k) && (upright ? i == 0 : true)) v[i] = abs ? W - v[i] : -v[i];
      }
      out += cmd + v.map(n).join(" ").replace(/ -/g, "-");
      first = false;
    }
  }
  return `<path d="${out}"${paint(fill, stroke, width)}${more}/>`;
}

const rect = (x, y, w, h, rx, fill, more = "", stroke, width = 1.5) =>
  `<rect x="${n(XW(x, w))}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ""}${paint(fill, stroke, width)}${more}/>`;
const dot = (cx, cy, r, fill, more = "", stroke, width = 1.5) => `<circle cx="${n(X(cx))}" cy="${n(cy)}" r="${n(r)}"${paint(fill, stroke, width)}${more}/>`;
const op = o => ` fill-opacity="${n(o)}"`;
// A line of words, drawn as a bar.
const bar = (x, y, w, h = 7, fill = "m", o = 0.4) => rect(x, y, w, h, h / 2, fill, o == 1 ? "" : op(o));
// A surface: its shadow, its body and the light along its top edge.
const surface = (x, y, w, h, r, fill, edge) =>
  rect(x, y + 6, w, h, r, "sh") + rect(x, y, w, h, r, fill, "", edge && "e", 1) + rect(x + r, y, w - 2 * r, 1.5, 0, "#fff", op(0.07));
// A window's or a card's head, with the window's dots.
const head = (x, y, w, h, r, fill, dots = true) =>
  path(`M${x} ${y + h}V${y + r}a${r} ${r} 0 0 1 ${r}-${r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h}Z`, fill) + (dots ? [0, 1, 2].map(i => dot(x + 16 + i * 11, y + h / 2, 3, "e")).join("") : "");
// SShield's mark, w wide, at x y; it never turns.
const mark = (x, y, w, fill) => `<use href="#${S.p}m" x="${n(XW(x, w))}" y="${n(y)}" width="${n(w)}" height="${n(w)}"${paint(fill)}/>`;
const tracker = (cx, cy) => dot(cx, cy, 11, "r", "", "e") + path(`M${cx - 7} ${cy}q7-6.5 14 0q-7 6.5-14 0z`, "ey") + dot(cx, cy, 2.6, INK.ink);

// A part that moves: drawn where it ends (its own opacity, and a frame
// round it for where it ends up), so its last key is no transform.
function part(id, body) {
  const f = S.fin[id] ?? {};
  const g = `<g id="${S.p}${id}"${f.o != null ? ` opacity="${n(f.o)}"` : ""}>${body}</g>`;
  return f.wrap ? `<g transform="${f.wrap}">${g}</g>` : g;
}

// The keys of a part, from its track: [id, origin, keys], a key [ms, {o, x,
// y, s, sx, sy, r}, curve]; a key keeps what it does not name. In Arabic
// moves and turns go the other way. Each part is rebased on where it ends: a
// part that ends unseen comes back to no transform at the end, unseen; one
// that ends moved or scaled is framed there (part()).
function rebase(T, [id, origin, keys]) {
  let cur = { o: 1, x: 0, y: 0, sx: 1, sy: 1, r: 0 };
  let ks = keys.map(([t, p, e]) => {
    const q = { ...p };
    if (q.s != null) {
      q.sx = q.sy = q.s;
      delete q.s;
    }
    // + 0 keeps a turned 0 a plain 0.
    if (S.rtl) {
      if (q.x != null) q.x = -q.x + 0;
      if (q.r != null) q.r = -q.r + 0;
    }
    cur = { ...cur, ...q };
    return [t, { ...cur }, e];
  });
  const o = origin && [X(origin[0]), origin[1]];
  const end = ks.at(-1)[1];
  const fin = {};
  if (end.o == 0) {
    if (ks.at(-1)[0] < T) ks.push([T, { o: 0, x: 0, y: 0, sx: 1, sy: 1, r: 0 }]);
    else ks.at(-1)[1] = { o: 0, x: 0, y: 0, sx: 1, sy: 1, r: 0 };
  } else if (end.x || end.y || end.sx != 1 || end.sy != 1 || end.r) {
    if (end.r || end.sx != end.sy) throw new Error(`site: scene part ${id} must end unturned and evenly scaled`);
    const [fx, fy, fs] = [end.x, end.y, end.sx];
    fin.wrap = fs == 1 ? `translate(${n(fx)} ${n(fy)})` : `matrix(${n(fs)} 0 0 ${n(fs)} ${n((1 - fs) * o[0] + fx)} ${n((1 - fs) * o[1] + fy)})`;
    ks = ks.map(([t, v, e]) => [t, { ...v, x: (v.x - fx) / fs + 0, y: (v.y - fy) / fs + 0, sx: v.sx / fs, sy: v.sy / fs }, e]);
  }
  if (end.o != 1) fin.o = end.o;
  return { id, o, ks, fin };
}

// The CSS of one scene's parts, under the quiet media query in sceneCss().
function motion(T, parts) {
  let css = "";
  for (const { id, o, ks } of parts) {
    const has = k => ks.some(([, v]) => (k == "s" ? v.sx != 1 || v.sy != 1 : k == "t" ? v.x || v.y : v[k] != (k == "o" ? 1 : 0)));
    // A zero needs no unit, and an even scale one number.
    const unit = (v, u) => (n(v) == "0" ? "0" : n(v) + u);
    const style = v => {
      const t = [has("t") && `translate(${unit(v.x, "px")},${unit(v.y, "px")})`, has("r") && `rotate(${unit(v.r, "deg")})`, has("s") && `scale(${v.sx == v.sy ? n(v.sx) : `${n(v.sx)},${n(v.sy)}`})`].filter(Boolean);
      return [has("o") && `opacity:${n(v.o)}`, t.length && `transform:${t.join(" ")}`].filter(Boolean).join(";");
    };
    const at = t => `${n((t / T) * 100)}%`;
    let frames = ks[0][0] > 0 ? `0%{${style(ks[0][1])}}` : "";
    for (const [t, v, e] of ks) frames += `${at(t)}{${style(v)}${e ? `;animation-timing-function:${EASE[e]}` : ""}}`;
    css += `.js #${S.p}${id}{${o ? `transform-origin:${n(o[0])}px ${n(o[1])}px;` : ""}animation:${S.p}${id} ${T}ms linear both}@keyframes ${S.p}${id}{${frames}}`;
  }
  return css;
}

// A cubic-bezier as a function of time, to place keys along a curve.
function bezier(x1, y1, x2, y2) {
  const at = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => {
    let [lo, hi, t] = [0, 1, x];
    for (let i = 0; i < 30; i++) {
      if (at(t, x1, x2) < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(t, y1, y2);
  };
}
const standard = bezier(0.4, 0, 0.2, 1);

// Keys that carry a part along a quadratic curve from a through c to b
// between t0 and t1 on the standard curve, scaling from s0 to s1.
function along(t0, t1, a, c, b, s0, s1, steps = 12) {
  const keys = [];
  for (let i = 0; i <= steps; i++) {
    const p = standard(i / steps);
    const q = 1 - p;
    keys.push([Math.round(t0 + ((t1 - t0) * i) / steps), { x: q * q * a[0] + 2 * q * p * c[0] + p * p * b[0], y: q * q * a[1] + 2 * q * p * c[1] + p * p * b[1], s: s0 + (s1 - s0) * p }]);
  }
  return keys;
}

// When a part moving on the standard curve from t0 to t1 has gone u of its way.
function reach(t0, t1, u) {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (standard(m) < u) lo = m;
    else hi = m;
  }
  return Math.round(t0 + (t1 - t0) * lo);
}

// Arrive: fade in and rise from below, once.
const arrive = (t, rise = 10) => [
  [t, { o: 0, y: rise }, "out"],
  [t + 500, { o: 1, y: 0 }],
];

// 1. The lists change through the week and are signed: a list card gains and
// loses rules as a week passes under it (a gold dot on the days it changed),
// is pressed with SShield's seal, and a copy travels into Sadim, where it fits
// only the well cut to the card and its seal; the well answers once.
const lists = {
  p: "l",
  T: 7400,
  tracks() {
    const DAY = 27;
    const steps = [1000, 1320, 2080, 2400, 3080, 3400];
    const ph = [[0, { o: 0, x: 0 }], ...arrive(340).map(([t, v, e]) => [t, { ...v, x: 0 }, e])];
    steps.forEach((t, i) => ph.push([t, { x: i * DAY }, "std"], [t + 200, { x: (i + 1) * DAY + 2 }, "out"], [t + 300, { x: (i + 1) * DAY }]));
    const [from, over, to, go] = [[-6, 4], [134, -128], [310, 44], [5330, 6380]];
    return [
      ["b2", null, [...arrive(100), [4200, { o: 1, x: 0, y: 0 }, "std"], [4500, { o: 0, x: 28, y: 28 }]]],
      ["b1", null, [...arrive(180), [4200, { o: 1, x: 0, y: 0 }, "std"], [4500, { o: 0, x: 14, y: 14 }]]],
      ["card", [166, 168], [...arrive(260).map(([t, v, e]) => [t, { ...v, s: 1 }, e]), [4740, { s: 1 }, "std"], [4800, { s: 0.98 }, "out"], [5000, { s: 1 }]]],
      ["copy", [166, 168], [[5200, { o: 0, x: 0, y: 0, s: 1 }], [5210, { o: 1 }, "std"], [5330, { x: from[0], y: from[1], s: 1.015 }], ...along(go[0], go[1], from, over, [to[0], to[1] + 2.5], 1.015, 0.5).slice(1, -1), [go[1], { x: to[0], y: to[1] + 2.5, s: 0.5 }, "out"], [6540, { x: to[0], y: to[1], s: 0.5 }]]],
      ["rail", null, arrive(340)],
      ["ph", [85, 318], ph],
      ...[1, 2, 3, 4, 5, 6].map(d => [`d${d}`, null, [[steps[d - 1] + 200, { o: 0 }, "out"], [steps[d - 1] + 360, { o: 1 }]]]),
      ["re", null, [[1540, { o: 0, x: -14 }, "out"], [2020, { o: 1, x: 0 }]]],
      ["rb", null, [[2620, { o: 1, x: 0 }, "exit"], [3000, { o: 0, x: 16 }]]],
      ["rf", null, [[3620, { o: 0, x: -14 }, "out"], [4100, { o: 1, x: 0 }]]],
      ["seal", [226, 266], [[4500, { o: 0, s: 1.45, r: -10 }, "exit"], [4590, { o: 1, s: 1.3, r: -7 }, "exit"], [4760, { s: 0.92, r: 0 }, "out"], [4900, { s: 1.04 }, "std"], [5040, { s: 1 }]]],
      ...TRAIL.map(([, , u], i) => {
        const t = reach(go[0], go[1], u) + 60;
        return [`t${i}`, null, [[t, { o: 0 }, "out"], [t + 300, { o: 0.35 }]]];
      }),
      ["win", null, arrive(420)],
      ["key", null, [[6540, { o: 1 }, "out"], [6800, { o: 0 }]]],
      ["ring", [506, 261], [[6560, { o: 0, s: 0.6 }], [6600, { o: 0.9, s: 0.7 }, "out"], [7260, { o: 0, s: 1.9 }]]],
      ["tm", [562, 73], [[6620, { o: 0.3 }, "out"], [7000, { o: 1 }]]],
    ];
  },
  body() {
    const ROW = [122, 150, 178, 206, 234];
    const rowShape = (slot, w, gold) => dot(100, ROW[slot] + 4, 4.5, gold ? INK.gold : "m", gold ? "" : op(0.55)) + bar(112, ROW[slot], w, 8, gold ? INK.gold : "m", gold ? 0.6 : 0.4);
    const row = (id, slot, w, gold) => part(id, rowShape(slot, w, gold));
    const back = (id, x, y, fill) => part(id, surface(x, y, 176, 208, 12, fill) + head(x, y, 176, 40, 12, "c", false));
    // What the lists hold, at the card's head: ads, trackers, phishing.
    const glyphs =
      rect(96, 77, 18, 14, 3, "m", op(0.55)) +
      path("M98 89l4.5-5 3 3 2-2 4.5 4z", "b") +
      path("M123 84q9-8 18 0q-9 8-18 0z", "m", ' fill-opacity=".55"') +
      dot(132, 84, 2.6, "b") +
      path("M159 76v10a4.5 4.5 0 0 1-9 0v-3l3 2.5", "none", ' stroke-opacity=".7"', { stroke: "m" }) +
      bar(178, 81, 56, 6, "m", 0.3);
    const seal = dot(226, 266, 25, INK.gold) + dot(226, 266, 20.5, "none", "", INK.goldDeep) + mark(213, 253, 26, INK.ink);
    const sheet = surface(78, 64, 176, 208, 12, "r") + head(78, 64, 176, 40, 12, "b", false) + glyphs;
    const card = part("card", sheet + row("ra", 0, 104) + row("rb", 1, 86) + row("rc", 2, 112) + row("rd", 3, 74) + row("re", 4, 96, true) + row("rf", 1, 92, true) + part("seal", seal));
    // The copy Sadim downloads: the card as it stands once sealed.
    const copy = part("copy", sheet + rowShape(0, 104) + rowShape(1, 92, true) + rowShape(2, 112) + rowShape(3, 74) + rowShape(4, 96, true) + seal);
    const DAY = 27;
    const rail =
      part("rail", rect(85, 317, 162, 2, 1, INK.edge) + [0, 1, 2, 3, 4, 5, 6].map(d => dot(85 + d * DAY, 318, 4, INK.edge)).join("") + dot(85, 318, 4, INK.muted)) +
      [1, 2, 3, 4, 5, 6].map(d => part(`d${d}`, dot(85 + d * DAY, 318, 4, [2, 4, 6].includes(d) ? INK.gold : INK.muted))).join("");
    const playhead = part("ph", dot(85, 318, 8, "none", "", INK.gold, 2));
    const win = part(
      "win",
      surface(360, 58, 232, 220, 12, "f") +
        head(360, 58, 232, 30, 12, "c") +
        rect(414, 66, 118, 14, 7, "f") +
        part("tm", mark(552, 63, 20, INK.gold)) +
        bar(378, 104, 112, 9, "t", 0.7) +
        bar(378, 122, 186, 7) +
        bar(378, 136, 150, 7) +
        // The well Sadim keeps for the lists, cut to the card, with the
        // seal's place cut into its corner.
        rect(432, 160, 88, 104, 6, "g") +
        rect(438, 160, 76, 2, 1, "sh") +
        part("key", dot(506, 261, 12.5, "x", "", "e", 1.25) + mark(499, 254, 14, "e")),
    );
    const ring = part("ring", dot(506, 261, 15, "none", "", INK.gold, 2));
    const trail = TRAIL.map(([x, y], i) => part(`t${i}`, dot(x, y, 2.5, INK.muted))).join("");
    return rail + playhead + trail + win + back("b2", 50, 36, "k2") + back("b1", 64, 50, "k1") + card + copy + ring;
  },
};

// The way the copy goes, and the dots it leaves behind it.
const CURVE = [[166, 168], [300, 40], [476, 212]];
const TRAIL = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(u => {
  const q = 1 - u;
  return [q * q * CURVE[0][0] + 2 * q * u * CURVE[1][0] + u * u * CURVE[2][0], q * q * CURVE[0][1] + 2 * q * u * CURVE[1][1] + u * u * CURVE[2][1], u];
});

// 2. The warning before a phishing page on our lists opens. A link in a
// message is clicked; the request stops at SShield on the way, the address is
// found on the list, the page that was about to open is held back, and the
// warning stands in its place, with the way back under the pointer. All of it
// sits on one laptop's screen: the check runs on the device.
const warning = {
  p: "w",
  T: 6600,
  tracks() {
    const atLink = { x: -358, y: -70 };
    return [
      ["page", null, arrive(100)],
      ["gate", [300, 194], [...arrive(180).map(([t, v, e]) => [t, { ...v, s: 1 }, e]), [2480, { s: 1 }, "std"], [2560, { s: 0.96 }, "out"], [2760, { s: 1 }]]],
      ["win", null, arrive(260)],
      ["cur", [470, 266], [[820, { x: -340, y: 114, s: 1 }, "std"], [1500, { ...atLink }, "std"], [1560, { s: 0.9 }, "out"], [1680, { s: 1 }], [5500, { ...atLink }, "std"], [6350, { x: 0, y: 0 }]]],
      ["link", [112, 194], [[1500, { s: 1 }, "std"], [1580, { s: 0.95 }, "out"], [1740, { s: 1 }]]],
      ["tap", [112, 196], [[1500, { o: 0, s: 0.5 }], [1520, { o: 1, s: 0.6 }, "out"], [1900, { o: 0, s: 1.6 }]]],
      ["load", null, [[1640, { o: 0 }, "out"], [1840, { o: 1 }], [3900, { o: 1 }, "out"], [4200, { o: 0 }]]],
      ["req", [180, 194], [[1640, { o: 0, x: 0 }, "out"], [1780, { o: 1, x: 0 }, "std"], [2480, { x: 86, sx: 0.7, sy: 1.3 }, "out"], [2640, { sx: 1.08, sy: 0.94 }, "out"], [2760, { sx: 1, sy: 1 }]]],
      ["list", null, [[2700, { o: 0, y: 14 }, "out"], [3150, { o: 1, y: 0 }]]],
      ["scan", null, [[3150, { o: 0, y: 0 }, "out"], [3300, { o: 1, y: 0 }, "std"], [3750, { o: 1, y: 36 }, "out"], [3950, { o: 0, y: 36 }]]],
      ["hit", [300, 121.5], [[3750, { o: 0, s: 1.06 }, "out"], [3990, { o: 1, s: 1 }]]],
      ["reqr", null, [[3800, { o: 0 }, "out"], [4000, { o: 1 }]]],
      ["fake", [498, 190], [[1840, { o: 0, s: 1 }, "out"], [2600, { o: 0.5 }], [4000, { o: 0.5 }, "out"], [4500, { o: 0.16, s: 0.96 }]]],
      ["pb", null, [[4000, { o: 1 }, "out"], [4400, { o: 0.25 }]]],
      ["warn", null, [[4400, { o: 0, y: 26 }, "out"], [4950, { o: 1, y: -3 }, "std"], [5150, { o: 1, y: 0 }]]],
      ["wh", null, arrive(4600, 8)],
      ["wt", null, arrive(4680, 8)],
      ["wb", null, arrive(4760, 8)],
      ["hov", [469, 264], [[6300, { o: 0, s: 0.96 }, "out"], [6500, { o: 1, s: 1 }]]],
    ];
  },
  body() {
    // The message the link came in: who sent it, its words and the link.
    const page = part(
      "page",
      surface(36, 92, 168, 176, 12, "f") +
        dot(60, 118, 10, "b") +
        bar(78, 110, 64, 7, "t", 0.6) +
        bar(78, 122, 38, 6, "m", 0.3) +
        bar(52, 146, 132) +
        bar(52, 160, 112) +
        part("link", rect(52, 182, 120, 24, 12, "c") + dot(66, 194, 6, "none", "", "m") + path("M60 194h12M66 188c-3 3.5-3 8.5 0 12M66 188c3 3.5 3 8.5 0 12", "none", "", { stroke: "m", width: 1.25 }) + bar(80, 190.5, 78, 7, "t", 0.6)) +
        bar(52, 220, 128) +
        bar(52, 234, 100),
    );
    const pathA = [184, 197, 210, 223, 236, 249, 262].map(x => dot(x, 194, 2, "e")).join("");
    const pathB = part("pb", [340, 353, 366, 379].map(x => dot(x, 194, 2, "e")).join(""));
    const gate = part("gate", dot(300, 200, 30, "sh") + dot(300, 194, 30, "r", "", "e") + mark(284, 178, 32, INK.gold));
    const rows = [82, 100, 118, 136];
    const widths = [54, 46, 52, 40];
    const list = part(
      "list",
      surface(254, 64, 92, 96, 10, "r", true) +
        rows.map((y, i) => dot(268, y + 3.5, 3.5, "m", op(0.55)) + bar(278, y, widths[i], 7)).join("") +
        part("scan", rect(260, 74.5, 80, 22, 11, INK.gold, op(0.16))) +
        part("hit", rect(260, 110.5, 80, 22, 11, "dg", op(0.18)) + dot(268, 121.5, 3.5, "dg") + bar(278, 118, 52, 7, "dg", 0.85)),
    );
    const req = part("req", dot(180, 194, 5, "t") + part("reqr", dot(180, 194, 5, "dg")));
    const bank = path("M484 122l14-8 14 8z", "m") + [487, 496.5, 506].map(x => rect(x, 124, 3, 12, 0, "m")).join("") + rect(484, 137, 28, 3, 0, "m");
    const fake = part(
      "fake",
      bank +
        bar(456, 152, 84, 8, "t", 0.5) +
        rect(426, 170, 144, 24, 6, "d", "", "e") +
        bar(436, 179.5, 60, 5, "m", 0.35) +
        rect(426, 202, 144, 24, 6, "d", "", "e") +
        [440, 450, 460, 470].map(x => dot(x, 214, 2.5, "m")).join("") +
        rect(426, 238, 144, 26, 13, "m", op(0.42)) +
        bar(474, 248, 48, 6, INK.ink, 0.6),
    );
    const win = part("win", surface(392, 56, 212, 248, 12, "f") + head(392, 56, 212, 30, 12, "c") + rect(440, 64, 144, 14, 7, "f") + part("load", rect(392, 86, 95, 2, 0, "m")) + fake);
    // Sadim's warning page (site/public/shots/warn-*): its red, the heading,
    // the words, and Go back beside See details; the same in both schemes.
    const warn = part(
      "warn",
      surface(406, 98, 184, 192, 10, INK.warn) +
        part("wh", bar(422, 120, 128, 12, "#fff", 0.95)) +
        part("wt", bar(422, 146, 150, 7, "#fff", 0.72) + bar(422, 160, 140, 7, "#fff", 0.72) + bar(422, 174, 150, 7, "#fff", 0.72) + bar(422, 188, 90, 7, "#fff", 0.72)) +
        part("wb", rect(436, 252, 66, 24, 12, "#fff") + bar(450, 261, 38, 6, INK.warn, 0.9) + rect(508.75, 252.75, 72.5, 22.5, 11.25, "none", ' stroke-opacity=".85"', "#fff") + bar(522, 261, 46, 6, "#fff", 0.85)) +
        part("hov", rect(432, 248, 74, 32, 16, "none", ' stroke-opacity=".5"', "#fff", 2)),
    );
    const tap = part("tap", dot(112, 196, 10, "none", ' stroke-opacity=".7"', "t"));
    // The pointer, drawn where it rests, its tip on Go back; it never turns.
    const cursor = part("cur", path("M470 266v19l5-4.4 3.3 7.4 3.4-1.6-3.3-7.2h6.6z", "t", ' stroke-linejoin="round"', { stroke: "k", width: 1.5, upright: true }));
    // The laptop it all sits on; the scene is drawn whole on its screen.
    const device = rect(44, 14, 552, 319.25, 18, "x", "", "e") + rect(54, 24, 532, 299.25, 8, "g") + path("M6 334h628v3a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z", "c") + rect(290, 334, 60, 4, 2, "n");
    const scene = pathA + pathB + page + list + gate + req + win + warn + tap + cursor;
    return `${device}<svg x="54" y="24" width="532" height="299.25" viewBox="0 0 640 360">${scene}</svg>`;
  },
};

// 3. Standard against Strict. One crowded page becomes two; on both, the ad
// folds away and the trackers go; on Strict the pop-up and the cookie notice
// go too. Under each page its level: one gold step or two.
const L = [84, 44];
const R = [388, 44];
const levels = {
  p: "v",
  T: 4900,
  defs: () => `<pattern id="vh" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(${S.rtl ? -45 : 45})"><rect width="3" height="8" class="e"/></pattern>`,
  tracks() {
    const mid = 236;
    const split = (dx, out) => [[100, { o: 0, x: dx, y: 10 }, "out"], [600, { o: 1, x: dx, y: 0 }], [800, { x: dx }, "std"], [1500, { x: out }, "out"], [1640, { x: 0 }]];
    const gone = (id, x, y) => [
      [`${id}ad`, [x + 84, y + 54], [[2050, { sy: 1, o: 1 }, "exit"], [2380, { sy: 0, o: 0 }]]],
      [`${id}bl`, null, [[2050, { y: 0 }, "std"], [2450, { y: -42 }]]],
      [`${id}t1`, [x + 168, y + 70], [[2500, { s: 1, o: 1 }, "std"], [2580, { s: 1.15 }, "exit"], [2780, { s: 0, o: 0 }]]],
      [`${id}t2`, [x + 168, y + 150], [[2580, { s: 1, o: 1 }, "std"], [2660, { s: 1.15 }, "exit"], [2860, { s: 0, o: 0 }]]],
    ];
    return [
      ["a", null, split(mid - L[0], -3)],
      ["b", null, split(mid - R[0], 3)],
      ["alv", null, arrive(1500, 6)],
      ["blv", null, arrive(1580, 6)],
      ...gone("a", ...L),
      ...gone("b", ...R),
      ["bpop", [R[0] + 84, R[1] + 142], [[3150, { s: 1, o: 1 }, "std"], [3230, { s: 1.04 }, "exit"], [3450, { s: 0.86, o: 0 }]]],
      ["bck", null, [[3650, { y: 0, o: 1 }, "exit"], [4000, { y: 22, o: 0 }]]],
      ["ring", [472, 298], [[4150, { o: 0, s: 0.8 }], [4180, { o: 0.9, s: 0.85 }, "out"], [4800, { o: 0, s: 1.5 }]]],
    ];
  },
  body() {
    const page = (id, x, y, strict) => {
      const sub = (name, body) => part(`${id}${name}`, body);
      return part(
        id,
        surface(x, y, 168, 232, 12, "f") +
          head(x, y, 168, 26, 12, "c") +
          dot(x + 20, y + 40, 6, "e") +
          bar(x + 32, y + 37, 44, 6, "m", 0.4) +
          bar(x + 120, y + 37, 32, 6, "m", 0.3) +
          // The ad at the top, where it is seen fold away on both pages.
          sub("ad", rect(x + 14, y + 54, 140, 34, 6, "c") + rect(x + 14, y + 54, 140, 34, 6, "url(#vh)") + path(`M${x + 24} ${y + 67}h5l9-6v20l-9-6h-5z`, "m", ' fill-opacity=".75"') + bar(x + 46, y + 68, 58, 6, "m", 0.5) + rect(x + 124, y + 66, 22, 10, 5, "m", op(0.35))) +
          // What the page is for: its picture and its words.
          sub("bl", rect(x + 14, y + 96, 140, 52, 6, "d") + path(`M${x + 20} ${y + 142}L${x + 52} ${y + 118}L${x + 72} ${y + 132}L${x + 92} ${y + 114}L${x + 148} ${y + 142}Z`, "e") + dot(x + 128, y + 112, 7, "m", op(0.45)) + bar(x + 14, y + 158, 132) + bar(x + 14, y + 170, 116) + bar(x + 14, y + 182, 124)) +
          sub("ck", rect(x + 8, y + 196, 152, 28, 9, "c", "", "e", 1) + dot(x + 24, y + 210, 7, INK.goldDeep) + dot(x + 22, y + 208, 1.3, INK.ink) + dot(x + 26.5, y + 212, 1.3, INK.ink) + dot(x + 21.5, y + 213, 1, INK.ink) + bar(x + 38, y + 207, 58, 6, "t", 0.5) + rect(x + 114, y + 203, 38, 14, 7, "t", op(0.75))) +
          sub("pop", surface(x + 26, y + 100, 116, 84, 10, "r", true) + path(`M${x + 124} ${y + 110}l6 6m0-6l-6 6`, "none", "", { stroke: "m" }) + bar(x + 40, y + 114, 60, 8, "t", 0.7) + bar(x + 40, y + 130, 86) + bar(x + 40, y + 142, 70) + rect(x + 40, y + 158, 88, 18, 9, "t", op(0.8))) +
          sub("t1", tracker(x + 168, y + 70)) +
          sub("t2", tracker(x + 168, y + 150)) +
          part(`${id}lv`, rect(x + 54, y + 250, 28, 8, 4, INK.gold) + rect(x + 86, y + 250, 28, 8, 4, strict ? INK.gold : INK.edge)),
      );
    };
    return page("a", ...L, false) + page("b", ...R, true) + part("ring", rect(432, 288, 80, 20, 10, "none", "", INK.gold, 2));
  },
};

export const SCENES = { lists, warning, levels };

/** The scenes that move past five seconds, which have a pause button (docs/MOTION.md). */
export const LONG = ["lists", "warning"];

// A scene drawn for a language: its markup and its parts' keys.
function draw(name, lang) {
  const s = SCENES[name];
  S = { p: s.p, rtl: lang == "ar", fin: {} };
  const parts = s.tracks().map(track => rebase(s.T, track));
  for (const p of parts) S.fin[p.id] = p.fin;
  const body = s.body();
  // SShield's mark, once, for the scenes that draw it.
  const symbol = body.includes(`href="#${s.p}m"`) ? `<symbol id="${s.p}m" viewBox="0 0 430 425"><path fill-rule="evenodd" d="${MARK}"/></symbol>` : "";
  const defs = symbol + (s.defs?.() ?? "");
  const svg = `${defs ? `<defs>${defs}</defs>` : ""}${body}`;
  return { svg, css: motion(s.T, parts), parts };
}

/** A scene's keys in a language, for the tests: each part's id, origin, keys and frame. */
export const sceneParts = (name, lang) => draw(name, lang).parts;

/**
 * A scene as inline SVG, its title the words a reader is read, and for a
 * long one the button that pauses, plays and plays again (page.js), hidden
 * without script or with less motion. labels: { title, pause, play, again }.
 */
export function scene(name, lang, labels, cls = "") {
  const { svg } = draw(name, lang);
  const esc = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  const button = LONG.includes(name)
    ? `<button class="sn-btn" type="button" data-pause="${esc(labels.pause)}" data-play="${esc(labels.play)}" data-again="${esc(labels.again)}">${esc(labels.pause)}</button>`
    : "";
  return `<div class="sn sn-${name}${cls ? ` ${cls}` : ""}"><svg viewBox="0 0 640 360" width="640" height="360" role="img" focusable="false"><title>${esc(labels.title)}</title>${svg}</svg>${button}</div>`;
}

/**
 * A home page's scene styles (scenes-<lang>.css): the roles in the light
 * set, the dark set under the dark scheme, and every part's keys, which run
 * only under .js for a reader who has not asked for less motion. A scene
 * waits until page.js marks it is-on (in view, its turn, not paused).
 */
export function sceneCss(lang) {
  const set = p =>
    Object.entries(p)
      .map(([role, v]) => {
        const [colour, alpha] = Array.isArray(v) ? v : [v];
        return role[0] == "z" ? `.sn .${role}{stroke:${colour}}` : `.sn .${role}{fill:${colour}${alpha != null ? `;fill-opacity:${alpha}` : ""}}`;
      })
      .join("");
  const keys = Object.keys(SCENES).map(name => draw(name, lang).css).join("");
  return `${set(PALETTE.light)}@media (prefers-color-scheme:dark){${set(PALETTE.dark)}}@media (prefers-reduced-motion:no-preference){.js .sn:not(.is-on) *{animation-play-state:paused!important}${keys}}\n`;
}
