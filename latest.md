# Site audit, 2026-12-17

Sites: company, wasl, saqr-id, sadim, icons, community, nour, nour-about, sshield, sshield-lists.

Findings: 12 high, 2 medium, 5 low, 1 info. New since the last run: 0. Resolved: 0.

| Severity | Where | Check | Finding |
| --- | --- | --- | --- |
| high | community | status | /ar answers HTTP 403 |
| high | community | status | /en answers HTTP 403 |
| high | company | status | /ar/ answers HTTP 403 |
| high | company | status | /en/ answers HTTP 403 |
| high | icons | status | / answers HTTP 403 |
| high | nour | status | / answers HTTP 403 |
| high | sadim | status | / answers HTTP 403 |
| high | saqr-id | status | / answers HTTP 403 |
| high | sshield | status | / answers HTTP 403 |
| high | sshield | status | /ar/ answers HTTP 403 |
| high | wasl | status | / answers HTTP 403 |
| high | wasl | status | /admin answers HTTP 403 |
| medium | nour-about | headers | / sends no content-security-policy |
| medium | nour-about | headers | / can be framed by any site (no frame-ancestors, no X-Frame-Options) |
| low | nour-about | headers | / sends no cross-origin-opener-policy |
| low | nour-about | headers | / sends no permissions-policy |
| low | nour-about | headers | / sends no referrer-policy |
| low | nour-about | headers | / sends no x-content-type-options |
| low | sshield-lists | headers | /manifest.json sends no x-content-type-options |
| info | saqrcorp.tech | mail | saqrcorp.tech DMARC is p=none (reports only); raise it per docs/SECURITY-BASELINE.md once reports are clean |

Checks that could not run:

- crt.sh saqrtech: The operation was aborted due to timeout
- crt.sh saqrcorp: https://crt.sh/?q=%25saqrcorp%25&output=json&exclude=expired: HTTP 502
- crt.sh saqrid: https://crt.sh/?q=%25saqrid%25&output=json&exclude=expired: HTTP 502
- crt.sh sadimbrowser: https://crt.sh/?q=%25sadimbrowser%25&output=json&exclude=expired: HTTP 502
- crt.sh sadimshield: https://crt.sh/?q=%25sadimshield%25&output=json&exclude=expired: HTTP 502
- crt.sh noursearch: https://crt.sh/?q=%25noursearch%25&output=json&exclude=expired: HTTP 502
- crt.sh nourengine: https://crt.sh/?q=%25nourengine%25&output=json&exclude=expired: HTTP 502
- crt.sh sshield: https://crt.sh/?q=%25sshield%25&output=json&exclude=expired: HTTP 502
- crt.sh saqricons: https://crt.sh/?q=%25saqricons%25&output=json&exclude=expired: HTTP 502
- crt.sh waslai: https://crt.sh/?q=%25waslai%25&output=json&exclude=expired: HTTP 502
- crt.sh waslapp: https://crt.sh/?q=%25waslapp%25&output=json&exclude=expired: HTTP 502

