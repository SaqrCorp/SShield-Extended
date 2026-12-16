# Task first: what people say about blockers, and the SShield page measured (2026-12-16)

The owner, Karim, on 2026-12-16: "users usually don't care about content more than getting their stuff done; they
don't care what you say about your product, they want their stuff done. Add this as an important philosophy; the
same applies to Saqr products." And: "check users' feedback about such services and apply that too." The rule is in
`AGENTS.md`, "Rules that are easy to break", as **Task first**, with a line in `docs/VOICE.md`.

This note has three parts: what people say about ad blockers and their install pages (sources below), the SShield
page walked and timed landing to done, and the three changes made in the same pull request.

**How to read it.** Every source was accessed on 2026-12-16. "Full page" means the page was read whole that day;
"search snippet" means only the search result's title and excerpt were read, because the page refused automated
readers (Reddit answered "Blocked" to every request) or renders its text by script (Chrome Web Store, Trustpilot).
A snippet is a few lines of one person's post: it shows that a complaint exists, not how common it is. Sources may
name other products; the SShield page never does.

## 1. Sources

| # | Source | Post date | Read | What it says |
| --- | --- | --- | --- | --- |
| S1 | https://www.reddit.com/r/browsers/comments/1kgr6v1/disadvantages_of_ublock_lite/ | not shown in the snippet | search snippet | uBlock Origin Lite "simply has fewer options than ublock origin. And requires more manual work too." 13 votes, 37 comments |
| S2 | https://www.reddit.com/r/uBlockOrigin/comments/1j37112/ublock_origin_lite_is_like_95_percent_as_good_as/ | not shown | search snippet | "It does work, but there is just no comparison to ublock origin, for many reasons." Praise and complaint in one thread: it works, with less control |
| S3 | https://www.reddit.com/r/browsers/comments/1wyr032/is_ublock_origin_lite_999_as_good_as_the_original/ | not shown | search snippet | Praise: after switching to Lite, "almost no difference" |
| S4 | https://www.reddit.com/r/uBlockOrigin/comments/1lkquro/is_ublock_origin_lite_legit/ | not shown | search snippet | A reader installed a store listing named "Ublock Origin Lite" and got adware: "when i download it it downloads an adware" |
| S5 | https://news.ycombinator.com/item?id=46089614 | not shown | search snippet | Searching the Chrome Web Store for uBlock Origin showed "a fake extension (1,000 users) with a 'Featured' badge instead of the real one (17,000,000 users)" |
| S6 | https://www.reddit.com/r/uBlockOrigin/comments/15ds0jh/warning_fake_ublock_extension_on_the_chrome/ | 2023 (thread id) | search snippet | "a COMPLETE ripoff of uBlock Origin on the Chrome Webstore that has fooled a lot of people", 600,000+ users |
| S7 | https://www.reddit.com/r/Adblock/comments/1klnxbp/its_back_again_ublock_origin_lite/ | not shown | search snippet | "For the first time ever, I got the 'You can't use an adblocker viewing YouTube videos'": the anti-blocker wall |
| S8 | https://chromewebstore.google.com/detail/adblock-plus-free-ad-bloc/cfhdojbkjhnklbpkdaibdccddilifddb/reviews | review dates not in the snippet | search snippet | "It doesn't catch all ads and it opens annoying tabs saying 'We've blocked XYZ number of ads for you!' begging you to give it money" |
| S9 | https://chromewebstore.google.com/detail/adblock-%E2%80%94-block-ads-acros/gighmmpiobklfepjocnamgkkbiglidom/reviews?hl=en | not shown | search snippet | "It used to work but now lets adds in and the slider bar to block any ads on the page does not get rid of the ads either" |
| S10 | https://ca.trustpilot.com/review/www.adblockplus.org | not shown | search snippet | "I have tried every setting there is." 113 reviews |
| S11 | https://adlock.com/blog/adblock-plus-review/ | updated 2026-11-20 (tested April 2026) | full page | A competitor's review, disclosed as such. Default settings score 77/100 on a blocker test and 100/100 only after turning off "Allow Acceptable Ads" and turning on a privacy list by hand; "most users don't know to do this". Complaints it summarises from Trustpilot (2.3/5): "ads still showing", "persistent upgrade prompts on extension updates", "pricing confusion". A quoted review (Trustpilot, 2025): "the developers have instigated annoying pop-ups trying to get users to upgrade to Premium. This app used to be about blocking this exact type of annoyances." Praise it reports: simple element picker, fast email support, works in every major browser |
| S12 | https://www.pcrisk.com/reviews/ad-blockers/33665-adblock-plus-review | not shown | search snippet | "Recently, one of the most common complaints in the reviews has been related to YouTube" |
| S13 | https://www.reddit.com/r/chromeos/comments/1ekyhce/what_are_you_doing_for_the_v3_manifestadblock/ | 2024 (thread id) | search snippet | Manifest V3 confusion: registry hacks to keep the old extension "until July of 2025"; "I'll miss the per site adblocker options most of all" |
| S14 | https://www.reddit.com/r/browsers/comments/1u665qy/manifest_v3_adblocker/ | not shown | search snippet | "if you sideload, you can get away with many of the restriction of MV3": people being told to sideload to keep blocking |
| S15 | https://www.reddit.com/r/browsers/comments/1dob9z5/best_ad_blocking_browser_for_android/ | 2024 (thread id) | search snippet | Praise for a browser with the blocker built in: "It just works out of the box and covers most ads and tracking." 73 votes |
| S16 | https://www.reddit.com/r/browsers/comments/z8yb5v/windows_browser_with_adblock_out_of_the_box/ | 2022 (thread id) | search snippet | The asker wants "something that has a quick simple install process"; the answer recommends a browser with a built-in blocker |
| S17 | https://www.reddit.com/r/brave/comments/1y4w4hv/be_honest_how_usable_is_brave_compared_to/ | not shown | search snippet | Praise: "It just works. It's fast. It has its own built-in ad blocker." |
| S18 | https://adblock-tester.com/ad-blockers/best-browsers-with-builtin-ad-blockers/ | 2026 (title) | search snippet | Built-in blockers: "works out of the box", but "not always as granular" as extensions |

## 2. What people praise and what they complain about

Praise, in their words: it "just works out of the box" (S15, S17, S18); a "quick simple install process" (S16);
"almost no difference" after a forced switch (S3). What they value is a blocker that is on from the first page with
no setup, in one install.

Complaints, grouped:

1. **Setup before it works.** The default lets ads through until a setting is found (S11); "more manual work" (S1);
   "I have tried every setting there is" (S10). The person came to stop ads and is handed a settings page.
2. **The product selling itself inside the product.** Tabs that count blocked ads and ask for money (S8), upgrade
   prompts on updates (S11). People read this as the very annoyance they installed the blocker to remove.
3. **The wrong thing installed.** Look-alike store listings with adware (S4, S5, S6). A download page that leaves
   room for a wrong click costs more than a step: it can cost the device.
4. **Install paths that change under people.** Manifest V3 sent readers to registry hacks and sideloading (S13,
   S14). Where something can be installed, and how, has to be plain before they start.
5. **Ads that still show.** YouTube walls and missed ads (S7, S9, S12).

## 3. What this means for SShield (assessment)

- **SShield is already on from the first page.** It comes built into Sadim, on by default at Standard, so the
  "works out of the box" praise (S15 to S18) is the shape SShield already has, and complaint 1 does not apply. The
  page's one job is to get a person to Sadim's download fast and without doubt.
- **No selling inside the product.** Complaint 2 is the clearest case for the rule's line "text inside the product
  is instructions and results, never selling the product". As `docs/SHIELD.md` section 7 describes it, Sadim shows
  SShield's counts in the site panel when the person opens it, and its one bar ("Is the site working now?") comes
  only after the person pauses SShield on a site; nothing there opens a tab or asks for money (read in that section,
  not checked in Sadim's code). Keep it so: never a tab or prompt about SShield that the person did not cause.
- **One official way to get it.** Complaint 3: SShield has no store listing to imitate; the page's gold button goes
  to Sadim's own download page, which links the release files and how to check them. Keep one button, one
  destination, named before the click.
- **Limits before the start.** Complaint 4: say where it runs (Sadim beta, Windows and Linux) before the download
  page, and say what a form needs before it is sent.
- **Honest about misses.** Complaint 5: the warning page already says a list "can be wrong" and "can miss new
  sites", with a report link; the page makes no claim about any site it cannot back.

## 4. The SShield page walked and timed

**Tasks.** The page has two tasks. The main one is to get SShield: it comes built into Sadim, so "done" is the
browser starting the Sadim download from Sadim's download page. The second is to join the waitlist for Business and
Enterprise; "done" is the form filled with the send button on screen. The page offers no link check: the
dangerous-site check runs inside Sadim, and the report form is reached from its warning page.

**How.** Playwright 1.61.1 with its Chromium, at 1280 x 800 (desktop) and 390 x 844 (phone, touch), English and
Arabic, five runs each, medians shown. The script (`/tmp/codesmith/pw/measure.mjs` on the measuring machine, not
committed) loads the page, waits until the gold button is fully opaque and has stopped moving ("button ready"),
presses it, waits for Sadim's download page, presses "Download the beta for Windows" («نزّل النسخة التجريبية
لويندوز») and stops when the download starts (then cancels it). The waitlist run takes the shortest visible way to
the form, ticks one feature, types an address and stops with the send button on screen; it never sends, so nothing
is stored. Before is `origin/main` at 880cdb2 built with `node site/build.mjs` and served from this machine; after is
this branch built the same way; the live site (https://sshield.saqrcorp.tech/) gave the same steps and button
readiness about 0.1 to 0.2 s later than the local copy of main. The times are what the machine needed: they leave
out reading, and Playwright scrolls in no time, so scrolling is given as distance in pixels.

**Steps** count presses and typed fields; scrolls are counted apart.

### Get SShield (land, gold button, Sadim's download page, download starts)

| View | Before: steps, scrolls | Before: button ready, done | After: steps, scrolls | After: button ready, done | Words before the button, before to after |
| --- | --- | --- | --- | --- | --- |
| Desktop, English | 2, 0 | 0.88 s, 1.41 s | 2, 0 | 0.03 s, 0.53 s | 26 to 14 |
| Desktop, Arabic | 2, 0 | 0.90 s, 1.43 s | 2, 0 | 0.04 s, 0.49 s | 21 to 12 |
| Phone, English | 2, 0 | 0.88 s, 1.37 s | 2, 0 | 0.02 s, 0.53 s | 26 to 14 |
| Phone, Arabic | 2, 0 | 0.88 s, 1.32 s | 2, 0 | 0.04 s, 0.53 s | 21 to 12 |

Where the gold button's top edge sits (pixels from the top of the page): desktop English 308 to 222, Arabic 333 to
272; phone English 407 to 322, Arabic 400 to 339. Before, the button faded in for 0.82 s (a 0.7 s rise after a
0.12 s delay) and could be pressed while it was still faint; the "button ready" time is when it could be seen whole.

The two presses are the floor for this task from this page: the release files are Sadim's prereleases, which have
no stable "latest" address on GitHub (`releases/latest` answers 302 to the release list, checked 2026-12-16), so
the page links Sadim's download page and not a file.

### Join the waitlist (land, waitlist page, one feature, email, send button on screen)

| View | Before: steps, scrolls (distance) | Before: done | After: steps, scrolls (distance) | After: done | Minimum said before sending |
| --- | --- | --- | --- | --- | --- |
| Desktop, English | 5, 0 | 1.63 s | 5, 0 | 1.59 s | no to yes |
| Desktop, Arabic | 5, 0 | 1.64 s | 5, 0 | 1.60 s | no to yes |
| Phone, English | 4, 2 (8,401 px) | 0.51 s | 4, 2 (8,419 px) | 0.48 s | no to yes |
| Phone, Arabic | 4, 2 (8,114 px) | 0.51 s | 4, 2 (8,119 px) | 0.51 s | no to yes |

On desktop the way is "For products" in the header, then the link (two presses, the smooth scroll included in the
time). On a phone the header shows only "Get SShield", so the first waitlist link is about 7,950 px (English) or
7,640 px (Arabic) down, in "For products", and the send button another 470 px down the waitlist page. The form
refuses a join with no feature ticked (`readJoin` in `site/worker/waitlist.mjs`); before, the form said so only in
the error after sending, which costs a round trip, a tick and a second send.

## 5. Friction found, and what was changed

Found, most concrete first:

1. **Privacy copy between the line and the button.** Before the gold button a reader met 26 words in English (21 in
   Arabic): the eyebrow, the name, the line, and "Every check runs on your device. No address you visit leaves it."
   **Changed:** the buttons come straight after the line, then what the button opens, then the privacy line (14
   words before the button in English, 12 in Arabic). `site/build.mjs` `hero()`.
2. **What the click opens was not said.** "Get SShield in Sadim" goes to another site's download page, where the
   reader picks Windows or Linux; the line under it said only "Sadim is in beta for Windows and Linux."
   **Changed:** "Opens Sadim's download page: the beta for Windows and Linux." («يفتح صفحة تنزيل سديم: النسخة
   التجريبية لويندوز ولينكس.»), right under the button. `site/content.mjs` `hero.platforms`.
3. **The button waited for an animation.** The column with the button rose in over 0.82 s on every load. **Changed:**
   only the name and its line rise; the column with the button is whole at the first paint (button ready 0.88 s to
   0.03 s on this machine). `site/public/styles.css`, "Motion".
4. **A form limit shown only after sending.** **Changed:** the features' legend says "Choose the features you want,
   at least one" («اختر الميزات التي تريدها، واحدةً على الأقل»), and the lead no longer repeats "Choose the
   features you want". The error after sending stays for a form sent anyway. `site/content.mjs` `waitlist.form`.

Items 1 and 2 are one change to the hero and count as one fix; with 3 and 4 they are the three fixes of this pull
request. Tests: `test/site.test.mjs` ("task first: the gold button follows the hero's one line...") and
`test/waitlist.test.mjs` ("task first: the form says the minimum readJoin checks...").

Measured and left as they are:

- **The waitlist is far down on a phone** (about 8,000 px). It is the second task, for businesses; a header link on
  a phone would sit beside "Get SShield" and crowd the main one. The footer and "For products" keep it, and the
  owner's panel from Wasl can point to it when it is on.
- **Two presses to the download** (above): the floor while Sadim's builds are prereleases.
- **Sadim's download page** offers an English and an Arabic installer and a zip under the main button. It lives in
  SaqrCorp/SadimBrowser; whether its main button picks the installer by the page's language (it does: the Arabic
  page's main button is the Arabic installer) is worth keeping when that page changes.
