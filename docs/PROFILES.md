# Protection profiles

One file sets what SShield protects and how strict it is, for five surfaces:
websites, apps, systems, accounts and services. A product ships one profile;
a person edits it; a device applies it. The file is data, never code, and
every key in it is in `profiles/schema.mjs`, so a mistyped setting fails with
its name instead of being ignored.

`profiles/index.mjs` validates, resolves and digests a profile. It uses
WebCrypto and JSON only, so the same file runs in a Worker, in the browser
and in Node. `tools/profiles.mjs` prints the catalogue, checks a file, and
shows what one surface or one target would run.

## The five surfaces

| Surface | What it covers |
| --- | --- |
| `websites` | Every page a browser opens: ads, trackers, cookie notices, fingerprinting, tracking parameters, phishing warnings. |
| `apps` | Programs on the device: what each one may reach, telemetry, ads inside apps, local network discovery. |
| `systems` | The operating system: telemetry, the advertising id, crash reports, name resolution, inbound connections. |
| `accounts` | Sign-in on any service: password floor, second factors, breach checks, failed attempts, sessions, recovery. |
| `services` | A website, API or Worker you run: headers, body caps, rate limits, proof of work, dangerous links, crawler rules. |

## The model

A profile has a format, a name, the surfaces it sets, and targets:

```json
{
  "format": 1,
  "name": "Office laptops",
  "surfaces": {
    "websites": { "level": "strict" },
    "accounts": { "settings": { "minPasswordLength": 20, "recoveryDelayHours": 24 } }
  },
  "targets": [
    { "surface": "websites", "match": "*.example.com", "settings": { "scriptlets": false } }
  ]
}
```

**Levels.** Each surface is taken at `standard`, `strict` or `locked`.
Standard is what a product ships with. Strict turns on the settings a page
needs less often: hiding cookie notices, blocking third-party cookies, asking
for an encrypted resolver. Locked is for an account or a machine worth more
than the trouble it causes: passkeys only, a one-hour session, a cooling-off
delay before a new factor, a host that answers no method but GET and HEAD, a
crawler policy of block.

**Settings.** A surface may also set single settings by name, and those beat
the level. A setting is a boolean, one of a fixed set of words, a whole number
in a range, or a list of items the catalogue names: an app rule such as
`org.example.app:block`, an HTTP method such as `GET`.

**Targets.** A target sets settings for names that match a pattern, where `*`
stands for any run of characters and `?` for one: a site's host, an app's id,
a device's name, an account's realm, a route. Matching is on the whole name
and in either case, so `*.example.com` covers `shop.example.com` and not
`example.com`. Targets apply in the order the profile lists them, so the last
match has the last word.

**Resolution.** The settings in force are the level's values, then the
surface's own settings, then each matching target's settings.

**Refusals.** A profile is refused, with the path of the problem
(`surfaces.websites.settings.cookies`), when the format is not 1, a surface or
a key is not in the catalogue, a value is not its type or is outside its
range, a list names an item of the wrong shape or names one twice, a target
has no settings, or two settings contradict each other: a password floor above
the ceiling, `passkeysOnly` without `allowPasskeys`, a service that answers no
method. `validateProfile` returns every problem; `parseProfile` throws the
first.

**The digest.** `profileDigest` is the SHA-256 of the profile written with its
keys sorted at every depth, so two devices holding the same profile show the
same digest and a person can compare what they set with what runs. A digest is
safe to publish; a profile may hold the names of internal hosts, so it is not.

## Where each setting comes from

The catalogue follows what open source blockers and account systems already
ship, read on 2026-12-24:

| Product | What it settles |
| --- | --- |
| uBlock Origin, per-site switches and advanced settings | A switch per site for pop-ups, large media, remote fonts, scripting and cosmetic filtering, the state temporary until it is locked in |
| AdGuard, stealth mode | Independent switches for third-party and first-party cookies, ETag, third-party Authorization, WebRTC, Push API, location, Referer and User-Agent, and for the operating system's telemetry, advertising id, Recall and Defender sample uploads |
| Brave, privacy features | Partitioning by site, query parameter filtering, a stricter referrer policy, temporary permissions and bounce tracking protection |
| OpenSnitch and Portmaster | A policy per program, a prompt the first time an unknown program connects, a kill switch, a system-wide block list and connection logs for a SIEM |
| NIST SP 800-63B-4 and OWASP ASVS 5.0 | The password floor, no composition rules, a breach check, at most 100 consecutive failures per account, an emailed unlock instead of a lockout |
| Google Advanced Protection and Microsoft smart lockout | Passkeys only as an opt-in mode, and known devices counted apart from strangers |

The pages read: the uBlock Origin wiki pages "Per-site switches" and
"Advanced settings" (raw.githubusercontent.com/wiki/gorhill/uBlock), AdGuard's
knowledge base page "Stealth mode" (adguard.com/kb/general/stealth-mode/),
Brave's "Privacy features" page (brave.com/privacy-features/), the OpenSnitch
and Portmaster READMEs on GitHub, the AdGuard Home README, and this
repository's own `docs/ACCOUNTS.md`, `docs/ROADMAP.md`, `docs/SHIELD.md` and
`edge/`.

## What a profile does not do

A profile says what to do; it runs nothing. The website settings are compiled
by the browser's engine (`lib/rules.mjs`, `docs/SHIELD.md`), the account
settings are the rules in `accounts/`, the service settings are `edge/`, and
the app and system settings are for an agent that enforces a policy per
program, which is not built here. A setting whose enforcement is missing is
planned in `docs/ROADMAP.md`, and a product that applies a profile says which
settings it honours.

## Examples

A browser with Strict lists and one shop that needs its scriptlets:

```json
{
  "format": 1,
  "name": "Browser, strict",
  "surfaces": { "websites": { "level": "strict" } },
  "targets": [
    { "surface": "websites", "match": "shop.example.com", "settings": { "scriptlets": true } }
  ]
}
```

A service in front of an API with exact limits:

```json
{
  "format": 1,
  "name": "Payments API",
  "surfaces": {
    "services": {
      "level": "locked",
      "settings": { "methods": ["GET", "HEAD", "POST"], "maxBodyBytes": 16384 }
    }
  }
}
```

An account system with a 20-character floor and a one-day cooling-off delay:

```json
{
  "format": 1,
  "name": "Staff accounts",
  "surfaces": {
    "accounts": {
      "level": "strict",
      "settings": { "minPasswordLength": 20, "recoveryDelayHours": 24 }
    }
  }
}
```

A machine whose apps are asked about once, then remembered:

```json
{
  "format": 1,
  "name": "Field laptop",
  "surfaces": {
    "apps": {
      "level": "strict",
      "settings": { "rules": ["org.example.mail:allow", "org.example.chat:block"] }
    }
  }
}
```

## The catalogue

Every setting, the value it takes at each level, and what it does.
`node tools/profiles.mjs catalogue` prints the same list with its sources.

### Websites

| Setting | Kind | Standard | Strict | Locked | What it does |
| --- | --- | --- | --- | --- | --- |
| `blockAds` | on or off | `true` | `true` | `true` | Compile the ads lists and stop the requests they name, first- and third-party. |
| `blockTrackers` | on or off | `true` | `true` | `true` | Compile the trackers lists. |
| `blockHarmful` | on or off | `true` | `true` | `true` | Compile the harmful lists, badware risks and resource abuse. |
| `hideCookieNotices` | on or off | `false` | `true` | `true` | Hide cookie notices and consent bars with the annoyances lists. |
| `hideOtherAnnoyances` | on or off | `false` | `true` | `true` | Hide newsletter boxes, chat widgets and pop-ups from the annoyances lists. |
| `warnDangerousSites` | on or off | `true` | `true` | `true` | Check each page load against the signed phishing lists and show the warning instead. |
| `newDomainDays` | number, 0 to 365 days | `0` | `30` | `90` | Also warn when a page's name is younger than this many days; 0 is off. A new name is a phishing tell. |
| `cookies` | one of `keep`, `partition`, `block` | `"partition"` | `"block"` | `"block"` | Third-party cookies: kept, held to the site that set them, or refused. |
| `cookieLifetimeMinutes` | number, 0 to 525600 minutes | `0` | `1440` | `60` | Delete cookies this many minutes after they are set; 0 keeps the site's own lifetime. The third-party set is cut first. |
| `fingerprinting` | one of `off`, `standard`, `strict` | `"standard"` | `"standard"` | `"strict"` | Make the browser's fingerprint less distinct: canvas, fonts, screen and audio answers. |
| `removeTrackingParameters` | on or off | `true` | `true` | `true` | Strip click and campaign identifiers from addresses before they load, from SShield's own list and the lists' own rules. |
| `referrer` | one of `full`, `origin`, `none` | `"origin"` | `"none"` | `"none"` | What a request tells the next site about where the person came from. |
| `hideUserAgent` | on or off | `false` | `false` | `true` | Send a plain user agent instead of the build's own string. |
| `blockWebRTC` | on or off | `false` | `false` | `true` | Stop WebRTC from telling a page the local address behind a VPN or proxy. |
| `blockPushApi` | on or off | `false` | `true` | `true` | Refuse push subscriptions from pages. |
| `blockLocation` | on or off | `false` | `false` | `true` | Refuse the location request without asking. |
| `blockClipboardRead` | on or off | `true` | `true` | `true` | Never let a page read the clipboard without a click. |
| `scriptlets` | on or off | `true` | `true` | `true` | Run the lists' small fix-up scripts, so a page that waits for a blocked script keeps working. |
| `cnameUncloaking` | on or off | `false` | `true` | `true` | Follow a first-party name that is a CNAME to a tracker and block what it reaches. |
| `largeMediaBytes` | number, 0 to 104857600 bytes | `0` | `0` | `0` | Refuse a single media element larger than this; 0 is off. Saves bandwidth on a metered connection. |
| `blockMixedContent` | on or off | `true` | `true` | `true` | Refuse an http request from an https page, whatever the page asks. |
| `blockNotifications` | on or off | `false` | `true` | `true` | Answer the notification prompt with no, so a page cannot ask again this session. |
| `blockThirdPartyAuthorization` | on or off | `false` | `false` | `true` | Drop an Authorization header a page sends to another site, which can be used to track. |

### Apps

| Setting | Kind | Standard | Strict | Locked | What it does |
| --- | --- | --- | --- | --- | --- |
| `defaultPolicy` | one of `allow`, `block`, `ask` | `"allow"` | `"ask"` | `"ask"` | What an app that no rule names may do. |
| `blockTelemetry` | on or off | `true` | `true` | `true` | Block the analytics and crash endpoints the lists' app rules name. |
| `blockInAppAds` | on or off | `true` | `true` | `true` | Block ad requests made by an app's own web view. |
| `blockStoreTracking` | on or off | `true` | `true` | `true` | Block the store's own analytics calls. |
| `allowLocalNetwork` | on or off | `false` | `false` | `false` | Let apps reach devices on the local network: printers, speakers, casting. |
| `blockBackgroundConnections` | on or off | `false` | `false` | `true` | Refuse connections from an app that is not in front. |
| `promptOnNewApp` | on or off | `true` | `true` | `true` | Ask the first time a program that has no rule opens a connection. |
| `killSwitch` | on or off | `false` | `false` | `true` | When the agent stops, refuse every connection rather than let them through. |
| `blockUnknownPublishers` | on or off | `false` | `false` | `true` | Refuse an app whose signature cannot be checked. |
| `logConnections` | on or off | `true` | `true` | `true` | Keep a line per connection for the log, with the app, the host and the time. |
| `logRetentionDays` | number, 0 to 365 days | `30` | `14` | `7` | How long those lines are kept; 0 keeps none. |
| `rules` | list of appRule | `[]` | `[]` | `[]` | One rule per program, written app-id:allow, app-id:block or app-id:ask. A rule here beats the default policy. |

### Systems

| Setting | Kind | Standard | Strict | Locked | What it does |
| --- | --- | --- | --- | --- | --- |
| `blockTelemetry` | on or off | `true` | `true` | `true` | Block the operating system's usage and diagnostic endpoints. |
| `blockAdvertisingId` | on or off | `true` | `true` | `true` | Turn off the advertising identifier apps read. |
| `blockCrashReports` | on or off | `true` | `true` | `true` | Refuse automatic crash dumps and sample uploads. |
| `blockUpdateTelemetry` | on or off | `false` | `true` | `true` | Keep updates, drop the reporting that goes with them. |
| `blockScreenRecall` | on or off | `false` | `true` | `true` | Refuse the features that keep screenshots of the desktop for later search. |
| `blockInboundByDefault` | on or off | `true` | `true` | `true` | Refuse inbound connections that no rule allows. |
| `allowLocalNetwork` | on or off | `true` | `false` | `false` | Let this machine be found by devices on its own network. |
| `dns` | one of `off`, `opportunistic`, `required` | `"opportunistic"` | `"required"` | `"required"` | How names are resolved: by the network, by an encrypted resolver when one answers, or only by an encrypted resolver. |
| `dnssecRequired` | on or off | `false` | `true` | `true` | Refuse an answer that fails its DNSSEC check. |
| `hostsBaseline` | on or off | `true` | `true` | `true` | Keep the local block list for names no app should reach. |
| `logRetentionDays` | number, 0 to 365 days | `30` | `14` | `7` | How long the system's own connection records are kept; 0 keeps none. |

### Accounts

| Setting | Kind | Standard | Strict | Locked | What it does |
| --- | --- | --- | --- | --- | --- |
| `minPasswordLength` | number, 8 to 128 characters | `15` | `20` | `20` | The shortest password accepted when it is the only factor; 8 where a second factor is required. |
| `maxPasswordLength` | number, 64 to 1024 | `128` | `128` | `128` | The longest accepted, never below 64 (NIST). |
| `breachCheck` | on or off | `true` | `true` | `true` | Ask Pwned Passwords whether a new password is in a breach, k-anonymised and padded. |
| `blockBreachedPasswords` | on or off | `true` | `true` | `true` | Refuse a password the breach check names. Off, the check only tells the person. |
| `requireSecondFactor` | on or off | `true` | `true` | `true` | Require a second factor before the account is usable. |
| `allowPasskeys` | on or off | `true` | `true` | `true` | Offer a passkey beside the password. |
| `passkeysOnly` | on or off | `false` | `false` | `true` | Sign-in is a passkey and nothing else, the way advanced protection is offered. |
| `freeAttempts` | number, 5 to 100 | `20` | `10` | `5` | Failed attempts from anywhere before a wait starts. |
| `unlockAfter` | number, 10 to 100 | `100` | `50` | `20` | Consecutive failures before the account needs an emailed unlock; NIST's ceiling is 100. |
| `backoffBaseSeconds` | number, 5 to 600 seconds | `30` | `60` | `120` | The wait after the last free attempt; it doubles up to the cap. |
| `stepUpOnNewDevice` | on or off | `true` | `true` | `true` | Ask for a mailed code when a right password arrives from a new device with a risk signal. |
| `notifyNewDevice` | on or off | `true` | `true` | `true` | Tell the account's owner when a new device signs in. |
| `sessionMinutes` | number, 15 to 43200 minutes | `720` | `240` | `60` | How long a session lasts before it must be proven again. |
| `recoveryDelayHours` | number, 0 to 168 hours | `0` | `24` | `48` | A cooling-off wait before a new factor or a recovery address takes full effect. |
| `knownDeviceDays` | number, 0 to 365 days | `30` | `14` | `7` | How long a device counts as known, so a stranger never locks the owner out. |
| `emailUnlock` | on or off | `true` | `true` | `true` | At the failure ceiling, unlock with an emailed link or code rather than a timed lock. |

### Services

| Setting | Kind | Standard | Strict | Locked | What it does |
| --- | --- | --- | --- | --- | --- |
| `securityHeaders` | on or off | `true` | `true` | `true` | Send the baseline headers: HSTS, nosniff, no-referrer, a permissions policy. |
| `csp` | one of `strict`, `off` | `"strict"` | `"strict"` | `"strict"` | Send a Content-Security-Policy: own scripts, styles, fonts and images, no framing. |
| `methods` | list of httpMethod | `["GET","HEAD","POST"]` | `["GET","HEAD"]` | `["GET","HEAD"]` | The methods the service answers; everything else is 405 with an Allow header. |
| `maxBodyBytes` | number, 1024 to 10485760 bytes | `65536` | `16384` | `4096` | The largest request body accepted. |
| `secretPaths` | on or off | `true` | `true` | `true` | Answer 404 to dot files, backup copies and named secrets files, with escapes and dot segments read through. |
| `rateLimitPerMinute` | number, 0 to 6000 requests | `300` | `120` | `30` | Requests a minute from one address before 429; 0 turns the limit off. |
| `exactLimits` | on or off | `false` | `true` | `true` | Count in Durable Objects where a limit must be exact: sign-in, sign-up, codes. |
| `requireTurnstile` | on or off | `false` | `true` | `true` | Ask Cloudflare Turnstile before a form is accepted; a failure is a refusal. |
| `proofOfWork` | on or off | `false` | `false` | `true` | Ask for a small proof of work before a form or API call a script would hammer. |
| `honeypots` | on or off | `false` | `true` | `true` | Offer a field no person fills and paths only a crawler follows; a hit blocks the address for a while. |
| `dangerousLinks` | on or off | `true` | `true` | `true` | Refuse to pass on a link to a phishing page on the signed lists. |
| `aiCrawlers` | one of `allow`, `limit`, `block` | `"allow"` | `"limit"` | `"block"` | What a known AI crawler, by user agent and verified address range, may do. |
| `logRetentionDays` | number, 0 to 365 days | `14` | `7` | `3` | How long a request's line is kept, without the address. |
| `hstsMaxAgeDays` | number, 0 to 730 days | `365` | `365` | `730` | The Strict-Transport-Security lifetime; 0 sends none. |

