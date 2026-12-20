# What the Sadim browser takes

SShield is one product with two halves: the blocker that runs inside Sadim, and
the parts any product can use (`accounts/`, `edge/`, the crawler, the lists).
The two are kept as one by one rule: **the browser copies this repository and
never edits its copy**. What it copies, and where each file lands, is
`browser.json` at the root, and `tools/browser-contract.mjs` holds both sides
to it.

## 1. How the copy is made

The browser's script is `scripts/sync-sshield.mjs` in SaqrCorp/SadimBrowser
(Node 24, tar and git, no packages). It reads the commit pinned in
`shield/upstream.json`, downloads this repository at that commit, and writes
the trees `browser.json` names into the browser's own paths. It owns every file
it writes: a file that is no longer here is removed there.

```sh
# in SadimBrowser
node scripts/sync-sshield.mjs --check     # differs from this repository's main?
node scripts/sync-sshield.mjs <commit>    # pin a new commit and write the copy
```

`--check` asks this repository for its main commit, so a pin that falls behind
is caught as well as a hand edit in the browser.

## 2. What is copied

| Here | In the browser | Why |
| --- | --- | --- |
| `engine/` | `components/sadimshield/rust/core/` | the blocker's engine, linked by the browser |
| `lib/` | `shield/lib/`, and four modules as `SadimShield{Rules,Brands,Lookalike,Procedural}.sys.mjs` | the bundle format, the look-alike checks, the procedural selectors |
| `accounts/` | `components/sadimshield/accounts/` | account protection: password rules, breached passwords, attempt limits, takeover signals |
| `tools/`, `crawler/`, `crawler-worker/`, `filters/` | `shield/…` | so the browser's repository can build, publish and check the lists it ships |
| `sources.json`, `allowlist.txt`, `canaries.json`, `server.json`, `wrangler.toml` | `shield/…` | the lists' sources, the hosts the client reads, the publish Worker |
| `test/vectors/` | `tests/shield/vectors/` | the engine's tests read the same vectors on both sides |

Two rewrites happen on the way in, and both are in `browser.json` so they are
not folklore:

- **The crawler's host.** Until the cutover (`docs/SHIELD.md` section 11) Sadim
  deploys and reads the crawler Worker on its own Cloudflare account, so
  `server.json` and `sources.json` name that account's host in the copy. This
  repository's own files name SShield's.
- **`docs/research/`.** The research stays here, so a citation of it in a
  copied file becomes a link to this repository at the pinned commit.

## 3. What is never copied

`edge/` (it protects sites and APIs on Cloudflare Workers, where the browser is
not), `site/`, `mail/`, `forwarder/`, `waitlist/`, `docs/`, `test/` and the
licence and repository files. `browser.json` names each of them under `never`,
so the list is a decision rather than an omission.

## 4. The two failures the check exists for

1. **A part the browser never gets.** A folder added here and named in neither
   the trees nor `never` is exactly how `accounts/` sat in this repository with
   no client taking it: the account protection was built, tested and shipped in
   Saqr ID, and the browser's SShield did not have it. The check refuses a
   folder nobody accounted for.
2. **A module that cannot run in Gecko.** What the browser loads runs as a
   system module in the browser's process, not in Node: a `node:` import, a
   package, `Buffer`, or a JSON import attribute breaks the build or the
   runtime, and this repository's own tests would still pass. The check reads
   every path in `loads` for those, and for a relative import that no tree
   copies (the browser would be missing the file it imports).

```sh
node tools/browser-contract.mjs                    # this repository alone
node tools/browser-contract.mjs --sadim ../sadim   # and the browser's mapping, both ways
```

The second form imports `scripts/sync-sshield.mjs` from the checkout and
compares its `TREES` and `MODULES` with `browser.json`. A difference is
reported from whichever side has it, and the command exits 1. It is the check
to run when either repository changes what the browser takes, and the one to
run before a release that ships both.

## 5. Changing the contract

Change `browser.json` here, in the same pull request as the code it describes,
then run the check against the browser checkout. Adding a tree needs the
browser's side too: its `TREES` and `OWNED` lists in `scripts/sync-sshield.mjs`,
and, for a module the browser loads as a system module, an entry in
`components/sadimshield/moz.build` (`MOZ_SRC_FILES`).
