/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The page's drawings (owner, 2026-12-17: illustration and graphic design
// beside the real captures). Each is drawn here for SShield, in Saqr Icons'
// line language: a 24 grid, a 1.75 stroke and square caps, kept at 1.75 at any
// size (styles.css, .art). They are built from SShield's mark, drawn as a line
// on the same grid, and each has a job: it frames or explains a capture, a
// step, a waiting or empty page, or a section's point. No stock or generated
// art and nobody else's drawings.
//
// Classes, styled in styles.css: f a soft fill under the line, g the mark's
// gold, d the warning colour for what SShield stops, x a dashed line.

// SShield's mark on the 24 grid: the shield and the S inside it, in gold.
const MARK = `<path d="M12 2.5L19.5 5.5V11.5C19.5 16 16.5 19.3 12 21.5C7.5 19.3 4.5 16 4.5 11.5V5.5Z"/><path d="M15 8.5H9.5L14.5 13L9 16.5"/>`;
const mark = (x, y, s = 1) => `<g class="g" transform="translate(${x} ${y})${s == 1 ? "" : ` scale(${s})`}">${MARK}</g>`;

// name: [width, height, body], in px at the drawn size.
export const ART = {
  // The hero, behind the capture: the page the panel sits on, its window and
  // address bar, and down its side the two ad slots SShield left empty.
  window: [
    600,
    456,
    `<rect class="f" x="1" y="1" width="598" height="454" rx="14"/><path d="M1 44H599"/><circle cx="24" cy="22" r="5"/><circle cx="44" cy="22" r="5"/><circle cx="64" cy="22" r="5"/><rect x="96" y="12" width="408" height="20" rx="10"/><rect class="x" x="18" y="68" width="56" height="72" rx="4"/><path class="d" d="M30 88L62 120M62 88L30 120"/><rect class="x" x="18" y="160" width="56" height="96" rx="4"/><path class="d" d="M30 192L62 224M62 192L30 224"/><path d="M18 284H74M18 300H62M18 316H70M18 332H54"/>`,
  ],
  // The hero, in front: what the panel counts, an ad and a tracker, struck out.
  "chip-ad": [
    72,
    72,
    `<rect class="f" x="1" y="1" width="70" height="70" rx="16"/><rect x="18" y="22" width="36" height="24" rx="2"/><path d="M36 46V54M28 54H44"/><path class="d" d="M18 18L54 54"/>`,
  ],
  "chip-track": [
    72,
    72,
    `<rect class="f" x="1" y="1" width="70" height="70" rx="16"/><path d="M14 36C20 27 28 23 36 23C44 23 52 27 58 36C52 45 44 49 36 49C28 49 20 45 14 36Z"/><circle cx="36" cy="36" r="6"/><path class="d" d="M18 18L54 54"/>`,
  ],
  // The numbers: the lists, stacked, sealed with the mark (they are signed).
  lists: [
    120,
    100,
    `<rect class="f" x="34" y="2" width="60" height="76" rx="4"/><rect class="f" x="24" y="8" width="60" height="76" rx="4"/><rect class="f" x="14" y="14" width="60" height="76" rx="4"/><path d="M24 32H62M24 42H56M24 52H62M24 62H46"/><circle class="f" cx="82" cy="78" r="20"/>${mark(68, 64, 1.17)}`,
  ],
  // The warning: a hook on its line, stopped at the mark.
  hook: [
    96,
    96,
    `<path d="M22 2V50C22 62 40 62 40 50V44"/><path d="M35 48L40 43L45 48"/><path class="x" d="M50 30L56 34M48 50H55"/>${mark(56, 24, 1.67)}`,
  ],
  // Settings: the two levels, Standard chosen.
  levels: [
    96,
    96,
    `<rect class="f" x="4" y="14" width="88" height="68" rx="8"/><circle cx="24" cy="36" r="8"/><circle class="g" cx="24" cy="36" r="3"/><path d="M40 36H80"/><circle cx="24" cy="62" r="8"/><path d="M40 62H72"/>`,
  ],
  // Privacy: the lists come down to the device and are checked there; an
  // address does not go up.
  device: [
    144,
    112,
    `<rect class="f" x="24" y="34" width="96" height="60" rx="4"/><path class="f" d="M10 102H134L126 94H18Z"/>${mark(60, 52)}<path class="g" d="M48 4V26M42 20L48 26L54 20"/><path d="M96 26V4M90 10L96 4L102 10"/><path class="d" d="M86 20L106 10"/>`,
  ],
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
  const [width, height, body] = ART[name];
  return `<svg class="art art-${name}${cls ? ` ${cls}` : ""}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true" focusable="false">${body}</svg>`;
}
