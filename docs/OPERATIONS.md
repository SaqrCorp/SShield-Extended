# Running SShield: deploys, alerts, rollback and backups

What runs where, what tells you it failed, and how to undo a bad bundle, page or crawler deploy. Written on
2026-12-15 from the workflows in `.github/workflows/` and their runs from 12 to 15 December 2026. How a bundle is
built and signed is in `docs/SHIELD.md` section 6; moving publishing to this repository is section 11; the domain
move is `docs/LAUNCH-RUNBOOK.md`.

## 1. The workflows

All run on GitHub-hosted `ubuntu-24.04` runners (free for a public repository), with no permission by default
(`permissions: {}`), each job asking for what it needs, every action pinned to a commit, and no checkout that keeps
the token (`persist-credentials: false`). The jobs that hold a secret run in the `shield` environment, which only
`main` may use. In the publish workflow the signing key and the Cloudflare token are in different jobs: `sign` names
the key and runs only this repository's Node scripts, `deploy` names the token and runs Wrangler (`docs/SHIELD.md`
6.1). `test/workflows.test.mjs` keeps all of this true.

| Workflow | When | What it changes | Time, measured | If it stops halfway |
| --- | --- | --- | --- | --- |
| SShield tests (`shield-tests.yml`) | Every pull request, every push to `main` | Nothing | 27 to 51 s | Nothing to undo |
| SShield crawler tests (`shield-crawler-tests.yml`) | Pull requests that touch the crawler, every push to `main` | Nothing | 50 to 93 s | Nothing to undo |
| Publish SShield bundle (`shield-publish.yml`) | 00:17, 06:17, 12:17, 18:17 UTC, and by hand | The Worker `sadim-shield` (the signed lists) | 43 to 60 s when it stopped at signing, measured before the build job ran the canaries, which add a release build of the engine (not yet measured) | Nothing is deployed before the last step. Cloudflare uploads the files, then makes a version, then switches to it, as separate steps, so a deploy that fails leaves the bundle before it in place |
| Deploy the SShield page (`shield-site-deploy.yml`) | A push that changes the page, 07:41 UTC daily, and by hand | The Worker `secure` and the D1 database `sshield-waitlist` | 25 to 60 s | The database migrations run before the deploy. If the deploy then fails, the old code runs on the new tables, so a migration only ever adds (section 4) |
| Deploy SShield crawler (`shield-crawler-deploy.yml`) | A push that changes the crawler, and by hand | The Worker `sadim-shield-crawler`, its D1 database and its secrets | 30 to 171 s | The secrets are set after the deploy. If that step fails, the Worker runs with the secrets it had |
| SShield crawler feed (`shield-crawler-feed.yml`) | Every 3 hours at :37, and by hand | The crawler's queue | 226 to 580 s | The next run continues from the saved log positions |
| SShield crawl (`shield-crawl.yml`) | By hand only | Nothing; an artifact for a maintainer | | Nothing to undo |
| SShield live check (`shield-live-check.yml`) | 02:29, 08:29, 14:29, 20:29 UTC, and by hand | Nothing | | Nothing to undo |
| SShield alerts (`shield-alerts.yml`) | After each run above on `main` | Issues | | The next run writes the issue |

**Schedules are late, and some never run.** GitHub's documentation: "The schedule event can be delayed during periods
of high loads of GitHub Actions workflow runs. High load times include the start of every hour. If the load is
sufficiently high enough, some queued jobs may be dropped." Measured here: the publish job is asked for 4 runs a
day and ran once a day (13, 14 and 15 December); the feed is asked for 8 a day and ran 4 times in the 54 hours from
13 December 09:17 to 15 December 15:41 UTC. Every schedule is already off the hour. A scheduled workflow in a public
repository also stops after 60 days with no activity in the repository; run it by hand to start it again. How to get
runs on time is an open decision (section 6).

## 2. What tells you something failed

| Signal | Covers | Where it reaches you |
| --- | --- | --- |
| An issue titled "SShield alert: \<workflow\> is failing on main" | Every workflow in the table but the crawl and the alerts, on `main` | Everyone who watches the repository (Watch, Custom, Issues). A later failure adds a row to the same issue without a new email; the next run that passes closes it with a comment |
| GitHub's email for a failed run | Each workflow | Scheduled runs: only the person who last edited the workflow's cron line. Other runs: the person who started them |
| SShield live check | The live bundle (signed by a pinned key, issued in the last 30 hours and not older than 7 days, a dangerous list that matches its hash), the page, the crawler's last run | Fails, so it opens an issue. The 30-hour window is what sees publishing stop: the manifest answers 200 with a week-old bundle, and the 7-day rule alone says nothing until the week is gone (2026-12-21: the 00:17 UTC run was dropped by GitHub's scheduler and nothing noticed for ten hours) |
| SShield crawler feed | The crawler Worker: fails when its last run is more than 7 hours old or failed | Fails, so it opens an issue. When the crawler's own runs fail, `/status` carries `lastFailure` (at, run id, outcome, status, message) beside `lastRun`: the last run is overwritten by the backoff runs that follow a failure, which is how 2026-12-21's browser-stage failure lost its reason |
| The run's summary | What a publish put live: serial, dates, lists, rules | The run's page in Actions |

Not covered: errors inside the Workers on Cloudflare. Workers Logs is off for both Workers (`[observability] enabled =
false` in `site/wrangler.toml` and `crawler-worker/wrangler.toml`), so an exception in the waitlist or the report form
leaves no record (section 6).

When an issue opens: open the run it links, read the step that failed, fix the cause, and run the workflow by hand
(Actions, the workflow, Run workflow). For the publish job, the most common cause so far is the signing key secret
(`docs/SHIELD.md` section 11.1).

## 3. Rolling back

Every deploy names its commit in its message (`main 1a2b3c4 (push)`, or `bundle <serial>, main 1a2b3c4` for the
lists), which the Cloudflare dashboard shows under the Worker's Deployments. Cloudflare keeps the 100 most recent
versions of a Worker, and may delete one after 30 days.

**A bundle.** Not a Worker rollback: clients ignore an older serial. Publish a newer one (`docs/SHIELD.md` section 6.5).
The bundle's Worker is on the account whose workers.dev subdomain is `sqr` until the cutover in `docs/SHIELD.md`
section 11.

**The page (`secure`).**

1. In the Cloudflare dashboard: Workers & Pages, `secure`, Deployments. Pick the version before the bad one (its
   message names the commit), then Rollback. Or, with the token:
   `npx wrangler@4.173.1 rollback <version-id> --name secure --message "<why>"`.
2. Revert the bad commit on `main` with a pull request. Any later deploy, including the daily one at 07:41 UTC,
   deploys `main` again and so undoes the rollback.
3. A rollback does not touch the database: Cloudflare's documentation says resources connected to a Worker are not
   changed by a rollback. If the bad change came with a migration, the older code must still work on the newer
   tables (section 4), or restore the database (section 4).

A page opened before the rollback may ask for a file the older version does not have, and get the 404 page.

**The crawler (`sadim-shield-crawler`).** The same, with `--name sadim-shield-crawler`, then check
`/status` and the report form. Cloudflare makes a new version for every secret change; whether a rollback also brings
back an older secret value is UNVERIFIED, so after rolling back past a secret change, run "Deploy SShield crawler" by
hand once `main` is fixed, which sets both secrets again.

## 4. Databases

| Database | Holds | Personal data |
| --- | --- | --- |
| `sshield-waitlist` | Waitlist emails, chosen features, rate-limit counters (`site/migrations`) | Yes: email addresses |
| `sadim-shield-crawler` | The crawler's queue, visits, verdicts, reports, budget (`crawler-worker/migrations`) | A reporter's address only as a keyed hash, for about two days |

**Migrations only add.** A new table, or a new column with a default. Dropping or renaming goes in a later change,
once no deployed code reads the old shape. This keeps a failed deploy, and a rollback, working (section 3).

**Time Travel** is D1's own point-in-time recovery: always on, at no cost, to any minute in the last 7 days on the
Workers Free plan (30 days on Workers Paid). A restore overwrites the database in place and cancels queries in
flight, and prints a bookmark that undoes it. With the token:

```sh
npx wrangler@4.173.1 d1 time-travel info sshield-waitlist --timestamp=2026-12-15T10:00:00Z     # the bookmark at that time
npx wrangler@4.173.1 d1 time-travel restore sshield-waitlist --timestamp=2026-12-15T10:00:00Z  # asks before it writes
```

**No copy older than 7 days exists.** `npx wrangler@4.173.1 d1 export <name> --remote --output=<file>.sql` writes a
full SQL copy, but a running export blocks the database's other requests. A copy of the waitlist holds email
addresses: never put one in an Actions artifact, which anyone signed in to GitHub can download from a public
repository, and keep it no longer than the waitlist keeps its rows. Where a copy lives, if anywhere, is an open
decision (section 6).

## 5. Dependencies

`.github/dependabot.yml` asks Dependabot once a week, Mondays 06:00 UTC, for new versions of the pinned actions and
of the crawler's `playwright-core`, one grouped pull request each, and only for releases at least 7 days old. The
engine's crates stay with the copies Firefox ESR vendors (`docs/SHIELD.md` section 4), so Dependabot only raises
security alerts for them. Two pins it cannot read are bumped by hand: `wrangler@4.173.1` in the workflows and
`RUST_VERSION` in `shield-tests.yml` and `shield-publish.yml`, which `test/workflows.test.mjs` keeps equal. `npx`
fetches Wrangler's own dependencies fresh on every run, unlocked, so it runs only in jobs that do not hold the signing
key.

## 6. Open decisions

1. **Runs on time.** Either run the publish job every hour and let it skip when the live bundle is recent (uAssetsCDN
   runs every hour and checks how old its last update is), or start it from a Cloudflare Cron Trigger that calls
   GitHub's API with a token that may only start workflows (a new secret).
2. **The signing key secret.** "Publish SShield bundle" has failed every run since 12 December at "Sign the manifest":
   the secret holds 64 characters on one line, not the key file (`docs/SHIELD.md` section 11.1).
3. **Workers Logs.** On the free plan, up to 0.5 GB of logs a day for the account, kept 7 days. Turned on, it keeps a
   record of every request and its details unless `invocation_logs = false` is set, so the page's privacy text must
   say what is kept before it is turned on.
4. **A copy of the databases** older than Time Travel's 7 days: none, a manual encrypted export, or a Cloudflare
   Workflow that writes to a private R2 bucket. Each needs the privacy text to say how long the copy is kept.
5. **The privacy text and Time Travel.** The page says a leaving email is deleted "at once" and a rate-limit key
   "within two hours"; Time Travel can bring either back for 7 days.
6. **Secrets in the environment only.** Repository secrets work too (`docs/SHIELD.md` section 11.1), and any
   workflow on any branch can read those. Keeping the signing key and the Cloudflare token only in the `shield`
   environment limits them to `main`.
7. **A lockfile for Wrangler**, so a deploy runs the same Wrangler dependencies every time.
8. **The signing key in its own environment**, `shield-sign`, used by the `sign` job only, so no other job could name
   it. It changes the rule that the key lives only in the `shield` environment (`AGENTS.md`), so it is the owner's
   call (`docs/research/2026-12-18-sshield-hardening.md` section 8, with the other proposals and their costs).
9. **A lockfile for the actions**: GitHub's `gh actions-lock` (generally available 2026-10-28, on the Free plan) pins
   the actions an action calls as well. Whether Dependabot updates it is not verified.
10. **The Cloudflare token's life.** Tokens do not expire by default; an end date and only the permissions each deploy
    needs are dashboard steps for the owner, with a reminder to renew.
