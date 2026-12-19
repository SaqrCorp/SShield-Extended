# Motion and drawings on Saqr Tech sites

One page of rules every Saqr Tech site can share for its drawings and their motion. Proposed by the motion study of
2026-12-19 (`docs/research/2026-12-19-motion-study.md`) for the owner to decide; until he does, `AGENTS.md` stands
where the two differ (the last table). The three samples in `docs/motion/` are drawn to this page.

## Drawing

- **One idea a scene.** A scene shows one thing the product does as a cause and its effect, followed without words:
  a list that changes and is sealed, a request held at a gate, one page that becomes two. Its last frame tells the
  whole story; it is what a reader sees with less motion or without script.
- **Fills, not outlines.** A scene is 640 x 360 units of filled shapes. A line only where the thing is a line: 1 to
  1.5 units for an edge or a path, 1.75 for a small glyph, 2 for a ring that shows where to look. Words are bars 5 to
  12 units tall with round ends; a scene holds no words or digits, so one drawing serves both languages. Icons keep
  Saqr Icons (24 grid, 1.75 stroke, square caps); an icon is never enlarged into a scene.
- **Depth by value.** Each surface is one step lighter than the one under it; only a device's frame and a hole are
  darker than the ground. A surface casts a shadow 6 units down
  with no blur and has a light edge along its top (white at 7 %). No glow, blur or gradient; a hatch only to mark an
  ad.
- **Radii.** 12 for a window or a card, 9 or 10 for a small card or a notice, 6 for a field, a picture or a well, 18
  for a device's frame and 8 for its screen; pills and bars round at half their height.
- **The mark is the brand file.** SShield's filled S-shield from `brand/sshield-icon.svg`, used as a symbol and never
  redrawn as a line. In Arabic a scene that points a direction turns, and the mark does not.

| Role | Token | Value |
| --- | --- | --- |
| Device frame, a hole | step | `#0b0d10` |
| Ground | `--ink` | `#14171d` |
| Field, picture, well | step | `#1b1f26`; a well cut deep goes down to `--ink` |
| Card, window | `.ink` `--fill` | `#232831`; `#1c2027` for the card at the back of a stack |
| Chrome, raised card | `.ink` `--fill-hover` | `#2c323c` |
| Head of a raised card | step | `#353c47` |
| Edge, path | `--line-strong`, dark scheme | `#3a414c` |
| Words, as bars | `.ink` `--text`, `--text-muted` | `#f3f3ef` at 50 to 95 %, `#aab1bc` at 30 to 55 % |
| SShield and what it did | `--gold`, `--gold-text` | `#daa842`; `#8a6420` for a line on gold, and as a cookie's brown |
| A match | `.ink` `--danger` | `#f97066` |
| Sadim's warning page, and only it | Sadim's red | `#a4000f`, its words and Go back white |
| Shadow | step | `#050608` at 50 % |

Gold and red carry meaning and are never decoration, and at most one of them is the focus at a time. A light page
needs the same steps in a light set, not made yet.

## Motion

- **One clock, once.** A scene is one timeline of 4 to 9 s. It starts under `.js` when the scene is fully in view,
  plays once and rests on its last frame; it plays again only when it comes back into view. Each part's own style is
  its last frame, so with less motion or without script the scene is whole and still.
- **Beats in order, one focus.** Three to six beats, each one action in one or a few steps. A beat starts between
  100 ms before and 300 ms after the one before lands; a reaction starts within 250 ms of its cause. The eye follows
  one thing at a time and everything else is still or answers it. Motion stays in the middle of the scene, away from
  its edges.
- **Curves.** Arrive and settle on `--ease-out`, `cubic-bezier(0.215, 0.61, 0.355, 1)`; cross the scene on
  `--ease-standard`, `cubic-bezier(0.4, 0, 0.2, 1)`; leave for good, or come down onto something as a stamp does, on
  exit, `cubic-bezier(0.4, 0, 1, 1)`. Travel takes the way the thing would: an arc for a part carried into another
  place; a straight line for a pointer, for parts that slide apart and for a part on a drawn path or rail.
- **Durations.** A control on the page answers a pointer in 150 ms. In a scene: 100 to 300 ms for a press, a stamp or
  an answer; 200 to 500 ms for a small change (a row, a fold, a step, a part that goes); about 500 ms to arrive; 400 to
  700 ms for a ring; 600 to 1,100 ms to cross the scene, longer the farther it goes.
- **Staggers.** Parts that belong together arrive, or go, 80 ms apart in reading order.
- **Anticipation and follow-through, small.** Before a move, a wind-up of 4 to 6 units or 1.5 % of scale against it,
  for 100 to 150 ms; before a part goes, a swell of 4 to 15 % for 80 ms. After a move, an overshoot of 2 to 3 units or
  4 % that settles in 100 to 200 ms. Where something is pressed or lands, a press to 90 to 98 %; a small part that
  hits something squashes and stretches once. Each part takes at most one of each in a beat, and a line of words alone
  takes none.
- **What may repeat.** The same beat on two parts at once, when they show one thing side by side; a replay when the
  scene comes back into view or on a tap. Nothing on a page loops, pulses twice, shimmers, floats or breathes. A loop
  belongs to a clip off the site (a post, a video): 6 to 10 s, its last frame its first.
- **Past 5 s.** A scene still moving 5 s after it starts, beside other content, gets a pause control or plays on a tap
  (WCAG 2.2.2); one that rests by 5 s needs neither.
- **Sound.** Scenes on a site are silent. A clip with sound elsewhere starts muted, has captions, and its sound never
  carries meaning alone.
- **Less motion.** Every animation sits under `@media (prefers-reduced-motion: no-preference)`. Motion is never the
  only channel: the words beside a scene say what it shows, and the SVG has a title.

## Budgets

- **What moves:** `transform` and `opacity` only; no layout, filter, blur or mask on a moving part; nothing tied to
  the scroll.
- **How much:** at most 30 moving parts and 150 keys a scene, and one scene playing on a page at a time.
- **Bytes:** a scene inline is at most 3 KB as brotli at quality 11, its motion included (the samples: 2.3 to 3.0 KB,
  of which 0.6 to 1.2 KB is motion), and each home page stays under 180,000 bytes. No video, GIF, Lottie or canvas on
  a page: the samples as H.264 at 640 x 360 are 26 to 42 KB each, 11 to 14 times their SVG.
- **Frames:** not verified whether browsers move the parts of an inline SVG off the main thread. Before a scene
  ships, a performance trace on a low-end phone keeps every frame under 16 ms while it plays.

## Where this differs from AGENTS.md today

| AGENTS.md now | This page |
| --- | --- |
| Drawings in the Saqr Icons line: 24 grid, 1.75 stroke, square caps | Scenes in fills; the line stays for icons |
| Three kinds of movement; a drawing's beats are arrivals and strikes `--beat` (160 ms) apart; three keyframes and token timings only (`test/site.test.mjs:552-593`) | One timeline a scene: travel, presses, folds, swells, a ring, small anticipation and follow-through |
| `--ease-out` and `--ease-standard` | Adds exit, `cubic-bezier(0.4, 0, 1, 1)` |
| Soft fills that follow the theme | Ink only so far; the light set is still to make |
| Section drawings small beside the heading on a phone; the phone page at 4.2 screens at most | A 16:9 scene 240 px tall is 427 px wide; at full width on a phone it adds about 200 px a scene, so the phone layout is still to design |
