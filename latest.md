# Site audit, 2026-12-29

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

- crt.sh saqrtech: The operation was aborted due to timeout
- crt.sh saqrid: https://crt.sh/?q=%25saqrid%25&output=json&exclude=expired: HTTP 502
- crt.sh noursearch: The operation was aborted due to timeout
- crt.sh saqricons: https://crt.sh/?q=%25saqricons%25&output=json&exclude=expired: HTTP 502
- crt.sh waslapp: https://crt.sh/?q=%25waslapp%25&output=json&exclude=expired: HTTP 502

