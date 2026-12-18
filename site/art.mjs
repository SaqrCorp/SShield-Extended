/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's drawings (owner, 2026-12-17: illustration and graphic design
// beside the real captures). Each is drawn here for SShield, in Saqr Icons'
// line language: a 24 grid, a 1.75 stroke and square caps, kept at 1.75 at any
// size (styles.css, .art), except the four section drawings, whose line
// scales with them (scene()). They are built from SShield's mark, drawn as a line
// on the same grid, and each has a job: it frames or explains a capture, a
// step, a waiting or empty page, or a section's point. No stock or generated
// art and nobody else's drawings.
//
// Classes, styled in styles.css: f a soft fill under the line, o a second,
// lighter fill, h SShield's gold, faint, under what SShield does, g the
// mark's gold, d the warning colour for what SShield stops, x a dashed line.
//
// Motion (styles.css, "Motion": one system for every Saqr Tech site): a
// section drawing shows its idea once, beat by beat, as it comes into view; b
// is a beat that arrives (fades in and rises), w a strike wiped in from the
// line's start, and t1 to t8 wait that many beats. The hero's parts are timed
// on its own clock (s1 to s12, build.mjs). Without script or with less motion
// every drawing is whole and still.

// SShield's mark on the 24 grid: the shield and the S inside it, in gold.
const MARK = `<path d="M12 2.5L19.5 5.5V11.5C19.5 16 16.5 19.3 12 21.5C7.5 19.3 4.5 16 4.5 11.5V5.5Z"/><path d="M15 8.5H9.5L14.5 13L9 16.5"/>`;
// In a scene the line scales with the drawing, so a mark drawn at s keeps the
// drawing's 1.75 line, its shield in a fill (the soft one, or SShield's faint
// gold), and turns back in a scene that mirrors, so its S still reads
// (styles.css, .mk).
const mark = (x, y, s = 1, line = false, fill = "f") =>
  `<g class="g" transform="translate(${x} ${y})${s == 1 ? "" : ` scale(${s})`}"${line ? ` stroke-width="${+(1.75 / s).toFixed(3)}"` : ""}>${line ? `<g class="mk">${MARK.replace("<path", `<path class="${fill}"`)}</g>` : MARK}</g>`;

// A group of parts that move together.
const part = (cls, body) => `<g class="${cls}">${body}</g>`;

// A drawing at section scale: its grid, drawn half as large again at 1366.
const scene = (width, height, body) => [width, height, body, 1.5];

// A tracker on a page: an eye in its round of radius r at cx cy, the round
// in a fill class, or x when it is struck out.
function tracker(cx, cy, r, round = "f") {
  const p = (dx, dy) => `${+(cx + dx * r).toFixed(2)} ${+(cy + dy * r).toFixed(2)}`;
  const eye = `M${p(-0.7, 0)}C${p(-0.5, -0.36)} ${p(-0.25, -0.5)} ${p(0, -0.5)}C${p(0.25, -0.5)} ${p(0.5, -0.36)} ${p(0.7, 0)}C${p(0.5, 0.36)} ${p(0.25, 0.5)} ${p(0, 0.5)}C${p(-0.25, 0.5)} ${p(-0.5, 0.36)} ${p(-0.7, 0)}Z`;
  return `<circle class="${round}" cx="${cx}" cy="${cy}" r="${r}"/><path d="${eye}"/><circle cx="${cx}" cy="${cy}" r="${+(0.18 * r).toFixed(2)}"/>`;
}

// A list sheet coming in, 44 by 56 at x y: what it lists at its head (an
// ad's picture, a tracker's eye, a phishing hook), then its rules.
const SHEET_HEAD = {
  ads: (x, y) => `<rect class="o" x="${x + 8}" y="${y + 8}" width="28" height="16" rx="2"/><path d="M${x + 12} ${y + 21}L${x + 19} ${y + 14}L${x + 24} ${y + 19}L${x + 27} ${y + 16}L${x + 32} ${y + 21}"/>`,
  trackers: (x, y) => tracker(x + 22, y + 16, 8, "o"),
  phishing: (x, y) => `<circle cx="${x + 26}" cy="${y + 9}" r="2"/><path d="M${x + 26} ${y + 11}V${y + 19}A4.5 4.5 0 0 1 ${x + 17} ${y + 19}V${y + 15}L${x + 20.5} ${y + 17.5}"/>`,
};
const sheet = (x, y, kind, t) =>
  part(`b${t}`, `<rect class="f" x="${x}" y="${y}" width="44" height="56" rx="4"/>${SHEET_HEAD[kind](x, y)}<path d="M${x + 8} ${y + 32}H${x + 36}M${x + 8} ${y + 40}H${x + 32}M${x + 8} ${y + 48}H${x + 26}"/>`);

// A page as Settings leaves it, 120 by 140 at x: the ad (its picture) and the
// tracker (its eye) struck out, and with strict also the pop-up and the
// cookie notice. What is struck is dashed; the chosen level's page carries
// SShield's faint gold at its head.
function page(x, strict) {
  const X = n => x + n;
  const gone = on => (on ? ' class="x"' : "");
  return `${part(`b${strict ? " t1" : ""}`, `<rect class="f" x="${x}" y="4" width="120" height="140" rx="6"/><path class="${strict ? "o" : "h"}" d="M${x} 10A6 6 0 0 1 ${X(6)} 4H${X(114)}A6 6 0 0 1 ${X(120)} 10V22H${x}Z"/>${mark(X(102), 7, 0.42, true)}<path d="M${X(12)} 34H${X(72)}M${X(12)} 76H${X(60)}M${X(12)} 86H${X(52)}M${X(36)} 108H${X(108)}"/><rect class="x" x="${X(12)}" y="42" width="96" height="22" rx="3"/><path d="M${X(46)} 59L${X(54)} 51L${X(60)} 56L${X(64)} 53L${X(70)} 59"/>${tracker(X(22), 108, 6, "x")}<rect${gone(strict)} x="${X(68)}" y="66" width="40" height="28" rx="3"/><path d="M${X(98)} 70L${X(103)} 75M${X(103)} 70L${X(98)} 75M${X(74)} 82H${X(94)}M${X(74)} 88H${X(88)}"/><rect${gone(strict)} x="${X(8)}" y="118" width="104" height="18" rx="4"/><circle cx="${X(20)}" cy="127" r="5"/><path d="M${X(18)} 125.5H${X(19)}M${X(21)} 128.5H${X(22)}M${X(32)} 127H${X(76)}M${X(90)} 127H${X(104)}"/>`)}<path class="d w t${strict ? 4 : 3}" d="M${X(14)} 44L${X(106)} 62M${X(14)} 100L${X(30)} 116${strict ? `M${X(70)} 68L${X(106)} 92M${X(10)} 120L${X(110)} 134` : ""}"/>`;
}

// A Saqr Icons glyph (site/icons.mjs's grid) drawn at 18 in the window's toolbar.
const tool = (x, d) => `<g transform="translate(${x} 43) scale(0.75)"><path d="${d}"/></g>`;

// The hero: Sadim's window, straight, in the reader's theme, with the real
// capture docked where the panel opens (styles.css, .stage, which places it
// over 116 to 628 across and 34 down). The window draws what the capture
// does not: the tab strip, the toolbar's start with back, forward and reload
// (the capture's own strip carries the rest, with SShield's mark and its
// count), and the page round the panel. On the page SShield stops what the
// panel counts, 2 ads and 2 trackers: the two ad slots are struck (s1, s2)
// and each tracker arrives and is struck (s5 to s8), one in the column beside
// the panel and one under it. The column, col, runs off a phone's screen
// (styles.css), so the page under the panel carries a beat of each. Classes:
// p the page, k the tab strip, r the toolbar, e the window's edge.
const sadimWindow = () =>
  [
    // The window, its tab strip, and the toolbar row joined to the open tab.
    `<rect class="p" x="0.5" y="0.5" width="639" height="491" rx="12"/><path class="k" d="M0.5 34V12.5A12 12 0 0 1 12.5 0.5H627.5A12 12 0 0 1 639.5 12.5V34Z"/><path class="r" d="M0.5 34H639.5V70.5H0.5ZM10 34V14A6 6 0 0 1 16 8H190A6 6 0 0 1 196 14V34Z"/>`,
    // The open tab, a second tab, a new tab, and the window's controls.
    `<circle class="f" cx="27" cy="21" r="5"/><path d="M40 21H140M174 17L182 25M182 17L174 25"/><circle cx="222" cy="21" r="5"/><path d="M236 21H320M350 15V27M344 21H356M574 21H584M594 16H604V26H594ZM614 16L624 26M624 16L614 26"/><path class="e" d="M0.5 70.5H639.5"/>`,
    // The column beside the panel: back, forward and reload, the site's
    // header, its headline, an ad slot struck, its words, a tracker that
    // arrives and is struck, the page's own picture, and more words.
    `<g class="col">${tool(14, "M12 5L5 12L12 19M5 12H19")}${tool(42, "M5 12H19M12 19L19 12L12 5")}${tool(70, "M19 12A7 7 0 1 1 16.95 7.05M17 3V7H13")}<path class="e" d="M0.5 108H116"/><rect class="f" x="16" y="84" width="14" height="14" rx="3"/><path d="M38 91H76M16 126H100M16 138H80"/><rect class="x" x="16" y="154" width="84" height="68" rx="4"/><path class="d w s1" d="M30 168L86 208M86 168L30 208"/><path d="M16 240H100M16 252H94M16 264H72"/><g class="b s5">${tracker(38, 296, 14)}</g><path class="d w s6" d="M25 283L51 309"/><path d="M16 332H100M16 344H90M16 356H84"/><rect class="f" x="16" y="374" width="84" height="54" rx="4"/><path d="M24 420L44 398L56 410L64 402L92 420"/><circle cx="84" cy="390" r="5"/><path d="M16 446H100M16 458H86M16 470H96M16 482H58"/></g>`,
    // Under the panel: a banner slot struck, a tracker struck, words.
    `<rect class="x" x="146" y="452" width="150" height="30" rx="4"/><path class="d w s2" d="M160 457L282 477M282 457L160 477"/><g class="b s7">${tracker(334, 467, 13)}</g><path class="d w s8" d="M322 455L346 479"/><path d="M372 458H612M372 470H590M372 482H520"/>`,
    // The window's edge, over all of it.
    `<rect class="e" x="0.5" y="0.5" width="639" height="491" rx="12"/>`,
  ].join("");

// name: [width, height, body], in px at the drawn size.
export const ART = {
  window: [640, 492, sadimWindow()],
  // The four section drawings (owner, 2026-12-17: at section scale, at least
  // 240 px tall at 1366). Each is drawn on its own grid with the 1.75 line,
  // which scales with the drawing (styles.css, .scene), so a mark drawn larger
  // keeps the same line (scene()).
  // The numbers: the public lists for ads, trackers and phishing flow in,
  // gaining and losing rules (a gold plus, a minus, as the chart beside them
  // counts), pass the seal with the mark (the lists are signed) and reach the
  // browser, where an ad's slot is struck. It flows one way, so it mirrors in
  // Arabic.
  lists: scene(
    320,
    168,
    `${sheet(8, 8, "ads", "")}${sheet(28, 56, "trackers", " t1")}${sheet(8, 104, "phishing", " t2")}<path class="x b t3" d="M56 36C96 36 92 84 124 84M76 84H124M56 132C96 132 92 84 124 84"/>${part("b t4", `<path class="g" d="M97 50H107M102 45V55"/><path d="M97 118H107"/>`)}${part("b t5", `<path class="g" d="M146 114L140 140L150 134L156 144L160 118M174 114L180 140L170 134L164 144L160 118"/><circle class="h" cx="160" cy="84" r="34"/><circle class="x" cx="160" cy="84" r="27"/>${mark(142, 66, 1.5, true)}`)}<path class="b t6" d="M200 84H224M218 78L224 84L218 90"/>${part("b t7", `<rect class="f" x="232" y="32" width="84" height="104" rx="6"/><path class="o" d="M232 38A6 6 0 0 1 238 32H310A6 6 0 0 1 316 38V50H232Z"/><circle cx="242" cy="41" r="2"/><circle cx="250" cy="41" r="2"/><circle cx="258" cy="41" r="2"/>${mark(298, 35, 0.5, true)}<path d="M244 64H300M244 74H288"/><rect class="x" x="244" y="86" width="60" height="22" rx="3"/><path d="M244 120H296"/>`)}<path class="d w t8" d="M250 90L298 104"/>`,
  ),
  // The warning: a hook on its line holds a fake sign-in page (a borrowed
  // logo, a name, a password, a button), and the mark, in SShield's gold,
  // stands in its way, beside the real warning (build.mjs). The hook comes at
  // the warning, so it mirrors in Arabic.
  hook: scene(
    136,
    184,
    `${part("b", `<path d="M60 0V40C60 56 84 56 84 40V30L78 38"/><rect class="f" x="20" y="60" width="80" height="104" rx="5"/><path class="o" d="M20 65A5 5 0 0 1 25 60H95A5 5 0 0 1 100 65V76H20Z"/><path d="M60 52V66"/><circle cx="60" cy="69" r="3"/>`)}${part("b t1", `<circle class="o" cx="60" cy="88" r="5"/><path d="M38 101H82"/><rect x="32" y="108" width="56" height="12" rx="3"/><path d="M38 114H60"/><rect x="32" y="125" width="56" height="12" rx="3"/><path d="M38 131H40M44 131H46M50 131H52M56 131H58"/><rect class="d o" x="32" y="143" width="56" height="11" rx="5.5"/>`)}${part("b t2", mark(88, 112, 2, true, "h"))}<path class="d w t3" d="M104 112L96 106M106 100L102 92M100 124L92 124"/>`,
  ),
  // Settings: two pages side by side, Standard chosen. Standard strikes out the
  // ad and the tracker; Strict also the pop-up and the cookie notice. Read in
  // order, so it mirrors in Arabic.
  levels: scene(272, 168, `${page(4, false)}${page(148, true)}<circle cx="44" cy="158" r="7"/><circle class="g b t5" cx="44" cy="158" r="3"/><path d="M56 158H84"/><circle cx="188" cy="158" r="7"/><path d="M200 158H228"/>`),
  // Privacy: the lists come down whole, the addresses stay inside the laptop,
  // each checked there (a gold tick) with the mark beside them, and the arrow
  // to a server is struck out.
  device: scene(
    296,
    168,
    `${part("b", `<rect class="f" x="72" y="44" width="136" height="88" rx="6"/><path class="o" d="M72 50A6 6 0 0 1 78 44H202A6 6 0 0 1 208 50V54H72Z"/><path class="f" d="M48 148H232L218 132H62Z"/><path d="M124 140H156"/>`)}${part("b t1", `<rect class="f" x="104" y="2" width="28" height="34" rx="3"/><rect class="f" x="96" y="8" width="28" height="34" rx="3"/><path d="M104 20H116M104 28H112"/>`)}<path class="g b t2" d="M148 4V40M142 34L148 40L154 34"/>${part("b t3", `<rect x="86" y="60" width="76" height="14" rx="7"/><rect x="86" y="82" width="76" height="14" rx="7"/><rect x="86" y="104" width="76" height="14" rx="7"/><path d="M98 67H130M98 89H124M98 111H134"/>`)}${part("b t4", mark(170, 70, 1.25, true, "h"))}<path class="g b t5" d="M141 67L145 71L152 63M141 89L145 93L152 85M141 111L145 115L152 107"/>${part("b t6", `<path class="x" d="M216 88H244"/><path d="M238 82L244 88L238 94"/><rect class="o" x="252" y="60" width="40" height="24" rx="3"/><rect class="o" x="252" y="92" width="40" height="24" rx="3"/><circle cx="262" cy="72" r="2"/><circle cx="262" cy="104" r="2"/><path d="M272 72H284M272 104H284"/>`)}<path class="d w t7" d="M222 102L238 74"/>`,
  ),
  // The ways to get SShield: in Sadim, in a product with the badge, as code.
  "way-sadim": [48, 48, `<rect class="f" x="4" y="8" width="40" height="32" rx="3"/><path d="M4 16H44"/>${mark(14, 17, 0.9)}`],
  "way-products": [
    48,
    48,
    `<rect class="f" x="6" y="4" width="36" height="40" rx="3"/><path d="M12 12H30M12 19H36"/><rect class="g" x="12" y="28" width="24" height="10" rx="5"/>`,
  ],
  "way-code": [48, 48, `<path d="M16 14L6 24L16 34M32 14L42 24L32 34"/><path class="g" d="M27 10L21 38"/>`],
  // The products page: the badge standing on a lit stage.
  stage: [
    240,
    192,
    `<path class="x" d="M120 6L36 160M120 6L204 160"/><ellipse class="f" cx="120" cy="164" rx="100" ry="18"/><rect class="f" x="52" y="102" width="136" height="46" rx="23"/>${mark(66, 113)}<path d="M100 120H168M100 131H150"/>`,
  ],
  // The waitlist: the features ticked on a card, and the email that confirms.
  waitlist: [
    240,
    192,
    `<rect class="f" x="20" y="14" width="152" height="134" rx="8"/><rect x="38" y="36" width="16" height="16" rx="3"/><path class="g" d="M41 44L45 48L51 40"/><path d="M66 44H150"/><rect x="38" y="68" width="16" height="16" rx="3"/><path class="g" d="M41 76L45 80L51 72"/><path d="M66 76H138"/><rect x="38" y="100" width="16" height="16" rx="3"/><path d="M66 108H144"/><rect class="f" x="120" y="108" width="104" height="70" rx="6"/><path d="M120 114L172 150L224 114"/>${mark(160, 132)}`,
  ],
  // The waitlist's answers. thanks: the email on its way, sealed.
  mail: [
    160,
    128,
    `<rect class="f" x="40" y="8" width="80" height="72" rx="4"/><path d="M52 24H108M52 34H100M52 44H96"/><path class="f" d="M24 52L80 92L136 52V120H24Z"/><path d="M24 120L64 82M136 120L96 82"/>${mark(68, 72)}`,
  ],
  // confirmed: every feature chosen, ticked.
  done: [
    160,
    128,
    `<rect class="f" x="28" y="8" width="104" height="112" rx="8"/><path class="g" d="M44 34L50 40L60 28M44 64L50 70L60 58M44 94L50 100L60 88"/><path d="M72 34H116M72 64H110M72 94H104"/>`,
  ],
  // check: the form, its one field to fix.
  fix: [
    160,
    128,
    `<rect class="f" x="24" y="8" width="104" height="112" rx="8"/><path d="M40 28H88"/><rect x="40" y="38" width="72" height="16" rx="3"/><path d="M40 70H76"/><rect class="d" x="40" y="80" width="72" height="16" rx="3"/><path class="f" d="M118 98L144 72L152 80L126 106H118Z"/>`,
  ],
  // busy: a moment, then again.
  wait: [
    160,
    128,
    `<path d="M52 8H108M52 120H108"/><path class="f" d="M58 8C58 40 100 50 100 64C100 78 58 88 58 120H102C102 88 60 78 60 64C60 50 102 40 102 8Z"/><path class="g" d="M70 110H90M76 102H84"/>`,
  ],
  // leaving and left: the email going, its arrow pointing out (mirrored in
  // Arabic, styles.css).
  leave: [
    160,
    128,
    `<rect class="f" x="12" y="32" width="96" height="68" rx="6"/><path d="M12 38L60 72L108 38"/><path d="M118 66H152M140 54L152 66L140 78"/>`,
  ],
  // gone: the link, broken.
  gone: [
    160,
    128,
    `<rect x="8" y="48" width="64" height="32" rx="16"/><rect x="88" y="48" width="64" height="32" rx="16"/><path class="d" d="M80 26V36M66 32L72 40M94 32L88 40M80 92V102M66 96L72 88M94 96L88 88"/>`,
  ],
  // 404: the page, a piece missing, and the mark looking for it.
  lost: [
    192,
    144,
    `<path class="f" d="M24 8H104L136 40V136H24Z"/><path d="M104 8V40H136M40 60H112M40 76H104"/><path class="x d" d="M24 96L56 104L48 136"/>${mark(130, 86)}<circle cx="142" cy="98" r="22"/><path d="M158 114L178 134"/>`,
  ],
};

/** A drawing as inline SVG; it says nothing a reader needs, so it is hidden. */
export function art(name, cls = "") {
  if (!ART[name]) {
    throw new Error(`site: no drawing "${name}" in site/art.mjs`);
  }
  const [width, height, body, scale = 1] = ART[name];
  const big = scale == 1 ? "" : " scene";
  return `<svg class="art art-${name}${big}${cls ? ` ${cls}` : ""}" viewBox="0 0 ${width} ${height}" width="${width * scale}" height="${height * scale}" aria-hidden="true" focusable="false">${body}</svg>`;
}
