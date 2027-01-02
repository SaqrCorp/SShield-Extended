/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Every word on the SShield page, in English and Arabic (written natively,
// not translated). site/build.mjs renders both; test/site.test.mjs checks
// that the two have the same keys and that no claim names a product that is
// not public yet. Addresses come from server.json; {placeholders} are filled
// in by site/build.mjs.
//
// Copy rules for every page here:
// - Owner, 2026-12-16: one fixed headline, an outcome for the person and not a
//   mechanism, next to the name; it never lists products and never rotates.
//   Then one line on what SShield is, the way to get it, and a large real
//   picture. Headings are what a person does or gets, never feature labels or
//   values. No spec sheet above the fold (versions, dates, counts, limits),
//   nothing that cannot be had today (the waitlist) in the first screen, each
//   reassurance said once, and other Saqr Tech products in the footer only.
//   No hype words, no exclamation marks, no em or en dashes.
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
  profiles: `${file("docs/PROFILES.md")}`,
  // The site's own policy, on its own host: a product page that sends people to
  // a repository to report a vulnerability reads as a repository, and this is
  // where a report actually goes. The document it names is still the
  // repository's SECURITY.md, which is what securityPolicy is for.
  security: "/.well-known/security.txt",
  securityPolicy: file("SECURITY.md"),
  licence: file("LICENSE"),
  email: `mailto:${EMAIL}`,
};

// The language menu's entries, each written in its own language. Kept out of
// content so the copy checks never read a language's name as a pitch.
export const LANGUAGE_NAMES = { en: "English", ar: "العربية" };

export const content = {
  en: {
    lang: "en",
    dir: "ltr",
    path: "/",
    // The home page's search title leads with the words people search for and
    // ends with the company's name; its description defines SShield in one
    // plain sentence, the one search snippets and AI overviews quote (owner,
    // 2026-12-18). Titles under about 60 characters, descriptions about 150 to
    // 160 (test/site.test.mjs).
    meta: {
      title: "SShield ad and tracker blocker in Sadim | Saqr Tech",
      description:
        "SShield is an ad and tracker blocker from Saqr Tech, built into the Sadim browser. It stops phishing pages on its lists. Checks run on your device.",
      imageAlt:
        "SShield's gold shield mark and name on a dark ground, with the lines: Blocks the ads, trackers and phishing pages on its lists. Checks run on the device. Open source. Saqr Tech.",
    },
    skip: "Skip to content",
    nav: { label: "Sections", menu: "Menu", lists: "Lists", danger: "Phishing", privacy: "Privacy", use: "For products", get: "Get SShield" },
    language: "Language",
    hero: {
      // The one headline (owner, 2026-12-16): what the person gets, and only
      // what the lists back: a site that is not on them yet opens as usual.
      // 2026-12-20: reordered so the verb follows its subject. The owner's
      // words and the claim are unchanged; "on our lists loads" read as if
      // "lists loads" were a phrase.
      title: "No ad, tracker or phishing page loads on our lists.",
      line: "SShield is an ad and tracker blocker in the Sadim browser. It puts a warning in place of a phishing page on its lists.",
      // SShield comes built into Sadim, which takes a waitlist until 1.0: the
      // button goes to Sadim's site, not to a download page, and the first
      // screen never says the word waitlist (owner, 2026-12-16).
      primary: "Get SShield in Sadim",
      primaryHref: `${SADIM}en/`,
    },
    // The link preview cards (site/cards.mjs, drawn by site/scripts/og.mjs):
    // their own words, so a change to the page does not leave the PNGs stale.
    card: {
      foot: "Open source",
      line: "Blocks the ads, trackers and phishing pages on its lists.",
      sub: "Checks run on the device.",
    },
    browser: {
      // The three notes around the hero's picture, each beside the pin on the
      // part it names: the page, the count on the mark, the panel.
      steps: ["The page loads without its ads.", "The count sits on SShield's mark.", "The panel names what it stopped."],
      // The hero's picture (site/build.mjs SHOTS.panel): its alt text.
      label:
        "Sadim's site panel on timeanddate.com, open under SShield's mark, which shows 4. SShield's section is at the top of the panel: blocked on this page 4, 2 ads and 2 trackers, the four hosts it blocked, and SShield on for this site.",
    },
    // The measured numbers (site/numbers.mjs), one a cell, each with where it
    // was counted and when; the period of the first is this week (owner,
    // 2026-12-17). {date}, {from} and {to} are filled in by site/build.mjs.
    lists: {
      title: "Get lists that change through the week",
      lead: "SShield's lists come from public sources and are signed before Sadim downloads them.",
      items: {
        week: "Rules added or removed this week.",
        ads: "Rules for ads, from EasyList, uAssets filters and one more public list.",
        trackers: "Rules for trackers, from EasyPrivacy, uAssets privacy and SShield's own list.",
        phishing: "Phishing sites and links, from Phishing.Database.",
      },
      // weekFirst while the publish workflow's first run, which loaded the
      // lists and is not counted, falls in the week: the runs page lists it
      // (site/numbers.json, week.first).
      sources: {
        week: "Publishing runs, {from} to {to}",
        weekFirst: "Publishing runs, {from} to {to}, leaving out the run that loaded the lists",
        manifest: "Signed list manifest, {date}",
        // A week counted across a publishing cutover: the earlier publisher's runs.
        before: "Publishing runs before the move",
      },
      // The week's runs drawn in its cell (site/build.mjs weekChart): what a
      // screen reader reads for the drawing. {runs}, {added} and {removed}
      // are filled in from site/numbers.json.
      chart: "Rules added above the line and removed below it, in each of this week's {runs} publishing runs. The most any run added was {added}, and the most any run removed was {removed}.",
      link: "Every list and its licence",
    },
    danger: {
      title: "Get a warning before a phishing page on our lists opens",
      // The picture's warning says the list can be wrong and has the report link,
      // so the words here do not say it again (owner, 2026-12-16: once).
      text: "Each page you open is checked on your device against public lists of phishing sites. A match shows this warning instead.",
      label:
        "Sadim's red warning page: Dangerous site ahead. Sadim stopped this page because it was reported as a phishing site, a site that pretends to be a bank, a shop or an account you use, to take your passwords or card numbers. The page has two buttons: Go back and See details.",
    },
    settings: {
      title: "Choose Standard or Strict",
      text: "Standard is on from the start and blocks ads, trackers and harmful sites. Strict also hides cookie notices and pop-ups.",
      label:
        "SShield's section in Sadim's Settings: Block ads, trackers and harmful sites, ticked. Level: Standard, chosen, and Strict, which also hides cookie notices, pop-ups and other annoyances. Warn me about dangerous sites, ticked.",
    },
    // The three scenes (site/scenes.mjs): what a screen reader reads for
    // each, kept to the lists, and the button the two long ones have.
    scenes: {
      lists: "A list card gains and loses rules through the week and is sealed with SShield's mark. A copy goes into Sadim, where it fits only the place cut for the card and its seal.",
      warning: "On a laptop, a link in a message stops at SShield's mark, its address is found on our list, and the warning stands where the phishing page would have opened.",
      levels: "One crowded page becomes two. On Standard the ad and the trackers on our lists go, and on Strict the pop-up and the cookie notice go too.",
      pause: "Pause",
      play: "Play",
      again: "Play again",
    },
    privacy: {
      title: "Keep the sites you visit to yourself",
      text: "Sadim downloads the lists whole and checks every address on your device. SShield receives no address you visit.",
      note: "A report of a mistake keeps the host, its kind and the date. We keep the sender's network address for about two days, as a keyed hash.",
    },
    // The page's last section: every way to get SShield as a full-width row,
    // each equal (owner, 2026-12-17: the products line became one of them).
    get: {
      title: "Get SShield in the browser or in your product",
      rows: [
        { id: "sadim", name: "In Sadim", text: "Built into the browser, with nothing to add to it." },
        { id: "products", name: "In your product", text: "Use the hosted lists with the badge, or under a contract." },
      ],
    },
    // The page for products (site/build.mjs productsPage), linked from one
    // line on the main page (owner, 2026-12-17).
    use: {
      path: "/products/",
      meta: {
        title: "Put SShield's lists in your product",
        description:
          "SShield's code is open source under MPL-2.0. A product that uses the hosted lists shows the Secured by SShield badge, or uses them under a contract. The badge rules, the contract terms and the waitlist.",
      },
      crumb: "For products",
      title: "Put SShield's lists in your product",
      lead: "Start from the open code, show the badge with the hosted lists, or use them under a contract.",
      steps: {
        code: { title: "Use the code", text: "SShield's code is open source under MPL-2.0." },
        badge: { title: "Show the badge", text: "A product that uses the hosted lists shows the badge where its users can see it." },
        contract: { title: "Or sign a contract", text: "Without the badge, use of the hosted lists comes under a contract." },
        // The profile model (profiles/, docs/PROFILES.md): what a product sets
        // for each surface, at one of three levels. The second line says which
        // surfaces have their code here today, so a reader is not told an app
        // firewall is shipped when it is not.
        surfaces: {
          title: "One profile for five surfaces, three working today",
          text: "A profile is one file of settings for the pages a browser opens, the apps on a device, the system under them, the account a person signs in with, and the service you run. Each surface is taken at Standard, Strict or Locked, and every setting can be changed on its own.",
          note: "The browser, the account module and the edge module apply their settings today. The app and system settings are ready for the agent that enforces them, which is planned.",
        },
      },
      badgeRules: "Badge rules",
      profiles: "Every setting, with its levels",
      code: "The code, MPL-2.0",
      commercial: "Contract terms",
      waitlist: "Business and Enterprise waitlist",
      snippet: "The badge's HTML",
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
          "SShield's gold shield mark and name on a dark ground, with the lines: A waitlist for the Business and Enterprise terms. Open source. Saqr Tech.",
      },
      crumb: "Waitlist",
      title: "A waitlist for the Business and Enterprise terms.",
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
      family: "More from Saqr Tech",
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
      copyright: "© 2027 Saqr Tech",
    },
    notFound: { title: "Page not found", text: "There is no page at this address.", back: "Go to the SShield page" },
    // /llms.txt (site/build.mjs llmsTxt): what SShield is, for a reader that
    // is a language model, with its pages and Saqr Tech's page for it.
    llms: {
      about:
        "SShield blocks ads, trackers and dangerous sites with signed lists built from public sources, and puts a warning in place of a phishing page on those lists. Sadim downloads the lists whole and checks every address on the device. The code is open source under MPL-2.0.",
      names: "Also searched as",
      pages: "Pages",
      company: "Saqr Tech's page for SShield",
    },
  },

  ar: {
    lang: "ar",
    dir: "rtl",
    path: "/ar/",
    meta: {
      title: "SShield لحظر الإعلانات والمتتبعات في سديم | صقر تك",
      description:
        "SShield أداةٌ من صقر تك لحظر الإعلانات والمتتبعات، مدمجةٌ في متصفح سديم. وتوقف أيضًا صفحات التصيّد التي في قوائمها، ويجري كل فحص على جهازك أنت.",
      imageAlt:
        "علامة SShield، الدرع الذهبي واسمه، على خلفية داكنة، ومعها السطور: يحظر ما في قوائمه من إعلانات ومتتبعات وصفحات تصيّد. يجري الفحص على الجهاز. مفتوح المصدر. صقر تك.",
    },
    skip: "انتقل إلى المحتوى",
    nav: { label: "أقسام الصفحة", menu: "القائمة", lists: "القوائم", danger: "التصيّد", privacy: "الخصوصية", use: "للمنتجات", get: "احصل على SShield" },
    language: "اللغة",
    hero: {
      title: "لا يُحمَّل أي إعلان أو متتبع أو صفحة تصيّد في قوائمنا.",
      line: "SShield أداةٌ لحظر الإعلانات والمتتبعات في متصفح سديم، وتضع تحذيرًا مكان صفحة التصيّد التي في قوائمها.",
      primary: "احصل على SShield في سديم",
      primaryHref: `${SADIM}ar/`,
    },
    card: {
      foot: "مفتوح المصدر",
      line: "يحظر ما في قوائمه من إعلانات ومتتبعات وصفحات تصيّد.",
      sub: "يجري الفحص على الجهاز.",
    },
    browser: {
      steps: ["تُحمَّل الصفحة بلا إعلاناتها.", "العدد على علامة SShield.", "اللوحة تسمّي ما أوقفه."],
      label:
        "لوحة الموقع في متصفح سديم على timeanddate.com، مفتوحة تحت علامة SShield التي تُظهر العدد ٤. وقسم SShield في أعلى اللوحة: المحظور في هذه الصفحة ٤، إعلانان ومتتبعان، والنطاقات الأربعة التي حظرها، ومفتاح SShield في هذا الموقع مفعّل.",
    },
    lists: {
      title: "احصل على قوائم تتغيّر على مدار الأسبوع",
      lead: "تأتي قوائم SShield من مصادر عامة، وتُوقَّع قبل أن يُنزّلها سديم.",
      items: {
        week: "قواعد أُضيفت أو حُذفت هذا الأسبوع.",
        ads: "قواعد للإعلانات، من EasyList وListe AR وuAssets filters.",
        trackers: "قواعد للمتتبعات، من EasyPrivacy وuAssets privacy وقائمة SShield.",
        phishing: "مواقع وروابط تصيّد، من Phishing.Database.",
      },
      sources: {
        week: "عمليات النشر، من {from} إلى {to}",
        weekFirst: "عمليات النشر، من {from} إلى {to}، عدا العملية التي حمّلت القوائم",
        manifest: "ملف القوائم الموقّع، {date}",
        before: "عمليات النشر قبل النقل",
      },
      chart: "القواعد المضافة فوق الخط والمحذوفة تحته، في كل عملية من عمليات النشر هذا الأسبوع، وعددها {runs}. كان أكثر ما أضافته أي عملية {added}، وأكثر ما حذفته أي عملية {removed}.",
      link: "كل قائمة ورخصتها",
    },
    danger: {
      title: "احصل على تحذير قبل أن تُفتح صفحة تصيّد في قوائمنا",
      text: "تُفحص كل صفحة تفتحها على جهازك مقابل قوائم عامة لمواقع التصيّد، فإن طابقت إحداها ظهر هذا التحذير مكانها.",
      label:
        "صفحة التحذير الحمراء في سديم: أمامك موقع خطِر. أوقف سديم هذه الصفحة لأن بلاغات وصفتها بأنها موقع تصيّد يتظاهر بأنه مصرف أو متجر أو حساب تستعمله، ليأخذ كلمات السر أو أرقام البطاقات. وفي الصفحة زرّان: «عُد للسابق» و«اعرض التفاصيل».",
    },
    settings: {
      title: "اختر بين القياسي والصارم",
      text: "المستوى القياسي مفعّل من البداية، ويحظر الإعلانات والمتتبعات والمواقع الضارة. ويخفي الصارم أيضًا إشعارات ملفات تعريف الارتباط والنوافذ المنبثقة.",
      label:
        "قسم SShield في إعدادات سديم: احظر الإعلانات والمتتبعات والمواقع الضارة، مُعلَّم. المستوى: قياسي، مختار، وصارم، الذي يخفي أيضًا إشعارات ملفات تعريف الارتباط والنوافذ المنبثقة وغيرها من المزعجات. نبّهني إلى المواقع الخطرة، مُعلَّم.",
    },
    scenes: {
      lists: "بطاقة قائمة تُضاف إليها قواعد وتُحذف منها على مدار الأسبوع، ثم تُختم بعلامة SShield. وتذهب نسخة منها إلى سديم، فلا تدخل إلا المكان المقطوع على قدر البطاقة وختمها.",
      warning: "على حاسوب محمول، يتوقف رابط في رسالة عند علامة SShield، ويُعثر على عنوانه في قائمتنا، ويظهر التحذير مكان صفحة التصيّد التي كانت ستُفتح.",
      levels: "صفحة مزدحمة تصير صفحتين. في القياسي يزول الإعلان والمتتبعات التي في قوائمنا، وفي الصارم تزول أيضًا النافذة المنبثقة وإشعار ملفات تعريف الارتباط.",
      pause: "إيقاف مؤقت",
      play: "تشغيل",
      again: "إعادة التشغيل",
    },
    privacy: {
      title: "احتفظ بالمواقع التي تزورها لنفسك",
      text: "يُنزّل سديم القوائم كاملةً ويفحص كل عنوان على جهازك، ولا يصل إلى SShield أي عنوان تزوره.",
      note: "يحفظ البلاغ عن خطأٍ النطاقَ ونوعه وتاريخه. ونحتفظ بعنوان شبكة المُرسِل بصمةً بمفتاح سري، نحو يومين.",
    },
    get: {
      title: "احصل على SShield في المتصفح أو في منتجك",
      rows: [
        { id: "sadim", name: "في سديم", text: "مدمج في المتصفح، بلا إضافةٍ تثبّتها." },
        { id: "products", name: "في منتجك", text: "استخدم القوائم المستضافة مع الشارة، أو بعقد." },
      ],
    },
    use: {
      path: "/ar/products/",
      meta: {
        title: "ضع قوائم SShield في منتجك",
        description:
          "شيفرة SShield مفتوحة المصدر برخصة MPL-2.0. والمنتج الذي يستخدم القوائم المستضافة يعرض شارة «محمي بـ SShield»، أو يستخدمها بعقد. قواعد الشارة وشروط العقد وقائمة الانتظار.",
      },
      crumb: "للمنتجات",
      title: "ضع قوائم SShield في منتجك",
      lead: "ابدأ من الشيفرة المفتوحة، أو اعرض الشارة مع القوائم المستضافة، أو استخدمها بعقد.",
      steps: {
        code: { title: "استخدم الشيفرة", text: "شيفرة SShield مفتوحة المصدر برخصة MPL-2.0." },
        badge: { title: "اعرض الشارة", text: "المنتج الذي يستخدم القوائم المستضافة يعرض الشارة حيث يراها مستخدموه." },
        contract: { title: "أو وقّع عقدًا", text: "أما استخدام القوائم المستضافة بلا شارة فيكون بعقد." },
        // The profile model (profiles/, docs/PROFILES.md), written natively.
        surfaces: {
          title: "اضبط ملفًا واحدًا لخمسة أسطح",
          text: "الملف الواحد يجمع إعدادات الصفحات التي يفتحها المتصفح، والتطبيقات على الجهاز، والنظام تحتها، والحساب الذي يسجّل شخص الدخول إليه، والخدمة التي تديرها. ويأخذ كل سطح مستوى أساسيًا أو صارمًا أو مقفلًا، ويمكن تغيير كل إعداد على حدة.",
          note: "المتصفح ووحدة الحسابات ووحدة الحافة تطبّق إعداداتها اليوم. أما إعدادات التطبيقات والأنظمة فهي جاهزة للوكيل الذي يفرضها، وهو مخطط له.",
        },
      },
      badgeRules: "قواعد الشارة",
      profiles: "كل إعداد ومستوياته",
      code: "الشيفرة، MPL-2.0",
      commercial: "شروط العقد",
      waitlist: "قائمة انتظار الأعمال والمؤسسات",
      snippet: "شيفرة الشارة",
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
          "علامة SShield، الدرع الذهبي واسمه، على خلفية داكنة، ومعها السطور: قائمة انتظار لشروط الأعمال والمؤسسات. مفتوح المصدر. صقر تك.",
      },
      crumb: "قائمة الانتظار",
      title: "قائمة انتظار لشروط الأعمال والمؤسسات.",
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
      family: "المزيد من صقر تك",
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
    llms: {
      about:
        "يحظر SShield الإعلانات والمتتبعات والمواقع الخطرة بقوائم موقّعة تُبنى من مصادر عامة، ويضع تحذيرًا مكان صفحة التصيّد المدرجة فيها. يُنزّل سديم القوائم كاملةً ويفحص كل عنوان على الجهاز. وشيفرته مفتوحة المصدر برخصة MPL-2.0.",
      names: "يُبحث عنه أيضًا باسم",
      pages: "الصفحات",
      company: "صفحة SShield على موقع صقر تك",
    },
  },
};
