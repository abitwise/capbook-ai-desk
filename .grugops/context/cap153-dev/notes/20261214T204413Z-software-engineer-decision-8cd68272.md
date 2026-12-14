---
id: 20261214T204413Z-software-engineer-decision-8cd68272
kind: decision
by: software-engineer
at: 2026-12-14T20:44:13.660Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - 8db82f69
supersedes: 
seal: sha256:309eb83a71102c38bdbe6e94457850b5ee4247acb322186bab1249ac56906744
---

CAP-153 implementation choices and deviations from Tech Lead plan 8db82f69, at branch `grugops/ticket-to-pr-CAP-153`. Each one is small and recorded for review.

1. **Base.** Cut from local `main` ebb13165 (plan said 72aaea62). `git diff 72aaea62 ebb13165 -- test src scripts vitest.config.ts package.json package-lock.json` is empty: the commits between them are planning-only.
2. **The manifest also lists directories** (`dirs: [{ path, mode }]`), and a restore recreates them, empty ones included. Reason: a builder's tree can hold empty directories (a git repo has several), and `snapshot()` in `test/helpers/book.ts` lists directories. Without this, a warm restore would differ from a cold build. The corrupt check compares the directory set as well as the file set.
3. **The entry's top-level listing must be exactly `files`, `last-used`, `manifest.json`.** This is how reading (a) of "a leftover `tmp/` directory" is a corrupt entry. Reading (b), a leftover `<cache>/tmp/<key>.*`, is a plain miss (case A4).
4. **S2 cap measured, not fixed at 10000.** The guard stores one entry, measures its bytes E (files plus manifest), and sets `capBytes = floor(3.5 E)`. Three entries fit and a fourth evicts the two oldest to at most 2.625 E. A fixed 10000 depended on the manifest's size, which moves with the key inputs. `entryMaxBytes` is 4096, as planned.
5. **The store-time result scan also refuses the cache directory's path** (criterion 4, "no path inside the cache"). The message reads "the destination path or the cache path".
6. **Log priority:** `corrupt` > `store-failed` > `miss` when more than one applies; an entry over the per-entry bound logs `miss`. Exactly one line per returned call; a call that throws (contract, leak, type) logs nothing.
7. **`CAPDESK_FIXTURE_CACHE_MAX_MIB=""` counts as unset**, the same as `CAPDESK_FIXTURE_CACHE_DIR=""`. `0`, `-1`, `1.5` and `abc` throw.
8. **Extra guard rows beyond the plan:** K7 adds a `Date` and a bigint param; K8 adds a sibling whose own import is forbidden, and a missing `dest`; G1 adds a `../../../dist/../src/x.js` escape and a nested `./sub/x.mjs` sibling (both rejected) and asserts the allowed forms parse. 82 tests in all.
9. **Every-call log check (E5)** runs in an `afterEach` over every scratch made in the test: log lines equal returned calls, and each matches `^fixture-cache b (hit|miss|corrupt|store-failed|off) [0-9a-f]{12}$`.
10. **G2** asserts the only child-process call starts with `execFileSync("git", ["--version"],` (a prefix, since prettier wraps the options object).
