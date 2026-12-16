# How the SShield page is written

The page's words live in `site/content.mjs`, in English and in Arabic. Each language is written on its own, never
translated from the other. The copy rules at the top of that file still apply; this file holds the phrases that are
never written. `test/site.test.mjs` checks the page against them.

## Task first (owner, 16 December 2026)

People come to get SShield, not to read about it. Nothing to read stands between the hero's one line and the gold
button; the words right under the button say what it opens and where Sadim runs; a form says what it needs before
it is sent. Words inside the product are instructions and results, never selling it. `AGENTS.md`, "Task first";
the measurements are in `docs/research/2026-12-16-task-first.md`.

## Phrases we never write (owner, 14 December 2026)

Generic, machine-sounding copy is out. Every line says one thing only this product does, or a fact a reader can
check. Short sentences, plain words, written the way a person would say it. If a line could sit on any other
product's page, cut it or replace it with a fact.

Never write these, in any form:

- "seamless", "seamlessly"
- "empower", "unlock", "elevate"
- "designed to", "built for", "crafted for"
- "whether you're ... or ..."
- "at its core"
- "not just X, but Y", "more than just X"
- three adjectives in a row ("fast, simple and secure")
- rhetorical questions ("Tired of slow search?")
- "your X, your way"
- vague benefit claims: "save time", "work smarter", "boost productivity", "peace of mind", "effortless",
  "everything you need", "all in one place", "like never before"
- filler intros: "Meet X", "Introducing X", "Welcome to X", "In today's world"
- colon-led taglines ("Wasl: your AI companion")
- the usual tells: "powerful", "cutting-edge", "robust", "intuitive", "supercharge", "harness", "leverage",
  "streamline", "transform", "journey", "dive in", "next level", "game-changing"

Arabic, the same spirit, written natively, never translated from the English: no «بسلاسة», «يمكّنك», «أطلق العنان»,
«ارتقِ بـ», «مصمَّم لـ» or «صُمِّم خصيصًا», «سواء كنت ... أو ...», «في جوهره», «ليس مجرد ... بل», «بطريقتك»,
«تجربة فريدة», «بكل سهولة», «كل ما تحتاجه», «عالم من», «اكتشف», «قوي» as praise, rhetorical questions or three
adjectives in a row.

| Instead of | Write |
| --- | --- |
| "Fast, private and secure." | "SShield's lists are signed and checked before they load." |
| "Pages without ads or trackers." | "Blocks ads and trackers, and stops phishing pages before they open." |
| "Community lists, compiled into one bundle." | "Sadim installs lists only when SShield's key has signed them." |
| "SShield: blocks ads, trackers and dangerous sites" | "SShield blocks ads, trackers and phishing pages in Sadim" |
| "Whether you're a developer or a browser user..." | "verifyEnvelope returns the manifest when a pinned key signed it, and null otherwise." |

## Arabic glossary (owner, 15 December 2026)

One word for each idea, on the page, in its pictures and in its alt text:

| Idea | Arabic | Not |
| --- | --- | --- |
| trackers | «المتتبعات» (متتبعات، متتبعًا), without a shadda | «أدوات التتبع»، «المتتبّعات» |
| block | «يحظر», and its forms «حظر» and «محظور» | «يحجب»، «حجب»، «محجوب» |

The owner first left the word for block open and the page used «يحجب»; the same day the owner chose «يحظر», and
the page follows that. Tracking itself stays «التتبع» («الحماية من التتبع»). Sadim's own strings use the same
words since SaqrCorp/SadimBrowser pull request 84, and the Arabic capture in the hero is from a build with them.

## Digits (owner, 15 December 2026)

Arabic pages write Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) in their words: counts, dates, years, steps and figures.
`site/html.mjs` formats them with `num` and `day`. Western digits stay where they are part of a name or a code:
code samples, addresses and hosts, version numbers (153.9.0.1b1), licence and algorithm names (MPL-2.0, Ed25519,
SHA-256) and phone numbers. English pages write Western digits.

## One company voice (owner, 15 December 2026)

Saqr Tech is a software and research company with a family of products, and every page speaks for it the same way:

- The company is "Saqr Tech" («صقر تك»), the trade name until registration, read from `server.json` (`OPERATOR`).
  A product is endorsed "by Saqr Tech" («من صقر تك»): the footer says "SShield is open source software by Saqr
  Tech", as Orion's footer says "Made by Kagi" (https://orionbrowser.com/, read 2026-12-15).
- The family is named by product and kind, the way Proton's footer lists "Proton Mail" and "Proton Drive"
  (https://proton.me/, read 2026-12-15): Sadim browser, SShield, Wasl assistant, Nour search, Saqr Icons, Saqr Tech
  Community. In Arabic: «متصفح سديم»، «مساعد وصل»، «محرّك بحث نور»، «أيقونات صقر». Not "our browser".
- No regional or services framing: no market, nationality or region as a pitch, no agency words ("solutions",
  "clients", "services we offer"). English and Arabic are the languages the products are written in, never a feature.
- Seriousness comes from proof: a named feature, a number with its source, a dated release. Never "trusted by",
  "leading", "world-class", "In today's", invented customers, figures, awards or quotes.
- A beta says beta where it is offered: "the Sadim beta", «النسخة التجريبية من سديم», as Sadim's own download page
  says "Beta, version 153.9.0.1b1" («نسخة تجريبية»).
- Phishing is «التصيّد» on this page (Google's Arabic help writes «التصيّد الاحتيالي»,
  https://support.google.com/chrome/answer/99020?hl=ar, read 2026-12-15).

## Also settled (owner, 15 December 2026)

- Focus rings are 2 px, on every control; only `main`, which takes focus as the skip link's target, has none.
- Wasl's "Welcome to Wasl", "How can we help?" and "Still need help?" stay as they are. They are Wasl's words, not
  this page's, and the rules above do not change them.
