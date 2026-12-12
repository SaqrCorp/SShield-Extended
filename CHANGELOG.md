# Changelog

One row per change. Newest last.

| Date | Agent | Scope | Change | Paths |
| --- | --- | --- | --- | --- |
| 2026-12-12 | [code]smith | repo | Move SShield's engine, list tools, crawler, crawler Worker, tests and publishing workflows here from SaqrCorp/SadimBrowser; add `server.json` and `tools/check-live.mjs` so no file reads Sadim's settings; add the licence, name and badge policy, hosted terms draft, security policy, notice and roadmap | everything |
| 2026-12-12 | [code]smith | docs | Say the signed lists are live and list the owner's cutover steps that move publishing here from SadimBrowser | `README.md`, `AGENTS.md`, `COMMERCIAL.md`, `docs/ROADMAP.md` |
| 2026-12-12 | [code]smith | deploy | Let the deploys run on any Cloudflare account: account ID from a secret or variable, an account and workers.dev subdomain check before deploying, the Turnstile widget made by the deploy when no secret is set, and `tools/set-host.mjs` to move both Workers' hosts | `tools/cloudflare.mjs`, `tools/set-host.mjs`, `test/cloudflare.test.mjs`, `.github/workflows/shield-{publish,crawler-deploy}.yml`, `AGENTS.md`, `crawler-worker/README.md` |
| 2026-12-12 | [code]smith | site | Add the SShield page (`secure.sshield.workers.dev`, English and Arabic, no script) with the badge files and its deploy workflow; move every host in the code to the `sshield` account with `tools/set-host.mjs`, keeping the `sqr` hosts allowed until the cutover | `site/`, `.github/workflows/shield-site-deploy.yml`, `test/site.test.mjs`, `tools/set-host.mjs`, `server.json`, `sources.json`, `wrangler.toml`, `allowlist.txt`, `crawler/data/allowlist.json`, `lib/brands.mjs`, `crawler-worker/`, `test/`, `README.md`, `TRADEMARK.md`, `AGENTS.md`, `docs/DEPENDENCIES.md` |
| 2026-12-12 | [code]smith | brand | Move the owner's SShield logo files into `brand/` and use them on the page: the logo in the header, footer and 404, the mark as the favicon and on both badges, the PNG as the link preview image | `brand/`, `site/build.mjs`, `site/public/`, `.github/workflows/shield-site-deploy.yml`, `AGENTS.md`, `TRADEMARK.md` |
