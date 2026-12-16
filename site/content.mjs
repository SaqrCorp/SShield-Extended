/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Every word on the SShield page, in English and Arabic (written natively,
// not translated). site/build.mjs renders both; test/site.test.mjs checks
// that the two have the same keys and that no claim names a product that is
// not public yet. Numbers come from the live signed manifest (site/stats.mjs),
// sources.json and server.json; update them together. {placeholders} are
// filled in by site/build.mjs.
//
// Copy rules for every page here:
// - The product speaks for itself: its name as the headline, one short line on
//   what it does for the person, then named features and real numbers, each
//   from a source in this repository or the live signed manifest. No hype
//   words, no exclamation marks, no em or en dashes.
// - Owner, 2026-12-14: no line that sells language support (the pages exist in
//   both languages and never talk about it); no "we learn" lines and no lines
//   about how Saqr Tech works, its process or its values as slogans; no
//   internal facts as copy (budget or price talk, hosting limits, the domain,
//   planning status, internal version labels, hosting and tooling details,
//   repository or process notes). Every string is still written in English
//   and Arabic, each natively.
// - Owner, 2026-12-14: the phrases in docs/VOICE.md are never written, in
//   either language. Each line says one thing SShield does or a fact a reader
//   can check.

import { COMMUNITY, COMPANY, CONTACT, GITHUB_ORG, ICONS_SITE, LIVE_MANIFEST, NOUR, OPERATOR, SADIM, SITE, WASL } from "../lib/hosts.mjs";

// The sign-up code on the link to Wasl (SaqrCorp/Wasl
// packages/core/src/signupRef.ts): Wasl keeps the first code a device sees and
// counts the accounts made after it. A channel label, nothing about a reader.
const WASL_REF = "sshield";

// SShield's pages on Saqr Tech Community, the forum and help centre: its help
// articles, its forum, and its ideas, where members suggest changes and vote.
const community = lang => ({
  centre: `${COMMUNITY}${lang}/help/sshield`,
  forum: `${COMMUNITY}${lang}/forum/sshield`,
  ideas: `${COMMUNITY}${lang}/forum/sshield?kind=idea`,
});

// The page's address, the contact address and the live bundle's manifest come
// from server.json through lib/hosts.mjs (docs/LAUNCH-RUNBOOK.md): the
// canonical address once Saqr Tech has its own domain, today's workers.dev
// one until then.
export { LIVE_MANIFEST, SITE };
export const REPO = `${GITHUB_ORG}/SShield-Extended`;
export const EMAIL = CONTACT;

const file = path => `${REPO}/blob/main/${path}`;

export const LINKS = {
  repo: REPO,
  manifest: LIVE_MANIFEST,
  trademark: file("TRADEMARK.md"),
  commercial: file("COMMERCIAL.md"),
  security: file("SECURITY.md"),
  sources: file("sources.json"),
  licence: file("LICENSE"),
  email: `mailto:${EMAIL}`,
};

// What the two drawn pictures show (site/pictures.mjs): the phishing page's
// host and the first signed bundle's date. The lists in use at Standard are
// counted from sources.json at build time, and test/site.test.mjs checks the
// labels against them. The hero is a capture of Sadim, not a drawing
// (site/build.mjs CAPTURE).
export const PICTURES = {
  dangerHost: "account-verify.example",
  listsDate: "2026-12-12",
};

export const content = {
  en: {
    lang: "en",
    dir: "ltr",
    path: "/",
    meta: {
      title: "SShield blocks ads, trackers and phishing pages in Sadim",
      description:
        "SShield blocks ads, trackers and phishing pages in the Sadim browser. Every check runs on your device, and no address you visit leaves it. Open source.",
      imageAlt:
        "SShield's gold shield mark and name on a dark ground, with the lines: Blocks ads and trackers, and stops phishing pages before they open. Checks run on the device. Open source. Saqr Tech.",
    },
    skip: "Skip to content",
    nav: { label: "Sections", browser: "In the browser", lists: "Lists", privacy: "Privacy", use: "For products", get: "Get SShield" },
    switchLabel: "العربية",
    hero: {
      // The licence's name is in the footer and the "use" section.
      eyebrow: "Open source",
      title: "SShield",
      line: "Blocks ads and trackers, and stops phishing pages before they open.",
      lead: "Every check runs on your device. No address you visit leaves it.",
      // SShield comes built into Sadim; its download page names each platform.
      primary: "Get SShield in Sadim",
      primaryHref: `${SADIM}en/download/`,
      secondary: "Source code",
      // Under the buttons and before the privacy line: what the gold button
      // opens and where Sadim runs, so a reader on a phone or a Mac knows
      // before the download page (task first, AGENTS.md). Sadim's download
      // page offers the beta for Windows and Linux.
      platforms: "Opens Sadim's download page: the beta for Windows and Linux.",
      bundle: "Signed lists from {date}.",
      fallback: "New lists about once a day.",
    },
    browser: {
      title: "In the browser",
      steps: [
        {
          title: "The page loads without its ads.",
          text: "SShield matches each request against the lists before it is sent. The ad and the two trackers on this page are never fetched.",
        },
        {
          title: "The count sits in the address bar.",
          text: "SShield's mark at the end of the address shows how many requests it stopped on this page.",
        },
        {
          title: "The panel names what it stopped.",
          text: "A click on the mark opens the site panel: a switch for this site, each kind with its count, and the hosts it stopped.",
        },
      ],
      // The hero's capture (site/public/shots/): its alt text and its source.
      label:
        "Sadim in its light theme on a news article at news.example. SShield's mark at the end of the address bar shows 3, and the site panel under it is open: SShield is on for this site, with 1 ad and 2 trackers blocked, and the three hosts it blocked.",
      source: "Captured from Sadim beta 153.9.0.1b1 on Linux, 15 December 2026.",
    },
    stats: {
      eyebrow: "In the lists",
      title: "What the current lists hold.",
      blockRules: "rules for ads and trackers",
      dangerous: "phishing hosts and links",
      lists: "lists, each under its own licence",
      hours: "hours between checks for new lists",
      note: "From the signed lists of {date}.",
      link: "See the signed file",
    },
    danger: {
      eyebrow: "Dangerous sites",
      title: "A dangerous page stops before it opens.",
      text: "Each page you open is checked on your device against public lists of phishing sites. A match shows a warning instead of the page.",
      note: "A list can be wrong. Every warning has a link to report a mistake.",
      label:
        "A browser window on account-verify.example showing a red warning page: Dangerous site ahead, with Go back, See details, and the report link.",
    },
    settings: {
      eyebrow: "Settings",
      title: "SShield has its own section in Settings.",
      text: "On or off, Standard or Strict, the warning for dangerous sites, the date of the lists in use, a check for new ones, and the sites where SShield is off.",
      label:
        "The browser's Settings with the SShield section open: blocking on, level Standard, lists from {date} with {n} in use, Check now, and the dangerous-site warning on.",
    },
    // The browser's own words for SShield, from SaqrCorp/SadimBrowser's
    // components/sadimshield/locales/*/shield.ftl and features/locales/*/features.ftl
    // (pull requests 39 and 41 there), for the drawn pictures. The browser's
    // name is "The browser" here. The Arabic follows the page's glossary
    // (docs/VOICE.md).
    ui: {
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
    lists: {
      eyebrow: "Lists",
      // Each list's name and licence are credited in the table below.
      title: "Standard or Strict, from public lists.",
      lead: "Standard uses every list but the annoyances, and Strict adds them. Sadim installs lists only when SShield's key has signed them.",
      caption: "The lists in use",
      columns: { list: "List", kind: "Kind", level: "Level", rules: "Rules", licence: "Licence" },
      kinds: {
        ads: "Ads",
        trackers: "Trackers",
        harmful: "Harmful",
        fixes: "Fixes",
        annoyances: "Annoyances",
        dangerous: "Phishing",
      },
      levels: { standard: "Standard", strict: "Strict" },
      link: "Every list and its licence",
    },
    privacy: {
      eyebrow: "Privacy",
      title: "Checks run on the device.",
      text: "Sadim downloads the lists whole and checks every address on your device. SShield receives no address you visit.",
      note: "A report keeps the host, its kind and the date. The sender's network address is kept only as a keyed hash, for about two days.",
      waitlist: "The waitlist keeps your email only to confirm it and to tell you when a feature you chose opens. Every email has a link to leave.",
    },
    use: {
      eyebrow: "For products",
      title: "Use SShield's lists in your product.",
      lead: "The code is open source under MPL-2.0. A product that uses the hosted lists shows the badge where its users can see it.",
      contract: "Without the badge, use of the hosted lists comes under a contract.",
      badgeRules: "Badge rules",
      code: "The code, MPL-2.0",
      commercial: "Contract terms",
      waitlist: "Join the waitlist for Business and Enterprise",
      alt: "Secured by SShield",
      file: "/badge/secured-by-sshield.svg",
      width: 184,
      height: 36,
    },
    waitlist: {
      path: "/waitlist/",
      meta: {
        title: "SShield waitlist for Business and Enterprise",
        description:
          "Join the waitlist for SShield's Business and Enterprise terms: signed lists every hour, the crawler's feed, support by email. One email to confirm, then one as each opens.",
        imageAlt:
          "SShield's gold shield mark and name on a dark ground, with the lines: Business and Enterprise. A waitlist for the paid terms. Open source. Saqr Tech.",
      },
      crumb: "Waitlist",
      // The panel under the header on the main page (site/build.mjs notice()).
      // Its words and link come from Wasl's dashboard (/api/panels, read by
      // site/public/motion.js); only the landmark's name and the close button's
      // label are written here.
      panel: {
        name: "Notice",
        close: "Close",
      },
      eyebrow: "Business and Enterprise",
      title: "A waitlist for the paid terms.",
      lead: "Contract terms for products built on SShield's hosted lists.",
      features: [
        { id: "hourly", text: "Signed lists every hour, and emergency updates within 30 minutes." },
        { id: "feed", text: "A feed of the sites SShield's crawler finds, each with its evidence." },
        { id: "limits", text: "Higher limits for site and API protection." },
        { id: "badge", text: "The hosted lists without the \"Secured by SShield\" badge." },
        { id: "support", text: "Support by email, with a first-answer time set in the contract." },
        { id: "dpa", text: "A data processing addendum, for products that process personal data." },
      ],
      form: {
        title: "Join the waitlist",
        // The legend says the minimum the Worker checks (site/worker/waitlist.mjs
        // readJoin), so no one learns it from an error after sending (task first,
        // AGENTS.md). The error under errors.features stays for a form sent anyway.
        features: "Choose the features you want, at least one",
        email: "Work email",
        trap: "Leave this field empty",
        submit: "Join the waitlist",
        // Beside the field in error, when the form comes back from site/worker/waitlist.mjs.
        errors: {
          email: "Enter an email address, such as {example}.",
          features: "Choose at least one feature.",
        },
      },
      promise: [
        "We send you one email to confirm, then one when each feature you chose opens.",
        "Every email has a link to leave.",
        "The emails come from {email}.",
        "An address not confirmed within 7 days is deleted, and each feature you chose is deleted 12 months after it opens.",
      ],
      kept: "Kept: the email, the features, this page's language and the dates. To limit tries, the network address is counted under a hash whose key is deleted within two hours.",
      terms: "Read the contract terms",
      states: {
        thanks: {
          title: "Confirm your email.",
          text: "We send you one email to confirm, then one when each feature you chose opens. Every email has a link to leave. The emails come from {email}.",
        },
        check: {
          title: "The form could not be saved.",
          text: "Check the email address, pick at least one feature, then send it again.",
        },
        busy: {
          title: "The form could not be saved now.",
          text: "Too many sign-ups this hour. Try again in an hour.",
        },
        confirmed: {
          title: "You are on the waitlist.",
          text: "We send you one email when a feature you chose opens. It has a link to leave.",
        },
        leaving: {
          title: "Leave the waitlist.",
          text: "This deletes your email and every feature you chose, at once. We send you nothing more.",
          button: "Leave the waitlist",
        },
        left: {
          title: "You left the waitlist.",
          text: "Your email and every feature you chose are deleted. We send you nothing more.",
        },
        gone: {
          title: "This link no longer works.",
          text: "The email is not on the waitlist: it left, or it was not confirmed within 7 days. You can join again.",
        },
        back: "Back to the waitlist",
      },
    },
    footer: {
      made: "SShield is open source software by {company}, under MPL-2.0.",
      family: "More from Saqr Tech",
      // Beside the wordmark in the header, as Sadim's footer and card say it.
      endorsement: `by ${OPERATOR.en}`,
      // The publisher is the operator in server.json: the trade name until the company is registered.
      company: { label: OPERATOR.en, href: `${COMPANY}en/` },
      wasl: { label: "Wasl assistant", href: `${WASL}welcome?ref=${WASL_REF}` },
      nour: { label: "Nour search", href: `${NOUR}?hl=en` },
      sadim: { label: "Sadim browser", href: `${SADIM}en/` },
      icons: { label: "Saqr Icons", href: ICONS_SITE },
      help: {
        title: "Help",
        centre: { label: "Help centre", href: community("en").centre },
        community: { label: "Community", href: community("en").forum },
        feedback: { label: "Feedback", href: community("en").ideas },
      },
      project: "SShield",
      code: "Code",
      security: "Report a security problem",
      trademark: "Name and badge",
      commercial: "Contracts",
      privacy: "Privacy",
      contact: "Contact",
      copyright: "© 2026 Saqr Tech",
    },
    notFound: { title: "Page not found", text: "There is no page at this address.", back: "Go to the SShield page" },
  },

  ar: {
    lang: "ar",
    dir: "rtl",
    path: "/ar/",
    meta: {
      title: "SShield يحظر الإعلانات والمتتبعات وصفحات التصيّد في سديم",
      description:
        "يحظر SShield الإعلانات والمتتبعات وصفحات التصيّد في متصفح سديم. يجري كل فحص على جهازك، ولا يغادره أي عنوان تزوره. مفتوح المصدر.",
      imageAlt:
        "علامة SShield، الدرع الذهبي واسمه، على خلفية داكنة، ومعها السطور: يحظر الإعلانات والمتتبعات، ويوقف صفحات التصيّد قبل أن تُفتح. يجري الفحص على الجهاز. مفتوح المصدر. صقر تك.",
    },
    skip: "انتقل إلى المحتوى",
    nav: { label: "أقسام الصفحة", browser: "في المتصفح", lists: "القوائم", privacy: "الخصوصية", use: "للمنتجات", get: "احصل على SShield" },
    switchLabel: "English",
    hero: {
      eyebrow: "مفتوح المصدر",
      title: "SShield",
      line: "يحظر الإعلانات والمتتبعات، ويوقف صفحات التصيّد قبل أن تُفتح.",
      lead: "يجري كل فحصٍ على جهازك، ولا يغادره عنوانٌ تزوره.",
      primary: "احصل على SShield في سديم",
      primaryHref: `${SADIM}ar/download/`,
      secondary: "الشيفرة المصدرية",
      platforms: "يفتح صفحة تنزيل سديم: النسخة التجريبية لويندوز ولينكس.",
      bundle: "قوائم موقّعة بتاريخ {date}.",
      fallback: "قوائم جديدة مرةً في اليوم تقريبًا.",
    },
    browser: {
      title: "في المتصفح",
      steps: [
        {
          title: "تُفتح الصفحة بلا إعلاناتها.",
          text: "يطابق SShield كل طلب بالقوائم قبل أن يُرسَل، فلا يُجلَب إعلانُ هذه الصفحة ولا متتبعاها.",
        },
        {
          title: "العدد في شريط العنوان.",
          text: "تُظهر علامة SShield في آخر العنوان عدد الطلبات التي أوقفها في هذه الصفحة.",
        },
        {
          title: "اللوحة تسمّي ما أوقفه.",
          text: "نقرةٌ على العلامة تفتح لوحة الموقع: مفتاحٌ لهذا الموقع، وكل نوعٍ بعدده، والنطاقات التي أوقفها.",
        },
      ],
      label:
        "متصفح سديم بسمته الفاتحة على مقال إخباري في news.example. تُظهر علامة SShield في آخر شريط العنوان العدد ٣، ولوحة الموقع مفتوحة تحتها وأولها SShield: المحظور في هذه الصفحة ٣، إعلانٌ واحد ومتتبعان، والنطاقات الثلاثة التي حظرها، ومفتاح SShield في هذا الموقع مفعّل.",
      source: "لقطة من بناء تجريبي لسديم 153.9.0.1a0 على لينكس، بتاريخ ١٥ ديسمبر ٢٠٢٦.",
    },
    stats: {
      eyebrow: "في القوائم",
      title: "ما تحمله القوائم الحالية.",
      blockRules: "قاعدة للإعلانات والمتتبعات",
      dangerous: "نطاقًا ورابطًا للتصيّد",
      lists: "قائمة، لكلٍّ منها رخصتها",
      // «ساعات» is the plural for 3 to 10 (test/site.test.mjs checks checkHours).
      hours: "ساعات بين بحثٍ وآخر عن قوائم جديدة",
      note: "من القوائم الموقّعة بتاريخ {date}.",
      link: "اعرض الملف الموقّع",
    },
    danger: {
      eyebrow: "المواقع الخطرة",
      title: "تتوقف الصفحة الخطرة قبل أن تُفتح.",
      text: "تُفحص كل صفحة تفتحها على جهازك مقابل قوائم عامة لمواقع التصيّد، فإن طابقت إحداها ظهر التحذير مكان الصفحة.",
      note: "قد تخطئ القائمة، وفي كل تحذيرٍ رابطٌ للإبلاغ عن الخطأ.",
      label:
        "نافذة متصفح على account-verify.example تعرض صفحة تحذير حمراء: أمامك موقع خطِر، مع زرَّي رجوع واعرض التفاصيل، ورابط الإبلاغ.",
    },
    settings: {
      eyebrow: "الإعدادات",
      title: "لـ SShield قسمٌ خاص به في الإعدادات.",
      text: "تشغيلٌ أو إيقاف، قياسيٌّ أو صارم، والتحذير من المواقع الخطرة، وتاريخ القوائم المستخدمة، والتحقق من جديدها، والمواقع التي أوقفته فيها.",
      label:
        "إعدادات المتصفح وقسم SShield مفتوح: الحظر مفعّل، والمستوى قياسي، والقوائم بتاريخ {date} ومنها {n} مستخدمة، وزر تحقّق الآن، والتحذير من المواقع الخطرة مفعّل.",
    },
    // كلمات المتصفح نفسها عن SShield، من ملفات shield.ftl وfeatures.ftl في
    // SaqrCorp/SadimBrowser (طلبا الدمج 39 و41 هناك)، للصورتين المرسومتين.
    // اسم المتصفح هنا «المتصفح»، والكلمات على مسرد الصفحة (docs/VOICE.md).
    ui: {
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
        enabled: "احظر الإعلانات والمتتبعات والمواقع الضارة",
        level: "المستوى",
        standard: "قياسي",
        standardText: "موصى به. يحظر الإعلانات والمتتبعات والمواقع الضارة.",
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
    lists: {
      eyebrow: "القوائم",
      title: "قياسي أو صارم، من قوائم عامة.",
      lead: "يستعمل المستوى القياسي كل القوائم إلا المزعجات، ويضيفها المستوى الصارم. ولا يثبّت سديم قائمةً لم يوقّعها مفتاح SShield.",
      caption: "القوائم المستخدمة",
      columns: { list: "القائمة", kind: "النوع", level: "المستوى", rules: "القواعد", licence: "الرخصة" },
      kinds: {
        ads: "إعلانات",
        trackers: "متتبعات",
        harmful: "ضارّة",
        fixes: "إصلاحات",
        annoyances: "مزعجات",
        dangerous: "تصيّد",
      },
      levels: { standard: "قياسي", strict: "صارم" },
      link: "كل قائمة ورخصتها",
    },
    privacy: {
      eyebrow: "الخصوصية",
      title: "يجري الفحص على الجهاز.",
      text: "يُنزّل سديم القوائم كاملةً ويفحص كل عنوان على جهازك، ولا يصل إلى SShield أي عنوان تزوره.",
      note: "يحفظ البلاغ النطاق ونوعه وتاريخه، ولا يُحفظ عنوان شبكة المُرسِل إلا بصمةً بمفتاح سري، نحو يومين.",
      waitlist: "لا تحفظ قائمة الانتظار بريدك إلا لتأكيده ولإخبارك حين تُتاح ميزةٌ اخترتها. في كل رسالة رابطٌ للخروج من القائمة.",
    },
    use: {
      eyebrow: "للمنتجات",
      title: "استخدم قوائم SShield في منتجك.",
      lead: "الشيفرة مفتوحة المصدر برخصة MPL-2.0. والمنتج الذي يستخدم القوائم المستضافة يعرض الشارة حيث يراها مستخدموه.",
      contract: "أما استخدام القوائم المستضافة بلا شارة فيكون بعقد.",
      badgeRules: "قواعد الشارة",
      code: "الشيفرة، MPL-2.0",
      commercial: "شروط العقد",
      waitlist: "انضم إلى قائمة انتظار الأعمال والمؤسسات",
      alt: "محمي بـ SShield",
      file: "/badge/secured-by-sshield-ar.svg",
      width: 168,
      height: 36,
    },
    waitlist: {
      path: "/ar/waitlist/",
      meta: {
        title: "قائمة انتظار SShield للأعمال والمؤسسات",
        description:
          "انضم إلى قائمة انتظار شروط الأعمال والمؤسسات في SShield: قوائم موقّعة كل ساعة، وموجز الزاحف، ودعم بالبريد الإلكتروني. رسالةٌ للتأكيد، وأخرى حين تُتاح كل ميزة.",
        imageAlt:
          "علامة SShield، الدرع الذهبي واسمه، على خلفية داكنة، ومعها السطور: الأعمال والمؤسسات. قائمة انتظار للخطط المدفوعة. مفتوح المصدر. صقر تك.",
      },
      crumb: "قائمة الانتظار",
      panel: {
        name: "إشعار",
        close: "إغلاق",
      },
      eyebrow: "الأعمال والمؤسسات",
      title: "قائمة انتظار للخطط المدفوعة.",
      lead: "شروطٌ بعقد للمنتجات التي تعتمد على قوائم SShield المستضافة.",
      features: [
        { id: "hourly", text: "قوائم موقّعة كل ساعة، وتحديثات طارئة خلال ٣٠ دقيقة." },
        { id: "feed", text: "موجزٌ بالمواقع التي يجدها زاحف SShield، ومع كل موقعٍ دليله." },
        { id: "limits", text: "حدود أعلى لحماية المواقع والواجهات البرمجية." },
        { id: "badge", text: "القوائم المستضافة دون شارة «محمي بـ SShield»." },
        { id: "support", text: "دعمٌ بالبريد الإلكتروني، بموعدٍ لأول ردّ يحدّده العقد." },
        { id: "dpa", text: "ملحقٌ لمعالجة البيانات، للمنتجات التي تعالج بيانات شخصية." },
      ],
      form: {
        title: "انضم إلى قائمة الانتظار",
        features: "اختر الميزات التي تريدها، واحدةً على الأقل",
        email: "بريد العمل",
        trap: "اترك هذا الحقل فارغًا",
        submit: "انضم إلى قائمة الانتظار",
        errors: {
          email: "اكتب عنوان بريدٍ إلكتروني كاملًا، مثل {example}.",
          features: "اختر ميزةً واحدة على الأقل.",
        },
      },
      promise: [
        "نرسل إليك رسالةً واحدة لتأكيد بريدك، ثم رسالةً حين تُتاح كل ميزة اخترتها.",
        "في كل رسالة رابطٌ للخروج من القائمة.",
        "تصل الرسائل من {email}.",
        "يُحذف البريد الذي لا يُؤكَّد خلال ٧ أيام، وتُحذف كل ميزة اخترتها بعد ١٢ شهرًا من إتاحتها.",
      ],
      kept: "ما يُحفظ: البريد، والميزات، ولغة هذه الصفحة، والتواريخ. ولحدّ المحاولات يُعَدّ عنوان الشبكة تحت بصمةٍ يُحذف مفتاحها خلال ساعتين.",
      terms: "اقرأ شروط العقد",
      states: {
        thanks: {
          title: "أكّد بريدك.",
          text: "نرسل إليك رسالةً واحدة لتأكيد بريدك، ثم رسالةً حين تُتاح كل ميزة اخترتها. في كل رسالة رابطٌ للخروج من القائمة. تصل الرسائل من {email}.",
        },
        check: {
          title: "تعذّر حفظ النموذج.",
          text: "تحقّق من عنوان البريد، واختر ميزةً واحدة على الأقل، ثم أرسله من جديد.",
        },
        busy: {
          title: "تعذّر حفظ النموذج الآن.",
          text: "التسجيلات كثيرة في هذه الساعة. حاول من جديد بعد ساعة.",
        },
        confirmed: {
          title: "أنت في قائمة الانتظار.",
          text: "نرسل إليك رسالةً واحدة حين تُتاح ميزةٌ اخترتها، وفيها رابطٌ للخروج من القائمة.",
        },
        leaving: {
          title: "الخروج من قائمة الانتظار.",
          text: "يحذف هذا بريدك وكل ميزة اخترتها، فورًا، ولن نرسل إليك شيئًا بعد ذلك.",
          button: "اخرج من قائمة الانتظار",
        },
        left: {
          title: "لم يعد بريدك في قائمة الانتظار.",
          text: "حُذف بريدك وكل ميزة اخترتها، ولن نرسل إليك شيئًا بعد الآن.",
        },
        gone: {
          title: "لم يعد هذا الرابط يعمل.",
          text: "هذا البريد ليس في قائمة الانتظار: إما خرج منها، وإما لم يُؤكَّد خلال ٧ أيام. يمكنك الانضمام من جديد.",
        },
        back: "العودة إلى قائمة الانتظار",
      },
    },
    footer: {
      made: "SShield برنامج مفتوح المصدر من {company}، برخصة MPL-2.0.",
      family: "المزيد من صقر تك",
      endorsement: `من ${OPERATOR.ar}`,
      company: { label: OPERATOR.ar, href: `${COMPANY}ar/` },
      wasl: { label: "مساعد وصل", href: `${WASL}welcome?lang=ar&ref=${WASL_REF}` },
      nour: { label: "محرّك بحث نور", href: `${NOUR}?hl=ar` },
      sadim: { label: "متصفح سديم", href: `${SADIM}ar/` },
      icons: { label: "أيقونات صقر", href: `${ICONS_SITE}ar/` },
      help: {
        title: "المساعدة",
        centre: { label: "مركز المساعدة", href: community("ar").centre },
        community: { label: "المجتمع", href: community("ar").forum },
        feedback: { label: "اقتراحاتك", href: community("ar").ideas },
      },
      project: "SShield",
      code: "الشيفرة",
      security: "الإبلاغ عن مشكلة أمنية",
      trademark: "الاسم والشارة",
      commercial: "العقود",
      privacy: "الخصوصية",
      contact: "تواصل معنا",
      copyright: "© ٢٠٢٦ صقر تك",
    },
    notFound: { title: "الصفحة غير موجودة", text: "لا توجد صفحة بهذا العنوان.", back: "اذهب إلى صفحة SShield" },
  },
};
