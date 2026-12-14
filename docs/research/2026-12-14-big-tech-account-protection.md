# How Google, Apple and Microsoft protect accounts: research (2026-12-14)

How the three largest consumer account systems handle sign-up, sign-in, risk checks, passwords, two-step
verification, sessions, recovery, signing in to other sites and security notices, step by step, with GitHub,
Auth0 and Okta, Cloudflare Turnstile and the standards beside them. The last section ranks what Saqr ID (the shared
Saqr Tech account that Wasl's gateway runs) should take from them, and it feeds SShield's "Next: protecting accounts"
in `docs/ROADMAP.md`.

**How to read it.** Every source was opened on 2026-12-14; the page's own date (or "undated") is in the source list
at the end. Brackets are source ids: G for Google, A for Apple, M for Microsoft, X for other vendors, N for standards.
Quotes are short and verbatim. **UNVERIFIED** marks a claim the vendor's own pages did not confirm; "assessment" marks
our own reasoning. Help pages change without notice: check the page again before building on a number.

## Contents

1. Sign-up
2. Sign-in flow
3. Risk and adaptive checks
4. Passwords
5. Two-step verification and stronger modes
6. Sessions and tokens
7. Recovery
8. Signing in to other sites
9. Notifications, activity pages and checkups
10. GitHub, Auth0 and Okta, Cloudflare Turnstile
11. Standards
12. Where sources disagree with common claims
13. What Saqr ID has today
14. What Saqr ID should do
15. Sources

## 1. Sign-up

| Step | Google | Apple | Microsoft |
| --- | --- | --- | --- |
| Identifier | New Gmail address, an existing email or a phone number [G1] | Email address (or a new iCloud address); phone number in some regions [A1] | Existing email, a phone number or a new outlook.com address [M1] |
| Identifier checks | Refuses names "very close in structure" to an existing one, deleted ones and reserved ones [G1] | Not stated | Addresses "cannot be not reused" (sic), even after closing [M1] |
| Proof | Code to the existing email [G1] | Email verification and phone verification [A1] | Code to the email or phone (UNVERIFIED as a full screen order) |
| Bot check | A phone code "we might ask" for, under "make sure you're not a robot" [G4]; reCAPTCHA UNVERIFIED | A per-device yearly cap on new iCloud accounts [A5]; CAPTCHA UNVERIFIED | Arkose Labs CAPTCHA for every new account [M5] |
| Age | Birthday asked; 13 by default, higher in some countries (Egypt 15) [G2]; age estimation in the US since 2025 [G3] | Birthday asked; children under 13 through Family Sharing [A4] | Birthdate and country; a parent consents under the local age [M2][M3]; age assurance by inference, selfie or document in some countries [M4] |
| Recovery set-up | Recovery phone and email offered right after [G1] | Phone number "can help to verify your identity and recover your account" [A1] | Security info, up to 10 methods [M7] |
| Second factor | Not at sign-up | 2FA is "the default security method for most accounts" [A2] | New accounts are passwordless by default [M10] |

- **Google** suggests Gmail addresses and refuses look-alikes: "If example@gmail.com already exists, you can't use
  examp1e@gmail.com" [G1]. A phone at sign-up is "Optional" [G1]. An account found to be under age gets "14 days to
  update your account to meet age requirements or your account will be disabled" [G2]. The US age model "uses
  machine learning to interpret a variety of signals already associated with a user's account", with an ID photo or a
  selfie to correct it [G3].
- **Apple** asks for name, birthday, email and phone and verifies both [A1]. Its only stated sign-up limit is per
  device: "you have exceeded the number of accounts that you can set up with iCloud on a single device in one year"
  [A5]. The security guide mentions "active fraud monitoring" in general [A3]. Any sign-up risk score: UNVERIFIED.
- **Microsoft** took down a group that "created for sale approximately 750 million fraudulent Microsoft accounts" and
  the CAPTCHA-solving sites it used (December 2023), and uses "artificial intelligence and machine learning algorithms
  that quickly detect and flag fraudulent accounts" [M5]. Its terms forbid "programs, scripts, or bots to create
  Microsoft accounts" [M6].

## 2. Sign-in flow

All three ask for the identifier first, then pick the next screen for that account.

| | Google | Apple | Microsoft |
| --- | --- | --- | --- |
| First screen | Username; tapping it may list passkeys [G5] | Email or phone [A1] | Username, then "Send notification" or another method [M8] |
| Default method | Passkeys for personal accounts since 2023-10-10, with "Skip password when possible" on [G6] | Password plus a 6-digit code from a trusted device [A2] | "Best available method on your account" [M10]; new accounts never set a password [M10] |
| Phone approval | "Tap Yes" prompt with device and location [G8]; number matching when "something different" is seen [G9] | Allow on a trusted device, with a map from the IP address [A6] | Authenticator push with a number to match [M8]; Entra enforces it for all pushes [M9] |
| Codes | SMS or call, Authenticator, 8-digit backup codes [G8] | SMS or call to the trusted number [A6] | Email, SMS or app codes [M12][M17]; SMS being phased out [M13] |
| Security keys | Yes; required in Advanced Protection [G22] | Two or more FIDO keys replace codes [A8] | Yes [M12] |
| Passkeys | Synced through Google Password Manager, end-to-end encrypted [G7] | iCloud Keychain, end-to-end encrypted [A10] | Microsoft, Google or Apple password managers, a security key or Windows Hello [M49] |

- **How the method is chosen.** Google: "The challenge you'll get is what Google thinks is best to help you sign in
  easily and keep out hijackers" [G8], and it learns from "Try another way": people who often pick it see passkeys
  "less frequently" [G5]. Microsoft consumer: "we automatically detect the best available method on your account and
  set that as the default", then prompt for a passkey, which "reduced password use by over 20%" [M10]. Entra ranks
  methods, passkeys second only to a Temporary Access Pass and passwords last [M11].
- **Passkey details.** At Google a passkey "bypasses the second authentication step" [G5]; "You may need to wait 7
  days before a newly created passkey is available at sign-in", and a suspicious one is disabled with "30 days... to
  confirm" [G5]. Microsoft reports passkey sign-ins succeed "about 98% versus 32%" for passwords [M10].
- **Apple's code** comes with "a map of the approximate location... based on the new device's IP address" [A6]. A
  device is not asked again unless the person signs out completely, erases it or must change the password [A2]. An
  iPad, Apple TV or Vision Pro can sign in through "Use Another Apple Device" nearby [A12].
- **Remembering a device.** Google has "Don't ask again on this computer" [G8]. Apple's "Trust this browser" wording:
  UNVERIFIED on an Apple page.

## 3. Risk and adaptive checks

### Google

- Extra steps when "You sign in from a place where you usually don't sign in. You use a device you haven't used
  before" [G4].
- "Verify it's you" guards sensitive actions such as changing the password, viewing saved passwords, turning on 2SV
  and downloading data [G12]. The device, phone, key or passkey used for it "needs to be registered to your account
  for at least 7 days"; otherwise "Google may not allow you to complete a sensitive action for 7 days" [G12]. A new
  2SV phone number may take "up to 7 days" to be trusted [G8].
- Measured effect (2019): an SMS code stopped "100%... 96%... 76%" of bot, bulk phishing and targeted attacks; an
  on-device prompt "100%... 99%... 90%" [G10]. Knowledge questions against phishing "can drop to as low as 10%" [G10].
  Why not challenge everyone: "38% of users did not have access to their phone when challenged" [G10].
- Doerfler et al. (2019), 350,000 real hijacking attempts: device-based challenges block "over 94%" of phishing-based
  and "100% of automated" attempts, at the cost of "52% of legitimate users failing to sign-in" at first, though "97%
  of users eventually access their account" [G11].
- When a sign-in is blocked outright rather than challenged, and which cookie signals count: UNVERIFIED.

### Apple

- Apple's stated server controls: "limiting the number of retries for sign-in and password reset attempts, active
  fraud monitoring... and regular policy reviews" [A3]. Per-sign-in risk scoring: UNVERIFIED.
- **Stolen Device Protection** is on the phone, not the server. Away from familiar places some actions "require a
  biometric authentication with Face ID or Touch ID" with no passcode fallback, and some "such as changing your Apple
  Account password also require you to wait an hour and then perform an additional Face ID or Touch ID
  authentication" [A13]. Delayed actions include changing the password, signing out of the account, adding or
  removing a trusted device, Recovery Key or Recovery Contact, and turning the feature off [A13]. "Familiar locations
  typically include your home, work, and certain other locations where you regularly use your phone" [A13].
- New trusted devices may have to wait "a short period of time before you can use it to change critical account
  information" [A7].

### Microsoft

- Consumer: "When we notice a sign-in attempt from a new location or device, we help protect the account by sending
  you an email message and an SMS alert" [M14]. A sign-in may be blocked "if you're using a new device, if you
  installed a new app, or if you're traveling", and a code unlocks it [M14]. Without two-step verification, codes come
  "periodically, when there might be a risk" [M17]. "Help us secure your account" asks for a code to an alternate
  email or phone [M16]. Scale: "password-based attacks make up over 99% of the 600 million daily identity attacks"
  [M45].
- Recent activity shows 30 days, with "This was me" and "This wasn't me"; the second leads to a password change and a
  security info review [M15].
- Entra ID Protection scores each sign-in on "hundreds of signals in real-time" [M19] into low, medium and high; high
  "signifies that Microsoft is highly confident that the account is compromised" [M18]. Real-time detections surface
  in 5 to 10 minutes, offline ones in up to 48 hours [M18].

| Entra detection | Kind | What it looks at [M20] |
| --- | --- | --- |
| Anonymous IP | Real time | "Tor browser or anonymous VPN" |
| Atypical travel | Real time | "two sign-ins originating from geographically distant locations" |
| Unfamiliar sign-in properties | Real time | "IP, ASN, location, device, browser, and tenant IP subnet" |
| Malicious IP | Offline | "high failure rates because of invalid credentials" |
| Password spray | Both | Only "when an attacker successfully validates a user's password" |
| Anomalous token | Both | "unusual lifetime or a token played from an unfamiliar location" |
| Leaked credentials | Offline | "valid credentials appeared in a known credential breach" |

- Recommended responses: "Require Microsoft Entra multifactor authentication when sign-in risk level is Medium or
  High" and "Require risk remediation when user risk level is High" [M21]. The user fixes sign-in risk by passing MFA
  and user risk by "a secure password change" after MFA [M22].
- Okta's behaviour rules make the same choice: new country, distance, new device, new IP and velocity can only step
  up, never deny: "They're only denied access if multifactor authentication fails" [X19].

## 4. Passwords

| | Google | Apple | Microsoft (Entra) | NIST SP 800-63B-4 |
| --- | --- | --- | --- | --- |
| Minimum | None stated; advice "at least 12 characters" [G14] | 8, letters and numbers [A3] | Not covered here | 15 alone, 8 with a second factor [N1] |
| Weak or common | Refuses "particularly weak" ones and reuse of old ones [G14] | "Can't be a commonly used password" [A3] | Global banned list, plus 1,000 custom terms [M23] | Blocklist of common, expected and compromised [N1] |
| Breached | Password Checkup [G18] | Not stated | Leaked credentials as a risk signal [M20] | In the blocklist [N1] |
| Lockout | Not documented | Locks after "too many" wrong entries; reset to unlock [A14] | Smart lockout [M24] | At most 100 consecutive failures [N1] |

- **Google's breach check keeps the password private.** Chrome sends a hashed copy "encrypted with a secret key only
  known to Chrome", matched with "private set intersection with blinding", plus "a 3-byte SHA256 hash prefix of your
  username" that narrows the set "from 4 billion records down to 250 records" [G15]. The paper: "1.5% of logins on
  the web involve breached credentials" and "26% of our warnings result in users migrating to a new password" [G16].
  Google asks for a change of the Google password "if it might be unsafe, even if you don't use Password Checkup" [G18].
  The 2019 extension kept the rule that "Google never learns your username or password" [G17].
- **Microsoft's banned list** "isn't based on any third-party data sources, including compromised password lists"
  [M23]. Scoring: lower-case, substitute (0 to o, 1 to l, $ to s, @ to a), match with an edit distance of one, then
  one point per banned term found and one per remaining character; "A password must be at least five (5) points"
  [M23].
- **Smart lockout** (Entra): "10 failed attempts" in the public cloud, "Three failed attempts" in US Government;
  first lockout "60 seconds", growing at an undisclosed rate; "tracks the last three bad password hashes to avoid
  incrementing the lockout counter for the same password"; "unfamiliar and familiar locations have separate lockout
  counters" [M24]. Consumer counts and durations: not published [M25].
- **Apple** names three lockout messages and one cause: someone "entered your password or other account information
  incorrectly too many times" [A14]. The number: UNVERIFIED.

## 5. Two-step verification and stronger modes

- **Google** auto-enrolled 2SV: "over 150 million people" by early 2022, with "a 50% decrease in accounts being
  compromised among those users" [G20], only for "accounts that have the proper backup mechanisms in place" [G19].
  Google Cloud made MFA mandatory in phases through 2025 [G21]. Backup codes: 10 at a time, single use [G24].
- **Google Advanced Protection** "requires security keys or passkeys for sign in", allows only Google and verified
  apps, revokes app passwords, adds download checks, and makes recovery take "a few days" [G22][G23].
- **Apple** 2FA "can't be removed" for accounts created with it, except "within two weeks of enrollment" [A2]. More
  than 95% of active iCloud accounts used it in 2022 [A9]. Extras:
  - Security keys: two or more FIDO keys, up to six; then "the only ways to sign in" with a trusted device; "you could
    be locked out of your account permanently" if all are lost [A8].
  - Recovery Key: 28 characters; setting it up turns off "Apple's standard account recovery process" [A15].
  - Recovery Contact: up to five people who "won't have any access to your account, only the ability to give you a
    code"; "Apple doesn't know who your recovery contacts are" [A16].
  - Legacy Contact: an access key plus a death certificate [A17]; "Apple stores the encrypted packet, and the
    beneficiary keeps the AES key" [A36].
  - Advanced Data Protection needs a recovery contact or key, since "Apple doesn't have the encryption keys" [A18].
- **Microsoft** consumer two-step uses "your password, and a contact method"; losing a method "can take you 30 days
  to regain access" [M17]. The 25-digit recovery code replaces any earlier one [M26]. Its strongest set-up: a passkey,
  no password, two-step on, passkeys in "two different storage locations", and no SMS phone [M27]. MFA "reduces the
  risk of compromise by 99.22%" (2023 study) [M28]; the 2019 claim was "over 99.9 percent" [M46]. Entra removed the
  14-day MFA registration grace in July 2024 [M29] and requires MFA for Azure admin portals since October 2024 [M30].
  Built-in strengths: MFA, passwordless MFA and phishing-resistant MFA [M48].
- **SMS is on its way out.** Microsoft will phase out SMS "as a method of authentication and account recovery for
  personal Microsoft accounts" because it "is now a leading source of fraud" [M13]. NIST restricts it [N1].

## 6. Sessions and tokens

| | Google | Apple | Microsoft |
| --- | --- | --- | --- |
| Web session | Workspace default 14 days; admin console 1 hour [G25]; consumer UNVERIFIED | Not stated | Entra sign-in frequency default "a rolling window of 90 days" [M47] |
| API tokens | Refresh token ends after 6 months unused, on a password change for Gmail scopes, 7 days for testing apps; 100 per client per account [G26] | Sign in with Apple: code 5 minutes, access token 1 hour [A21]; refresh valid until password change or revoke [A22] | Access token 60 to 90 minutes [M31]; refresh 90 days, 24 hours for single-page apps [M32] |
| Sign out | Per device on "Your devices" [G27]; a single "sign out of all" UNVERIFIED | Remove a device; "Sign Out Of All Browsers" on iCloud.com [A19][A11] | "Sign out everywhere", effective "Within 24 hours" [M35] |
| Binding | DBSC in Chrome [G28][G29][G30] | Not stated | Token protection binds the Primary Refresh Token on Windows [M34] |
| Notices | Email on a security action, "for example, a password change" [G4] | Email or push on password change, billing change or sign-in on a new device [A3] | Email and SMS on a new location or device [M14] |

- **Continuous Access Evaluation** ends access "within minutes" on account deletion or disablement, password change
  or reset, MFA enablement, an admin revoke or high user risk, which is why tokens can then live "up to 28 hours"
  [M33]. This is the in-house form of the Shared Signals events in section 11.
- **DBSC.** Google: "There is no reliable way to prevent cookie exfiltration using software alone on any operating
  system" [G29]. The key stays in the TPM (Windows) or Secure Enclave (macOS) and "any exfiltrated cookies quickly
  expire" [G29]. Chrome 145 on Windows per the Chrome blog [G28] (stable 2026-02-10 [N21]), Chrome 146 with macOS
  per Google's April 2026 post [G29]; on by default for Google Workspace and listed for personal Google accounts from
  2026-05-25 [G30]. ChromeStatus still says "In development" [N22]. Server side: a `Secure-Session-Registration` header at sign-in, a short-lived
  cookie (the example is 10 minutes) and a refresh endpoint that checks a signed proof [N19].

## 7. Recovery

| | Google | Apple | Microsoft |
| --- | --- | --- | --- |
| Start | Recovery page; "no limit to the number of times you can attempt" [G31] | iforgot.apple.com or the Support app [A25] | account.live.com/acsr form [M36] |
| What helps | A usual device and place; last password [G32] | Trusted device, trusted phone, recovery contact, email, card CVV, recovery or security key [A25] | A used device at a usual place; old passwords, purchases [M37] |
| Waiting | "a few hours or a number of days, depending on a variety of risk factors" [G33] | "several days or longer"; "The waiting period is fixed" [A26] | Review "about 24 hours" [M36]; 30 days before a removed method is deleted [M39] |
| Abuse brake | Owner notified during the hold, to "deny the request" [G33]; recovery info changed recently takes "up to 7 days" [G31] | Email within 72 hours with a cancel link; signing in or using a signed-in device cancels it [A26] | Two tries a day [M38]; with two-step on and no methods, "we cannot help you" [M37] |
| No human override | "You can't call Google for help to sign into your account" [G31] | "Contacting Apple Support can't help shorten the wait" [A26] | Agents "are not allowed to send password reset links" [M37] |

- The pattern in all three: recovery is slow on purpose, the owner hears about it on every channel, and the owner's
  normal sign-in cancels it. Apple's Recovery Key and Google's Advanced Protection trade the safety net for less
  recovery abuse [A15][G23].
- GitHub's version: a staff review "within three business days", and "GitHub Support will not be able to restore
  access" to a 2FA account without its credentials [X9].

## 8. Signing in to other sites

| | Sign in with Google | Sign in with Apple | Microsoft identity platform |
| --- | --- | --- | --- |
| What the site gets | Scopes the person grants; granular consent lets them refuse some [G35] | Name and email only, once; Hide My Email relay [A27][A37] | Scopes on a "Permissions requested" screen [M43] |
| User id | `sub`, "never reused"; use it, not email [G37] | `sub` per developer team, different across teams [A28] | `oid` and `sub` change across tenants; key on `tid` plus `oid`, never email [M41][M42] |
| Token checks | `aud`, `iss`, `exp`, `nonce` once [G36][G37] | ES256 signature, `nonce`, `iss`, `aud`, `exp` [A22] | `nonce`, exact issuer per tenant [M41][M31] |
| PKCE | "Always use PKCE" for desktop apps, S256 [G34] | Not stated | Required for single-page apps, recommended for all [M40] |
| Abuse brake | Unverified apps capped at 100 users [G40] | "Real user" signal from device ML and attestation [A29] | Unverified multi-tenant apps cannot get user consent [M43] |
| Revocation | Cross-Account Protection (RISC) events [G38]; linked apps page [G41] | Revoke endpoint and server notifications [A23][A24] | Not covered here |

- **Pairwise ids.** Apple gives each developer team its own `sub` [A28]; Hide My Email gives each team its own address
  [A33]. Two unrelated sites cannot match the same person by id or email. Apple "doesn't read or process any of the
  content" of relayed mail beyond spam filtering [A34]. Microsoft does the same across tenants [M41].
- **Apple's real-user signal** combines "on-device machine learning, account history, and hardware attestation"; with
  LikelyReal "You can skip any additional fraud verification checks or CAPTCHAs" [A29]. The security guide calls it a
  "privacy-friendly antifraud signal" [A30].
- **Apple requires deletion and revocation**: apps with account creation "must also offer account deletion within the
  app" (guideline 5.1.1(v)) and should "use the Sign in with Apple REST API to revoke user tokens" [A31][A32].
- **Cross-Account Protection** sends "just the type of security event and when it occurred, and the identifier of the
  affected user": `sessions-revoked`, `tokens-revoked`, `account-disabled` (reason `hijacking` or `bulk-account`),
  `account-credential-change-required` [G38].
- **FedCM**: with it "the browser displays user prompts and no third-party cookies are used" [G39].
- **For Saqr ID's Connect** (assessment): the flow already follows the main rules (PKCE S256 only, a fixed callback
  per site client, one-use codes that expire in minutes, a consent page, a server-side secret for site clients, and
  the account id alone for Community). What the big three add on top: a per-site id instead of the shared account id,
  a page listing connected sites with a remove button (ASVS 10.4.9 and 10.7.3 [N6]), and a revocation signal to the
  site when the account is secured or deleted (RISC `sessions-revoked`, Apple's `account-deleted`).

## 9. Notifications, activity pages and checkups

- **Google**: security alerts on "important actions in your account, like if someone signs in on a new device", with
  "No, secure account" and "Yes" [G13]; "Your devices" lists sessions from "the last few weeks" [G27]; third-party
  connections can be reviewed and removed, and data access can be limited to "30 or 180 days" [G41]; Security Checkup
  and Password Checkup [G18].
- **Apple**: notices by "email or push notifications or both" on password, billing and new-device sign-in [A3]; a
  device list with remote removal [A19]; Safety Check with "Emergency Reset" and "Manage Sharing & Access" [A35]; a
  page of signs of a compromised account, including checking with the carrier "that SMS forwarding hasn't been set
  up" [A20].
- **Microsoft**: Recent activity shows "significant events" with IP address, map, device and browser [M15]; security
  mail comes only from `@accountprotection.microsoft.com` [M44]; a three-step checklist: add a passkey, remove the
  password, turn on two-step [M27].
- **GitHub** keeps a security log of "all actions performed within the last 90 days" [X7].

## 10. GitHub, Auth0 and Okta, Cloudflare Turnstile

### GitHub

- 2FA required for code contributors from 2023-03-13, with "45 days to configure 2FA" and a one-week snooze [X1];
  "Twenty-eight (28) days after you enable 2FA, you'll be asked to perform a 2FA check-up" [X1].
- Accounts without 2FA get an email code on "an unrecognized device for the first time", sent to every address on the
  account and "valid for one hour" [X4].
- Passkeys sign in "without requiring a password and two-factor authentication" [X3].
- Sudo mode: "a two-hour session timeout period before prompting you for authentication again", reset by each
  sensitive action [X5].
- Passwords are checked at sign-in, sign-up and change against "datasets like HaveIBeenPwned", inspected only "at the
  time you type it" [X6]. Advice: "at least 15 characters" [X6].
- 16 single-use recovery codes; a new set invalidates the old [X8]. TOTP secrets are 80 bits for old app
  compatibility, "lower than the 128 bits recommended" [X2].

### Auth0 and Okta

- **Bot detection**: CAPTCHA Never, When Risky or Always; levels Low, Medium (default) and High, no published scores;
  login, sign-up and reset; a separate sign-up model [X10].
- **Breached password detection**: blocks sign-up and sign-in with known breached pairs until a change; standard
  detection "Up to 7-13 months" after a breach, "12-36 hours" with a paid add-on; Professional and Enterprise plans
  only [X11][X12].
- **Brute force**: 10 failures per identifier per IP by default (1 to 100); blocks that IP; optional account lockout
  (off by default); an unblock link by email; the block lifts after 30 days or a password change [X13][X14][X15].
- **Suspicious IP throttling**: failed logins per IP per day, sign-ups per IP per minute, HTTP 429; the 100 and 50
  figures in the docs are examples, not stated defaults [X16][X17].
- **Okta ThreatInsight** denies sign-ins from IPs it scores malicious, before authentication [X18].

### Cloudflare Turnstile

- Free: 20 widgets, "Unlimited challenges", 10 hostnames per widget; Ephemeral IDs are Enterprise only [X20].
- Modes: Managed, Non-Interactive and Invisible; Invisible requires naming Cloudflare's privacy addendum in the site's
  policy [X21].
- "Only call the Siteverify API in your backend"; "Each token is valid for 300 seconds"; reuse is rejected but
  "eventually consistent"; an `idempotency_key` allows safe retries [X22].
- Turnstile "does not access, store, or transmit user communications, form entries, or other page inputs" [X24].
- Signals: "client IP address, TLS Fingerprint, User-Agent Header and Sitekey", purpose "solely to detect and block
  bots" [X25]. "Never looks for cookies" is from the 2022 launch post [X26]; current docs do not repeat it, and
  pre-clearance sets `cf_clearance` [X23]: UNVERIFIED today.

## 11. Standards

### NIST SP 800-63B-4 (final, July 2025) [N1][N2]

- Passwords: 15 characters minimum used alone, 8 inside MFA; allow at least 64; no composition rules; no periodic
  change, but a forced one on evidence of compromise; the whole password checked against a blocklist "that contains
  known commonly used, expected, or compromised passwords", with the reason for a refusal shown.
- "No more than 100" consecutive failed attempts per authenticator per account.
- AAL2 "SHALL offer at least one phishing-resistant authentication option"; synced passkeys qualify up to AAL2 when
  the sync fabric is protected by "AAL2-equivalent MFA".
- Reauthentication: AAL1 "no more than 30 days"; AAL2 24 hours overall and 1 hour idle; AAL3 12 hours and 15 minutes.
- Recovery: saved recovery codes of "at least 64 bits", stored hashed; issued codes expire in 10 minutes by SMS or
  voice, 24 hours by email; recovery contacts reviewed yearly. "Account recovery SHALL cause a notification to be
  sent to the subscriber", and CSPs "SHALL support at least two notification addresses".
- SMS is "restricted"; watch "device swap, SIM change, number porting".

### OWASP ASVS 5.0.0 (May 2025) [N3][N4][N5][N6]

| Id | Level | Requirement (short) |
| --- | --- | --- |
| 6.2.1 | L1 | Passwords at least 8, 15 "strongly recommended" |
| 6.2.4 | L1 | Checked against at least the top 3,000 passwords |
| 6.2.12 | L2 | Checked against breached passwords at registration and change |
| 6.3.1 | L1 | Documented controls against credential stuffing and brute force |
| 6.3.5 | L3 | Users told of suspicious attempts, successful or not |
| 6.3.7 | L3 | Users told after changes to authentication details |
| 6.3.8 | L3 | Valid users cannot be deduced, including at sign-up and reset |
| 6.4.3 | L2 | Reset does not bypass MFA |
| 7.4.3 | L2 | Option to end other sessions after a factor change |
| 7.5.1 | L2 | Full re-authentication before changing email, phone or MFA |
| 7.5.2 | L2 | Users can view and end sessions |
| 10.4.1 | L1 | Redirect URIs matched exactly against a pre-registered list |
| 10.4.2 / 10.4.3 | L1 | Codes used once, at most 10 minutes |
| 10.4.6 | L1 | PKCE required, `plain` refused |
| 10.4.9 | L2 | Users can revoke tokens |
| 10.7.3 | L2 | Users can review, change and revoke consents |

### Passkeys, OAuth and sessions

- **WebAuthn Level 3** is a W3C Recommendation since 2026-08-25 [N7]. Synced passkeys are "multi-device credentials"
  [N7]; FIDO: device-bound passkeys on security keys "offer the highest security assurance" [N8]; conditional
  mediation gives autofill sign-in; the Signals API (`signalUnknownCredential` and two more) lets a site tell the
  password manager a passkey is gone, in Chrome since 132 [N10]. The FIDO Passkey Index 2026: 36% of successful
  sign-ins use a passkey, and they succeed "93% vs 78%" against MFA [N9]. Related origins let one passkey work across
  at most five site names in today's browsers, though passkeys.dev says "ROR is designed to be used when federation
  is not possible!" [N11]. `@simplewebauthn/server` 14.2.0 is MIT [N31]; running on Workers is UNVERIFIED on its
  current pages (its docs name Node 22 and Deno).
- **RFC 9700** (January 2025): exact redirect matching; "Public clients MUST use PKCE", recommended for confidential
  ones; S256 only; implicit grant SHOULD NOT; password grant MUST NOT; public refresh tokens sender-constrained or
  rotated; mix-up defence with more than one server [N12]. **OIDC Core**: exact `iss`, `aud` has the client id, `exp`,
  `nonce` [N13]. **RFC 7636**: S256 mandatory to implement, verifier 43 to 128 characters [N14]. **DPoP** (RFC 9449)
  binds tokens to a key [N15]. **OAuth 2.1** is still a draft (revision 18, 2026-12-11) [N16].
- **DBSC**: W3C First Public Working Draft (2025-08-21), not a Recommendation [N17]; headers
  `Secure-Session-Registration`, `Secure-Session-Challenge`, `Secure-Session-Response`, `Sec-Secure-Session-Id` [N18];
  "about 60%" of Windows users have a usable TPM [N20].
- **Shared Signals**: SSF 1.0, CAEP 1.0 and RISC 1.0 became OpenID Final Specifications on 2025-09-02 [N23][N24][N25]
  [N26]. Security Event Tokens (RFC 8417) are pushed (RFC 8935) or polled (RFC 8936) [N27][N28][N29]. Events that fit
  Saqr Tech: CAEP `session-revoked` and `credential-change`; RISC `account-disabled`, `credential-compromise`,
  `sessions-revoked`, `recovery-activated` [N25][N26].
- **Pwned Passwords** is free without a key; the client sends the first five characters of the SHA-1; `Add-Padding:
  true` pads every answer to 800 to 1,000 entries, padded ones with a count of 0 [N30].

## 12. Where sources disagree with common claims

- Google's current password page states no minimum length; "8 characters" is UNVERIFIED today [G14].
- Google's recovery pages say "a few hours or a number of days", not "3 to 5 business days" [G33].
- The well-known "100% / 99% / 96% / 76%" mixes two rows of Google's 2019 table [G10]; section 3 gives each row.
- DBSC: Chrome 145 [G28] or 146 [G29]; ChromeStatus says "In development" [N22].
- NIST SP 800-63B-4 final is dated July 2025 on CSRC [N2], not August.
- RFC 9700 requires PKCE of public clients only; ASVS 7.4.3 requires offering, not forcing, the end of other sessions.
- GitHub's recovery review is "within three business days" [X9].
- Microsoft's "12 hours" for a recovery code and "last used method" are not on its pages: UNVERIFIED.
- Google's dark web report was reported shut down in early 2026 by news sites; not confirmed on a Google page:
  UNVERIFIED.

## 13. What Saqr ID has today

Read from SaqrCorp/Wasl `server/src/auth/`, `server/src/routes/` and `docs/SECURITY.md` on 2026-12-14. Status only;
the numbers stay in Wasl's private documentation.

| Area | Status | What exists |
| --- | --- | --- |
| Email-first sign-in | Has | One start screen; answers never tell more than sign-up already does |
| Hidden sign-up of taken emails | Partial | Same answer for a taken email and a notice to the owner, when a setting is on |
| Bot check | Has | Turnstile on sign-up, sign-in, reset and guest sessions; fails closed; action and hostname checked |
| Password storage | Has | PBKDF2 with a pepper, rehash on sign-in, equal timing for unknown emails |
| Password rules | Partial | Length only, 10 to 200; no common or breached check |
| Throttling | Has | Per address, per IPv6 block, per email and address, and a growing per-email wait |
| 100-failure cap (NIST) | Partial | The per-email wait slows guessing but does not stop at a count |
| Second factor | Has | TOTP with replay guard; 10 hashed recovery codes; guess budgets |
| Passkeys | No | |
| Re-auth for sensitive changes | Partial | Password asked for new password, two-factor and deletion; admin changes need recent re-auth |
| Sessions | Has | Random tokens stored hashed; `__Host-` cookie; sliding with an absolute end; list and end one or all |
| Sign out others on change | Has | Password change, reset and enabling two-factor end other sessions; password change and reset also revoke API keys |
| New-device memory | No | |
| Security emails | Partial | Codes and a sign-up attempt notice only; no new sign-in, password changed or two-factor changed mail |
| Recovery | Partial | Email code reset that keeps two-factor for proven emails; `docs/SECURITY.md` lists open items |
| Connect | Has | PKCE S256, fixed callbacks, one-use short codes, consent page, site secret, id-only answer |
| Per-site ids, connected-sites page, revocation signal | No | |
| Google sign-in | Has | Through Firebase, then a normal Wasl session and the same two-factor step |

## 14. What Saqr ID should do

Ranked by protection per hour of work. Every item is free unless it says so. "Where" says whether it belongs in
SShield's account module (`accounts/` in `docs/ROADMAP.md`) or only in Wasl.

| # | Item | Protects against | Cost | Effort | Privacy | Has today | Where |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Breached and common password check at sign-up, change and reset | Reused and leaked passwords, credential stuffing | Free: Pwned Passwords, no key [N30]; one subrequest | Small | Five hex characters leave, padded answers [N30] | No | SShield |
| 2 | Security emails: new device, password changed, reset done, two-factor on or off, recovery codes renewed, new Connect grant; each with "Not you? Secure your account" | Silent takeover; NIST 4.6, ASVS 6.3.7 [N1][N4] | Free with the current sender; volume bound by its daily limit (UNVERIFIED number) | Small | Country and client name only, no IP in the mail | Partial | Wasl |
| 3 | Passkeys for sign-in and as a second factor, with autofill and the Signals API | Phishing, password reuse | Free (MIT library [N31]) | Medium | Nothing biometric leaves the device | No | SShield, then Wasl |
| 4 | Known-device cookie; on an unknown device with no second factor, an email code (GitHub's device check [X4]); separate failure counters for known devices (Microsoft [M24]) | Stuffing with a correct password; strangers slowing the owner's sign-in | Free | Medium | A random id, no fingerprinting | No | SShield |
| 5 | Stop at 100 consecutive failures per account and ask for an emailed unlock link (Auth0 [X14]) instead of waiting it out | Slow, spread-out guessing; NIST's 100 [N1] | Free | Small | None | Partial | SShield |
| 6 | Password length: 15 for accounts without a second factor, 8 with one; keep 64+ allowed | Guessing; NIST [N1] | Free | Small (new passwords only) | None | Partial | SShield |
| 7 | Recovery brake: a notice on every reset with a cancel link; a waiting period when a two-factor account loses both factors; close the items in `docs/SECURITY.md` | Recovery abuse, the most common bypass [A26][G33] | Free | Medium | None | Partial | Wasl |
| 8 | Re-auth window ("sudo", GitHub's 2 hours [X5]) for email change, API keys, recovery codes and Connect grants to sites | A stolen session making lasting changes; ASVS 7.5.1 [N5] | Free | Small | None | Partial | Wasl |
| 9 | Connect: a per-site id (a keyed hash of account and client), a connected-sites page with remove, and a signed "sessions revoked" push to Community on reset, disable or deletion | Sites joining people across Saqr Tech apps; sessions living on after a takeover; ASVS 10.4.9 [N6], RISC [N26] | Free | Medium | Better: Community never sees the shared account id | No | Wasl |
| 10 | Takeover signals as scores, step-up only: new country and new device together, many accounts failing from one network, a reset followed by a two-factor change (Okta's rule: step up, never deny [X19]) | Account takeover | Free (`request.cf` country and ASN) | Medium | Country and ASN, kept short | No | SShield |
| 11 | Security page: two-factor state, recovery codes left, devices with country and browser, connected sites, last security events for 90 days (GitHub's log [X7]) | Owners missing a takeover | Free | Medium | Shows only the owner's own data | Partial | Wasl |
| 12 | Shorter idle end for sessions that did not use a second factor, and a written reason for the current lifetimes (ASVS 7.1.1 [N5]) | Stolen cookies on shared computers | Free | Small | None | Partial | Wasl |
| 13 | DBSC where Chrome supports it [N19] | Cookie theft by malware | Free | Large; Chrome on Windows only for now | Key stays on the device | No | SShield, later |

Not to do, from the same sources:

- **No SMS codes.** Microsoft is removing them as "a leading source of fraud" [M13]; NIST restricts them [N1].
- **No security questions.** Google measured them as low as 10% against phishing [G10].
- **No composition rules or forced changes** [N1].
- **No silent blocks on risk alone.** Challenge or notify; Okta denies only when the step-up fails [X19].
- **No device fingerprinting** beyond a random cookie and what `request.cf` gives; it would cost the privacy promise
  (assessment).
- **No human override of recovery** for two-factor accounts; all three and GitHub refuse it [G31][A26][M37][X9].

## 15. Sources

All read on 2026-12-14. Page dates are the page's own ("undated" when it shows none).

### Google

- G1 https://support.google.com/accounts/answer/27441 (undated)
- G2 https://support.google.com/accounts/answer/1350409 (undated)
- G3 https://blog.google/innovation-and-ai/technology/safety-security/age-assurance-measures-safer-online-kids-teens-us/ (2025-07-30)
- G4 https://support.google.com/accounts/answer/3367674 (undated)
- G5 https://support.google.com/accounts/answer/13548313 (undated)
- G6 https://blog.google/technology/safety-security/passkeys-default-google-accounts/ (2023-10-10)
- G7 https://blog.google/innovation-and-ai/technology/safety-security/google-password-manager-passkeys-update-september-2024/ (2024-09-19)
- G8 https://support.google.com/accounts/answer/185839 (undated)
- G9 https://support.google.com/accounts/answer/7026266 (undated)
- G10 https://security.googleblog.com/2019/05/new-research-how-effective-is-basic.html (2019-05-17)
- G11 https://research.google/pubs/evaluating-login-challenges-as-a-defense-against-account-takeover/ (2019)
- G12 https://support.google.com/accounts/answer/7162782 (undated)
- G13 https://support.google.com/accounts/answer/2590353 (undated)
- G14 https://support.google.com/accounts/answer/32040 (undated)
- G15 https://security.googleblog.com/2019/12/better-password-protections-in-chrome.html (2019-12-10)
- G16 https://www.usenix.org/conference/usenixsecurity19/presentation/thomas (2019-08)
- G17 https://security.googleblog.com/2019/08/new-research-lessons-from-password.html (2019-08-15)
- G18 https://support.google.com/accounts/answer/9457609 (undated)
- G19 https://blog.google/technology/safety-security/making-sign-safer-and-more-convenient/ (2021-10-05)
- G20 https://blog.google/technology/safety-security/reducing-account-hijacking/ (2022-02-08)
- G21 https://cloud.google.com/blog/products/identity-security/mandatory-mfa-is-coming-to-google-cloud-heres-what-you-need-to-know (2024-11-04)
- G22 https://support.google.com/accounts/answer/7519408 (undated)
- G23 https://support.google.com/accounts/answer/7539956 (undated)
- G24 https://support.google.com/accounts/answer/1187538 (undated)
- G25 https://support.google.com/a/answer/7576830 (last updated 2026-12-10)
- G26 https://developers.google.com/identity/protocols/oauth2 (undated)
- G27 https://support.google.com/accounts/answer/3067630 (undated)
- G28 https://developer.chrome.com/blog/dbsc-windows-announcement (last updated 2026-03-03)
- G29 https://blog.google/security/protecting-cookies-with-device-bound-session-credentials/ (2026-04-09)
- G30 https://workspaceupdates.googleblog.com/2026/05/prevent-account-takeovers-with-DBSC-now-generally-available-in-the-Chrome-browser-for-Windows.html (2026-05-28)
- G31 https://support.google.com/accounts/answer/7682439 (undated)
- G32 https://support.google.com/accounts/answer/7299973 (undated)
- G33 https://support.google.com/accounts/answer/9412469 (undated)
- G34 https://developers.google.com/identity/protocols/oauth2/native-app (undated)
- G35 https://developers.google.com/identity/protocols/oauth2/resources/granular-permissions (undated)
- G36 https://developers.google.com/identity/gsi/web/guides/verify-google-id-token (undated)
- G37 https://developers.google.com/identity/protocols/oauth2/openid-connect (undated)
- G38 https://developers.google.com/identity/protocols/risc (last updated 2026-11-18)
- G39 https://developers.google.com/identity/gsi/web/guides/fedcm-migration (undated)
- G40 https://support.google.com/cloud/answer/7454865 (undated)
- G41 https://support.google.com/accounts/answer/3466521 (undated)

### Apple

- A1 https://support.apple.com/en-us/108647 (2026-11-12)
- A2 https://support.apple.com/en-us/102660 (2026-08-13)
- A3 https://support.apple.com/guide/security/apple-account-security-secbd5822138/web (2021-02-18; guide edition August 2026)
- A4 https://support.apple.com/en-us/102617 (2026-11-06)
- A5 https://support.apple.com/en-us/101661 (2025-12-05)
- A6 https://support.apple.com/en-us/102606 (2025-12-18)
- A7 https://support.apple.com/en-us/122621 (2026-09-14)
- A8 https://support.apple.com/en-us/102637 (2026-11-04)
- A9 https://www.apple.com/newsroom/2022/12/apple-advances-user-security-with-powerful-new-data-protections/ (2022-12-07)
- A10 https://support.apple.com/en-us/102195 (2024-09-16)
- A11 https://support.apple.com/guide/icloud/sign-in-and-use-icloudcom-mm281e3e7d/icloud (undated)
- A12 https://support.apple.com/en-us/111001 (2026-11-12)
- A13 https://support.apple.com/en-us/120340 (2026-12-01)
- A14 https://support.apple.com/en-us/102640 (2025-12-05)
- A15 https://support.apple.com/en-us/109345 (2026-09-14)
- A16 https://support.apple.com/en-us/102641 (2026-09-14)
- A17 https://support.apple.com/en-us/102631 (2026-09-14)
- A18 https://support.apple.com/en-us/108756 (2026-04-17)
- A19 https://support.apple.com/en-us/102649 (2026-09-14)
- A20 https://support.apple.com/en-us/102560 (2025-12-05)
- A21 https://developer.apple.com/documentation/signinwithapplerestapi/generate-and-validate-tokens (undated)
- A22 https://developer.apple.com/documentation/signinwithapple/verifying-a-user (undated)
- A23 https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens (undated)
- A24 https://developer.apple.com/documentation/signinwithapple/processing-changes-for-sign-in-with-apple-accounts (undated)
- A25 https://support.apple.com/en-us/102656 (2026-10-05)
- A26 https://support.apple.com/en-us/118574 (2026-10-05)
- A27 https://support.apple.com/en-us/102609 (2026-05-04)
- A28 https://developer.apple.com/documentation/signinwithapplejs/authorizationi/id_token (undated)
- A29 https://developer.apple.com/documentation/signinwithapple/authenticating-users-with-sign-in-with-apple (undated)
- A30 https://support.apple.com/guide/security/sign-in-with-apple-security-secda721bdd7/web (2021-02-18)
- A31 https://developer.apple.com/app-store/review/guidelines/ (undated)
- A32 https://developer.apple.com/support/offering-account-deletion-in-your-app/ (undated)
- A33 https://developer.apple.com/documentation/signinwithapple/communicating-using-the-private-email-relay-service (undated)
- A34 https://support.apple.com/en-us/105078 (2026-10-26)
- A35 https://support.apple.com/guide/personal-safety/safety-check-iphone-ios-16-ips2aad835e1/web (undated)
- A36 https://support.apple.com/guide/security/legacy-contact-security-secebf027fb8/web (2024-05-07)
- A37 https://developer.apple.com/documentation/signinwithapple/receiving-a-users-identity-token (undated)

### Microsoft

- M1 https://support.microsoft.com/en-us/accounts-billing/manage/how-to-create-a-new-microsoft-account (undated)
- M2 https://support.microsoft.com/en-us/family-safety/managing-parental-consent (undated)
- M3 https://support.microsoft.com/en-us/accounts-billing/manage/list-of-countries-or-regions-that-have-statutory-age-limits-for-children (2026-11-17)
- M4 https://support.microsoft.com/en-us/accounts-billing/manage/verify-your-age-microsoft-account (2026-12-07)
- M5 https://blogs.microsoft.com/on-the-issues/2023/12/13/cybercrime-cybersecurity-storm-1152-fraudulent-accounts/ (2023-12-13)
- M6 https://support.microsoft.com/en-us/accounts-billing/manage/microsoft-account-has-been-locked (2026-09-09)
- M7 https://support.microsoft.com/en-us/accounts-billing/manage/microsoft-account-security-info-verification-codes (2026-08-21)
- M8 https://support.microsoft.com/en-us/authenticator/sign-in-using-microsoft-authenticator (2026-05-05)
- M9 https://learn.microsoft.com/en-us/entra/identity/authentication/how-to-mfa-number-match (2025-11-06)
- M10 https://www.microsoft.com/en-us/security/blog/2025/05/01/pushing-passkeys-forward-microsofts-latest-updates-for-simpler-safer-sign-ins/ (2025-05-01)
- M11 https://learn.microsoft.com/en-us/entra/identity/authentication/concept-system-preferred-authentication (2026-10-23)
- M12 https://support.microsoft.com/en-us/accounts-billing/security/how-to-go-passwordless-with-your-microsoft-account (2026-06-05)
- M13 https://support.microsoft.com/en-us/accounts-billing/manage/microsoft-to-stop-sending-sms-codes-for-personal-accounts (2026-04-01)
- M14 https://support.microsoft.com/en-us/accounts-billing/security/what-happens-if-there-s-an-unusual-sign-in-to-your-account (2026-06-03)
- M15 https://support.microsoft.com/en-us/accounts-billing/security/what-is-the-recent-activity-page (2026-05-27)
- M16 https://support.microsoft.com/en-us/accounts-billing/manage/help-us-secure-your-account (2026-03-30)
- M17 https://support.microsoft.com/en-us/accounts-billing/security/how-to-use-two-step-verification-with-your-microsoft-account (2026-04-02)
- M18 https://learn.microsoft.com/en-us/entra/id-protection/concept-risk-detection-types (2026-06-10)
- M19 https://learn.microsoft.com/en-us/entra/id-protection/concept-identity-protection-policies (2026-11-03)
- M20 https://learn.microsoft.com/en-us/entra/id-protection/concept-identity-protection-risks (2026-12-08)
- M21 https://learn.microsoft.com/en-us/entra/id-protection/howto-identity-protection-configure-risk-policies (2026-10-08)
- M22 https://learn.microsoft.com/en-us/entra/id-protection/howto-identity-protection-remediate-unblock (2026-10-08)
- M23 https://learn.microsoft.com/en-us/entra/identity/authentication/concept-password-ban-bad (2025-03-04)
- M24 https://learn.microsoft.com/en-us/entra/identity/authentication/howto-password-smart-lockout (2026-06-03)
- M25 https://support.microsoft.com/en-us/accounts-billing/manage/you-have-tried-too-many-times-with-an-incorrect-password-error-when-signing-in-to-your-microsoft-acc (2026-11-24)
- M26 https://support.microsoft.com/en-us/accounts-billing/manage/how-to-get-a-microsoft-account-recovery-code (2025-11-28)
- M27 https://support.microsoft.com/en-us/accounts-billing/manage/how-to-help-keep-your-microsoft-account-secure (2026-11-16)
- M28 https://www.microsoft.com/en-us/research/publication/how-effective-is-multifactor-authentication-at-deterring-cyberattacks/ (2023-05)
- M29 https://learn.microsoft.com/en-us/entra/fundamentals/security-defaults (2025-07-21)
- M30 https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication (2026-04-03)
- M31 https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens (2025-05-14)
- M32 https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens (2026-12-10)
- M33 https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation (2026-04-08)
- M34 https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-token-protection (2026-08-14)
- M35 https://support.microsoft.com/en-us/accounts-billing/manage/how-to-sign-out-of-your-microsoft-account-everywhere (2025-12-15)
- M36 https://account.live.com/acsr (undated)
- M37 https://support.microsoft.com/en-us/accounts-billing/manage/help-with-the-microsoft-account-recovery-form (2026-11-24)
- M38 https://support.microsoft.com/en-us/accounts-billing/manage/account-recovery-unsuccessful (2026-06-12)
- M39 https://support.microsoft.com/en-us/accounts-billing/manage/security-info-scheduled-for-removal (2026-11-02)
- M40 https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow (2026-01-09)
- M41 https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference (2023-05-30)
- M42 https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation (2025-03-21)
- M43 https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview (2024-08-13); consent screen: https://learn.microsoft.com/en-us/entra/identity-platform/application-consent-experience (2025-02-27)
- M44 https://support.microsoft.com/en-us/accounts-billing/security/can-i-trust-email-from-the-microsoft-account-team (2025-12-17)
- M45 https://www.microsoft.com/en-us/security/security-insider/threat-landscape/microsoft-digital-defense-report-2024 (2024)
- M46 https://www.microsoft.com/en-us/security/blog/2019/08/20/one-simple-action-you-can-take-to-prevent-99-9-percent-of-account-attacks/ (2019-08-20)
- M47 https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-session-lifetime (2026-11-01)
- M48 https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-strengths (2025-03-04)
- M49 https://support.microsoft.com/en-us/accounts-billing/security/create-save-passkey (2026-07-22)

### Other vendors

- X1 https://github.blog/2023-03-09-raising-the-bar-for-software-security-github-2fa-begins-march-13/ (2023-03-09)
- X2 https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-mandatory-two-factor-authentication (undated)
- X3 https://docs.github.com/en/authentication/authenticating-with-a-passkey/about-passkeys (undated)
- X4 https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/verifying-new-devices-when-signing-in (undated)
- X5 https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/sudo-mode (undated)
- X6 https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-strong-password (undated)
- X7 https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/reviewing-your-security-log (undated)
- X8 https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication-recovery-methods (undated)
- X9 https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/recovering-your-account-if-you-lose-your-2fa-credentials (undated)
- X10 https://auth0.com/docs/secure/attack-protection/bot-detection (undated)
- X11 https://auth0.com/docs/secure/attack-protection/breached-password-detection (undated)
- X12 https://auth0.com/docs/secure/attack-protection/breached-password-detection/configure.md (undated)
- X13 https://auth0.com/docs/secure/attack-protection/brute-force-protection/configure.md (undated)
- X14 https://auth0.com/docs/secure/attack-protection/brute-force-protection/remove-blocks.md (undated)
- X15 https://auth0.com/docs/secure/attack-protection/brute-force-protection (undated)
- X16 https://auth0.com/docs/secure/attack-protection/suspicious-ip-throttling (undated)
- X17 https://auth0.com/docs/secure/attack-protection/suspicious-ip-throttling/configure.md (undated)
- X18 https://help.okta.com/en-us/content/topics/security/threat-insight/about-threatinsight.htm (undated)
- X19 https://help.okta.com/en-us/content/topics/security/behavior-detection/about-behavior-detection.htm (undated)
- X20 https://developers.cloudflare.com/turnstile/plans/ (2026-12-01)
- X21 https://developers.cloudflare.com/turnstile/concepts/widget/ (2026-04-16)
- X22 https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ (2026-12-01)
- X23 https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support/ (2026-10-23)
- X24 https://developers.cloudflare.com/turnstile/ (2026-08-14)
- X25 https://www.cloudflare.com/turnstile-privacy-policy/ (2025-06-18)
- X26 https://blog.cloudflare.com/turnstile-private-captcha-alternative/ (2022-09-28)

### Standards

- N1 https://pages.nist.gov/800-63-4/sp800-63b.html (build 2025-08-26)
- N2 https://csrc.nist.gov/pubs/sp/800/63/b/4/final (published July 2025)
- N3 https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x00-Header.yaml (May 2025)
- N4 https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x15-V6-Authentication.md (v5.0.0)
- N5 https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x16-V7-Session-Management.md (v5.0.0)
- N6 https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x19-V10-OAuth-and-OIDC.md (v5.0.0)
- N7 https://www.w3.org/TR/webauthn-3/ (Recommendation 2026-08-25)
- N8 https://fidoalliance.org/passkeys/ (undated)
- N9 https://fidoalliance.org/passkey-index-2026/ (2026-10-15)
- N10 https://developer.chrome.com/docs/identity/webauthn-signal-api (2024-11-12)
- N11 https://passkeys.dev/docs/advanced/related-origins/ (undated)
- N12 https://www.rfc-editor.org/rfc/rfc9700.txt (January 2025)
- N13 https://openid.net/specs/openid-connect-core-1_0.html (errata set 2, 2023-12-15)
- N14 https://www.rfc-editor.org/rfc/rfc7636.txt (September 2015)
- N15 https://www.rfc-editor.org/rfc/rfc9449.txt (September 2023)
- N16 https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ (revision 18, 2026-12-11)
- N17 https://www.w3.org/TR/dbsc/ (First Public Working Draft 2025-08-21)
- N18 https://w3c.github.io/webappsec-dbsc/ (Editor's Draft 2026-12-14)
- N19 https://developer.chrome.com/docs/web-platform/device-bound-session-credentials (last updated 2025-04-15)
- N20 https://github.com/w3c/webappsec-dbsc (undated)
- N21 https://developer.chrome.com/release-notes/145 (stable 2026-02-10)
- N22 https://chromestatus.com/api/v0/features/5140168270413824 (live)
- N23 https://openid.net/three-shared-signals-final-specifications-approved/ (2025-09-02)
- N24 https://openid.net/specs/openid-sharedsignals-framework-1_0-final.html (2025-08-29)
- N25 https://openid.net/specs/openid-caep-1_0-final.html (2025-08-29)
- N26 https://openid.net/specs/openid-risc-1_0-final.html (2025-08-29)
- N27 https://www.rfc-editor.org/rfc/rfc8417.txt (July 2018)
- N28 https://www.rfc-editor.org/rfc/rfc8935.txt (November 2020)
- N29 https://www.rfc-editor.org/rfc/rfc8936.txt (November 2020)
- N30 https://haveibeenpwned.com/API/v3 (undated)
- N31 https://registry.npmjs.org/@simplewebauthn/server/latest (14.2.0, MIT) and https://simplewebauthn.dev/docs/packages/server (undated)
