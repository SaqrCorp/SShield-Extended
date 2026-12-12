# SShield

SShield blocks ads, trackers and dangerous sites. Saqr Tech publishes it as open source under the Mozilla Public
License 2.0. Its crawler finds new dangerous sites. This repository holds the parts any product can use: the list
engine, the rules for signed list bundles, the crawler that judges suspicious sites, and the tools that publish the
lists. Sadim, Saqr Tech's browser, uses it.

Status: the browser blocker and the crawler are built and tested, and signed lists are published every six hours at
`https://sadim-shield.sqr.workers.dev/manifest.json` (from SaqrCorp/SadimBrowser's workflows until publishing moves
here). Protection for sites, APIs and accounts is planned (`docs/ROADMAP.md`).

The product page is https://secure.sshield.workers.dev/ (built from `site/`).

## What is here

| Path | What it is |
| --- | --- |
| `engine/` | The engine set over Brave's adblock-rust (MPL-2.0), and the dangerous-site lookup by host and link hash. `cargo test` |
| `lib/` | The bundle format, signature checks and limits (`rules.mjs`), look-alike address checks (`lookalike.mjs`, `brands.mjs`), procedural selectors (`procedural.mjs`). Plain JavaScript modules, no packages |
| `sources.json`, `allowlist.txt`, `canaries.json` | The lists a bundle is built from, with each list's licence; the hosts the dangerous lists never block whole; the checks every bundle must pass |
| `tools/` | Fetch, clean, build, sign and check a bundle; the emergency file; the update feed |
| `crawler/` | Renders suspicious sites in a headless browser and scores them (`docs/DETECTION.md`) |
| `crawler-worker/` | The crawler on a Cloudflare Worker's free plan, with the public report form |
| `server.json` | Where bundles are served and how often a client checks |
| `test/` | `node --test test/*.test.mjs` |

## Use it

- **Read the lists in a product.** Download `manifest.json` from the server in `server.json`, check its signature
  against `PINNED_KEYS` with `verifyEnvelope` from `lib/rules.mjs`, then fetch each list by its hash.
- **Build a bundle yourself.** `node tools/fetch.mjs lists`, then `node tools/build.mjs` (see the header of each tool).
- **Run the tests.** Node 24: `node --test test/*.test.mjs`. Rust 1.94: `cargo test` in `engine/`.

## Licence and the name

The code is under the Mozilla Public License 2.0 (`LICENSE`): use it, change it and ship it, in open or closed
products, and publish your changes to these files. Each list in a bundle keeps its own licence, named in
`sources.json` and `NOTICE`.

"SShield" and "Secured by SShield" are Saqr Tech's names. You may say your product uses SShield; showing the badge or
using the name for your own build follows `TRADEMARK.md`. Saqr Tech's hosted lists and services are used under the
community terms with the "Secured by SShield" badge shown, or under a contract without it (`COMMERCIAL.md`).

Security problems: `SECURITY.md`. Questions: saqrcorp@gmail.com.

---

<div dir="rtl" lang="ar">

# SShield

يحجب SShield الإعلانات والمتتبّعات والمواقع الخطرة. تنشره صقر تك مفتوح المصدر برخصة موزيلا العامة 2.0، ويكتشف زاحفه
المواقع الخطرة الجديدة. في هذا المستودع الأجزاء التي يستطيع أي منتج استخدامها: محرك القوائم، وقواعد حزم القوائم
الموقّعة، والزاحف الذي يفحص المواقع المشبوهة، والأدوات التي تنشر القوائم. ويستخدمه سديم، متصفح صقر تك.

الحالة: الحاجب داخل المتصفح والزاحف مبنيان ومختبَران، وتُنشر القوائم الموقّعة كل ست ساعات على
`https://sadim-shield.sqr.workers.dev/manifest.json` (من مستودع سديم إلى أن ينتقل النشر إلى هنا).
حماية المواقع والواجهات البرمجية والحسابات مخطط لها في `docs/ROADMAP.md`.

صفحة المنتج: https://secure.sshield.workers.dev/ (تُبنى من `site/`).

## الترخيص والاسم

الشيفرة مرخّصة برخصة موزيلا العامة 2.0 (`LICENSE`): استخدمها وعدّلها وضمّنها في منتجات مفتوحة أو مغلقة، وانشر
تعديلاتك على هذه الملفات. كل قائمة في الحزمة تحتفظ برخصتها المذكورة في `sources.json` و`NOTICE`.

‏«SShield» و«Secured by SShield» اسمان لصقر تك. يمكنك أن تقول إن منتجك يستخدم SShield، أما عرض الشارة أو استخدام الاسم
لنسختك فيتبع `TRADEMARK.md`. تُستخدم القوائم والخدمات التي تستضيفها صقر تك وفق شروط المجتمع مع عرض شارة
«Secured by SShield»، أو بعقد من دونها (`COMMERCIAL.md`).

المشكلات الأمنية: `SECURITY.md`. الأسئلة: saqrcorp@gmail.com.

</div>
