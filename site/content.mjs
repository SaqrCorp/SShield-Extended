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
      title: "SShield: signed ad, tracker and phishing lists",
      description:
        "Ad, tracker and phishing lists, rebuilt every six hours and signed with Ed25519. Check the signature, then block.",
    },
    skip: "Skip to content",
    nav: { what: "Protection", how: "How it works", developers: "Developers", use: "Use" },
    switchLabel: "العربية",
    hero: {
      title: "Every rule, signed.",
      lead: "Ad, tracker and phishing lists, rebuilt every six hours. Your product checks one signature before it uses a single rule.",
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
      title: "What it stops.",
      lead: "One bundle. Everything a browser or an app needs.",
      items: [
        { title: "Ads and trackers, blocked.", text: "Community filter lists, merged into one bundle and matched on the device." },
        { title: "Phishing, stopped before it loads.", text: "Every page is checked on the device, by host and by link hash, before it opens." },
        {
          title: "Look-alikes, flagged.",
          text: "Addresses that imitate 117 brands are caught, from banks and payment services to telecoms and government sites.",
        },
        { title: "New threats, confirmed twice.", text: "A crawler opens suspect sites in a sealed browser. A site is listed only when two runs agree." },
        { title: "Mistakes, reviewed by a person.", text: "A site blocked by mistake goes to a person. A dangerous one goes to the crawler." },
      ],
    },
    privacy: {
      title: "What you open stays yours.",
      text: "Lists download whole. Every check runs on the device. No address you visit reaches SShield.",
      note: "A report keeps the host, its kind and the date. The sender stays a keyed hash, for about two days.",
    },
    how: {
      title: "Rebuilt every six hours.",
      lead: "In public workflows anyone can read.",
      steps: [
        { title: "Fetch", text: "14 lists, each with its licence on record." },
        { title: "Clean", text: "Hosts that must never be blocked whole come out." },
        { title: "Test", text: "Fixed checks pass, or nothing ships." },
        { title: "Sign", text: "Each list named by its sha256. The manifest signed with Ed25519." },
        { title: "Publish", text: "A bundle every six hours. An emergency file, checked every 30 minutes." },
      ],
    },
    developers: {
      title: "Verify, then block.",
      lead: "Plain JavaScript modules, no packages. verifyEnvelope returns the manifest only when a pinned key signed it.",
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
      title: "Free, with the badge.",
      lead: "Use the hosted lists at no cost. Show the badge, unchanged, where your users can see it.",
      contract: "Lists without the badge come under a contract. Its terms are a draft. Nothing is on sale yet.",
      badgeRules: "Badge rules",
      code: "The code, MPL-2.0",
      draft: "Contract draft",
      alt: "Secured by SShield",
      file: "/badge/secured-by-sshield.svg",
      width: 184,
      height: 36,
    },
    next: {
      title: "Next.",
      lead: "Planned. Not built yet.",
      items: [
        {
          title: "Site and API protection",
          text: "Rate limits, proof of work and honeypots for Cloudflare Workers, on the free plan.",
        },
        { title: "Account protection", text: "Breached-password checks, passkeys and signs of a takeover." },
      ],
      link: "Read the roadmap",
    },
    footer: {
      made: "SShield is made by {company}.",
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
      title: "SShield: قوائم موقّعة للإعلانات والمتتبعات والتصيّد",
      description:
        "قوائم الإعلانات والمتتبعات والتصيّد، تُبنى كل ست ساعات وتُوقَّع بمفتاح Ed25519. تحقّق من التوقيع، ثم احجب.",
    },
    skip: "انتقل إلى المحتوى",
    nav: { what: "الحماية", how: "آلية العمل", developers: "للمطوّرين", use: "الاستخدام" },
    switchLabel: "English",
    hero: {
      title: "حمايةٌ تُثبت نفسها.",
      lead: "قوائم الإعلانات والمتتبعات والتصيّد، تُبنى من جديد كل ست ساعات. يتحقق منتجك من توقيعٍ واحد قبل أن يستخدم أي قاعدة.",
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
      title: "ما يحجبه.",
      lead: "حزمةٌ واحدة، فيها كل ما يحتاجه متصفح أو تطبيق.",
      items: [
        { title: "الإعلانات والمتتبعات، محجوبة.", text: "قوائم ترشيح مجتمعية في حزمة واحدة، تُطابَق على الجهاز." },
        { title: "التصيّد، يُوقَف قبل أن يُفتح.", text: "تُفحص كل صفحة على الجهاز، بنطاقها وببصمة رابطها، قبل أن تُفتح." },
        {
          title: "المواقع المنتحِلة، مكشوفة.",
          text: "تُرصد العناوين التي تنتحل 117 علامة، من البنوك وخدمات الدفع إلى شركات الاتصالات والمواقع الحكومية.",
        },
        { title: "التهديد الجديد، يُؤكَّد مرتين.", text: "يفتح زاحفٌ المواقع المشبوهة في متصفح معزول، ولا يُدرجها إلا إذا اتفقت جولتان." },
        { title: "الخطأ، يراجعه إنسان.", text: "الموقع المحجوب خطأً يراجعه شخص، والموقع الخطر يفحصه الزاحف." },
      ],
    },
    privacy: {
      title: "ما تفتحه يبقى لك.",
      text: "تُنزَّل القوائم كاملة، ويجري كل فحص على جهازك، فلا يصل إلى SShield عنوانٌ تزوره.",
      note: "يحفظ البلاغ النطاق ونوعه وتاريخه، ويبقى المُرسِل بصمةً بمفتاح سري نحو يومين.",
    },
    how: {
      title: "تتجدد كل ست ساعات.",
      lead: "في مسارات عمل علنية، يقرؤها كل أحد.",
      steps: [
        { title: "الجلب", text: "14 قائمة، لكلٍّ منها رخصة مسجّلة." },
        { title: "التنظيف", text: "تخرج النطاقات التي لا يجوز حجبها كاملة." },
        { title: "الاختبار", text: "فحوصٌ ثابتة، إن لم تنجح فلا نشر." },
        { title: "التوقيع", text: "لكل قائمة بصمتها sha256، والبيان موقّع بمفتاح Ed25519." },
        { title: "النشر", text: "حزمة كل ست ساعات، وملف طوارئ يُفحص كل 30 دقيقة." },
      ],
    },
    developers: {
      title: "تحقّق، ثم احجب.",
      lead: "وحدات JavaScript بسيطة بلا حزم خارجية. لا تُرجع الدالة verifyEnvelope البيان إلا إذا وقّعه مفتاحٌ مثبّت.",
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
      title: "مجانًا، مع الشارة.",
      lead: "استخدم القوائم المستضافة بلا مقابل، واعرض الشارة كما هي حيث يراها مستخدموك.",
      contract: "القوائم بلا شارة تكون بعقد، وشروطه ما زالت مسودة. لا شيء معروض للبيع بعد.",
      badgeRules: "قواعد الشارة",
      code: "الشيفرة، MPL-2.0",
      draft: "مسودة العقد",
      alt: "محمي بـ SShield",
      file: "/badge/secured-by-sshield-ar.svg",
      width: 168,
      height: 36,
    },
    next: {
      title: "التالي.",
      lead: "مخطّط له، لم يُبنَ بعد.",
      items: [
        {
          title: "حماية المواقع والواجهات البرمجية",
          text: "حدود للطلبات وإثبات عمل وأفخاخ للروبوتات على Cloudflare Workers، ضمن الخطة المجانية.",
        },
        { title: "حماية الحسابات", text: "فحص كلمات المرور المسرّبة، ومفاتيح المرور، وعلامات الاستيلاء على الحساب." },
      ],
      link: "اقرأ خطة العمل",
    },
    footer: {
      made: "SShield من صنع {company}.",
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
