# Security policy

## Report a problem

Email security@saqrcorp.tech with "SShield security" in the subject, or use GitHub's private vulnerability reporting on
this repository once it is turned on. Do not open a public issue for a security problem.

Include what is affected (a file, a list, the crawler, the report form), how to reproduce it, and what it lets someone
do. We answer within 5 working days and tell you when a fix ships.

## What counts

- A way to make a client accept a bundle, list or emergency file that Saqr Tech's key did not sign, or an old one.
- A way to make the engine block a site on a list it is not on, or let through one that is, at scale.
- A rule, scriptlet or resource in a bundle that runs code a list should not be able to run.
- Anything that lets the crawler or its Worker be used to reach private addresses, leak its token, or spend its quota.
- A way to put a site on the dangerous list without the crawler's evidence or a list source naming it.

A site wrongly marked as dangerous is not a security problem: report it through the form in `server.json`
(`reportURL`), and it is checked again.

## Supported versions

Only the newest code on `main` and the newest signed bundle. Clients refuse a bundle older than the one they hold.

## Keys

The signing key is never in this repository. Its public half is pinned in each client. A key that leaks is replaced
and the old one removed from clients in their next release; the emergency file can stop list updates until then.
