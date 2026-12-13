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

// What the pictures of the browser show (site/pictures.mjs). The counts are the
// ads and the tracker on the picture's page; the date is the first signed
// bundle's; the lists in use at Standard are counted from sources.json at build
// time, and test/site.test.mjs checks the labels against them.
export const PICTURES = {
  host: "news.example",
  blockedHosts: ["ads.example", "tracker.example"],
  counts: { ads: 2, trackers: 1 },
  dangerHost: "account-verify.example",
  listsDate: "2026-12-12",
};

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
    nav: { browser: "In the browser", what: "Protection", how: "How it works", developers: "Developers", use: "Licence" },
    switchLabel: "العربية",
    hero: {
      title: "SShield blocks ads, trackers and dangerous sites.",
      lead: "Saqr Tech publishes it as open source under MPL-2.0. The lists are rebuilt every six hours and signed with Ed25519, and a product checks the signature before it uses any rule.",
      primary: "Read the code",
      secondary: "Live manifest",
      live: "Live since 12 December 2026.",
    },
    browser: {
      title: "In the browser",
      lead: "In a browser, SShield sits at the end of the address bar, in the site panel, in Settings and on the warning page.",
      steps: [
        {
          title: "Ads and trackers stop before they load.",
          text: "SShield matches every request on the device against the signed lists. A request a list names is not sent.",
        },
        {
          title: "The count sits in the address bar.",
          text: "SShield's mark at the end of the address shows how many requests it stopped on this page.",
        },
        {
          title: "The panel names what stopped.",
          text: "A click on the mark opens the site panel: a switch for this site, each kind with its count, and the hosts.",
        },
      ],
      label:
        "A browser window on a news page. SShield's mark at the end of the address bar shows 3, and its site panel is open: SShield is on for this site, with 2 ads and 1 tracker stopped.",
    },
    danger: {
      title: "A dangerous page stops before it opens.",
      text: "Each page is checked on the device, by its host and by a hash of its link, against public lists of phishing sites. A page on a list opens a warning first. The address is not sent anywhere to be checked.",
      note: "A list can be wrong. The warning page has a link to report a mistake, and a person reads each report.",
      label:
        "A browser window on account-verify.example showing a red warning page: Dangerous site ahead, with Go back, See details, and the report link.",
    },
    settings: {
      title: "Settings has its own section.",
      text: "On or off, Standard or Strict, the warning for dangerous sites, the date of the lists in use, a check for new ones, and the sites where SShield is off.",
      label:
        "The browser's Settings with the SShield section open: blocking on, level Standard, lists from 12 December 2026 with 12 in use, Check now, and the dangerous-site warning on.",
    },
    // The browser's own words for SShield, from SaqrCorp/SadimBrowser's
    // components/sadimshield/locales/*/shield.ftl and features/locales/*/features.ftl
    // (pull requests 39 and 41 there). The browser's name is "The browser" here.
    ui: {
      tab: "News",
      ad: "Ad",
      panel: {
        site: "SShield on this site",
        siteText: "Blocks ads, trackers and harmful sites.",
        ads: "Ads",
        trackers: "Trackers",
        hosts: "Sites blocked on this page",
        settings: "SShield settings",
      },
      warning: {
        title: "Dangerous site ahead",
        text: "The browser stopped this page because it was reported as a phishing site: a site that pretends to be a bank, a shop or an account you use, to take your passwords or card numbers.",
        back: "Go back",
        details: "See details",
        detail: "{host} is on SShield's list of dangerous sites. The list comes from public reports, so it can be wrong, and it can miss new sites.",
        report: "This site is safe: report a mistake",
      },
      prefs: {
        title: "Settings",
        rail: ["General", "Search", "SShield", "Privacy and security", "VPN"],
        enabled: "Block ads, trackers and harmful sites",
        level: "Level",
        standard: "Standard",
        standardText: "Recommended. Blocks ads, trackers and harmful sites.",
        strict: "Strict",
        strictText: "Also hides cookie notices, pop-ups and other annoyances. Some sites may break.",
        lists: "Lists from {date}",
        inUse: "{n} lists in use",
        checking: "Checking for new lists",
        checkNow: "Check now",
        dangerous: "Warn me about dangerous sites",
        exceptions: "Sites where SShield is off",
        none: "No sites yet",
      },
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
    nav: { browser: "في المتصفح", what: "الحماية", how: "آلية العمل", developers: "للمطوّرين", use: "الرخصة" },
    switchLabel: "English",
    hero: {
      title: "يحجب SShield الإعلانات والمتتبّعات والمواقع الخطرة.",
      lead: "تنشره صقر تك مفتوح المصدر برخصة MPL-2.0. تُبنى القوائم من جديد كل ست ساعات وتُوقَّع بمفتاح Ed25519، ويتحقق المنتج من التوقيع قبل أن يستخدم أي قاعدة.",
      primary: "اقرأ الشيفرة",
      secondary: "ملف البيان الحالي",
      live: "تعمل منذ 12 ديسمبر 2026.",
    },
    browser: {
      title: "في المتصفح",
      lead: "في المتصفح، يقيم SShield في آخر شريط العنوان، وفي لوحة الموقع، وفي الإعدادات، وعلى صفحة التحذير.",
      steps: [
        {
          title: "تتوقف الإعلانات والمتتبّعات قبل أن تُحمَّل.",
          text: "يطابق SShield كل طلب على الجهاز بالقوائم الموقّعة، والطلب الذي تذكره قائمةٌ لا يُرسَل.",
        },
        {
          title: "العدد في شريط العنوان.",
          text: "تُظهر علامة SShield في آخر العنوان عدد الطلبات التي أوقفها في هذه الصفحة.",
        },
        {
          title: "اللوحة تسمّي ما توقّف.",
          text: "نقرةٌ على العلامة تفتح لوحة الموقع: مفتاحٌ لهذا الموقع، وكل نوعٍ بعدده، والنطاقات.",
        },
      ],
      label:
        "نافذة متصفح على صفحة أخبار. تُظهر علامة SShield في آخر شريط العنوان العدد 3، ولوحة الموقع مفتوحة: SShield يعمل في هذا الموقع، وأوقف إعلانين ومتتبّعًا واحدًا.",
    },
    danger: {
      title: "تتوقف الصفحة الخطرة قبل أن تُفتح.",
      text: "تُفحص كل صفحة على الجهاز، بنطاقها وببصمة رابطها، مقابل قوائم عامة لمواقع التصيّد. والصفحة المدرجة في قائمة تفتح صفحة تحذير أولًا. ولا يُرسَل العنوان إلى أي مكان لفحصه.",
      note: "قد تخطئ القائمة. في صفحة التحذير رابطٌ للإبلاغ عن الخطأ، ويقرأ كلَّ بلاغٍ شخص.",
      label:
        "نافذة متصفح على account-verify.example تعرض صفحة تحذير حمراء: أمامك موقع خطِر، مع زرَّي رجوع واعرض التفاصيل، ورابط الإبلاغ.",
    },
    settings: {
      title: "في الإعدادات قسمٌ له وحده.",
      text: "تشغيلٌ أو إيقاف، قياسيٌّ أو صارم، والتحذير من المواقع الخطرة، وتاريخ القوائم المستخدمة، والتحقق من جديدها، والمواقع التي أوقفته فيها.",
      label:
        "إعدادات المتصفح وقسم SShield مفتوح: الحظر مفعّل، والمستوى قياسي، والقوائم بتاريخ 12 ديسمبر 2026 ومنها 12 مستخدمة، وزر تحقّق الآن، والتحذير من المواقع الخطرة مفعّل.",
    },
    // كلمات المتصفح نفسها عن SShield، من ملفات shield.ftl وfeatures.ftl في
    // SaqrCorp/SadimBrowser (طلبا الدمج 39 و41 هناك). اسم المتصفح هنا «المتصفح».
    ui: {
      tab: "أخبار",
      ad: "إعلان",
      panel: {
        site: "SShield في هذا الموقع",
        siteText: "يحظر الإعلانات وأدوات التتبع والمواقع الضارة.",
        ads: "الإعلانات",
        trackers: "أدوات التتبع",
        hosts: "المواقع المحجوبة في هذه الصفحة",
        settings: "إعدادات SShield",
      },
      warning: {
        title: "أمامك موقع خطِر",
        text: "أوقف المتصفح هذه الصفحة لأن بلاغات وصفتها بأنها موقع تصيّد: موقع يتظاهر بأنه بنك أو متجر أو حساب تستعمله، ليأخذ كلمات السر أو أرقام البطاقات.",
        back: "رجوع",
        details: "اعرض التفاصيل",
        detail: "{host} في قائمة SShield للمواقع الخطرة. تأتي القائمة من بلاغات عامة، فقد تخطئ، وقد تفوتها مواقع جديدة.",
        report: "هذا الموقع آمن: أبلغ عن خطأ",
      },
      prefs: {
        title: "الإعدادات",
        rail: ["عام", "البحث", "SShield", "الخصوصية والأمان", "VPN"],
        enabled: "احظر الإعلانات وأدوات التتبع والمواقع الضارة",
        level: "المستوى",
        standard: "قياسي",
        standardText: "موصى به. يحظر الإعلانات وأدوات التتبع والمواقع الضارة.",
        strict: "صارم",
        strictText: "يخفي أيضًا إشعارات ملفات تعريف الارتباط والنوافذ المنبثقة وغيرها من المزعجات. قد تتعطل بعض المواقع.",
        lists: "قوائم بتاريخ {date}",
        inUse: "{n} قائمة مستخدمة",
        checking: "جارٍ البحث عن قوائم جديدة",
        checkNow: "تحقّق الآن",
        dangerous: "نبّهني إلى المواقع الخطرة",
        exceptions: "المواقع التي أوقفت فيها SShield",
        none: "لا مواقع بعد",
      },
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
