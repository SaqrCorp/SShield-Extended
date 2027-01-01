# Site audit, 2027-01-01

Sites: company, wasl, saqr-id, sadim, icons, community, nour, nour-about, sshield, sshield-lists.

Findings: 0 high, 2 medium, 6 low, 0 info. New since the last run: 0. Resolved: 0.

| Severity | Where | Check | Finding |
| --- | --- | --- | --- |
| medium | nour-about | headers | / sends no content-security-policy |
| medium | nour-about | headers | / can be framed by any site (no frame-ancestors, no X-Frame-Options) |
| low | nour-about | headers | / sends no cross-origin-opener-policy |
| low | nour-about | headers | / sends no permissions-policy |
| low | nour-about | headers | / sends no referrer-policy |
| low | nour-about | headers | / sends no x-content-type-options |
| low | nour | headers | / sends no cross-origin-opener-policy |
| low | nour | headers | / sends no permissions-policy |

Checks that could not run:

- crt.sh sshield: https://crt.sh/?q=%25sshield%25&output=json&exclude=expired: HTTP 502
- crt.sh saqricons: https://crt.sh/?q=%25saqricons%25&output=json&exclude=expired: HTTP 502

