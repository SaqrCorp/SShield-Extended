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
// Classes, styled in styles.css: f a soft fill under the line, g the mark's
// gold, d the warning colour for what SShield stops, x a dashed line.
//
// How a drawing acts out what it shows (owner, 2026-12-17: life and motion),
// played once when it comes into view (page.js adds on) and only for a reader
// who has not asked for less motion; it is drawn whole without that: r rises,
// l comes in from the start of the line, dn drops in, o fades in, p pops, st
// is stamped down, and s draws its line (its pathLength is 1). t1 to t9 wait
// that many steps (styles.css, --step) after the first part.

// SShield's mark on the 24 grid: the shield and the S inside it, in gold.
const MARK = `<path d="M12 2.5L19.5 5.5V11.5C19.5 16 16.5 19.3 12 21.5C7.5 19.3 4.5 16 4.5 11.5V5.5Z"/><path d="M15 8.5H9.5L14.5 13L9 16.5"/>`;
// In a scene the line scales with the drawing, so a mark drawn at s keeps the
// drawing's 1.75 line, its shield in the soft fill, and turns back in a scene
// that mirrors, so its S still reads (styles.css, .mk).
const mark = (x, y, s = 1, line = false) =>
  `<g class="g" transform="translate(${x} ${y})${s == 1 ? "" : ` scale(${s})`}"${line ? ` stroke-width="${+(1.75 / s).toFixed(3)}"` : ""}>${line ? `<g class="mk">${MARK.replace("<path", '<path class="f"')}</g>` : MARK}</g>`;

// A group of parts that move together.
const part = (cls, body) => `<g class="${cls}">${body}</g>`;

// A drawing at section scale: its grid, drawn half as large again at 1366.
const scene = (width, height, body) => [width, height, body, 1.5];

// A list sheet coming in: a page with its lines.
const sheet = (x, y, t) => `<g class="l${t}"><rect class="f" x="${x}" y="${y}" width="44" height="56" rx="4"/><path d="M${x + 10} ${y + 14}H${x + 34}M${x + 10} ${y + 24}H${x + 30}M${x + 10} ${y + 34}H${x + 34}M${x + 10} ${y + 44}H${x + 24}"/></g>`;

// A page as Settings leaves it: the ad and the tracker struck out, and with
// strict also the cookie notice and the pop-up. What is struck is dashed.
function page(x, strict) {
  const o = (cls, svg) => (cls ? svg.replace("<rect", '<rect class="x"').replace("<circle", '<circle class="x"') : svg);
  const at = d => d.replace(/([ML])(-?\d+) (-?\d+)/g, (_, c, a, b) => `${c}${+a + x} ${+b + 4}`);
  return `<g class="r${strict ? " t1" : ""}"><rect class="f" x="${x}" y="4" width="120" height="140" rx="6"/><path d="${at("M0 18L120 18")}"/>${mark(x + 102, 7, 0.42, true)}<path d="${at("M12 30L72 30M12 72L60 72M12 82L52 82M36 106L108 106")}"/>${o(1, `<rect x="${x + 12}" y="42" width="96" height="22" rx="3"/>`)}${o(1, `<circle cx="${x + 22}" cy="106" r="6"/>`)}${o(strict, `<rect x="${x + 68}" y="66" width="40" height="28" rx="3"/>`)}${o(strict, `<rect x="${x + 8}" y="118" width="104" height="18" rx="4"/>`)}<path d="${at("M100 72L104 76M104 72L100 76M90 127L104 127")}"/></g><path class="d s t${strict ? 4 : 3}" pathLength="1" d="${at(`M12 42L108 64M14 96L30 114${strict ? "M68 66L108 94M8 118L112 136" : ""}`)}"/>`;
}

// name: [width, height, body], in px at the drawn size.
export const ART = {
  // The hero, behind the capture: the page the panel sits on, its window and
  // address bar, and down its side the two ad slots SShield left empty.
  window: [
    600,
    456,
    `<rect class="f" x="1" y="1" width="598" height="454" rx="14"/><path d="M1 44H599"/><circle cx="24" cy="22" r="5"/><circle cx="44" cy="22" r="5"/><circle cx="64" cy="22" r="5"/><rect x="96" y="12" width="408" height="20" rx="10"/><rect class="x" x="18" y="68" width="56" height="72" rx="4"/><path class="d s t1" pathLength="1" d="M30 88L62 120M62 88L30 120"/><rect class="x" x="18" y="160" width="56" height="96" rx="4"/><path class="d s t2" pathLength="1" d="M30 192L62 224M62 192L30 224"/><path d="M18 284H74M18 300H62M18 316H70M18 332H54"/>`,
  ],
  // The hero, in front: what the panel counts, an ad and a tracker, struck out.
  "chip-ad": [
    72,
    72,
    `<rect class="f" x="1" y="1" width="70" height="70" rx="16"/><rect x="18" y="22" width="36" height="24" rx="2"/><path d="M36 46V54M28 54H44"/><path class="d s t4" pathLength="1" d="M18 18L54 54"/>`,
  ],
  "chip-track": [
    72,
    72,
    `<rect class="f" x="1" y="1" width="70" height="70" rx="16"/><path d="M14 36C20 27 28 23 36 23C44 23 52 27 58 36C52 45 44 49 36 49C28 49 20 45 14 36Z"/><circle cx="36" cy="36" r="6"/><path class="d s t5" pathLength="1" d="M18 18L54 54"/>`,
  ],
  // The four section drawings (owner, 2026-12-17: at section scale, at least
  // 240 px tall at 1366). Each is drawn on its own grid with the 1.75 line,
  // which scales with the drawing (styles.css, .scene), so a mark drawn larger
  // keeps the same line (scene()).
  // The numbers: public list sheets flow in, pass the seal with the mark (the
  // lists are signed) and reach the browser. It flows one way, so it mirrors
  // in Arabic.
  lists: scene(
    320,
    168,
    `${sheet(8, 8, "")}${sheet(28, 56, " t1")}${sheet(8, 104, " t2")}<path class="x o t3" d="M56 36C96 36 92 84 124 84M76 84H124M56 132C96 132 92 84 124 84"/>${part("st t4", `<path class="g" d="M146 114L140 140L150 134L156 144L160 118M174 114L180 140L170 134L164 144L160 118"/><circle class="f" cx="160" cy="84" r="34"/><circle class="x" cx="160" cy="84" r="27"/>${mark(142, 66, 1.5, true)}`)}<path class="s t6" pathLength="1" d="M200 84H224M218 78L224 84L218 90"/>${part("r t7", `<rect class="f" x="232" y="32" width="84" height="104" rx="6"/><path d="M232 50H316"/><circle cx="242" cy="41" r="2"/><circle cx="250" cy="41" r="2"/><circle cx="258" cy="41" r="2"/>${mark(298, 35, 0.5, true)}<path d="M244 64H300M244 74H288"/><rect class="x" x="244" y="86" width="60" height="22" rx="3"/><path d="M244 120H296"/>`)}`,
  ),
  // The warning: a hook on its line holds a fake sign-in page, and the mark
  // stands in its way, beside the real warning (build.mjs). The hook comes at
  // the warning, so it mirrors in Arabic.
  hook: scene(
    136,
    184,
    `${part("dn", `<path d="M60 0V40C60 56 84 56 84 40V30L78 38"/><rect class="f" x="20" y="60" width="80" height="104" rx="5"/><circle cx="60" cy="70" r="3"/><path d="M60 52V67M32 88H72"/><rect x="32" y="98" width="56" height="12" rx="3"/><rect x="32" y="116" width="56" height="12" rx="3"/><rect class="d" x="32" y="138" width="56" height="12" rx="6"/>`)}<path class="d s t6" pathLength="1" d="M104 112L96 106M106 100L102 92M100 124L92 124"/>${part("st t4", mark(88, 112, 2, true))}`,
  ),
  // Settings: two pages side by side, Standard chosen. Standard strikes out the
  // ad and the tracker; Strict also the cookie notice and the pop-up. Read in
  // order, so it mirrors in Arabic.
  levels: scene(272, 168, `${page(4, false)}${page(148, true)}<circle cx="64" cy="158" r="7"/><circle class="g p t6" cx="64" cy="158" r="3"/><circle cx="208" cy="158" r="7"/>`),
  // Privacy: the lists come down whole, the addresses stay inside the laptop
  // with the mark, and the arrow to a server is struck out.
  device: scene(
    296,
    168,
    `${part("r", `<rect class="f" x="72" y="44" width="136" height="88" rx="6"/><path class="f" d="M48 148H232L218 132H62Z"/>`)}${part("dn t2", `<rect class="f" x="104" y="2" width="28" height="34" rx="3"/><rect class="f" x="96" y="8" width="28" height="34" rx="3"/><path d="M104 20H116M104 28H112"/>`)}<path class="g s t3" pathLength="1" d="M148 4V40M142 34L148 40L154 34"/>${part("o t4", `<rect x="86" y="58" width="76" height="14" rx="7"/><rect x="86" y="80" width="76" height="14" rx="7"/><rect x="86" y="102" width="76" height="14" rx="7"/><path d="M98 65H138M98 87H130M98 109H142"/>`)}${part("p t5", mark(170, 70, 1.25))}${part("o t6", `<path class="x" d="M216 88H244"/><path d="M238 82L244 88L238 94"/>`)}<path class="d s t8" pathLength="1" d="M222 102L238 74"/>${part("r t5", `<rect class="f" x="252" y="60" width="40" height="24" rx="3"/><rect class="f" x="252" y="92" width="40" height="24" rx="3"/><circle cx="262" cy="72" r="2"/><circle cx="262" cy="104" r="2"/><path d="M272 72H284M272 104H284"/>`)}`,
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
