# The SShield page's forwarder

`https://sshield.saqrcorp.tech` is answered by this Worker, `sshield`, on the Cloudflare account that holds the
`saqrcorp.tech` zone (kimo). It passes every request to the page Worker `secure` at
`https://secure.sshield.workers.dev`, which stays on the SShield account with its D1 waitlist, and sends the answer
back as it is.

| | |
| --- | --- |
| Code | `index.mjs`, no packages |
| Config | `wrangler.toml`: the custom domain and `TARGET` |
| Passes on | every method, path, query, header and body, streamed; redirects go to the browser |
| Adds | `x-saqr-client-ip`: the visitor's `cf-connecting-ip`, replacing any value the visitor sent |
| Checked by | `test/forwarder.test.mjs`, and `test/hosts.test.mjs` against `server.json` |

The page Worker sees the forwarder's request from another zone, so Cloudflare gives it `cf-connecting-ip:
2a06:98c0:3600::103` for every visitor. It reads `x-saqr-client-ip` instead, but only when the request carries
`CF-Worker: saqrcorp.tech`, which Cloudflare adds to every subrequest of a Worker on that zone and which no Worker can
set (`site/worker/visitor.mjs`; https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-worker, read
15 December 2026), and only from Cloudflare's Workers range `2a06:98c0::/29`. Without it, the waitlist's limit of 5
joins an hour per network would count every visitor as one.

The same test (`viaForwarder`) is how the page Worker knows this Worker's request from a person's: it serves this
Worker's request and answers a person who opens a page on `secure.sshield.workers.dev` directly with a 301 to the same
path here (`site/worker/moved.mjs`), so nothing loops.

## Deploy

By hand, on the kimo account (this repository's workflows hold only the SShield account's token):

```sh
npx wrangler deploy --config forwarder/wrangler.toml
```

The custom domain in `wrangler.toml` is created by that deploy once the `saqrcorp.tech` zone is active on kimo.

## Check

```sh
curl -sI https://sshield.saqrcorp.tech/ar/ | grep -i '^HTTP'                     # 200, no redirect
curl -s https://sshield.saqrcorp.tech/robots.txt                                 # Sitemap: https://sshield.saqrcorp.tech/sitemap.xml
curl -sI https://secure.sshield.workers.dev/ar/ | grep -i -e '^HTTP' -e '^location'   # 301 to https://sshield.saqrcorp.tech/ar/
curl -sI https://secure.sshield.workers.dev/robots.txt | grep -i '^HTTP'         # 200: files keep answering
```

## Roll back

First set `canonical.site` in `server.json` to `""` and deploy the page (or revert the pull request that added
`site/worker/moved.mjs`): its pages on `https://secure.sshield.workers.dev` send people here, so they must stop before
this host goes. Then remove the custom domain from the `sshield` Worker on kimo (or delete the Worker). The badge,
the waitlist's links and Wasl's API never stopped answering on the workers.dev host.
