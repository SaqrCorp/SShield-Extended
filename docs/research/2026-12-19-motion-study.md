# Motion study for the SShield page (2026-12-19)

The owner, Karim, said the page's line drawings and their clips fall far short of the craft he wants: the clarity and
polish of the best explainer animation, at the level of Kurzgesagt, in Saqr Tech's own look, simple and mature. Before
any build, this note critiques today's drawings and clips, studies six product and explainer animations and how each
was made, proposes one page of motion rules every Saqr Tech site can share (`docs/MOTION.md`), and makes three samples
of 7 to 9 s (`docs/motion/`), each with its cost on the page, whether it fits the budget and which rule the owner would
have to lift. Nothing here changes the page. It is internal and names other companies; notes and links only, and no
frame, logo or asset of theirs is committed.

## How

- **Today:** the page built from `main` at `85e6d53`, served locally and recorded in Chromium at 1366 x 768, each
  drawing from the moment it came into view, 30 frames a second, then cut into stills and contact sheets. The clips
  and stills are in the pull request, not in the repository.
- **References:** each opened live in Chromium on 2026-12-18 and 2026-12-19, watched through its motion and sampled
  into stills by a script; how each was made is read from its team's own write-up where one exists.
- **Samples:** drawn by `docs/motion/samples.mjs` into `docs/motion/{lists,warning,levels}.svg` and rendered by
  `docs/motion/render.mjs`: Chromium draws every frame at 1280 x 720 with the animations paused and set to the frame's
  time, and ffmpeg joins them into an H.264 MP4. The still is the SVG with less motion. render.mjs compares it with
  the last frame: they match on Lists and Levels, and on Warning differ only in anti-aliased edge pixels, fewer than 20
  of 921,600.
- **Bytes:** counted as `test/site.test.mjs` counts the home pages (HTML, CSS, JS and SVG as brotli at quality 11,
  fonts and pictures as they are), with today's drawing replaced by its sample inline in the built pages.

## Today's drawings and clips

| Drawing | Should explain | Plays | Beats | Verdict |
| --- | --- | --- | --- | --- |
| Hero: the panel capture on a drawn window | the page loads without its ads; the count; the panel names what it stopped | 3.9 s | 12 | effect before cause; motion small and at the edges |
| Lists | lists change through the week and are signed | 1.86 s | 9 | the change and the signature are never seen happening |
| Hook (phishing) | a warning before a phishing page opens | 1.06 s | 4 | a cliché, and the check is missing |
| Levels | Standard against Strict | 1.38 s | 6 | two near-identical pages; the difference is two small strikes |
| Device (privacy) | lists downloaded whole, checked on the device | 1.7 s | 8 | the clearest, still eight equal fade-rises |
| Week chart | rules added and removed in each run | one wipe | 1 | right for data |

**Hero.** A light raster of the panel sits in a light line window on the ink. The motion is small and at the edges of
the picture: red wipes over two dashed ad slots, two eye trackers arrive and are struck, and the pins arrive at about
0.8, 2.7 and 3.3 s. The panel, the focus, never moves and shows "Blocked on this page: 4" (2 ads, 2 trackers) from the
first frame, so the effect is on screen before its cause plays.

**Lists.** Nine beats in 1.86 s: each a 500 ms fade-rise, 160 ms after the one before, so they overlap and none can be
read alone. Outline sheets, dashed paths, and plus and minus signs that stand still: the week's change is never shown
changing. The rosette with ribbons reads as an award, not a signature. The arrow appears where it ends, nothing
travels along it, and the red diagonal over a dashed slot in the window reads as an error.

**Hook.** A fishing hook holding a sign-in card is the literal cliché of phishing. The line mark with red spark lines
reads as an impact. There is no click, no check and nothing held back, so the section's point (each page is checked
before it opens, and a match shows the warning instead) is missing.

**Levels.** Two outline pages that differ only by two small strikes on Strict. The strikes run past their boxes at
uneven angles, and dashed boxes plus strikes say "absent" twice. The radio dots carry grey lines where the labels
would be.

**Device.** The clearest of the four: the lists come down to a laptop and are checked there. Still eight equal
fade-rises, with no hierarchy among them.

**Across all of them.** The Saqr Icons line, made for 24 px, is scaled to 250 to 400 px and reads as a wireframe: one
grey outline weight over dark fills, with no step in value from ground to focus. One motion primitive (the fade-rise)
and one sign (the red strike) do every job, so no beat stands out. The line mark in `site/art.mjs` (a shield with a
zigzag) reads as a sigma or a lightning bolt, not as the brand's filled S-shield. Scene lines scale to about 2.6 px
against 1.75 in the hero's window, and the hero is a light raster while the drawings are dark outlines, so the page
holds two looks. Pacing: every drawing finishes within 2 s of coming into view, faster than its parts can be read.

## Studied

### Kurzgesagt

Watched: "The Immune System Explained I (Bacteria Infection)", https://www.youtube.com/watch?v=zQGOcOUBi6s, through a
privacy-mode embed. Only the first scene played in the sandbox's browser (a chart of 12 jobs and the line "You don't
have to remember all of this to understand the video! Hang on."); later frames came out black, so the study also read
the studio's page of stills, https://kurzgesagt.org/what-we-do?visit=videos. Flat fills with no outlines; depth by
value in layers: a dark, softened ground, a middle layer, and one bright focus; small highlight specks on the focus.

How it is made ([10.studio's account](https://10.studio/the-incredible-amount-of-work-behind-kurzgesagts-beautiful-animated-videos/)):
the script is the bottleneck; storyboards plan every metaphor and transition before drawing; about 200 assets for 10
minutes, by 2 to 3 illustrators over 8 to 12 weeks; animated in After Effects with rigged characters by 2 to 3
animators over 8 to 10 weeks; sound by Epic Mountain; more than 1,200 hours a video.

For Saqr: one idea a scene, written as beats before it is drawn; fills without outlines; depth by value with one
bright focus. Their richness (characters, textures, sound) is weeks of a team's work a minute and is not attempted.

### Stripe

Watched: https://stripe.com/radar. The hero is the product at work: a sign-up form fills in at the centre while checks
light up one at a time ("Validate business name", "Assess risk level", "Check for suspicious website", "Check for
business EIN"), a scanning bar runs, and "Building business profile" ends on a risk score, with lines joining the parts.

How it is made ([Benjamin De Cock, 2017-06-19](https://stripe.com/blog/connect-front-end-experience)): the Web
Animations API, about 5 KB with everything included; custom curves such as `cubic-bezier(.2,1,.2,1)` over 800 ms; only
transform and opacity, and "in most cases you'll want to stay under 500 milliseconds"; each animation plays once when
its part is fully visible (an IntersectionObserver at threshold 1) and then stops watching; decorative motion is off
under reduced motion; a laptop drawn in CSS under 1 KB.

For Saqr: start when the scene is fully in view, play once, stop watching; small changes under 500 ms; motion in a few
kilobytes of code, not a file.

### GitHub

Watched: https://github.com/home. The headline's words arrive in turn; the mascot peeks over a horizon line; an
activity ticker counts up and has a pause button; a pointer demo opens a menu and flips a switch.

How it is made: [the globe](https://github.blog/engineering/how-we-built-the-github-globe/) (Tobias Ahlin,
2020-12-21) is "proof of life", real data; a landing is a solid dot and a ring that grows and fades; an SVG placeholder
cross-fades to the canvas over 600 ms from 80 % scale; quality steps down when the last 50 frames average under 55.5
a second (pixel ratio 2 to 1.5, about 12,000 dots to 8,000).
[How they illustrate](https://github.blog/engineering/user-experience/how-we-illustrate-at-github/) (Tony Jaramillo):
a shared shape language, model and expression sheets, the product's interface colours with saturation raised, and a
colour script across the page.

For Saqr: the one ring as the landing; a shape language (the mark, cards, wells, bars) shared by every scene; a colour
script where gold and red mean one thing each. A ticker that loops needed a pause button; a scene that rests does not.

### Duolingo

Watched: https://www.duolingo.com/. Filled characters with rounded volumes; each section has a small idle loop.

How it is made ([Duolingo, 2022-11-10](https://blog.duolingo.com/world-character-visemes/)): Rive state machines;
small files driven by timings, "much less than sending down a little movie".

For Saqr: motion as data on a timeline, not a movie. Their idle loops are what the site's rules leave out.

### Linear

Watched: https://linear.app/. Dark and nearly monochrome; the product's interface rises out of the dark; a flow from
intake to plan, build and review joined by connector lines.

How it is made ([Charlie Aufmann and Maxime Heckel, 2026-03-12](https://linear.app/now/behind-the-latest-design-refresh)):
"Don't compete for attention you haven't earned"; "Structure should be felt not seen".

For Saqr: one surface, one accent, structure carried by value instead of lines; restraint is part of the craft.

### Apple

Watched: https://www.apple.com/privacy/features/. A real Privacy Report screenshot on a device; no motion seen on the
visit.

How they decide ([Human Interface Guidelines, Motion](https://developer.apple.com/design/human-interface-guidelines/motion)):
motion has a purpose and is optional, never the only way something is told; brief and precise; people can cancel it;
avoid motion at the edges of the view and sustained oscillation near 0.2 Hz; give a stationary frame of reference.

For Saqr: a frame that holds still while the parts move (the laptop in the warning sample, the window in the lists
sample); motion in the middle; the words beside a scene carry its point without it.

### References read, not watched

- **IBM Carbon** (https://carbondesignsystem.com/elements/motion/overview/): productive and expressive curves (standard
  `(0.2,0,0.38,0.9)` and `(0.4,0.14,0.3,1)`; entrance `(0,0,0.38,0.9)` and `(0,0,0.3,1)`; exit `(0.2,0,1,0.9)` and
  `(0.4,0.14,1,1)`); durations of 70, 110, 150, 240, 400 and 700 ms that grow with the distance travelled; small
  answers in 90 to 120 ms; a motion people often notice is cut. The exit curve in `docs/MOTION.md` is the plain form of
  theirs.
- **Lottie** ([Airbnb](https://medium.com/airbnb-engineering/introducing-lottie-4ff4a0afac0e),
  [Brandon Withrow](https://withrow.io/lottie), with Salih Abdul-Karim): After Effects exported as JSON by Bodymovin,
  begun at a hackathon, so rich motion costs no app size or engineering time. The site's rules leave Lottie out; the
  samples' SVG and CSS cost 2.3 to 3.0 KB each with no player.
- **Material 3:** its motion tokens page needs script and did not render; not verified, no numbers taken.

## The rules

`docs/MOTION.md` is the one page. Where each rule comes from: one idea a scene, fills and depth by value (Kurzgesagt,
Linear); start when fully in view, once, transform and opacity, a few kilobytes (Stripe); the landing ring, a shape
language and a colour script (GitHub); a stationary frame, motion in the middle, never the only channel (Apple);
durations that grow with distance and the exit curve (Carbon); the 5 s line and its pause control (WCAG 2.2, success
criterion 2.2.2, and the site's hero rule); the byte budget (`test/site.test.mjs`).

## The samples

Each is one SVG of 640 x 360 units in the ink tokens with the brand mark, one CSS timeline that moves only transform
and opacity, played once and resting on its last frame. No words or digits. Times are milliseconds from the start.

### Lists that change through the week and are signed (9 s)

The metaphor: the list is a card; the week is a rail of seven days under it; SShield's signature is a seal pressed
on the card; Sadim keeps a well cut to the card and its seal, so only a sealed copy fits. The copy goes and the card
stays, because Sadim downloads the lists.

| ms | Beat |
| --- | --- |
| 100 to 920 | The three lists, the week's rail and Sadim's window arrive, 80 ms apart |
| 1,000 to 3,700 | A playhead steps through six days, 300 ms a step with a 2 unit overshoot; each day lights as it passes, gold on the days the list changed |
| 1,540 to 2,020 | Day 2: a rule is added, in gold |
| 2,620 to 3,000 | Day 4: a rule is removed, leaving on the exit curve |
| 3,620 to 4,100 | Day 6: a rule is added in its place |
| 4,200 to 4,500 | The lists behind fold into the card |
| 4,500 to 5,040 | The seal stamps: from 145 % and 10 degrees, it lands at 92 %, springs to 104 % and settles; the card gives to 98 % under it |
| 5,200 to 6,540 | A copy lifts off (a 6 unit wind-up), travels a curve into Sadim's well at half size with a trail of dots, lands 2.5 units low and settles |
| 6,560 to 7,260 | One ring answers from the seal's place; SShield's mark in Sadim's toolbar lights |
| 7,260 to 9,000 | Rest |

### The warning before a phishing page opens (8.5 s)

The metaphor: SShield is a gate between the click and the page; the list is read at the gate; the page that was
coming is held back and the warning stands in its place. It all sits on one laptop, because the check runs on the
device and nothing in the picture leaves it. The warning is Sadim's own: its red, its heading and words, Go back
filled and See details outlined, at the end.

| ms | Beat |
| --- | --- |
| 100 to 760 | On the laptop's screen, a message with a link, the gate with SShield's mark and Sadim's window arrive |
| 820 to 1,500 | The pointer comes to the link |
| 1,500 to 1,900 | The click: the pointer presses to 90 %, the link to 95 %, and a tap ring spreads |
| 1,640 to 2,760 | The window starts to load and the page that was coming shows faintly; the request leaves the link, runs the path to the gate, squashes against it and springs back; the gate gives to 96 % |
| 2,700 to 3,150 | The list rises out of the gate |
| 3,150 to 4,000 | A gold band reads down the list and stops on the match; the row and the request turn red |
| 3,900 to 4,500 | The loading stops; the page that was coming dims to 16 % and shrinks; the way on to the window dims |
| 4,400 to 5,150 | The warning rises into the window with a 3 unit overshoot; its heading, words and buttons arrive 80 ms apart |
| 5,500 to 6,500 | The pointer goes to Go back, which shows it is under the pointer |
| 6,500 to 8,500 | Rest |

### Standard against Strict (7 s)

The metaphor: one crowded page becomes two, the same page under each level, and each loses what its level removes.
Under each page its level: one gold step for Standard, two for Strict. The ad sits at the top of the page so its
going is seen on both.

| ms | Beat |
| --- | --- |
| 100 to 600 | One crowded page arrives in the middle: an ad at the top, two trackers on its edge, a pop-up, a cookie notice |
| 800 to 1,640 | It parts into two, Standard to the start and Strict to the end, overshooting 3 units |
| 1,500 to 2,080 | Each page's level arrives under it |
| 2,050 to 2,450 | On both: the ad folds away from its top, and the picture and words rise into its place |
| 2,500 to 2,860 | On both: the trackers swell to 115 % and go, 80 ms apart |
| 3,150 to 3,450 | On Strict: the pop-up swells to 104 % and goes |
| 3,650 to 4,000 | On Strict: the cookie notice slides down and goes |
| 4,150 to 4,800 | One ring round Strict's two steps |
| 4,800 to 7,000 | Rest |

## Cost on the page

Today the home pages weigh 151,074 bytes (English) and 153,784 (Arabic) against the 180,000 budget: 28,926 and 26,216
bytes of headroom. Each sample replaces today's drawing for its section, inline.

| Sample | SVG, brotli (motion part) | Today's drawing, brotli | Page with it, EN / AR | Fits | As H.264, 640 x 360 | As H.264, 1280 x 720 (this pull request) |
| --- | --- | --- | --- | --- | --- | --- |
| Lists | 2,988 (1,231) | 707 | 153,493 / 156,281 (+2,419 / +2,497) | yes | 41,912 | 138,214 |
| Warning | 2,858 (925) | 444 | 153,664 / 156,370 (+2,590 / +2,586) | yes | 33,284 | 99,705 |
| Levels | 2,340 (625) | 744 | 152,816 / 155,541 (+1,742 / +1,757) | yes | 25,908 | 86,822 |
| All three | 8,186 | 1,895 | 155,732 / 158,497 (+4,658 / +4,713) | yes, 24,268 / 21,503 left | 101,104 | 324,741 |

Inline, all three fit with more than 21,000 bytes to spare. As video at 640 x 360 in place of the drawing they do
not: Lists or Warning alone takes the English page past the budget, to about 192,300 and 183,900 bytes; Levels alone
leaves about 3,760 bytes on the English page and 1,050 on the Arabic one, before any poster; the three together are
3.4 to 3.8 times the headroom. The MP4s exist only to show the samples here.

## Rules the owner would lift

| Rule today | Lists | Warning | Levels |
| --- | --- | --- | --- |
| Drawings in the Saqr Icons line (24 grid, 1.75 stroke, square caps) | lifted: fills | lifted: fills | lifted: fills |
| Three kinds of movement; a drawing's beats are arrivals and strikes 160 ms apart; three keyframes and token timings (`test/site.test.mjs:552-593`, which today reads only `styles.css`) | lifted: travel, a stamp with overshoot, a fold-in, a ring, the exit curve | lifted: a pointer, a press, travel and squash, a scan, a ring | lifted: a split with overshoot, folds, swells, a ring, the exit curve |
| Rest within 5 s, so no pause control (the hero's rule; WCAG 2.2.2) | moves until 7.3 s: needs a pause control, a play on a tap, or a cut to 5 s | moves until 6.5 s: the same | rests at 4.8 s: fits |
| No Lottie, video, GIF or canvas | fits (SVG and CSS) | fits | fits |
| Soft fills that follow the theme | ink only: fits the home page; a light set is needed elsewhere | the same | the same |
| Section drawings small beside the heading on a phone; the phone page at 4.2 screens at most (4.19 on 2026-12-17) | a 16:9 scene needs about 430 px of width; full width on a phone adds about 200 px a scene, more than the 0.01 screen left | the same | the same |

## Not done

- **Arabic:** not built. Lists and Warning point left to right and would turn with `scale(-1, 1)` in Arabic, the mark
  turned back, as `site/art.mjs` turns today's drawings; Levels' order, Standard then Strict, follows reading order and
  turns too.
- **On the page:** the samples are not wired in, so the page's tests and its phone height were not run against them.
  On the page each timeline would start under `.js` when its scene is fully in view (`page.js` marks `is-in`), its ids
  would take a page-wide prefix, and its keyframes would move to `styles.css` or the motion test would read them where
  they are.
- **Two laptops:** the warning sample's laptop repeats the privacy drawing's; one of the two would change.
- **Kurzgesagt's level:** the samples reach one metaphor a scene, designed scenes in fills with depth by value, and
  beats a reader can follow. The richness of Kurzgesagt's illustration (characters, texture, hundreds of assets, sound)
  is weeks of illustrators' and animators' work a video and was not attempted.
