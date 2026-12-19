# Motion and drawings on Saqr Tech sites

One page of rules every Saqr Tech site can share for its drawings and their motion. Proposed by the motion study of
2026-12-19 (`docs/research/2026-12-19-motion-study.md`) and adopted by the owner the same day (Karim, 2026-12-19). The
SShield home page's three scenes are drawn and timed to it in `site/scenes.mjs`; the samples in `docs/motion/` are the
study's drafts of them and stay as the study made them.

## Drawing

- **One idea a scene.** A scene shows one thing the product does as a cause and its effect, followed without words:
  a list that changes and is sealed, a request held at a gate, one page that becomes two. Its last frame tells the
  whole story; it is what a reader sees with less motion or without script.
- **Fills, not outlines.** A scene is 640 x 360 units of filled shapes. A line only where the thing is a line: 1 to
  1.5 units for an edge or a path, 1.75 for a small glyph, 2 for a ring that shows where to look. Words are bars 5 to
  12 units tall with round ends; a scene holds no words or digits, so its shapes serve both languages. Icons keep
  Saqr Icons (24 grid, 1.75 stroke, square caps); an icon is never enlarged into a scene.
- **Depth by value.** Each surface is one step lighter than the one under it; in the dark set only a device's frame
  and a hole are darker than the ground, and in the light set a head, a field or a well is a step darker than the card
  it sits on, as on a light page. A surface casts a shadow 6 units down
  with no blur and has a light edge along its top (white at 7 %). No glow, blur or gradient; a hatch only to mark an
  ad.
- **Radii.** 12 for a window or a card, 9 or 10 for a small card or a notice, 6 for a field, a picture or a well, 18
  for a device's frame and 8 for its screen; pills and bars round at half their height.
- **The mark is the brand file.** SShield's filled S-shield from `brand/sshield-icon.svg`, used as a symbol and never
  redrawn as a line, mirrored or turned.
- **Arabic is drawn, not turned.** In Arabic every point of a scene is placed from the other side and every move goes
  the other way, so the scene runs in the reading direction, while SShield's mark and the pointer stay as they are
  drawn. No CSS mirrors a scene; `test/site.test.mjs` compares the two languages key by key.

| Role | Dark set | Light set |
| --- | --- | --- |
| Ground | the home page's ink, `#0d0f13` under a dark scheme | `--ink`, `#14171d`: the home page is ink in both schemes |
| Device frame | step, `#0b0d10` | step, `#d6d7d1` |
| Well, a device's screen | `--ink`, `#14171d` | `--line`, `#e4e4df` |
| Field, picture | step, `#1b1f26` | `--fill`, `#efefea` |
| Card, window | `--fill`, `#232831`; `#1c2027` for the card at the back of a stack | `--bg`, `#fff`; `--fill` and `--fill-hover` for the cards behind it |
| Chrome (a head, a pill, a notice), raised card | `--fill-hover`, `#2c323c` | `--fill`, `#efefea`; a raised card `#fff` |
| Head of a raised card | step, `#353c47` | `--fill-hover`, `#e5e5df` |
| Edge, path | `--line-strong`, `#3a414c` | step, `#b8b9b2` |
| A laptop's notch | step, `#1b1f26` | `--line-strong`, `#c9cac4` |
| Words, as bars | `--text`, `#f3f3ef` at 50 to 95 %; `--text-muted`, `#aab1bc` at 30 to 55 % | `--text`, `#14171d`, and `--text-muted`, `#535b68`, at the same strengths |
| A tracker's eye | `#aab1bc` at 80 % | `#9a9fa8` |
| A match | `--danger`, `#f97066` | `#d92d20`, the hero's strike on a light page |
| Shadow | `#050608` at 50 % | `--ink` at 16 % |
| SShield and what it did | `--gold`, `#daa842`; `--gold-text`, `#8a6420`, for a line on gold, and as a cookie's brown | the same |
| Sadim's warning page, and only it | Sadim's red, `#a4000f`, its words and Go back white | the same |
| What sits on the page's ink (a rail, a trail of dots) | `#3a414c` and `#aab1bc` | the same |

Gold and red carry meaning and are never decoration, and at most one of them is the focus at a time. Each set is drawn
for its scheme, not made by inverting the other: the light set takes the page's light tokens with steps between them,
so each surface still reads against the one under it. A role is a class (`scenes-<lang>.css`): the light set by
default, the dark set under `prefers-color-scheme: dark`.

## Motion

- **One clock, once.** A scene is one timeline of 4 to 9 s that ends as its last part rests. It starts under `.js`
  when nearly all of the scene is in view (85 %, or half in a window too short for that), plays once and rests on its
  last frame. Each part's own style is its last frame, so with less motion or without script the scene is whole and
  still.
- **One at a time.** Of the scenes in view, only the first on the page that has not ended plays; the next waits for it
  to end or leave. A scene stops where it is while less than half of it is in view or its tab is hidden, and goes on
  from there when it is back. Once ended, it goes back to its first frame while wholly out of view, where the change
  is not seen, and so plays again when it comes back.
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
  scene comes back into view or on a press of its button. Nothing on a page loops, pulses twice, shimmers, floats or
  breathes. A loop belongs to a clip off the site (a post, a video): 6 to 10 s, its last frame its first.
- **Past 5 s.** A scene still moving 5 s after it starts, beside other content, has a button at its end corner
  (WCAG 2.2.2): Pause, then Play, and Play again once it has ended. A pause holds until the button is pressed again,
  and while it holds no other scene plays in its place. The button shows only with script and for a reader who has not
  asked for less motion; a scene that rests by 5 s has none. On the SShield page Lists (rests at 7.26 s) and Warning
  (6.5 s) have it, and Levels (4.8 s) does not.
- **Sound.** Scenes on a site are silent. A clip with sound elsewhere starts muted, has captions, and its sound never
  carries meaning alone.
- **Less motion.** Every animation sits under `@media (prefers-reduced-motion: no-preference)`. Motion is never the
  only channel: the words beside a scene say what it shows, and the SVG has a title.

## Layout

A scene is 16:9 and at least 240 px tall on a computer, at section scale beside or under its words. On a phone it
takes the column's width (350 x 197 px at 390 px) and stands where a picture that says the same would be, so the page
keeps its length: on the SShield page the warning's and Settings' captures show from 40rem up, and under that their
scenes stand alone. The phone page is 4.17 screens in English and 4.09 in Arabic (390 x 844, 2026-12-19).

## Budgets

- **What moves:** `transform` and `opacity` only; no layout, filter, blur or mask on a moving part; nothing tied to
  the scroll.
- **How much:** at most 30 moving parts and 150 keys a scene, and one scene playing on a page at a time. The SShield
  page's scenes: Lists 26 parts and 126 keys, Warning 19 and 79, Levels 15 and 66.
- **Bytes:** a scene inline is at most 3,000 bytes as brotli at quality 11, its motion included, and each home page
  stays under 180,000 bytes. On 2026-12-19, each scene's markup and its own keys compressed alone: Lists 2,880 bytes
  in English and 2,985 in Arabic, Warning 2,799 and 2,945, Levels 1,560 and 1,656; the colour roles the three share
  add 283. With them the home pages weigh 156,549 bytes (English) and 159,324 (Arabic), up from 151,074 and 153,784.
  No video, GIF, Lottie or canvas on a page: the samples as H.264 at 640 x 360 are 26 to 42 KB each, 11 to 14 times
  their SVG.
- **Frames:** not verified on a real phone. In headless Chromium at 390 x 844 with the processor slowed six times
  (2026-12-19), no gap between frames passed 16.8 ms while any scene played; a trace on a low-end phone is still
  owed.

## AGENTS.md

AGENTS.md's Site rule points here for the scenes. The line drawings, their beats and the three kinds of movement stay
for the hero, the privacy drawing and the drawings of the page heads, the answer pages and the 404.
