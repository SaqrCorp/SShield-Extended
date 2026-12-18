# Security sites, studied for the SShield page (2026-12-18)

The owner, Karim, asked for the sites of 16 security products to be studied one at a time, captured and recorded,
and for the SShield page to reach their level in motion, drawings and real pictures of the product. This note
records what each site does, measured, and what the page took from it in the same pull request. It is internal and
names other products; the page never does. No capture, logo or asset of theirs is committed. A few of their
headlines and button labels are quoted below, in quotation marks, as evidence of what a site shows; none of that
wording is used on the page.

## How

Each site was opened live in Chromium on 2026-12-18, at 1366 x 768 and at 390 x 844, in a light and a dark colour
scheme: its home page, the page closest to SShield (a browser blocker, a private browser or a filter) and, where the
site has one, the Arabic version of both. Each page was recorded from load through a slow scroll and cut into stills:
158 stills and 61 recordings, kept outside the repository. Type comes from computed styles; motion from
`document.getAnimations()` on load and through the whole visit (how many, how many loop, how many follow the scroll);
weight from the network log on load, in KB transferred; height in screens of 768 (desktop) or 844 (phone); digits
counted as Arabic-Indic or Latin in the visible text. A number is one visit; a site may change it the next day.

| Site | Headline, px / weight | Height, desktop / phone screens | First picture | Animations on load (looping) | KB on load |
| --- | --- | --- | --- | --- | --- |
| 1Password | 64 / 300 | 9.3 / 9.3 | a looping video, 1024 x 576 | 2 (0, the video loops) | 4,364 |
| Proton | 60 / 400, a serif | 13.5 / 16.9 | press badges under the buttons | 0 (0) | 1,045 |
| Malwarebytes Browser Guard | 32 / 400 | 11.5 / 15.5 | a laptop with a looping screen video | 3 (2) | 20,649 |
| Bitdefender Web Sage | 40 / 700 | 13.4 / 18.5 | none; Lottie on the page | 11 (4) | 2,293 |
| AdGuard | 48 / 700 | 12.4 / 16.0 | a mascot, SVG 392 x 569 | 3 (0) | 862 |
| Ghostery | 58 / 700, capitals | 16.1 / 19.7 | a picture of circles, 640 x 640 | 1 (0) | 1,353 |
| NordVPN | 48 / 600 | 13.2 / 18.1 | a full-width picture, 1366 x 747 | 4 (0) | 777 |
| Norton | 44 / 800 | 12.3 / 15.0 | none; a carousel | 66 (0) | 4,703 |
| Cloudflare | 56 / 500 | 9.0 / 11.9 | a looping background video, 1350 x 720 | 243 (226) | 7,551 |
| 1.1.1.1 | 52.5 / 700 | 11.0 / 9.9 | drawn backgrounds; the downloads under the headline | 0 (0) | 604 |
| Mullvad | 80 / 600 | 10.2 / 11.6 | its app on a phone, a real screenshot | 3 (0) | 2,322 |
| NextDNS | 50 / 500 | 10.9 / 10.7 | none; a "try it now" button | 3 (2) | 2,484 |
| Little Snitch | 72 / 600 | 4.1 / 4.0 | its monitor window, a real screenshot | 16 (0) | 1,060 |
| Privacy Badger | none; a 19 px paragraph | 19.2 / 26.7 | none | 0 (0) | 607 |
| ESET | 45 / 100 | 10.0 / 15.4 | three drawings | 20 (1) | 4,320 |
| Surfshark | 48 / 600 | 11.6 / 14.4 | a price under the headline | 14 (4) | 1,745 |
| SShield, before (main) | 52 / 680 | 5.3 / 4.1 | the panel capture on a tilted drawn page | 12 (0) | 146 |

## Each site

### 1Password

Home and the Linux download page. The first picture is a video, 1024 x 576 at 563 px from the top, playing on load,
looping, muted, with no controls of its own; a "Pause animation" button sits in the header beside "Talk to sales" and
"View plans". The video is 1,870 KB of the 4,364 KB the home page transfers on load. Two fades of 250 ms on load,
linear; the page has no dark scheme. The download address opened the Linux page for this Linux machine, and it names
the files straight away, ".deb" and ".rpm", two buttons at 656 px. No Arabic page was studied.

For SShield: a loop needs a pause control, and they added one; a page that rests by itself needs none. The download
names what the person gets.

### Proton

Home, the password manager page, and both in Arabic. A serif headline at 60 px with -2.4 px tracking, two lines; a
filled violet button; under it, award and press logos as the first picture. Nothing moves on load; through a visit,
a slider's timer bar grows across with `scale` over 6,000 ms, linear. The site is light only: `color-scheme: light
only`, the same white under a dark scheme. 1,045 KB on load.

Arabic: right to left, the same serif with Arabic fallbacks, tracking set back to normal (it is -2.4 px in English),
and Latin digits throughout (33 Latin, no Arabic-Indic) in lines such as a count of 100 million.

For SShield: progress drawn with a transform on a bar is cheap and smooth; tracking must be reset for Arabic.

### Malwarebytes Browser Guard

Home and the Browser Guard page. The home headline is 72 px, weight 900, three lines on a desktop and four on a
phone, where it starts 574 px down; first is a test score badge. 23 animations on load, among them a carousel moving
over 3,000 ms. The Browser Guard page shows the product inside a laptop: a 797 x 417 picture of the laptop and a
561 x 314 video of the screen, 20 s, playing and looping, while the laptop grows over 20,000 ms in a loop. The video
alone is 18,205 KB; the page transfers 20,649 KB on load and runs 60 animations through a visit. No dark scheme; no
Arabic page was studied.

For SShield: the product inside a device frame reads at once. Doing it with a video costs more than the whole
SShield page a hundred times over.

### Bitdefender Web Sage

The US home page and the Web Sage page. The home page opens on "25 Years. Trusted. Always." at 32 px; 1,937 KB of
its 2,388 KB is script, from 161 files. The Web Sage page loads Lottie and runs 11 animations on load, 4 of them
looping: a placeholder shimmer over price boxes still waiting to load, 3,000 ms, linear, without end. Light only; no
Arabic page was studied.

For SShield: nothing to take. A shimmer is a loading state that never rests; the SShield page shows nothing that
waits.

### AdGuard

The welcome page and the browser extension page. A 48 px headline, two lines, beside a mascot drawn as one SVG,
392 x 569. The extension page draws the extension's own screens as SVG (452 x 342 and 310 x 406), so they stay sharp
and light, with alt text naming each screen. The site follows a dark scheme: the body turns from white to
rgb(38, 41, 44). 862 KB on load; 3 transitions on load, and on the extension page 4 looping spinners. The language
menu has no Arabic.

For SShield: following the reader's scheme, and pictures of the product that weigh almost nothing. A redrawn panel
can drift from the real one; a real capture cannot.

### Ghostery

Home and the ad blocker page. The headline is in capitals, condensed, 58 px. Under it, three verbs (block ads,
disarm trackers, prevent pop-ups) and a rating. The ad blocker page leads with a 1180 x 684 screenshot of the
extension open in a browser; its video has controls and does not play by itself. Rive is loaded; one animation on
load. The page is dark in both schemes. 1,353 KB on load. No Arabic page was studied.

For SShield: the real extension, large, in its browser. Capitals slow reading, and Arabic has no capitals to match.

### NordVPN

Home, the antivirus page, and both in Arabic. Above the header, the visitor's own IP address and network name. A
48 px headline in Inter with -0.496 px tracking, a red pill button, a discount, and a full-width picture,
1366 x 747. The header's indicator slides by animating `left` and `width` over 300 ms, layout properties. 777 KB on
load; through a visit, 35 animations, and a slider whose slides are restyled from script 245 times.

Arabic: Noto Sans Arabic, but the same -0.496 px tracking stays on Arabic letters, which are joined and should not
be spaced; Latin digits only (69 Latin, none Arabic-Indic); 98 fades of heading words, 500 ms each, on the Arabic
home.

For SShield: a measured fact about the visitor in the first screen is strong, and SShield has none it could show
without sending the address somewhere; it does not. Never carry Latin tracking into Arabic; move indicators with
transform.

### Norton

The US home page and the private browser page. A 44 px headline, weight 800, in a carousel. 66 animations on load,
mostly a shimmer and carousel bullets changing their corner radius; 89 through a visit. Script is 3,844 KB of
4,703 KB, and the page scrolls sideways at 1366 (buttons sit at -2,731 px in the carousel). The private browser page
shows a 590 x 590 photo of a laptop in a café rather than the browser, and transfers 5,589 KB. No dark scheme; no
Arabic page was studied.

For SShield: what to avoid. Motion on load that shows nothing of the product, and a photo in place of the product.

### Cloudflare

The home page. A 56 px headline with -1.4 px tracking, five lines on a phone. Behind it, a background video,
1350 x 720 and 4,969 KB, with an AVIF poster, and one SVG drawing 6,905 px tall behind the whole page. 243 animations
on load, 226 of them looping (204 dots pulsing every 2,200 ms) and 2 following the scroll; 543 through a visit; one
kind of element written from script 21,707 times. 7,551 KB on load. It follows a dark scheme. No Arabic page was
studied.

For SShield: the dark scheme, and a site where something moves everywhere so that nothing stands out. The SShield
page moves one picture at a time.

### 1.1.1.1

The app page, the families page, and both in Arabic (ar-EG). A 52.5 px headline in the system font, and under it at
once the downloads: App Store, Google Play, macOS, Windows, Linux, each with its installation instructions. Further
down, a speed comparison whose bars grow once as they come into view: `width` over 500 ms with delays from 250 to
1,100 ms, and the times sliding in with a transform. No keyframes at all; 604 KB on load, of which 516 KB images.

Arabic: the page says `lang="ar-EG"` but stays left to right, in the system font, with Latin digits.

For SShield: the download straight under the headline, which SShield already does with Sadim's button, and a
measured comparison drawn as bars that grow once. Grown with `width`, each bar lays the page out again; and Arabic
has to read from the right.

### Mullvad

Home, the browser page, and both in Arabic. An 80 px headline (78 px on a phone, three lines). The first picture is
a real screenshot of its app on a phone, 469 x 895, with alt text that says what the screen shows; behind it, a
looping background video, 1366 x 768, 1,207 KB. Three paths slide in on load, 600 ms each, linear. The page is navy
in both schemes. 2,322 KB on load.

Arabic: right to left, with Arabic alt text on the screenshot, but the faces are Latin only (Open Sans, Source Sans
Pro), so Arabic falls back to whatever the system has, and digits stay Latin.

For SShield: the real product, as the person will see it, with alt text that describes it. In Arabic, the product's
own Arabic screen in a real Arabic face.

### NextDNS

Home and the page "Try it now" opens. A 50 px headline with -2 px tracking. The button opens a working setup at once:
a temporary account, kept for 7 days in that browser, with signing up offered but not asked for. Two looping pings on
a map, 1,000 ms each. Images are 2,034 KB of 2,484 KB. Light only; no Arabic page was studied.

For SShield: a result before an account. SShield's button goes straight to Sadim's download, with no account.

### Little Snitch

The company home page and the Little Snitch page. The home page is the only short page of the sixteen: 4.1 screens
on a desktop and 4.0 on a phone. The first picture is a real screenshot of its monitor window, 994 x 528. On load it
plays a staged intro: the headline fades in at 750 ms, the window rises at 1,500 ms, a traffic graph draws in over
3,000 ms from 1,500 ms, the subtitle and links arrive at 2,250 and 2,500 ms; list items arrive 100 to 200 ms apart.
Everything rests after about 4.5 s and nothing loops. The product page runs 148 arrivals through a visit, one per
part as it comes into view; it transfers 6,428 KB, nearly all images. Light only; no Arabic page was studied.

For SShield: the closest reference. The product's own window first, parts arriving in reading order, a graph drawn
once, a short page. It makes the reader wait 750 ms for the headline; the SShield page shows its headline, line and
button at the first paint.

### Privacy Badger

The home page. No headline above the fold: the largest text is a 19 px paragraph saying what it is and who makes it,
then one button per browser. Nothing moves: no animations and no keyframes. 607 KB on load. 19.2 screens on a desktop,
26.7 on a phone. No dark scheme; no Arabic page was studied.

For SShield: a page with no motion is whole. SShield's page without script, or with reduced motion, is whole and
still.

### ESET

The US home page, the protection plans page, and both for the Middle East in Arabic. A 45 px headline at weight 100.
The plans page is a seasonal sale: an 88 px offer, three full-screen canvases of falling snow, and a "Pause snowfall"
button, 32 x 32. 20 animations on load on the home page and 43 on the plans page; script is 3,500 KB of 4,320 KB.

Arabic: right to left, but the largest text on the Arabic home is an English sale line and the Arabic plans page's
headline is in English; 10 Arabic-Indic digits against 87 Latin.

For SShield: when something loops, a pause control is owed (WCAG 2.2.2), and they gave one. An Arabic page has to be
written in Arabic, headline first.

### Surfshark

Home and the ad blocker page. A deal line at the top of the header; under the 48 px headline, an old and a new
monthly price. 14 animations on load, 4 of them a looping shimmer every 1,700 ms, and a slide over 9,000 ms. The ad
blocker page shows a picture of a man in a cape, 520 x 659, and the same price. Script is 1,433 KB of 1,745 KB. No
Arabic page was studied.

For SShield: nothing to take. The page carries no price, no deal and no count in its first screen.

## What this site takes and why

Three of the sixteen show the product in their first screen as the person will see it, without video: Little Snitch
and Mullvad on their home pages, Ghostery on its ad blocker page. Malwarebytes shows it as a video inside a laptop,
and AdGuard redraws it. The rest lead with a video, a photo, a mascot, badges, a price or words. The three are the
ones that explain themselves without a word. Motion on these sites splits the same way: loops, shimmers and
background videos on most; on Little Snitch and 1.1.1.1, parts that arrive once, in order, and then rest.

| Idea | Source | What we improved |
| --- | --- | --- |
| The product's own window as the first picture | Little Snitch, Mullvad, Ghostery; Malwarebytes in a laptop | The real panel capture docks into a drawn Sadim window, straight, in the reader's theme. The capture's own strip, with SShield's mark and its count of 4, joins the window's toolbar under a drawn tab strip, and the panel opens over a drawn page that shows what it counts: two ad slots and two trackers, struck. One WebP, 8 to 26 KB by screen and scheme, and inline SVG; no video. The Arabic page shows Sadim's own Arabic capture in a mirrored window |
| Parts arriving in reading order, then resting | Little Snitch | Only the picture stages its beats, 12 of them from 300 to 3,380 ms, still by 3.9 s; the headline, its line, the button and the capture are there at the first paint (task first) |
| Bars that grow once as they come into view | 1.1.1.1 | The bars are this week's real publishing runs from `site/numbers.json`, added above the line and removed below it, with a midnight hairline per day and a label that says the same in words. They grow with `scale` from their line, once, never with `width`, and read from the right in Arabic. Left out on a phone, to keep the page under 4.2 screens |
| The product's screens drawn as vectors | AdGuard | The drawings stay ours, from the SShield mark in the Saqr Icons line, and show what no capture can: each list marked by what it lists (an ad's picture, a tracker's eye, a phishing hook), rules gained and lost, the signed seal; the fake sign-in page with a borrowed logo and a password; the Standard page in SShield's faint gold; each address checked on the device |
| Follow the reader's colour scheme | AdGuard, Cloudflare | The window takes Sadim's own toolbar and page colours in light and dark, so the real capture of either scheme fits its frame without a seam; the page stays one ink surface |
| A pause control for anything that loops | 1Password, ESET | Nothing loops: the hero rests by 3.9 s and the longest drawing, the lists, by 1.86 s (80 + 8 x 160 + 500 ms), so no control is needed |
| Arabic type, direction and digits | NordVPN and Proton (tracking), Mullvad (face), 1.1.1.1 (direction), ESET (English headlines) | Already right and kept: IBM Plex Sans Arabic, no tracking, right to left, Arabic-Indic digits, the chart's label included |
| The download straight under the headline | 1.1.1.1, Privacy Badger | Kept: Sadim's download is the first button, after the one line |
| A result before an account | NextDNS | Kept: no account before the download |

Left out, and why:

- **Video, Lottie, Rive and canvas** (video on 1Password, Malwarebytes, Cloudflare and Mullvad; Lottie on
  Bitdefender; Rive on Ghostery; canvas on ESET): 1.2 to 18.2 MB of video against a home page budget of 180 KB, and
  the rules allow none of them.
- **Loops and shimmers** (Cloudflare's 226, Bitdefender, Surfshark, NextDNS, Norton): they never rest, so they would
  need a pause control and draw the eye from the task.
- **Motion that follows the scroll** (Cloudflare): the rules allow none.
- **A headline that waits** (Little Snitch, 750 ms): the headline is the task's first step.
- **Capitals** (Ghostery): slower to read, and nothing to match them in Arabic.
- **Prices, deals, ratings, badges and counts in the first screen** (Surfshark, NordVPN, ESET, Proton, AdGuard,
  Ghostery): the first screen states no count and no limit.
- **A mascot, a person or a stock photo for the product** (AdGuard, Surfshark, Norton): the product is shown doing
  the thing.
- **Indicators moved with `left` and `width`** (NordVPN): opacity and transform only.
- **A Standard or Strict switch on the page**: the drawing already shows both pages side by side, and a switch would
  add script for something the reader cannot keep. **A capture of Sadim's new tab**: none exists, and making one
  needs a Sadim build; the page keeps the three captures it has.

## The SShield page, before and after

Measured the same way, on the same machine, the same day.

| | Before (main) | After |
| --- | --- | --- |
| Phone height, English / Arabic | 3,495 / 3,556 px (4.14 / 4.21 screens) | 3,481 / 3,520 px (4.12 / 4.17) |
| Desktop height, English / Arabic | 4,053 / 4,148 px | 4,043 / 4,170 px |
| Bytes for the home page, English / Arabic | 149,540 / 152,206 | 151,032 / 153,700 (budget 180,000) |
| Layout shift | 0 | 0 |
| Footer on a phone, English / Arabic | 376 / 355 px | 376 / 355 px |
| Keyframes; looping; following the scroll | 3; none; none | 3; none; none |
| Animations on load at 1366 (looping) | 12 (0) | 12 (0) |
| Last motion on load ends | 3.9 s | 3.9 s |
