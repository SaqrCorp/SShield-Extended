/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Every word on the SShield page, in English and Arabic (written natively,
// not translated). site/build.mjs renders both; test/site.test.mjs checks
// that the two have the same keys and that no claim names a product that is
// not public yet. Numbers come from sources.json, server.json, lib/rules.mjs
// and crawler/data/brands.json; update them together.

export const SITE = "https://secure.sshield.workers.dev/";
export const REPO = "https://github.com/SaqrCorp/SShield-Extended";
export const EMAIL = "saqrcorp@gmail.com";
// The bundle that is live today. Publishing moves to the host in server.json
// once this repository signs the bundles (AGENTS.md section 7).
export const LIVE_MANIFEST = "https://sadim-shield.sqr.workers.dev/manifest.json";

const file = path => `${REPO}/blob/main/${path}`;

export const LINKS = {
  repo: REPO,
  manifest: LIVE_MANIFEST,
  rules: file("lib/rules.mjs"),
  trademark: file("TRADEMARK.md"),
  commercial: file("COMMERCIAL.md"),
  security: file("SECURITY.md"),
  roadmap: file("docs/ROADMAP.md"),
  sources: file("sources.json"),
  licence: file("LICENSE"),
  email: `mailto:${EMAIL}`,
};

export const CODE = `import { verifyEnvelope, PINNED_KEYS, LIMITS } from "./lib/rules.mjs";

const res = await fetch("${LIVE_MANIFEST}");
const signed = await verifyEnvelope(await res.text(), PINNED_KEYS, LIMITS.manifestBytes);
if (!signed) throw new Error("not signed by a pinned key");

// signed.payload is the manifest: fetch each list by its sha256.
console.log(signed.payload.issued, signed.payload.lists.map(list => list.id));`;

export const content = {
  en: {
    lang: "en",
    dir: "ltr",
    path: "/",
    meta: {
      title: "SShield: ad, tracker and dangerous-site blocking by Saqr Tech",
      description:
        "SShield blocks ads, trackers and dangerous sites. Saqr Tech publishes it as open source under MPL-2.0. Its lists are rebuilt every six hours and signed with Ed25519.",
    },
    skip: "Skip to content",
    nav: { what: "Protection", how: "How it works", developers: "Developers", use: "Licence" },
    switchLabel: "العربية",
    hero: {
      title: "SShield blocks ads, trackers and dangerous sites.",
      lead: "Saqr Tech publishes it as open source under MPL-2.0. The lists are rebuilt every six hours and signed with Ed25519, and a product checks the signature before it uses any rule.",
      primary: "Read the code",
      secondary: "Live manifest",
      live: "Live since 12 December 2026.",
    },
    demo: {
      label: "A news page with SShield's lists applied: the signature is checked, then two ads and a tracker are blocked.",
      address: "news.example",
      check: "Signature checked",
      ad: "Ad",
      blocked: "Ad blocked",
      tracker: "tracker.example/pixel.gif",
      trackerBlocked: "Tracker blocked",
      count: "{n} blocked on this page",
    },
    what: {
      title: "What it blocks",
      lead: "The lists come in one signed bundle that a browser or an app reads.",
      items: [
        { title: "Ads and trackers", text: "Community filter lists are merged into one bundle and matched on the device." },
        { title: "Phishing", text: "Each page is checked on the device, by host and by link hash, before it opens." },
        {
          title: "Look-alike addresses",
          text: "Addresses that imitate 117 brands are flagged, from banks and payment services to telecoms and government sites.",
        },
        { title: "New dangerous sites", text: "A crawler opens suspect sites in a sealed browser. A site is not listed until two runs agree." },
        { title: "Reported mistakes", text: "A site blocked by mistake is reviewed by a person. A reported dangerous site goes to the crawler." },
      ],
    },
    privacy: {
      title: "Checks run on the device.",
      text: "Lists download whole, and every check runs on the device. SShield receives no address you visit.",
      note: "A report keeps the host, its kind and the date. The sender stays a keyed hash, for about two days.",
    },
    how: {
      title: "The lists are rebuilt every six hours.",
      lead: "The build runs in public workflows that anyone can read.",
      steps: [
        { title: "Fetch", text: "14 lists, each with its licence on record." },
        { title: "Clean", text: "Hosts that must never be blocked whole are removed." },
        { title: "Test", text: "A bundle that fails a fixed check is not published." },
        { title: "Sign", text: "Each list named by its sha256. The manifest signed with Ed25519." },
        { title: "Publish", text: "A bundle every six hours. An emergency file, checked every 30 minutes." },
      ],
    },
    developers: {
      title: "A client verifies each bundle before it blocks.",
      lead: "The checks are plain JavaScript modules with no packages. verifyEnvelope returns the manifest when a pinned key signed it, and null otherwise.",
      checksTitle: "A client refuses any bundle that is not",
      checks: [
        "signed by a pinned Ed25519 key",
        "issued in the last 7 days",
        "inside its expiry",
        "carrying a dangerous-site list that is not empty",
        "a match for every list's sha256",
      ],
      link: "Read lib/rules.mjs",
      codeLabel: "JavaScript",
    },
    use: {
      title: "Licence and terms",
      lead: "The code is open source under MPL-2.0. A product that uses the hosted lists under the community terms shows the badge, unchanged, where its users can see it.",
      contract: "Use of the hosted lists without the badge comes under a contract. Its terms are a draft. Nothing is on sale yet.",
      badgeRules: "Badge rules",
      code: "The code, MPL-2.0",
      draft: "Contract draft",
      alt: "Secured by SShield",
      file: "/badge/secured-by-sshield.svg",
      width: 184,
      height: 36,
    },
    next: {
      title: "Planned",
      lead: "These are planned and not built yet.",
      items: [
        {
          title: "Site and API protection",
          text: "Rate limits, proof of work and honeypots for sites on Cloudflare Workers.",
        },
        { title: "Account protection", text: "Breached-password checks, passkeys and signs of a takeover." },
      ],
      link: "Read the roadmap",
    },
    footer: {
      made: "SShield is an open source tool published by {company}.",
      family: "More from Saqr Tech",
      company: { label: "Saqr Tech", href: "https://saqrtech.sqr.workers.dev/en/" },
      wasl: { label: "Wasl, our assistant", href: "https://wasl.sqr.workers.dev/welcome" },
      nour: { label: "Nour, our search", href: "https://search.nourengine.workers.dev/?hl=en" },
      code: "Code",
      security: "Report a security problem",
      trademark: "Name and badge",
      commercial: "Contracts (draft)",
      contact: "Contact",
      copyright: "© 2026 Saqr Tech",
    },
    notFound: { title: "Page not found", text: "This address is not on the SShield page.", back: "Go to the SShield page" },
  },

  ar: {
    lang: "ar",
    dir: "rtl",
    path: "/ar/",
    meta: {
      title: "SShield: حجب الإعلانات والمتتبّعات والمواقع الخطرة من صقر تك",
      description:
        "يحجب SShield الإعلانات والمتتبّعات والمواقع الخطرة. تنشره صقر تك مفتوح المصدر برخصة MPL-2.0. تُبنى قوائمه من جديد كل ست ساعات وتُوقَّع بمفتاح Ed25519.",
    },
    skip: "انتقل إلى المحتوى",
    nav: { what: "الحماية", how: "آلية العمل", developers: "للمطوّرين", use: "الرخصة" },
    switchLabel: "English",
    hero: {
      title: "يحجب SShield الإعلانات والمتتبّعات والمواقع الخطرة.",
      lead: "تنشره صقر تك مفتوح المصدر برخصة MPL-2.0. تُبنى القوائم من جديد كل ست ساعات وتُوقَّع بمفتاح Ed25519، ويتحقق المنتج من التوقيع قبل أن يستخدم أي قاعدة.",
      primary: "اقرأ الشيفرة",
      secondary: "ملف البيان الحالي",
      live: "تعمل منذ 12 ديسمبر 2026.",
    },
    demo: {
      label: "صفحة أخبار عليها قوائم SShield: يُفحص التوقيع، ثم يُحجب إعلانان ومتتبّع.",
      address: "news.example",
      check: "التوقيع سليم",
      ad: "إعلان",
      blocked: "حُجب إعلان",
      tracker: "tracker.example/pixel.gif",
      trackerBlocked: "حُجب متتبّع",
      count: "حُجب {n} في هذه الصفحة",
    },
    what: {
      title: "ما يحجبه",
      lead: "تأتي القوائم في حزمة واحدة موقّعة يقرؤها المتصفح أو التطبيق.",
      items: [
        { title: "الإعلانات والمتتبّعات", text: "تُجمع قوائم الترشيح المجتمعية في حزمة واحدة وتُطابَق على الجهاز." },
        { title: "التصيّد", text: "تُفحص كل صفحة على الجهاز، بنطاقها وببصمة رابطها، قبل أن تُفتح." },
        {
          title: "العناوين المنتحِلة",
          text: "تُرصد العناوين التي تنتحل 117 علامة، من البنوك وخدمات الدفع إلى شركات الاتصالات والمواقع الحكومية.",
        },
        { title: "المواقع الخطرة الجديدة", text: "يفتح زاحفٌ المواقع المشبوهة في متصفح معزول، ولا يُدرج موقعًا حتى تتفق عليه جولتان." },
        { title: "البلاغات عن الأخطاء", text: "الموقع المحجوب خطأً يراجعه شخص، والموقع الخطر المبلَّغ عنه يفحصه الزاحف." },
      ],
    },
    privacy: {
      title: "يجري الفحص على الجهاز.",
      text: "تُنزَّل القوائم كاملة، ويجري كل فحص على الجهاز، ولا يصل إلى SShield أي عنوان تزوره.",
      note: "يحفظ البلاغ النطاق ونوعه وتاريخه، ويبقى المُرسِل بصمةً بمفتاح سري نحو يومين.",
    },
    how: {
      title: "تُبنى القوائم من جديد كل ست ساعات.",
      lead: "يجري البناء في مسارات عمل علنية يستطيع أي أحد قراءتها.",
      steps: [
        { title: "الجلب", text: "14 قائمة، لكلٍّ منها رخصة مسجّلة." },
        { title: "التنظيف", text: "تخرج النطاقات التي لا يجوز حجبها كاملة." },
        { title: "الاختبار", text: "لا تُنشر حزمة تفشل في أي فحص ثابت." },
        { title: "التوقيع", text: "لكل قائمة بصمتها sha256، والبيان موقّع بمفتاح Ed25519." },
        { title: "النشر", text: "حزمة كل ست ساعات، وملف طوارئ يُفحص كل 30 دقيقة." },
      ],
    },
    developers: {
      title: "يتحقق العميل من كل حزمة قبل أن يحجب.",
      lead: "الفحوص وحدات JavaScript بسيطة بلا حزم خارجية. تُرجع الدالة verifyEnvelope البيان إذا وقّعه مفتاحٌ مثبّت، وتُرجع null في غير ذلك.",
      checksTitle: "يرفض العميل أي حزمة ما لم تكن",
      checks: [
        "موقّعة بمفتاح Ed25519 مثبّت",
        "صادرة خلال آخر 7 أيام",
        "سارية لم تنتهِ صلاحيتها",
        "تحمل قائمة مواقع خطرة غير فارغة",
        "مطابِقة لبصمة sha256 لكل قائمة",
      ],
      link: "اقرأ lib/rules.mjs",
      codeLabel: "JavaScript",
    },
    use: {
      title: "الرخصة والشروط",
      lead: "الشيفرة مفتوحة المصدر برخصة MPL-2.0. المنتج الذي يستخدم القوائم المستضافة وفق شروط المجتمع يعرض الشارة كما هي حيث يراها مستخدموه.",
      contract: "استخدام القوائم المستضافة بلا شارة يكون بعقد، وشروطه ما زالت مسودة. لا شيء معروض للبيع بعد.",
      badgeRules: "قواعد الشارة",
      code: "الشيفرة، MPL-2.0",
      draft: "مسودة العقد",
      alt: "محمي بـ SShield",
      file: "/badge/secured-by-sshield-ar.svg",
      width: 168,
      height: 36,
    },
    next: {
      title: "المخطّط له",
      lead: "هذه مخطّط لها ولم تُبنَ بعد.",
      items: [
        {
          title: "حماية المواقع والواجهات البرمجية",
          text: "حدود للطلبات وإثبات عمل وأفخاخ للروبوتات، للمواقع التي تعمل على Cloudflare Workers.",
        },
        { title: "حماية الحسابات", text: "فحص كلمات المرور المسرّبة، ومفاتيح المرور، وعلامات الاستيلاء على الحساب." },
      ],
      link: "اقرأ خطة العمل",
    },
    footer: {
      made: "SShield أداة مفتوحة المصدر تنشرها {company}.",
      family: "المزيد من صقر تك",
      company: { label: "صقر تك", href: "https://saqrtech.sqr.workers.dev/ar/" },
      wasl: { label: "وصل، مساعدنا", href: "https://wasl.sqr.workers.dev/welcome?lang=ar" },
      nour: { label: "نور، محرّك بحثنا", href: "https://search.nourengine.workers.dev/?hl=ar" },
      code: "الشيفرة",
      security: "الإبلاغ عن مشكلة أمنية",
      trademark: "الاسم والشارة",
      commercial: "العقود (مسودة)",
      contact: "تواصل معنا",
      copyright: "© 2026 صقر تك",
    },
    notFound: { title: "الصفحة غير موجودة", text: "هذا العنوان ليس ضمن صفحة SShield.", back: "اذهب إلى صفحة SShield" },
  },
};
