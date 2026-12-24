# SShield

SShield is an ad and tracker blocker from Saqr Tech (صقر تك), built into the Sadim browser. It blocks ads, trackers
and dangerous sites with signed lists, and it is open source under the Mozilla Public License 2.0. This repository holds the parts any product can use: the list engine, the format and signatures of the
list bundles, the tools that build and publish them, a crawler that finds new dangerous sites, and the product page.
The Sadim browser is the first client.

Signed lists are published about once a day at `https://sadim-shield.sqr.workers.dev/manifest.json`, today from a copy
of these workflows in the browser's repository (`docs/SHIELD.md` section 11 moves publishing here). The product page is
https://sshield.saqrcorp.tech/ (also answered at https://secure.sshield.workers.dev/).

## Where things live

| Path | What it is |
| --- | --- |
| `engine/` | Rust: the engine set over Brave's adblock crate, and the dangerous-site lookup by host and link hash |
| `accounts/` | Account protection any product can copy as is: password rules (NIST SP 800-63B-4, ASVS 5.0), breached passwords through Pwned Passwords with padding, failed-attempt limits per account and address, takeover signals as scores (`docs/ACCOUNTS.md`). WebCrypto and `fetch` only, runs on Workers and Node; types in `index.d.mts` |
| `profiles/` | Protection profiles for the five surfaces SShield protects, websites, apps, systems, accounts and services: every setting with its three levels, validation, per-target overrides and a digest (`docs/PROFILES.md`) |
| `lib/` | The bundle format, signature checks and limits (`rules.mjs`), look-alike address checks (`lookalike.mjs`, `brands.mjs`, generated), procedural selectors (`procedural.mjs`), the public addresses, contact and operator read from `server.json` (`hosts.mjs`). Plain modules, no packages |
| `tools/` | Fetch, clean, build, sign and check a bundle; the emergency file; the update feed; the deploys' Cloudflare account check (`cloudflare.mjs`) and host move (`set-host.mjs`). Each tool's header says how to run it |
| `sources.json`, `allowlist.txt`, `canaries.json` | The lists a bundle is built from, with each licence; hosts the dangerous lists never block whole; requests every bundle must block or allow |
| `server.json` | Where bundles are served, how often clients check, the report form's address, and the one place for Saqr Tech's public addresses, contact address and operator name (`canonical` holds addresses on Saqr Tech's own domain; it stays empty, since SShield keeps its workers.dev hosts) |
| `crawler/` | Renders suspicious sites in a locked-down headless Chromium and scores them (`docs/DETECTION.md`) |
| `crawler-worker/` | The crawler on a free Cloudflare Worker, with the public report form (`crawler-worker/README.md`) |
| `edge/` | SShield for any Cloudflare Worker: security headers, a request guard, a rate limit and a dangerous-link check (`edge/README.md`) |
| `mail/mta-sts/` | The MTA-STS policy for Saqr Tech's mail domain and the Worker that serves it |
| `baseline.json` | What Saqr Tech's zone, mail domain and sites must have; `tools/zone-baseline.mjs` applies it and `tools/site-audit.mjs` checks it daily (`docs/SECURITY-BASELINE.md`) |
| `site/` | The product page (`build.mjs` writes `site/dist/`) and its Worker for the waitlist (`site/worker/`, D1 migrations in `site/migrations/`) |
| `waitlist/features.json` | The waitlist's features; setting `open: true` makes the waitlist mail its confirmed sign-ups |
| `test/` | Node tests for all of the above; `test/vectors/` is shared with the Rust tests |
| `.github/workflows/` | Tests, publishing, the crawler and the page deploys, and the daily site audit |
| `docs/` | `SHIELD.md` (how the blocker, bundles and signing work), `ACCOUNTS.md` (account protection), `SECURITY-BASELINE.md` (how Saqr Tech's own sites, mail and dashboards are secured and watched), `DETECTION.md` (the crawler), `DEPENDENCIES.md`, `ROADMAP.md`, `LAUNCH-RUNBOOK.md` (the day Saqr Tech has its own domain), `HANDOVER.md` (for a new engineer taking SShield over: accounts, secrets, moves, risks), `WEBSITE-RESEARCH.md` (what the page takes from other product sites), `VOICE.md` (the phrases the page never uses), `research/` (dated research: 2026-12-14, how Google, Apple and Microsoft protect accounts and what Saqr ID should take from them; 2026-12-15, SShield against uBlock Origin and Brave Shields, measured; 2026-12-16, what people say about blockers and the page's tasks timed, task first) |

## Set up and test

Node 24 and Rust 1.94.1. The root has no npm packages.

```sh
node --test test/*.test.mjs        # rules, tools, accounts, site, waitlist
node tools/brands.mjs --check      # lib/brands.mjs matches crawler/data/brands.json
node tools/site-audit.mjs          # check Saqr Tech's live sites and mail domain
(cd engine && cargo test --locked)
(cd crawler && npm ci && npm test)
(cd crawler-worker && npm test)
```

Build a bundle by hand: `node tools/fetch.mjs lists`, then `node tools/build.mjs --lists lists --out dist`. Build the
page: `node site/build.mjs`.

## Deploy

Everything deploys from GitHub Actions on Cloudflare's free plan, and every deploy first checks that the account is
the one `server.json` names (`tools/cloudflare.mjs`):

- `shield-publish.yml`: scheduled every six hours (GitHub starts scheduled runs late or skips them, so a bundle
  arrives about once a day), fetches and builds the bundle with no secret, signs it in the `shield`
  environment and deploys the static Worker `sadim-shield` (`wrangler.toml`). Off until `SHIELD_PUBLISH_ENABLED`.
- `shield-site-deploy.yml`: the page and its waitlist Worker `secure` (`site/wrangler.toml`), daily and on a push
  that changes `site/`, `brand/` or `waitlist/`.
- `shield-crawler-deploy.yml` and `shield-crawler-feed.yml`: the crawler Worker and its feed. Off until
  `SHIELD_CRAWLER_ENABLED`.

Secrets, variables and the steps that move publishing here are in `docs/SHIELD.md` section 11. The private signing key
is never in this repository; its public half is `PINNED_KEYS` in `lib/rules.mjs`. What changes on the day Saqr Tech
has its own domain (a free redirect to the page; the lists and the report form stay on workers.dev, and every Worker
stays on its Cloudflare account) is `docs/LAUNCH-RUNBOOK.md`.

## Licence and the name

The code is under the Mozilla Public License 2.0 (`LICENSE`): use it, change it and ship it, in open or closed
products, and publish your changes to these files. Each list in a bundle keeps its own licence, named in
`sources.json` and `NOTICE`.

"SShield" and "Secured by SShield" are Saqr Tech's names. You may say your product uses SShield; showing the badge or
using the name for your own build follows `TRADEMARK.md`. Saqr Tech's hosted lists and services are used under the
community terms with the "Secured by SShield" badge shown, or under a contract without it (`COMMERCIAL.md`).

Security problems: `SECURITY.md`. Questions: hello@saqrcorp.tech.

---

<div dir="rtl" lang="ar">

# SShield

يحظر SShield الإعلانات والمتتبعات والمواقع الخطرة. وهو برنامج مفتوح المصدر من صقر تك، برخصة موزيلا العامة 2.0. في
هذا المستودع الأجزاء التي يستطيع أي منتج استخدامها: محرك القوائم، وصيغة حزم القوائم وتوقيعها، والأدوات التي تبنيها
وتنشرها، والزاحف الذي يكتشف المواقع الخطرة الجديدة، وصفحة المنتج. ومتصفح سديم أول من يستخدمه.

الحالة: الحاجب داخل المتصفح والزاحف مبنيان ومختبَران، وتُنشر القوائم الموقّعة مرةً في اليوم تقريبًا على
`https://sadim-shield.sqr.workers.dev/manifest.json` (من مستودع سديم إلى أن ينتقل النشر إلى هنا).
وفي `accounts/` حماية الحسابات: قواعد كلمات المرور، وفحص كلمات المرور المسرّبة، وحدود المحاولات الفاشلة، ومؤشرات الاستيلاء على الحساب (`docs/ACCOUNTS.md`). حماية المواقع والواجهات البرمجية مخطط لها في `docs/ROADMAP.md`.

صفحة المنتج: https://sshield.saqrcorp.tech/ (تُبنى من `site/`، وتجيب أيضًا على https://secure.sshield.workers.dev/).

## الترخيص والاسم

الشيفرة مرخّصة برخصة موزيلا العامة 2.0 (`LICENSE`): استخدمها وعدّلها وضمّنها في منتجات مفتوحة أو مغلقة، وانشر
تعديلاتك على هذه الملفات. كل قائمة في الحزمة تحتفظ برخصتها المذكورة في `sources.json` و`NOTICE`.

‏«SShield» و«Secured by SShield» اسمان لصقر تك. يمكنك أن تقول إن منتجك يستخدم SShield، أما عرض الشارة أو استخدام الاسم
لنسختك فيتبع `TRADEMARK.md`. تُستخدم القوائم والخدمات التي تستضيفها صقر تك وفق شروط المجتمع مع عرض شارة
«Secured by SShield»، أو بعقد من دونها (`COMMERCIAL.md`).

المشكلات الأمنية: `SECURITY.md`. الأسئلة: hello@saqrcorp.tech.

ما يتغيّر يوم يصير لصقر تك نطاقها الخاص (تحويل مجاني إلى الصفحة، وتبقى القوائم ونموذج البلاغ على workers.dev، ويبقى كل
Worker على حسابه في Cloudflare): `docs/LAUNCH-RUNBOOK.md`.

</div>
