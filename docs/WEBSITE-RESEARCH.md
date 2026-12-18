# Website research: product pages, read for the SShield page

Dated 2026-12-14. Public pages of large technology companies, read that day (the HTML: title, description, Open
Graph and Twitter tags, heading outline, footer), and what each pattern means for the page of an open source blocker
(`site/`). Write-ups by third parties are marked secondary. Nothing here copies another company's words or assets.

## Sources (opened 2026-12-14)

| Page | What it does |
| --- | --- |
| https://www.apple.com/macbook-air/ | The product name alone is the h1; short section names; lines of a few words on what it does for the person; a description of facts |
| https://www.apple.com/safari/ | Name as h1, one line under it, then Privacy and Performance with named features and a measured claim behind a footnote |
| https://www.apple.com/newsroom/ | Dated stories with a category; grouped footer columns, then legal links |
| https://stripe.com | One sentence h1, sections by job, `summary_large_image` card. Secondary: https://iter0.com/blog/stripe-homepage-decoded |
| https://linear.app, https://linear.app/changelog | One sentence h1; the product screenshot is the main picture; dated changelog entries. Secondary: https://styles.refero.design |
| https://vercel.com | Two-word h1, one primary and one secondary button. Secondary: https://hero.gallery |
| https://www.cloudflare.com, https://blog.cloudflare.com | Proof is a number with its scope; dated posts; grouped footer |
| https://brave.com, https://brave.com/download/ | One line h1, features, FAQ; one download button for the visitor's platform, the others below |
| https://www.mozilla.org/en-US/firefox/new/ | A promise as h1, a section per benefit, one download button |
| https://proton.me, https://proton.me/mail | A dated count with its scope as proof; footer columns that link every sibling product |
| https://www.anthropic.com, https://openai.com, https://about.google | `twitter:image:alt` set on each; Google's describes the picture |
| https://about.meta.com | One line mission, then products and news |
| https://www.microsoft.com/en-us | Refused automated requests; not read |

## What fits SShield

1. **Name first.** The h1 is "SShield"; the line under it says what SShield blocks, in about ten words. Where it runs
   is the gold button (Sadim); since 2026-12-17 there is no line under it, and Sadim's download page names Windows
   and Linux. The claim moved out of the h1 and onto the link
   preview card.
2. **One way to get it.** SShield comes built into Sadim, whose download page offers Windows and Linux builds, so
   the gold button opens that page in the reader's language. The source code is the one secondary button. The
   header carries the same "Get SShield" link on wide screens, and the footer on every page.
   Since 2026-12-16 (task first, `AGENTS.md`) the buttons come straight after the line, with no words under
   them since 2026-12-17, the privacy line follows, and the column with the buttons does not fade in
   (`docs/research/2026-12-16-task-first.md`).
3. **Measured numbers only.** The first screen states no versions, dates, counts or limits (owner, 2026-12-17), and
   no timing from `docs/SHIELD.md` section 9 is shown. Below it, the home page shows four measured numbers, each with
   its source and date: the rules list updates added or removed this week, read from the publish workflow's run logs,
   and the ad, tracker and phishing rules in the live signed manifest. They are a committed snapshot,
   `site/numbers.json`, which `node site/scripts/numbers.mjs` measures again; the page never fetches them. Since
   2026-12-18 this week's number carries its publishing runs as bars (`weekChart` in `site/build.mjs`): what each
   run added above a line, what it removed below it, a hairline at each midnight, and a label that says the same in
   words. On a phone the bars are left out.
4. **The product as the picture.** Each section shows one real capture of Sadim, cropped to the part it talks
   about so the words stay readable on a phone (owner, 2026-12-17), in the page's language and in each theme
   (`SHOTS` in `site/build.mjs`). The hero shows the site panel under SShield's mark, from one page state, so every
   count agrees: the mark shows 4, the panel says 4 blocked on this page, 2 ads and 2 trackers, and no count is zero
   (owner, 2026-12-16). Since 2026-12-17 it is a real site, timeanddate.com's home page, not a made-up one, and the
   capture stops above Firefox's Tracking protection row, which is not SShield's (owner); the rest of the toolbar
   strip is painted over in the toolbar's colour so no cut-off address shows. The phishing section shows
   Sadim's real warning for a host on the phishing list, mapped to the capturing machine, cropped below the address
   bar; the Standard or Strict section shows SShield's group in Settings. No caption names the build. A Sadim
   release that changes one of these needs that picture again. The page for products (the licence, the badge, the
   contract and the waitlist) is its own page at `/products/`, linked from one line on the home page (owner,
   2026-12-17). Since 2026-12-17 the steps section is folded into the hero, with three pins on the page, the count on
   the mark and the panel, and the three notes under it (a short list on a phone). Since 2026-12-18 the capture
   docks into a drawn Sadim window, straight and in the reader's theme: the capture's own strip, with SShield's mark
   and its count, joins the window's toolbar under a drawn tab strip, and the panel opens over a drawn page that shows
   what the panel counts, two ad slots and two trackers, struck in turn. Each other section, the page heads, the
   waitlist's answer pages and the 404 carry one original line drawing from `site/art.mjs`, built from the SShield
   mark in the Saqr Icons line, so the page explains by showing without more captures to keep current. The section
   drawings fill their part of the layout and tell the idea alone: the ad, tracker and phishing lists, each marked by
   what it lists, gaining and losing rules, passing a signature seal into a browser where an ad's slot is struck; a
   hook holding a fake sign-in page (a borrowed logo, a name, a password), stopped by the shield beside the real
   warning; the pages Standard and Strict leave, the chosen one in SShield's faint gold, beside the Settings capture;
   a laptop the lists reach whole, each address checked inside it, its arrow to a server struck out. Ideas read on
   2026-12-17: real UI with notes and floating cards (Flighty), tilted items (Partiful), floating pictures (Cosmos), a
   drawn frame and line drawings (Notion), a lit stage (Stripe Press), a mark over cards (Construct); on 2026-12-18,
   16 security sites (`docs/research/2026-12-18-security-site-references.md`). None of their drawings or words are
   used.
5. **Grouped footer that links the family.** Columns for SShield and for Saqr Tech: the company site, Wasl, Nour,
   Sadim and Saqr Icons, all read from `server.json` through `lib/hosts.mjs`. Saqr Tech has no social accounts, so
   the footer links none (owner, 2026-12-15).
6. **Link cards with alt text.** Each page keeps its own title, description (150 to 160 characters in each
   language), 1200 x 630 card, `og:image:alt` and `twitter:image:alt`. There is no `twitter:site` or
   `twitter:creator` tag and no `sameAs` in the organisation's structured data: Saqr Tech has no social accounts.
7. **Calm copy.** Lines about how the work is done, plans, hosting and repository files were cut (`site/content.mjs`,
   copy rules at the top). On 2026-12-16 the crawler, publishing, developers and accounts sections went too: the
   crawler's list is not in the live bundle yet, and the rest is engineering a reader of this page does not need. The
   design documents (`docs/SHIELD.md`, `docs/DETECTION.md`, `docs/ACCOUNTS.md`) and `lib/rules.mjs` keep it.

## What does not fit

- **A newsroom or changelog row.** SShield has no dated release notes of its own; bundles change about once a day and
  their date is already beside the figures. A news row would need stories that do not exist.
- **A platform-detecting download button.** The page runs one small script, to close the phone menu, and the download lives on Sadim's
  page, which already lists each platform.
- **Proof by user counts or logos.** There is no measured count of people and no customer to name.
- **Captures everywhere.** A capture goes stale with every browser release and needs a copy per language, so only
  the hero is one (owner, 15 December 2026). It is light in both schemes; the drawn pictures follow the scheme.
- **Large footer menus.** Eight to twelve columns suit companies with dozens of products; two columns cover SShield
  and its family.
