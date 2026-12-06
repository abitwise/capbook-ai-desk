---
id: 20261201T164508Z-software-engineer-decision-1a6096f3
kind: decision
by: software-engineer
at: 2026-12-01T16:45:08.459Z
verified_by: 
confidence: high
refs:
  - CAP-120
supersedes: 
seal: sha256:49ba077b4c669f86fbed0480101a9219941deea5562d276be8a46ed272d2dbcf
---

Software Engineer (mid, cap-120-dev) decision, 2026-12-01: CAP-120 implemented per the Tech Lead plan (note 689024c9). No deviation. DONE, ready for In Review.

Branch grugops/ticket-to-pr-CAP-120, base 2f28161, head 081e167 (one commit). Env: Node v26.12.1, npm 11.20.0, Linux (same as the BA/PM probe).

Change: package-lock.json only, 3 insertions and 3 deletions, all in node_modules/cross-spawn: version 7.0.6 -> 7.1.2, resolved ...cross-spawn-7.1.2.tgz, integrity sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg== (equals the probe hash). Method: `npm update cross-spawn --package-lock-only --ignore-scripts` (exit 0). No --force, override, package.json edit or audit-level change.

Criteria:
1. `git diff --stat 2f28161`: package-lock.json | 6 +++---, only the 3 lines above. PASS.
2. node -e read: version 7.1.2, dev true, license MIT, deps {path-key ^3.1.0, shebang-command ^2.0.0, which ^2.0.1} unchanged, one cross-spawn entry, eslint lists ^7.0.6, integrity matches. PASS.
3. Audit. Before (base, T1): exit 1, "cross-spawn 7.0.0 - 7.0.6, Severity: critical, GHSA-ghv9-86vm-4v8m, 1 critical severity vulnerability". After (post `npm ci --ignore-scripts`): `npm audit --audit-level=high` exit 0, "found 0 vulnerabilities". No other advisory of any level. PASS.
4. After `rm -rf node_modules dist coverage`, `npm ci --ignore-scripts` exit 0 (144 packages); `npm ls cross-spawn`: capdesk -> eslint@10.16.0 -> cross-spawn@7.1.2, one copy. PASS.
5. `node scripts/check-licences.mjs`: "check-licences: ok (package-lock.json)", exit 0. Licence of 7.1.2: MIT from the lockfile entry, MIT from `npm view cross-spawn@7.1.2 license`. PASS.
6. Full reset then `npm ci`; gate in CAP-099 form with `timeout -s KILL 1500`, unfiltered, under the shared suite lock: vitest exit 0, wall 804 s, 286 files, 8248/8248 tests passed, 0 failed; N = numPendingTests + numTodoTests = 0, no skip-guard line; `skip-integrity.js .grugops/test-skips.md --skip-count 0` "No findings." exit 0; `npm test` alone exit 0, wall 792 s, 286 files, 8248/8248. Coverage 98.22% stmts, 95.04% branches, 99.12% funcs, 98.66% lines. PASS.
7. eslint . --ignore-pattern '.claude/' exit 0 (9 s); typecheck exit 0; build exit 0. PASS.
8. `git diff 2f28161 -- .github test vitest.config.ts package.json eslint.config.js tsconfig.json tsconfig.build.json scripts src`: empty. PASS.
9. Post-push, Orchestrator (T6). Not run.

Logs: scratchpad dev120-gate.log and vitest.json (session scratchpad). Lock taken by mkdir, owner file, EXIT trap; waited about 25 min behind cap-011-dev and released on exit.

Not checked: criterion 9 (CI on the other legs, macOS and Node 24/26 variants, needs the owner's push). The Windows-only advisory path was not exercised; it is not reachable on supported platforms (NFR-13). 7.1.2 is 2 days old (R-120-2); the hash pins its bytes and lint (its only consumer) passed.
