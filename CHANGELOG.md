# Changelog

One row per change. Newest last. The rows before 2026-12-19 are in the private repository
SaqrCorp/SadimBrowser-internal, where the change log moved on 2026-12-13.

| Date | Agent | Scope | Change | Paths |
| --- | --- | --- | --- | --- |
| 2026-12-19 | [code]smith | site | The home page plays the motion study's three scenes (owner, 2026-12-19): Lists in the lists section, Warning beside the warning and Levels under Settings, inline SVG in fills drawn for Arabic from the other side and with a light set of its own, one at a time, with a pause button on the two that move past 5 s; on a phone a scene stands where the warning's and Settings' captures were, which show from 40rem up; `docs/MOTION.md` adopted; this change log and `.agents/memory/` kept here again | `site/scenes.mjs`, `site/build.mjs`, `site/art.mjs`, `site/content.mjs`, `site/public/page.js`, `site/public/styles.css`, `test/site.test.mjs`, `docs/MOTION.md`, `docs/DEPENDENCIES.md`, `AGENTS.md`, `CHANGELOG.md`, `.agents/memory/MEMORY.md`, `.agents/memory/site-motion.md` |
| 2026-12-20 | v1 audit | crawler-worker, site | The report page's move to its canonical host keeps the page's promise: the 301 now carries `referrer-policy: no-referrer`, and the site's page moves carry `strict-origin-when-cross-origin` like the pages themselves. `canonicalRedirect` takes the calling page's own headers (never its target). The failing assertion was right: a redirect's Referrer-Policy governs the request that follows it, so a 301 without it hands the canonical host a referrer the page never sends | `lib/hosts.mjs`, `crawler-worker/src/index.mjs`, `crawler-worker/test/report.test.mjs`, `site/worker/moved.mjs`, `test/hosts.test.mjs`, `CHANGELOG.md` |
