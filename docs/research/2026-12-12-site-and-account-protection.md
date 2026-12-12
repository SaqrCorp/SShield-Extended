# Site, API and account protection: research (2026-12-12)

What SShield-Extended can do on Cloudflare's free plan, how it compares with the tools people already use, and how an
open licence can sit beside paid contracts. Every source was read on 2026-12-12; numbers in brackets are the sources at
the end. **Reported** marks a source outside the vendor's own documentation; **UNVERIFIED** marks a claim no primary
source confirmed; "assessment" marks our own reasoning.

## Recommendations

1. Put Wasl, Nour and the website on a Cloudflare zone with a custom domain. The zone features (the free WAF ruleset,
   the one free rate limiting rule, Bot Fight Mode, AI Crawl Control) apply to a zone; a Cloudflare Community answer
   says a plain workers.dev address gets none of them [S14, reported].
2. Build the edge part as a Hono middleware: the Workers rate limiting binding, Durable Object counters for strict
   limits, proof of work in the style of ALTCHA (MIT), the TLS hash signals every plan exposes, and honeypots.
   Turnstile stays an optional extra.
3. For accounts: check new passwords against Pwned Passwords with padding on, cap failed sign-ins at 100 per
   authenticator (NIST), meet ASVS 6.2.4 and 6.2.12, offer passkeys through SimpleWebAuthn, and treat DBSC as an
   extra where browsers support it.
4. Keep MPL-2.0. Require the "Secured by SShield" badge through the trademark policy and the hosted service's terms,
   not through the licence.
5. Sell support and list subscriptions, which MPL-2.0 section 3.5 allows. Cap liability at 12 months of fees, offer a
   data processing addendum, and hold the licence Egypt's data protection law asks for.
6. Commercial lists: Phishing.Database, PhishTank and the CC0 abuse.ch sets may ship. The OpenPhish Community feed,
   free URLhaus and Disconnect may not.

## 1. Bot and abuse defence on Cloudflare Free

- **Turnstile:** up to 20 widgets per account on Free [S1]. Ephemeral IDs are Enterprise only [S15]. A Free request
  cap or hostname limit: UNVERIFIED (third-party pages disagree).
- **WAF:** the Free Managed Ruleset is on every plan; request bodies past 1 MB may not be fully inspected [S2]. "5
  custom rules on Free" comes from third-party pages only: UNVERIFIED.
- **Rate limiting rules on Free** [S3]: 1 rule, matching on path and verified bot only, counted by IP only, a 10 s
  period and 10 s timeout, counted per data centre and lagging by seconds.
- **Bot Fight Mode:** free, but WAF custom rules and Page Rules cannot skip it [S4], and JavaScript detections are
  forced on for Free [S5]. It can break API clients and Wasl's notebook WebSocket with no way to exempt them
  (assessment).
- **Workers rate limiting binding** [S6]: a period of 10 s or 60 s, approximate, counted per Cloudflare location with
  background sync; for a strict global limit the documentation points to Durable Objects. Free plan availability is
  stated only in a Community answer [S7, reported].
- **AI Crawl Control:** on every plan, with allow and block per crawler and robots.txt compliance tracking [S12];
  Cloudflare can also manage robots.txt [S13].
- **`request.cf` on every plan** [S8]: ASN, `tlsClientCiphersSha1`, `tlsClientExtensionsSha1`, `tlsClientHelloLength`,
  `tlsClientRandom`, `tlsVersion`, `httpProtocol`, TCP and QUIC round trip and geography. **JA3 and JA4 are not on
  Free**: they live in `botManagement`, which needs Enterprise Bot Management [S8][S9]. A middleware can build its own
  fingerprint from the cipher hash, extension hash and hello length; that is not JA4.
- **Proof of work:** Anubis is MIT, in Go, run as a reverse proxy [S10], and would need a port for Workers
  (assessment). ALTCHA's widget, server and libraries are MIT [S11] and call no third party: the better fit.
- **Honeypots and tarpits** (assessment, no outside source): hidden form fields; trap paths under `Disallow` in
  robots.txt, flagging any client that asks for them; slow, cheap answers to flagged crawlers within Workers Free CPU
  limits.
- **CrowdSec** already ships a Worker remediation component that checks addresses against KV [S34]: a reference.

## 2. Account protection

- **Pwned Passwords** range API: no key, "no rate limit", "no licencing or attribution requirements" [S16].
  `Add-Padding: true` pads every answer to 800 to 1,000 entries [S16]. The rest of the HIBP API is CC BY 4.0 [S16].
- **NIST SP 800-63B-4** [S17]: 15 characters minimum for a single-factor password, 8 with multi-factor; no composition
  rules or forced changes; new passwords checked against a blocklist that includes breach corpuses; password managers
  and paste allowed; at most 100 consecutive failures per authenticator. Synced passkeys can count at AAL2 when the sync
  fabric is protected by AAL2-equivalent MFA [S18].
- **OWASP ASVS 5.0.0** (CC BY-SA 4.0) [S19]: 6.2.4 (L1) the top 3,000 passwords; 6.2.12 (L2) breached passwords
  [S21]; 6.3.1 documented controls against credential stuffing [S20].
- **Limits per account and per address:** key the binding [S6] by account and by IP (IPv6 /64 or /48), and keep the
  100-failure counter in a Durable Object or D1, since the binding is approximate (assessment).
- **Passkeys:** `@simplewebauthn/server` is MIT and listed as working on Workers [S22].
- **DBSC** (device-bound session credentials): Chrome 145 on Windows per Chrome's developer blog [S23], Chrome 146 per
  Google's blog [S24] (conflict); generally available for Google Workspace on Windows in May 2026 [S26]; macOS per a
  third party [S27, reported]; the W3C spec is a First Public Working Draft [S25]. An extra on top of short-lived
  tokens, rotation and "sign out other devices".
- **Takeover signals:** NIST names device swap, SIM change and number porting for phone delivery [S17]. Our own list
  (assessment): a new ASN or country, a TLS hash change inside a session [S8], impossible travel, many accounts
  failing from one ASN, and a reset followed by a change of email or two-step settings.

## 3. Compared with what people use

**Cannot match:** Cloudflare Bot Management's 1 to 99 score from network-wide data [S28]; Arkose, listed at $250,000 a
year on AWS Marketplace by a third party [S29, reported]; hCaptcha's mature challenge corpus, free to 10,000 requests a
month [S30].

**Peers:** CrowdSec, an MIT engine with free Community blocklists and Premium from $29 a month [S31][S32], free
reputation for those who share signals and paid lists for those who do not [S33], the closest template; fail2ban,
GPLv2 or later and log based [S35], not suited to Workers (assessment); Anubis, MIT [S10]; uBlock Origin, GPL-3.0 [S36].
Brave's adblock crate is MPL-2.0 and now at 0.13.2, against SShield's 0.12.1 [S37].

**Can be better** (assessment): no third-party calls; rules anyone can read; Arabic and English interface and
documentation; $0 to run on Cloudflare Free; signed list bundles; one project for the edge, sign-in and the browser.

**Will be worse:** detection quality, coverage of headless browsers, and round-the-clock response.

## 4. Open core and licences

| Project | Model |
| --- | --- |
| GitLab | CE MIT; EE under a proprietary licence [S38] |
| Sentry | FSL (not OSI), Apache-2.0 after two years [S39] |
| CrowdSec | MIT engine, paid data [S31][S32] |
| Plausible | AGPLv3 code and separate trademark guidelines [S40] |
| Grafana | Apache-2.0 to AGPLv3 on 2021-04-20 [S41], against cloud providers [S78] |
| Mattermost | AGPLv3 code and a commercial Enterprise licence [S42] |
| Cal.com | AGPL core; `ee` under a commercial licence [S43] |
| Supabase | Apache-2.0 [S44] |

- **MPL-2.0** [S45]: file-level copyleft (3.1); larger works under any terms (3.3); no trademark rights (2.3); warranty,
  support and indemnity may be sold on one's own behalf (3.5). It matches adblock-rust and Sadim. A competitor can host
  it as a service without publishing changes (assessment).
- **AGPL-3.0** closes that gap [S78] but is harder for companies to adopt (assessment). **Apache-2.0** is the most
  permissive; its patent clause was not read: UNVERIFIED.
- **A badge in the licence:** CPAL-1.0 is OSI approved and requires attribution in the interface [S46]; GPLv3 and
  AGPLv3 section 7(b) allow "reasonable legal notices or author attributions" [S47], and requiring logos under it is
  contested [S48]. MPL-2.0 has no such clause and forbids changing recipients' rights (3.1) [S45]. Projects protect
  their names with a trademark policy instead: Mozilla [S49], Rust [S50], the Linux Foundation [S51], WordPress [S52].
- **Badge on the free tier, removed by a paid plan** is done in a hosted service's terms: Cal.com's paid plans remove
  "Powered by Cal.com" [S53]; Tally Pro removes "Made with Tally" [S54].

## 5. Commercial contracts

- **Tiers:** CrowdSec's Community, Premium and Platinum [S32]. Feed freshness is a common axis: OpenPhish's Community
  feed every 12 hours, its paid feeds every 5 minutes [S67].
- **Contents:** an SLA by first-response time [S57] (Elastic: 1 hour for Severity 1 [S56]); a stated list update cadence
  with an emergency path; indemnity, for example GitLab's, which excludes modified and free software [S55]; a liability
  cap at the fees of the previous year with consequential damages excluded [S55]; a DPA with standard contractual
  clauses, as Cloudflare's [S58]. MPL-2.0 section 3.5 allows Saqr Tech to sell this on its own behalf [S45].
- **Egypt, Law 151 of 2020:** processing needs a licence or permit from the data protection centre [S59]; breaches
  reported within 72 hours [S59] ("three working days" in a secondary source [S62]); cross-border transfers need a
  licence or permit [S59]; data protection officers are registered with the centre [S59]. Executive Regulations issued
  November 2025 [S60] as Decree 816/2025 [S62]. Fines of EGP 300,000 to 3,000,000 for breach-notice failures [S61].
  Fee amounts: UNVERIFIED.

## 6. Feed and list licences

| Source | Commercial redistribution | Notes |
| --- | --- | --- |
| Phishing.Database | Yes, MIT [S63] | Upstream feeds are not named; community additions and PeterDaveHello/url-shorteners as a false-positive list [S64]. Upstream: UNVERIFIED |
| PhishTank | "available for commercial use without charge" [S65] | Cisco Talos; hourly API limits [S75] |
| OpenPhish Community | No [S66] | Paid feeds separate [S67] |
| URLhaus, ThreatFox, MalwareBazaar | No on the free tier: not-for-profit use, no AI training [S68] | Feodo Tracker, SSL Blacklist, YARAify are CC0 [S68] |
| Spamhaus DROP | Free to use [S69][S70] | No IP licence; the name may not be used in marketing [S69]. Redistribution in a product: UNVERIFIED |
| FireHOL | Own sets GPLv2 [S71] | Upstream terms UNVERIFIED |
| StevenBlack | MIT [S72] | Merged sources UNVERIFIED |
| HaGeZi | GPL-3.0, licence must accompany redistribution [S73] | |
| Disconnect | No: CC BY-NC-SA 4.0 [S74] | |
| HIBP Pwned Passwords | No requirements [S16] | |

## Sources (all https, read 2026-12-12)

S1 developers.cloudflare.com/turnstile/plans/ · S2 developers.cloudflare.com/waf/managed-rules/ · S3
developers.cloudflare.com/waf/rate-limiting-rules/ · S4 developers.cloudflare.com/bots/get-started/bot-fight-mode/ · S5
developers.cloudflare.com/bots/reference/javascript-detections/ · S6
developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ · S7
community.cloudflare.com/t/are-workers-rate-limiting-api-bindings-free-on-the-workers-free-plan/971323 · S8
developers.cloudflare.com/workers/runtime-apis/request/ · S9
developers.cloudflare.com/ruleset-engine/rules-language/fields/reference/cf.bot_management.ja4/ · S10
github.com/TecharoHQ/anubis · S11 altcha.org/open-source-captcha/ · S12 developers.cloudflare.com/ai-crawl-control/ · S13
developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/ · S14
community.cloudflare.com/t/workers-security-rules/831029 · S15
developers.cloudflare.com/turnstile/additional-configuration/ephemeral-id/ · S16 haveibeenpwned.com/API/v3 · S17
pages.nist.gov/800-63-4/sp800-63b/authenticators/ · S18 pages.nist.gov/800-63-4/sp800-63b/syncable/ · S19
github.com/OWASP/ASVS · S20 github.com/OWASP/ASVS/blob/master/5.0/en/0x15-V6-Authentication.md · S21
cornucopia.owasp.org/taxonomy/asvs-5.0/06-authentication/02-password-security · S22 jsr.io/@simplewebauthn/server · S23
developer.chrome.com/blog/dbsc-windows-announcement · S24
blog.google/security/protecting-cookies-with-device-bound-session-credentials/ · S25 w3.org/TR/dbsc/ · S26
workspaceupdates.googleblog.com/2026/05/prevent-account-takeovers-with-DBSC-now-generally-available-in-the-Chrome-browser-for-Windows.html
· S27 corbado.com/blog/device-bound-session-credentials-dbsc · S28
developers.cloudflare.com/bots/get-started/bot-management/ · S29 prosopo.io/compare/enterprise-bot-protection-pricing/ ·
S30 hcaptcha.com/plans · S31 docs.crowdsec.net/u/troubleshooting/general/ · S32 crowdsec.net/blocklists · S33
crowdsec.net/blog/open-source-fundraising · S34 github.com/crowdsecurity/cs-cloudflare-worker-bouncer · S35
github.com/fail2ban/fail2ban · S36 github.com/gorhill/uBlock · S37 crates.io/crates/adblock · S38
docs.gitlab.com/development/licensing/ · S39 open.sentry.io/licensing/ · S40 plausible.io/trademark · S41
grafana.com/licensing/ · S42 docs.mattermost.com/product-overview/editions-and-offerings · S43
github.com/calcom/cal.com/blob/main/packages/features/ee/LICENSE · S44
github.com/supabase/supabase/blob/master/LICENSE · S45 mozilla.org/en-US/MPL/2.0/ · S46 opensource.org/license/CPAL-1.0
· S47 fsf.org/blogs/community/gpl-compliant-legal-notices-author-attributions · S48
itenrecht.nl/artikelen/the-logo-trap-onlyoffice-s-agplv3-gambit-and-what-it-means-for-free-and-open-source-compliance ·
S49 mozilla.org/en-US/foundation/trademarks/policy/ · S50 rustfoundation.org/policy/rust-trademark-policy/ · S51
linuxfoundation.org/legal/trademark-usage · S52 wordpressfoundation.org/trademark-policy/ · S53
cal.com/help/quick-start/customization · S54 tally.so/help/remove-tally-branding · S55
handbook.gitlab.com/handbook/legal/subscription-agreement/ · S56 elastic.co/pdf/support-policy-2025-12-22.pdf · S57
mattermost.com/support-terms/ · S58 cloudflare.com/cloudflare-customer-dpa/ · S59
eg.andersen.com/wp-content/uploads/2025/06/Law-No.-151-OF-2020.pdf · S60
kennedyslaw.com/en/thought-leadership/article/2026/egypt-s-personal-data-protection-law-the-compliance-countdown-has-begun/
· S61 eg.andersen.com/data-breach-egypt/ · S62 recordinglaw.com/world-laws/world-data-privacy-laws/egypt-data-privacy-laws/
· S63 github.com/Phishing-Database/Phishing.Database · S64
raw.githubusercontent.com/Phishing-Database/phishing/master/README.md · S65 phishtank.com/terms.php · S66
openphish.com/terms.html · S67 openphish.com/phishing_feeds.html · S68 abuse.ch/terms-of-use/ · S69
spamhaus.org/blocklists/drop-fair-use-policy/ · S70 spamhaus.org/blocklists/do-not-route-or-peer/ · S71
iplists.firehol.org/?ipset=firehol_level2 · S72 github.com/StevenBlack/hosts · S73 github.com/hagezi/dns-blocklists ·
S74 github.com/disconnectme/disconnect-tracking-protection · S75 phishtank.com/faq.php · S78
infoq.com/news/2021/04/grafana-licence-agpl/
