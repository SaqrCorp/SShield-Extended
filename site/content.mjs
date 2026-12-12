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
      title: "SShield: signed ad, tracker and dangerous-site lists",
      description:
        "SShield publishes ad, tracker and dangerous-site lists as signed bundles every six hours. Any product can check a bundle with one public key before it uses it.",
    },
    skip: "Skip to content",
    nav: { what: "Features", how: "How it works", developers: "Developers", use: "Use it" },
    switchLabel: "العربية",
    hero: {
      eyebrow: "SShield by Saqr Tech",
      title: "Blocklists you can check before you trust them.",
      lead:
        "SShield publishes ad, tracker and dangerous-site lists as signed bundles every six hours. Any product can verify a bundle with one public key before it uses a single rule.",
      primary: "View the code",
      secondary: "Open the live manifest",
      live: "Live: a new bundle every six hours since 12 December 2026.",
      cardTitle: "What every client checks",
      checks: [
        "Signed by a pinned Ed25519 key",
        "Issued in the last 7 days",
        "Not past its expiry",
        "The dangerous-site list is not empty",
        "Every list matches its sha256",
      ],
    },
    facts: [
      { value: "14", label: "lists from community sources" },
      { value: "6 h", label: "between bundles" },
      { value: "Ed25519", label: "signature on every bundle" },
      { value: "MPL-2.0", label: "open source code" },
    ],
    what: {
      title: "What SShield does",
      lead: "One signed bundle carries everything a browser or an app needs to block what harms its users.",
      items: [
        {
          icon: "layers",
          title: "Ads and trackers",
          text: "Community filter lists, built into one bundle and read by a list engine on the device.",
        },
        {
          icon: "shield-check",
          title: "Dangerous sites",
          text: "Phishing hosts and links are checked on the device, by host and by link hash, before the page opens.",
        },
        {
          icon: "scan-search",
          title: "New threats, found",
          text: "A crawler opens suspicious sites in a locked-down browser and lists a site only after two runs agree.",
        },
        {
          icon: "flag",
          title: "Reports from people",
          text: "Reports of a dangerous site go to the crawler. Reports of a site blocked by mistake go to a person.",
        },
      ],
    },
    arabic: {
      title: "Built for Arabic sites",
      lead: "Most filter lists are written for English pages. SShield adds what Arabic users meet every day.",
      items: [
        {
          icon: "languages",
          title: "The Arabic list for everyone",
          text: "The Arabic ad and tracker list is on whatever language the browser uses.",
        },
        {
          icon: "fingerprint-pattern",
          title: "Look-alike addresses",
          text: "Addresses that imitate 117 names from the region, such as banks, telecoms and government services, are flagged.",
        },
        {
          icon: "globe",
          title: "Arabic and English, equal",
          text: "The report form and this page are written in both languages.",
        },
      ],
    },
    how: {
      title: "How a bundle is made",
      lead: "The same steps run every six hours, in public workflows anyone can read.",
      steps: [
        { icon: "server", title: "Fetch", text: "14 lists are downloaded from their sources, each with its licence on record." },
        {
          icon: "badge-check",
          title: "Clean and test",
          text: "Hosts that must never be blocked whole are removed, and fixed checks must pass before anything is published.",
        },
        { icon: "signature", title: "Sign", text: "The manifest names every list by its sha256 and is signed with Ed25519." },
        {
          icon: "timer",
          title: "Publish",
          text: "A new bundle every six hours, and an emergency file checked every 30 minutes for urgent changes.",
        },
      ],
    },
    privacy: {
      title: "Private by design",
      items: [
        {
          icon: "eye-off",
          title: "Checks stay on the device",
          text: "Lists are downloaded whole. The addresses you open are never sent to SShield to be checked.",
        },
        {
          icon: "lock-keyhole",
          title: "Reports keep little",
          text: "A report keeps the host, its kind and the date. The sender's address is kept only as a keyed hash, for about two days.",
        },
        {
          icon: "zap",
          title: "Limits against abuse",
          text: "Turnstile and five reports per address a day keep the form from being flooded.",
        },
      ],
    },
    developers: {
      title: "Verify a bundle in a few lines",
      lead:
        "The rules are plain JavaScript modules with no packages. verifyEnvelope returns the manifest only when a pinned key signed it.",
      link: "Read lib/rules.mjs",
      codeLabel: "JavaScript",
    },
    use: {
      title: "Use SShield",
      lead: "The hosted lists are free with the badge shown. Nothing is on sale yet.",
      plans: [
        {
          name: "Community",
          tag: "Available now",
          price: "Free",
          items: ["Signed lists every six hours", "Ad, tracker and dangerous-site lists", "Show the \"Secured by SShield\" badge"],
          cta: "Read the badge rules",
          href: "trademark",
          primary: true,
        },
        {
          name: "Contract",
          tag: "Planned",
          price: "Not on sale yet",
          items: ["Lists without the badge", "More, under a written contract", "The terms are a draft"],
          cta: "Read the draft",
          href: "commercial",
        },
        {
          name: "The code",
          tag: "Available now",
          price: "MPL-2.0",
          items: ["The list engine and the bundle rules", "The crawler and the report form", "Build and sign your own bundles"],
          cta: "View the code",
          href: "repo",
        },
      ],
    },
    badge: {
      title: "The badge",
      lead: "Show it unchanged, where visitors can see it, when your product uses SShield's hosted lists.",
      alt: "Secured by SShield",
      file: "/badge/secured-by-sshield.svg",
      width: 184,
      height: 36,
      rules: "Read the badge rules",
    },
    roadmap: {
      title: "What comes next",
      lead: "Plans, not results.",
      now: "Live",
      planned: "Planned",
      items: [
        { state: "now", title: "Signed lists", text: "Ad, tracker and dangerous-site lists, every six hours." },
        {
          state: "planned",
          title: "Site and API protection",
          text: "Rate limits, proof of work and honeypots for Cloudflare Workers, on the free plan.",
        },
        {
          state: "planned",
          title: "Account protection",
          text: "Breached-password checks, passkeys and signs of an account takeover.",
        },
      ],
      link: "Read the roadmap",
    },
    footer: {
      made: "SShield is made by Saqr Tech.",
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
      title: "SShield: قوائم موقّعة للإعلانات والمتتبعات والمواقع الخطرة",
      description:
        "ينشر SShield قوائم الإعلانات والمتتبعات والمواقع الخطرة في حزم موقّعة كل ست ساعات، ويستطيع أي منتج التحقق من الحزمة بمفتاح عام واحد قبل استخدامها.",
    },
    skip: "انتقل إلى المحتوى",
    nav: { what: "المزايا", how: "آلية العمل", developers: "للمطوّرين", use: "الاستخدام" },
    switchLabel: "English",
    hero: {
      eyebrow: "SShield من صقر تك",
      title: "قوائم حجب تتحقق منها قبل أن تثق بها.",
      lead:
        "ينشر SShield قوائم الإعلانات والمتتبعات والمواقع الخطرة في حزم موقّعة كل ست ساعات. يستطيع أي منتج التحقق من الحزمة بمفتاح عام واحد قبل أن يستخدم أي قاعدة منها.",
      primary: "اطّلع على الشيفرة",
      secondary: "افتح ملف البيان الحالي",
      live: "يعمل الآن: حزمة جديدة كل ست ساعات منذ 12 ديسمبر 2026.",
      cardTitle: "ما يتحقق منه كل عميل",
      checks: [
        "موقّعة بمفتاح Ed25519 مثبّت",
        "صادرة خلال آخر 7 أيام",
        "لم تنتهِ صلاحيتها",
        "قائمة المواقع الخطرة ليست فارغة",
        "كل قائمة تطابق بصمتها sha256",
      ],
    },
    facts: [
      { value: "14", label: "قائمة من مصادر مجتمعية" },
      { value: "6 ساعات", label: "بين كل حزمة والتي تليها" },
      { value: "Ed25519", label: "توقيع على كل حزمة" },
      { value: "MPL-2.0", label: "شيفرة مفتوحة المصدر" },
    ],
    what: {
      title: "ماذا يفعل SShield",
      lead: "حزمة واحدة موقّعة تحمل كل ما يحتاجه متصفح أو تطبيق ليحجب ما يضر مستخدميه.",
      items: [
        {
          icon: "layers",
          title: "الإعلانات والمتتبعات",
          text: "قوائم ترشيح مجتمعية تُجمع في حزمة واحدة، ويقرؤها محرك القوائم على الجهاز نفسه.",
        },
        {
          icon: "shield-check",
          title: "المواقع الخطرة",
          text: "تُفحص نطاقات التصيّد وروابطه على الجهاز، بالنطاق وببصمة الرابط، قبل أن تُفتح الصفحة.",
        },
        {
          icon: "scan-search",
          title: "اكتشاف التهديدات الجديدة",
          text: "يفتح زاحفٌ المواقعَ المشبوهة في متصفح معزول، ولا يُدرج موقعًا إلا بعد أن تتفق جولتان من الفحص.",
        },
        {
          icon: "flag",
          title: "بلاغات من الناس",
          text: "يذهب البلاغ عن موقع خطر إلى الزاحف، ويراجع شخصٌ البلاغ عن موقع حُجب خطأً.",
        },
      ],
    },
    arabic: {
      title: "مصمّم للمواقع العربية",
      lead: "أغلب قوائم الترشيح مكتوبة للصفحات الإنجليزية، ويضيف SShield ما يصادفه المستخدم العربي كل يوم.",
      items: [
        {
          icon: "languages",
          title: "القائمة العربية للجميع",
          text: "قائمة الإعلانات والمتتبعات العربية مفعّلة أيًّا كانت لغة المتصفح.",
        },
        {
          icon: "fingerprint-pattern",
          title: "العناوين المقلّدة",
          text: "تُرصد العناوين التي تقلّد 117 اسمًا من المنطقة، مثل البنوك وشركات الاتصالات والخدمات الحكومية.",
        },
        {
          icon: "globe",
          title: "العربية والإنجليزية على قدم المساواة",
          text: "نموذج البلاغ وهذه الصفحة مكتوبان باللغتين.",
        },
      ],
    },
    how: {
      title: "كيف تُصنع الحزمة",
      lead: "تتكرر الخطوات نفسها كل ست ساعات، في مسارات عمل علنية يستطيع أي شخص قراءتها.",
      steps: [
        { icon: "server", title: "الجلب", text: "تُنزَّل 14 قائمة من مصادرها، ولكل منها رخصة مسجّلة." },
        {
          icon: "badge-check",
          title: "التنظيف والاختبار",
          text: "تُحذف النطاقات التي لا يجوز حجبها بالكامل، ويجب أن تجتاز الحزمة فحوصًا ثابتة قبل أي نشر.",
        },
        { icon: "signature", title: "التوقيع", text: "يذكر ملف البيان كل قائمة ببصمتها sha256، ويُوقَّع بمفتاح Ed25519." },
        {
          icon: "timer",
          title: "النشر",
          text: "حزمة جديدة كل ست ساعات، وملف طوارئ يُفحص كل 30 دقيقة للتغييرات العاجلة.",
        },
      ],
    },
    privacy: {
      title: "الخصوصية من الأساس",
      items: [
        {
          icon: "eye-off",
          title: "الفحص يبقى على جهازك",
          text: "تُنزَّل القوائم كاملة، ولا تُرسَل العناوين التي تفتحها إلى SShield لفحصها.",
        },
        {
          icon: "lock-keyhole",
          title: "البلاغ يحفظ القليل",
          text: "يحفظ البلاغ النطاق ونوعه وتاريخه، ويُحفظ عنوان المرسل بصيغة بصمة بمفتاح سري لمدة يومين تقريبًا.",
        },
        {
          icon: "zap",
          title: "حدود ضد الإساءة",
          text: "يحمي Turnstile وحدُّ خمسة بلاغات يوميًا لكل عنوان النموذجَ من الإغراق.",
        },
      ],
    },
    developers: {
      title: "تحقّق من الحزمة في بضعة أسطر",
      lead: "القواعد وحدات JavaScript بسيطة بلا حزم خارجية، وتُرجع الدالة verifyEnvelope ملف البيان فقط إذا وقّعه مفتاح مثبّت.",
      link: "اقرأ lib/rules.mjs",
      codeLabel: "JavaScript",
    },
    use: {
      title: "استخدم SShield",
      lead: "القوائم المستضافة مجانية مع عرض الشارة، ولا شيء معروض للبيع بعد.",
      plans: [
        {
          name: "المجتمع",
          tag: "متاح الآن",
          price: "مجانًا",
          items: ["قوائم موقّعة كل ست ساعات", "قوائم الإعلانات والمتتبعات والمواقع الخطرة", "اعرض شارة «محمي بـ SShield»"],
          cta: "اقرأ قواعد الشارة",
          href: "trademark",
          primary: true,
        },
        {
          name: "العقد",
          tag: "مخطّط له",
          price: "غير متاح للبيع بعد",
          items: ["قوائم بلا شارة", "مزايا أخرى بموجب عقد مكتوب", "الشروط مسودة حتى الآن"],
          cta: "اقرأ المسودة",
          href: "commercial",
        },
        {
          name: "الشيفرة",
          tag: "متاح الآن",
          price: "MPL-2.0",
          items: ["محرك القوائم وقواعد الحزم", "الزاحف ونموذج البلاغ", "ابنِ حزمك ووقّعها بنفسك"],
          cta: "اطّلع على الشيفرة",
          href: "repo",
        },
      ],
    },
    badge: {
      title: "الشارة",
      lead: "اعرضها دون تعديل، حيث يراها الزوار، عندما يستخدم منتجك قوائم SShield المستضافة.",
      alt: "محمي بـ SShield",
      file: "/badge/secured-by-sshield-ar.svg",
      width: 168,
      height: 36,
      rules: "اقرأ قواعد الشارة",
    },
    roadmap: {
      title: "ما التالي",
      lead: "خطط، لا نتائج.",
      now: "يعمل الآن",
      planned: "مخطّط له",
      items: [
        { state: "now", title: "القوائم الموقّعة", text: "قوائم الإعلانات والمتتبعات والمواقع الخطرة، كل ست ساعات." },
        {
          state: "planned",
          title: "حماية المواقع والواجهات البرمجية",
          text: "حدود للطلبات وإثبات عمل وأفخاخ للروبوتات على Cloudflare Workers، ضمن الخطة المجانية.",
        },
        {
          state: "planned",
          title: "حماية الحسابات",
          text: "فحص كلمات المرور المسرّبة، ومفاتيح المرور، وعلامات الاستيلاء على الحسابات.",
        },
      ],
      link: "اقرأ خطة العمل",
    },
    footer: {
      made: "SShield من صنع صقر تك.",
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
