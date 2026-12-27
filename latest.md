# Site audit, 2026-12-27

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

- crt.sh saqrtech: https://crt.sh/?q=%25saqrtech%25&output=json&exclude=expired: HTTP 404
- crt.sh saqrid: The operation was aborted due to timeout
- crt.sh sadimshield: https://crt.sh/?q=%25sadimshield%25&output=json&exclude=expired: HTTP 404
- crt.sh noursearch: The operation was aborted due to timeout
- crt.sh saqricons: The operation was aborted due to timeout
- crt.sh waslai: https://crt.sh/?q=%25waslai%25&output=json&exclude=expired: HTTP 502
- crt.sh waslapp: https://crt.sh/?q=%25waslapp%25&output=json&exclude=expired: HTTP 502

