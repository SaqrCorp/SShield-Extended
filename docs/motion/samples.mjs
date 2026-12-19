/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The three samples of the motion study (docs/research/2026-12-19-motion-study.md),
// drawn to the shared rules in docs/MOTION.md. Each is one SVG: filled shapes
// in the product's ink tokens, SShield's mark from brand/sshield-icon.svg, and
// CSS keyframes on one clock that move only transform and opacity. A sample
// plays once and rests on its last frame, which tells the whole story; that
// frame is also every part's own style, so with less motion, or with no CSS
// animation at all, the drawing is whole and still. No words and no digits, so
// one drawing serves both languages; in Arabic the scene turns and the mark
// does not.
//
//   node docs/motion/samples.mjs   writes docs/motion/{lists,warning,levels}.svg
//   node docs/motion/render.mjs    renders each to an MP4 and a still

import { readFileSync, writeFileSync } from "node:fs";

const here = new URL("./", import.meta.url);

// The ink tokens (site/public/styles.css: :root and .ink) and the steps
// between them this file adds: deep (a well or a field), band (a head on a
// raised card) and the shadow.
const C = {
  ink: "#14171d",
  deep: "#1b1f26",
  fill: "#232831",
  raised: "#2c323c",
  band: "#353c47",
  edge: "#3a414c",
  muted: "#aab1bc",
  text: "#f3f3ef",
  gold: "#daa842",
  goldDeep: "#8a6420",
  danger: "#f97066",
  warn: "#a4000f",
  shadow: "#050608",
};

// The curves: --ease-out to arrive and settle, --ease-standard to move on
// screen, and exit, the one this study adds, for a part leaving for good.
const EASE = {
  out: "cubic-bezier(.215,.61,.355,1)",
  std: "cubic-bezier(.4,0,.2,1)",
  exit: "cubic-bezier(.4,0,1,1)",
};

// The mark's outline, written without its repeated L commands.
const MARK = readFileSync(new URL("../../brand/sshield-icon.svg", here), "utf8")
  .match(/ d="([^"]+)"/)[1]
  .replace(/ L /g, " ")
  .replace(/,/g, " ")
  .replace(/M /g, "M")
  .replace(/ Z/g, "Z");

const n = v => String(+v.toFixed(2));

// A cubic-bezier as a function of time, to place keys along a curve.
function bezier(x1, y1, x2, y2) {
  const at = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => {
    let lo = 0;
    let hi = 1;
    let t = x;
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
// (offsets from where it is drawn) between t0 and t1 on the standard curve,
// scaling from s0 to s1 on the way.
function along(t0, t1, a, c, b, s0, s1, steps = 12) {
  const keys = [];
  for (let i = 0; i <= steps; i++) {
    const p = standard(i / steps);
    const q = 1 - p;
    keys.push([
      Math.round(t0 + ((t1 - t0) * i) / steps),
      { x: q * q * a[0] + 2 * q * p * c[0] + p * p * b[0], y: q * q * a[1] + 2 * q * p * c[1] + p * p * b[1], s: s0 + (s1 - s0) * p },
    ]);
  }
  return keys;
}

// When a part moving on the standard curve from t0 to t1 has gone a share u
// of its way.
const reach = (t0, t1, u) => {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (standard(m) < u) lo = m;
    else hi = m;
  }
  return Math.round(t0 + (t1 - t0) * lo);
};

// The CSS for a sample's parts. A track is [id, origin, keys]; a key is
// [ms, {o, x, y, s, sx, sy, r}, curve to the next key]. A key keeps what it
// does not name from the key before; the last key is the part's own style.
function motion(P, T, tracks) {
  let rest = "";
  let play = "";
  for (const [id, origin, keys] of tracks) {
    let cur = { o: 1, x: 0, y: 0, sx: 1, sy: 1, r: 0 };
    const ks = keys.map(([t, p, e]) => {
      const q = { ...p };
      if (q.s != null) {
        q.sx = q.sy = q.s;
        delete q.s;
      }
      cur = { ...cur, ...q };
      return [t, { ...cur }, e];
    });
    const has = name => ks.some(([, v]) => (name == "s" ? v.sx != 1 || v.sy != 1 : name == "t" ? v.x || v.y : v[name] != (name == "o" ? 1 : 0)));
    const style = v => {
      const parts = [has("t") && `translate(${n(v.x)}px,${n(v.y)}px)`, has("r") && `rotate(${n(v.r)}deg)`, has("s") && `scale(${n(v.sx)},${n(v.sy)})`].filter(Boolean);
      return [has("o") && `opacity:${n(v.o)}`, parts.length && `transform:${parts.join(" ")}`].filter(Boolean).join(";");
    };
    const at = t => `${+((t / T) * 100).toFixed(3)}%`;
    rest += `#${P}${id}{${origin ? `transform-origin:${origin[0]}px ${origin[1]}px;` : ""}${style(ks.at(-1)[1])}}`;
    let frames = ks[0][0] > 0 ? `0%{${style(ks[0][1])}}` : "";
    for (const [t, v, e] of ks) frames += `${at(t)}{${style(v)}${e ? `;animation-timing-function:${EASE[e]}` : ""}}`;
    play += `#${P}${id}{animation:${P}${id} ${T}ms linear both}@keyframes ${P}${id}{${frames}}`;
  }
  return `${rest}@media (prefers-reduced-motion:no-preference){${play}}`;
}

// Shapes.
const rect = (x, y, w, h, rx, fill, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ""} fill="${fill}"${more}/>`;
const dot = (cx, cy, r, fill, more = "") => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${more}/>`;
const group = (id, body) => `<g${id ? ` id="${id}"` : ""}>${body}</g>`;
const op = o => ` fill-opacity="${o}"`;
const line = (color, width = 1.75) => ` stroke="${color}" stroke-width="${width}"`;
// A line of words, drawn as a bar.
const bar = (x, y, w, h = 7, fill = C.muted, o = 0.4) => rect(x, y, w, h, h / 2, fill, op(o));
// A surface: its shadow, its body and the light along its top edge.
const surface = (x, y, w, h, r, fill) => rect(x, y + 6, w, h, r, C.shadow, op(0.5)) + rect(x, y, w, h, r, fill) + rect(x + r, y, w - 2 * r, 1.5, 0, "#fff", op(0.07));
// A window's or a card's head: the band across its top, with the window's dots.
const head = (x, y, w, h, r, fill, dots = true) =>
  `<path d="M${x} ${y + h}V${y + r}a${r} ${r} 0 0 1 ${r}-${r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h}Z" fill="${fill}"/>` +
  (dots ? [0, 1, 2].map(i => dot(x + 16 + i * 11, y + h / 2, 3, C.edge)).join("") : "");
// SShield's mark, w wide, at x y.
const mark = (P, x, y, w, fill, more = "") => `<use href="#${P}m" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(w)}" fill="${fill}"${more}/>`;
// A tracker: an eye in its round, at cx cy.
const tracker = (cx, cy) =>
  dot(cx, cy, 11, C.raised, line(C.edge, 1.5)) + `<path d="M${cx - 7} ${cy}q7-6.5 14 0q-7 6.5-14 0z" fill="${C.muted}" fill-opacity=".8"/>` + dot(cx, cy, 2.6, C.ink);

function svg(P, T, title, defs, body, tracks) {
  return (
    "<!-- This Source Code Form is subject to the terms of the Mozilla Public\n" +
    "   - License, v. 2.0. If a copy of the MPL was not distributed with this\n" +
    "   - file, You can obtain one at http://mozilla.org/MPL/2.0/. -->\n" +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360" role="img" aria-label="${title}">` +
    `<title>${title}</title><defs><symbol id="${P}m" viewBox="0 0 430 425"><path fill-rule="evenodd" d="${MARK}"/></symbol>${defs}</defs>` +
    `<style>${motion(P, T, tracks)}</style>${body}</svg>\n`
  );
}

// Arrive: fade in and rise from below, once.
const arrive = (t, rise = 10) => [
  [t, { o: 0, y: rise }, "out"],
  [t + 500, { o: 1, y: 0 }],
];

// 1. The lists change through the week and are signed. A list card gains and
// loses rules as a week passes under it (a gold dot on the days it changed),
// is pressed with SShield's seal, and a copy travels into Sadim, where it fits
// only the well cut to the card and its seal; the well answers once.
function lists() {
  const P = "l";
  const T = 9000;
  const ROW = [122, 150, 178, 206, 234];
  const rowShape = (slot, w, gold) =>
    dot(100, ROW[slot] + 4, 4.5, gold ? C.gold : C.muted, gold ? "" : op(0.55)) + bar(112, ROW[slot], w, 8, gold ? C.gold : C.muted, gold ? 0.6 : 0.4);
  const row = (id, slot, w, gold) => group(`${P}${id}`, rowShape(slot, w, gold));
  const back = (id, x, y, fill) => group(`${P}${id}`, surface(x, y, 176, 208, 12, fill) + head(x, y, 176, 40, 12, C.raised, false));
  // What the lists hold, at the card's head: ads, trackers, phishing.
  const glyphs =
    rect(96, 77, 18, 14, 3, C.muted, op(0.55)) +
    `<path d="M98 89l4.5-5 3 3 2-2 4.5 4z" fill="${C.band}"/>` +
    `<path d="M123 84q9-8 18 0q-9 8-18 0z" fill="${C.muted}" fill-opacity=".55"/>` +
    dot(132, 84, 2.6, C.band) +
    `<path d="M159 76v10a4.5 4.5 0 0 1-9 0v-3l3 2.5" fill="none"${line(C.muted)} stroke-opacity=".7"/>` +
    bar(178, 81, 56, 6, C.muted, 0.3);
  const seal =
    dot(226, 266, 25, C.gold) + dot(226, 266, 20.5, "none", line(C.goldDeep, 1.5)) + mark(P, 213, 253, 26, C.ink);
  const sheet = surface(78, 64, 176, 208, 12, C.raised) + head(78, 64, 176, 40, 12, C.band, false) + glyphs;
  const card = group(
    `${P}card`,
    sheet +
      row("ra", 0, 104) +
      row("rb", 1, 86) +
      row("rc", 2, 112) +
      row("rd", 3, 74) +
      row("re", 4, 96, true) +
      row("rf", 1, 92, true) +
      group(`${P}seal`, seal),
  );
  // The copy Sadim downloads: the card as it stands once sealed.
  const copy = group(`${P}copy`, sheet + rowShape(0, 104) + rowShape(1, 92, true) + rowShape(2, 112) + rowShape(3, 74) + rowShape(4, 96, true) + seal);
  const DAY = 27;
  const days = [0, 1, 2, 3, 4, 5, 6];
  const changed = [2, 4, 6];
  const rail =
    group(
      `${P}rail`,
      rect(85, 317, 162, 2, 1, C.edge) + days.map(d => dot(85 + d * DAY, 318, 4, C.edge)).join("") + dot(85, 318, 4, C.muted),
    ) + days.slice(1).map(d => group(`${P}d${d}`, dot(85 + d * DAY, 318, 4, changed.includes(d) ? C.gold : C.muted))).join("");
  const playhead = group(`${P}ph`, dot(85, 318, 8, "none", line(C.gold, 2)));
  const win = group(
    `${P}win`,
    surface(360, 58, 232, 220, 12, C.fill) +
      head(360, 58, 232, 30, 12, C.raised) +
      rect(414, 66, 118, 14, 7, C.fill) +
      group(`${P}tm`, mark(P, 552, 63, 20, C.gold)) +
      bar(378, 104, 112, 9, C.text, 0.7) +
      bar(378, 122, 186, 7) +
      bar(378, 136, 150, 7) +
      // The well Sadim keeps for the lists, cut to the card, with the seal's
      // place cut into its corner.
      rect(432, 160, 88, 104, 6, C.ink) +
      rect(438, 160, 76, 2, 1, C.shadow, op(0.9)) +
      group(`${P}key`, dot(506, 261, 12.5, "#0b0d10", line(C.edge, 1.25)) + mark(P, 499, 254, 14, C.edge)),
  );
  const ring = group(`${P}ring`, dot(506, 261, 15, "none", line(C.gold, 2)));

  // The card's way into the slot: from where it is drawn, over the gap, to
  // the slot's middle, at half its size.
  const from = [-6, 4];
  const over = [134, -128];
  const to = [310, 44];
  const go = [5330, 6380];
  const curve = [
    [166, 168],
    [300, 40],
    [476, 212],
  ];
  const trail = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(u => {
    const q = 1 - u;
    return [q * q * curve[0][0] + 2 * q * u * curve[1][0] + u * u * curve[2][0], q * q * curve[0][1] + 2 * q * u * curve[1][1] + u * u * curve[2][1], u];
  });
  const trailDots = trail.map(([x, y], i) => group(`${P}t${i}`, dot(x, y, 2.5, C.muted))).join("");

  // The week: the playhead steps a day at a time and settles; on the days
  // marked, the list changes.
  const steps = [1000, 1320, 2080, 2400, 3080, 3400];
  const ph = [[0, { o: 0, x: 0 }], ...arrive(340).map(([t, v, e]) => [t, { ...v, x: 0 }, e])];
  steps.forEach((t, i) => ph.push([t, { x: i * DAY }, "std"], [t + 200, { x: (i + 1) * DAY + 2 }, "out"], [t + 300, { x: (i + 1) * DAY }]));
  const passed = days.slice(1).map(d => [`d${d}`, null, [[steps[d - 1] + 200, { o: 0 }, "out"], [steps[d - 1] + 360, { o: 1 }]]]);

  const tracks = [
    ["b2", null, [...arrive(100), [4200, { o: 1, x: 0, y: 0 }, "std"], [4500, { o: 0, x: 28, y: 28 }]]],
    ["b1", null, [...arrive(180), [4200, { o: 1, x: 0, y: 0 }, "std"], [4500, { o: 0, x: 14, y: 14 }]]],
    ["card", [166, 168], [...arrive(260).map(([t, v, e]) => [t, { ...v, s: 1 }, e]), [4740, { s: 1 }, "std"], [4800, { s: 0.98 }, "out"], [5000, { s: 1 }]]],
    [
      "copy",
      [166, 168],
      [
        [5200, { o: 0, x: 0, y: 0, s: 1 }],
        [5210, { o: 1 }, "std"],
        [5330, { x: from[0], y: from[1], s: 1.015 }],
        ...along(go[0], go[1], from, over, [to[0], to[1] + 2.5], 1.015, 0.5).slice(1, -1),
        [go[1], { x: to[0], y: to[1] + 2.5, s: 0.5 }, "out"],
        [6540, { x: to[0], y: to[1], s: 0.5 }],
      ],
    ],
    ["rail", null, arrive(340)],
    ["ph", [85, 318], ph],
    ...passed,
    ["re", null, [[1540, { o: 0, x: -14 }, "out"], [2020, { o: 1, x: 0 }]]],
    ["rb", null, [[2620, { o: 1, x: 0 }, "exit"], [3000, { o: 0, x: 16 }]]],
    ["rf", null, [[3620, { o: 0, x: -14 }, "out"], [4100, { o: 1, x: 0 }]]],
    [
      "seal",
      [226, 266],
      [
        [4500, { o: 0, s: 1.45, r: -10 }, "exit"],
        [4590, { o: 1, s: 1.3, r: -7 }, "exit"],
        [4760, { s: 0.92, r: 0 }, "out"],
        [4900, { s: 1.04 }, "std"],
        [5040, { s: 1 }],
      ],
    ],
    ...trail.map(([, , u], i) => {
      const t = reach(go[0], go[1], u) + 60;
      return [`t${i}`, null, [[t, { o: 0 }, "out"], [t + 300, { o: 0.35 }]]];
    }),
    ["win", null, arrive(420)],
    ["key", null, [[6540, { o: 1 }, "out"], [6800, { o: 0 }]]],
    [
      "ring",
      [506, 261],
      [
        [6560, { o: 0, s: 0.6 }],
        [6600, { o: 0.9, s: 0.7 }, "out"],
        [7260, { o: 0, s: 1.9 }],
      ],
    ],
    ["tm", [562, 73], [[6620, { o: 0.3 }, "out"], [7000, { o: 1 }]]],
  ];
  const body = rail + playhead + trailDots + win + back("b2", 50, 36, "#1c2027") + back("b1", 64, 50, C.fill) + card + copy + ring;
  return svg(P, T, "A list card gains and loses rules through a week and is sealed with the SShield mark; a copy goes into the browser, where it fits only the place cut to the card and its seal", "", body, tracks);
}

// 2. The warning before a phishing page opens. A link in a message is
// clicked; the request stops at SShield on the way, the address is found on
// the list, the page that was about to open is held back, and the warning
// stands in its place, with the way back under the pointer. All of it sits on
// one laptop's screen, because the check runs on the device: nothing in the
// picture leaves it.
function warning() {
  const P = "w";
  const T = 8500;
  // The message the link came in: who sent it, its words and the link.
  const page = group(
    `${P}page`,
    surface(36, 92, 168, 176, 12, C.fill) +
      dot(60, 118, 10, C.band) +
      bar(78, 110, 64, 7, C.text, 0.6) +
      bar(78, 122, 38, 6, C.muted, 0.3) +
      bar(52, 146, 132) +
      bar(52, 160, 112) +
      group(
        `${P}link`,
        rect(52, 182, 120, 24, 12, C.raised) +
          dot(66, 194, 6, "none", line(C.muted, 1.5)) +
          `<path d="M60 194h12M66 188c-3 3.5-3 8.5 0 12M66 188c3 3.5 3 8.5 0 12" fill="none"${line(C.muted, 1.25)}/>` +
          bar(80, 190.5, 78, 7, C.text, 0.6),
      ) +
      bar(52, 220, 128) +
      bar(52, 234, 100),
  );
  const pathA = [184, 197, 210, 223, 236, 249, 262].map(x => dot(x, 194, 2, C.edge)).join("");
  const pathB = group(`${P}pb`, [340, 353, 366, 379].map(x => dot(x, 194, 2, C.edge)).join(""));
  const gate = group(`${P}gate`, dot(300, 200, 30, C.shadow, op(0.5)) + dot(300, 194, 30, C.raised, line(C.edge, 1.5)) + mark(P, 284, 178, 32, C.gold));
  const rows = [82, 100, 118, 136];
  const widths = [54, 46, 52, 40];
  const list = group(
    `${P}list`,
    surface(254, 64, 92, 96, 10, C.raised) +
      rows.map((y, i) => dot(268, y + 3.5, 3.5, C.muted, op(0.55)) + bar(278, y, widths[i], 7)).join("") +
      group(`${P}scan`, rect(260, 74.5, 80, 22, 11, C.gold, op(0.16))) +
      group(`${P}hit`, rect(260, 110.5, 80, 22, 11, C.danger, op(0.18)) + dot(268, 121.5, 3.5, C.danger) + bar(278, 118, 52, 7, C.danger, 0.85)),
  );
  const req = group(`${P}req`, dot(180, 194, 5, C.text) + group(`${P}reqr`, dot(180, 194, 5, C.danger)));
  const bank =
    `<path d="M484 122l14-8 14 8z" fill="${C.muted}"/>` + [487, 496.5, 506].map(x => rect(x, 124, 3, 12, 0, C.muted)).join("") + rect(484, 137, 28, 3, 0, C.muted);
  const fake = group(
    `${P}fake`,
    bank +
      bar(456, 152, 84, 8, C.text, 0.5) +
      rect(426, 170, 144, 24, 6, C.deep, line(C.edge, 1.5)) +
      bar(436, 179.5, 60, 5, C.muted, 0.35) +
      rect(426, 202, 144, 24, 6, C.deep, line(C.edge, 1.5)) +
      [440, 450, 460, 470].map(x => dot(x, 214, 2.5, C.muted)).join("") +
      rect(426, 238, 144, 26, 13, C.muted, op(0.42)) +
      bar(474, 248, 48, 6, C.ink, 0.6),
  );
  const win = group(
    `${P}win`,
    surface(392, 56, 212, 248, 12, C.fill) + head(392, 56, 212, 30, 12, C.raised) + rect(440, 64, 144, 14, 7, C.fill) + group(`${P}load`, rect(392, 86, 95, 2, 0, C.muted)) + fake,
  );
  // Sadim's warning page (site/public/shots/warn-*): its red, the heading,
  // the words, and Go back beside See details at the end.
  const warn = group(
    `${P}warn`,
    surface(406, 98, 184, 192, 10, C.warn) +
      group(`${P}wh`, bar(422, 120, 128, 12, "#fff", 0.95)) +
      group(`${P}wt`, bar(422, 146, 150, 7, "#fff", 0.72) + bar(422, 160, 140, 7, "#fff", 0.72) + bar(422, 174, 150, 7, "#fff", 0.72) + bar(422, 188, 90, 7, "#fff", 0.72)) +
      group(
        `${P}wb`,
        rect(436, 252, 66, 24, 12, "#fff") +
          bar(450, 261, 38, 6, C.warn, 0.9) +
          rect(508.75, 252.75, 72.5, 22.5, 11.25, "none", `${line("#fff", 1.5)} stroke-opacity=".85"`) +
          bar(522, 261, 46, 6, "#fff", 0.85),
      ) +
      group(`${P}hov`, rect(432, 248, 74, 32, 16, "none", `${line("#fff", 2)} stroke-opacity=".5"`)),
  );
  const tap = group(`${P}tap`, dot(112, 196, 10, "none", `${line(C.text, 1.5)} stroke-opacity=".7"`));
  // The pointer, drawn where it rests: its tip on Go back.
  const cursor = group(`${P}cur`, `<path d="M470 266v19l5-4.4 3.3 7.4 3.4-1.6-3.3-7.2h6.6z" fill="${C.text}"${line(C.ink, 1.5)} stroke-linejoin="round"/>`);
  const atLink = { x: -358, y: -70 };
  const tracks = [
    ["page", null, arrive(100)],
    ["gate", [300, 194], [...arrive(180).map(([t, v, e]) => [t, { ...v, s: 1 }, e]), [2480, { s: 1 }, "std"], [2560, { s: 0.96 }, "out"], [2760, { s: 1 }]]],
    ["win", null, arrive(260)],
    ["cur", [470, 266], [[820, { x: -340, y: 114, s: 1 }, "std"], [1500, { ...atLink }, "std"], [1560, { s: 0.9 }, "out"], [1680, { s: 1 }], [5500, { ...atLink }, "std"], [6350, { x: 0, y: 0 }]]],
    ["link", [112, 194], [[1500, { s: 1 }, "std"], [1580, { s: 0.95 }, "out"], [1740, { s: 1 }]]],
    ["tap", [112, 196], [[1500, { o: 0, s: 0.5 }], [1520, { o: 1, s: 0.6 }, "out"], [1900, { o: 0, s: 1.6 }]]],
    ["load", null, [[1640, { o: 0 }, "out"], [1840, { o: 1 }], [3900, { o: 1 }, "out"], [4200, { o: 0 }]]],
    [
      "req",
      [180, 194],
      [
        [1640, { o: 0, x: 0 }, "out"],
        [1780, { o: 1, x: 0 }, "std"],
        [2480, { x: 86, sx: 0.7, sy: 1.3 }, "out"],
        [2640, { sx: 1.08, sy: 0.94 }, "out"],
        [2760, { sx: 1, sy: 1 }],
      ],
    ],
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
  // The laptop it all sits on: its frame, its screen and its base. The scene
  // is drawn at full size in its own viewport on the screen.
  const device =
    rect(44, 14, 552, 319.25, 18, "#0b0d10", line(C.edge, 1.5)) +
    rect(54, 24, 532, 299.25, 8, C.ink) +
    `<path d="M6 334h628v3a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="${C.raised}"/>` +
    rect(290, 334, 60, 4, 2, C.deep);
  const scene = pathA + pathB + page + list + gate + req + win + warn + tap + cursor;
  const body = `${device}<svg x="54" y="24" width="532" height="299.25" viewBox="0 0 640 360">${scene}</svg>`;
  return svg(P, T, "On a laptop, a link in a message stops at the SShield mark, its address is found on the list, and the warning stands where the phishing page would have opened", "", body, tracks);
}

// 3. Standard against Strict. One crowded page becomes two; on both, the ad
// folds away and the trackers go; on Strict, the pop-up and the cookie notice
// go too. Under each page, its level: one gold step or two.
function levels() {
  const P = "v";
  const T = 7000;
  const page = (id, x, y, strict) => {
    const sub = (name, body) => group(`${P}${id}${name}`, body);
    return group(
      `${P}${id}`,
      surface(x, y, 168, 232, 12, C.fill) +
        head(x, y, 168, 26, 12, C.raised) +
        dot(x + 20, y + 40, 6, C.edge) +
        bar(x + 32, y + 37, 44, 6, C.muted, 0.4) +
        bar(x + 120, y + 37, 32, 6, C.muted, 0.3) +
        // The ad at the top, where it is seen fold away on both pages.
        sub(
          "ad",
          rect(x + 14, y + 54, 140, 34, 6, C.raised) +
            rect(x + 14, y + 54, 140, 34, 6, `url(#${P}h)`) +
            `<path d="M${x + 24} ${y + 67}h5l9-6v20l-9-6h-5z" fill="${C.muted}" fill-opacity=".75"/>` +
            bar(x + 46, y + 68, 58, 6, C.muted, 0.5) +
            rect(x + 124, y + 66, 22, 10, 5, C.muted, op(0.35)),
        ) +
        // What the page is for: its picture and its words.
        sub(
          "bl",
          rect(x + 14, y + 96, 140, 52, 6, C.deep) +
            `<path d="M${x + 20} ${y + 142}L${x + 52} ${y + 118}L${x + 72} ${y + 132}L${x + 92} ${y + 114}L${x + 148} ${y + 142}Z" fill="${C.edge}"/>` +
            dot(x + 128, y + 112, 7, C.muted, op(0.45)) +
            bar(x + 14, y + 158, 132) +
            bar(x + 14, y + 170, 116) +
            bar(x + 14, y + 182, 124),
        ) +
        sub(
          "ck",
          rect(x + 8, y + 196, 152, 28, 9, C.raised, line(C.edge, 1)) +
            dot(x + 24, y + 210, 7, C.goldDeep) +
            dot(x + 22, y + 208, 1.3, C.ink) +
            dot(x + 26.5, y + 212, 1.3, C.ink) +
            dot(x + 21.5, y + 213, 1, C.ink) +
            bar(x + 38, y + 207, 58, 6, C.text, 0.5) +
            rect(x + 114, y + 203, 38, 14, 7, C.text, op(0.75)),
        ) +
        sub(
          "pop",
          surface(x + 26, y + 100, 116, 84, 10, C.raised) +
            `<path d="M${x + 124} ${y + 110}l6 6m0-6l-6 6" fill="none"${line(C.muted)}/>` +
            bar(x + 40, y + 114, 60, 8, C.text, 0.7) +
            bar(x + 40, y + 130, 86) +
            bar(x + 40, y + 142, 70) +
            rect(x + 40, y + 158, 88, 18, 9, C.text, op(0.8)),
        ) +
        sub("t1", tracker(x + 168, y + 70)) +
        sub("t2", tracker(x + 168, y + 150)) +
        group(`${P}${id}lv`, rect(x + 54, y + 250, 28, 8, 4, C.gold) + rect(x + 86, y + 250, 28, 8, 4, strict ? C.gold : C.edge)),
    );
  };
  const L = [84, 44];
  const R = [388, 44];
  const hatch = `<pattern id="${P}h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="8" fill="${C.edge}"/></pattern>`;
  const ring = group(`${P}ring`, rect(432, 288, 80, 20, 10, "none", line(C.gold, 2)));
  // Both pages start where one page stands, in the middle, and part.
  const mid = 236;
  const split = (dx, out) => [
    [100, { o: 0, x: dx, y: 10 }, "out"],
    [600, { o: 1, x: dx, y: 0 }],
    [800, { x: dx }, "std"],
    [1500, { x: out }, "out"],
    [1640, { x: 0 }],
  ];
  const gone = (id, x, y) => [
    [`${id}ad`, [x + 84, y + 54], [[2050, { sy: 1, o: 1 }, "exit"], [2380, { sy: 0, o: 0 }]]],
    [`${id}bl`, null, [[2050, { y: 0 }, "std"], [2450, { y: -42 }]]],
    [`${id}t1`, [x + 168, y + 70], [[2500, { s: 1, o: 1 }, "std"], [2580, { s: 1.15 }, "exit"], [2780, { s: 0, o: 0 }]]],
    [`${id}t2`, [x + 168, y + 150], [[2580, { s: 1, o: 1 }, "std"], [2660, { s: 1.15 }, "exit"], [2860, { s: 0, o: 0 }]]],
  ];
  const tracks = [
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
  const body = page("a", ...L, false) + page("b", ...R, true) + ring;
  return svg(P, T, "One crowded page becomes two: on Standard the ad and the trackers go, on Strict the pop-up and the cookie notice go too", hatch, body, tracks);
}

for (const [name, make] of Object.entries({ lists, warning, levels })) {
  writeFileSync(new URL(`${name}.svg`, here), make());
  console.log(`docs/motion: wrote ${name}.svg`);
}
