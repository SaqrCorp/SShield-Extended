# How the SShield page is written

The page's words live in `site/content.mjs`, in English and in Arabic. Each language is written on its own, never
translated from the other. The copy rules at the top of that file still apply; this file holds the phrases that are
never written. `test/site.test.mjs` checks the page against them.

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
| "Pages without ads or trackers." | "Blocks ads and trackers in the Sadim browser, and stops phishing pages before they open." |
| "Community lists, compiled into one bundle." | "EasyList, uBlock Origin and Phishing.Database lists in one signed bundle." |
| "SShield: blocks ads, trackers and dangerous sites" | "SShield blocks ads, trackers and phishing pages in Sadim" |
| "Whether you're a developer or a browser user..." | "verifyEnvelope returns the manifest when a pinned key signed it, and null otherwise." |
