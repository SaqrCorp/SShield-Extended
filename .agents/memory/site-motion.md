---
name: site-motion
description: The SShield home page's three scenes (site/scenes.mjs, docs/MOTION.md); the markup is the last frame, Arabic is drawn from the other side, the light set is its own, one scene plays at a time, the two past 5 s have a pause button, and on a phone a scene stands where the capture was.
---

# The SShield page: the three scenes

Owner decision, 2026-12-19 (Karim): build the motion study's three scenes (#84) into the home page, to
`docs/MOTION.md`, which he adopted the same day. Study and costs: `docs/research/2026-12-19-motion-study.md`.

- Where: Lists in the lists section's head, Warning under the warning's words, Levels under Settings' words. Each is
  inline SVG from `site/scenes.mjs`, its keys in `scenes-<lang>.css`, which only the two home pages link. The privacy
  section keeps its line drawing (`site/art.mjs`).
- The markup is the last frame: each part is drawn where it ends and its keys are written back from there, so less
  motion and no script show the whole story. `test/site.test.mjs` checks every part's last key against the markup.
- Arabic is drawn, not mirrored: points placed from the other side, moves going the other way, SShield's mark and the
  pointer upright. No `scaleX(-1)` on a scene.
- Colours are role classes: a light set by default and a dark set under the dark scheme, each chosen for its scheme.
  What sits straight on the page's ink keeps one colour; the home page is ink in both schemes.
- `page.js` plays one scene at a time: the first in view (85 %) that has not ended, and a paused one holds the next. A
  scene stops while under half in view or in a hidden tab and goes on from there; after its end it resets only while
  wholly out of view, so the reset is never seen.
- Lists (rests at 7.26 s) and Warning (6.5 s) have a button at the end corner: Pause, Play, Play again (WCAG 2.2.2),
  shown only with script and without less motion. Levels (4.8 s) has none. A timeline ends 100 to 200 ms after its
  last part rests, so the button reads Play again as the motion stops.
- Phone (40rem and under): the scene takes the width, and the warning's and Settings' captures are hidden; with both,
  the page was 4.77 screens. The captures load lazily, so a phone does not fetch them. 4.17 screens in English and
  4.09 in Arabic on 2026-12-19, against 4.2.
- Budgets: each scene at most 3,000 bytes as brotli with its keys (Arabic Lists, 2,985, is the closest), 30 parts and
  150 keys; the home pages 156,549 and 159,324 bytes against 180,000.
- What a scene's title says stays on "our list" or "our lists", as the page's words do.
- A site pull request shows each changed state as stills (light and dark, English and Arabic, framed on the change)
  and each scene or interaction that moves as a GIF: at most 12 s, 720 to 960 px wide, 12 to 15 fps, under 8 MB,
  made with ffmpeg palettegen then paletteuse, its MP4 beside it, every one opened before it is posted (Karim,
  2026-12-19).
