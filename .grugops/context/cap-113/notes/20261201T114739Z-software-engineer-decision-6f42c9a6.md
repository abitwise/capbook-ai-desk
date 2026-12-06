---
id: 20261201T114739Z-software-engineer-decision-6f42c9a6
kind: decision
by: software-engineer
at: 2026-12-01T11:47:39.866Z
verified_by: 
confidence: high
refs:
  - CAP-113
  - CAP-073
  - CAP-008
  - ADR-0001
supersedes: 
seal: sha256:2b9f9c2771fbe2651f311c0a8e8781ba21157cd0f4dccfcfb86c6c0da37d63cb
---

# CAP-113 done: six env entries in the shared ENV (variant A), gate green with and without CI

Branch `grugops/ticket-to-pr-CAP-113`, base d643b50 (CAP-103 merged, batch 32), head 42915567dcb680fdfc3d1f21d59410038a0c4863 (one commit). Form: gf-arch78 note 20261201T070647Z-architect-design-decision-45b3360a, section 2. Signer: the Tech Lead, no owner item. Environment: Linux, non-root, node v26.12.1 (and v24.11.0 via `npx -y node@24.11.0`), git 2.53.0 (runner is 2.56.1).

## The change (one file, `vitest.config.ts`, +20 -1)
`ENV` is still one shared object: root `env: ENV` and heavy project `env: ENV` (CAP-103 shape kept), so the entries reach both projects. Old line 24: `const ENV = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };`. New: the same two keys, kept, plus `TSESTREE_SINGLE_RUN: "false"`, `GIT_CONFIG_COUNT: "2"`, `GIT_CONFIG_KEY_0: "maintenance.auto"`, `GIT_CONFIG_VALUE_0: "false"`, `GIT_CONFIG_KEY_1: "gc.auto"`, `GIT_CONFIG_VALUE_1: "0"`, and 10 comment lines naming CAP-113, gf-arch78 and the Tech Lead (no changed line names CI, GITHUB_ACTIONS or process.env; I reworded one comment to keep it so). Diff copy: scratchpad `dev113-final.diff`.

Criterion 10/7 checks: `git diff d643b50 -- test src package.json package-lock.json .github eslint.config.js` is empty; `test/helpers/skip-guard.ts`, `test/helpers/doctor.ts` and the heavy guard untouched.

## Counts (full gate form, no CI, vitest JSON; source `dev113-gate-<base|head>-ci0.json`)
| | test files | tests | skipped+todo (N) |
|---|---|---|---|
| base d643b50 | 271 | 8021 | 0 |
| head | 271 | 8021 | 0 |
`test/lint`: base JSON 28 files / 3967 tests; head 28 / 3967 with CI=true and 28 / 3967 without CI, 0 failed, 0 skipped.

## Class A repro (criteria 1 to 4)
- Base, Node 26, `CI=true`: 1 file failed, 9 failed / 30 passed (39). Without CI: 39 passed.
- Head, Node 26: `CI=true` 39 passed; no CI 39 passed.
- Head, Node 24.11.0 (`CI=true npx -y node@24.11.0 --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/lint/core-host-globals-allowlist-qe.test.ts`): 39 passed, 0 failed, 0 skipped.
- Heavy guard `test/build/heavy-files.test.ts`: 4 of 4 passed, unedited, at the head (also 43/43 with the class A file, CI and no CI).

## Class D repro (criterion 5)
- Temporary, uncommitted edit to `test/helpers/book.ts` `makeBook` (patch in scratchpad `dev113-makebook-temp.patch`): after `initBook`, `git -C <book> config` sets in the book's own `.git/config` `maintenance.auto=true`, `maintenance.autoDetach=true`, `maintenance.commit-graph.enabled=true`, `maintenance.commit-graph.auto=-1`, plus (my addition to the plan's four) `gc.auto=1`, `gc.autoDetach=true`. Run with `GIT_TRACE2_EVENT=<dir>`; 4 files: doctor, doctor-unsearchable, cap008-doctor-qe2, cap087-qe. Reverted; `git status` clean.
- Base, 1 run: 3 files passed, 1 failed; 94 passed / 1 failed (95). The failing test is doctor.test.ts "criterion 24: UNCOMMITTED is one finding per path, and HEAD's blob content decides" and the snapshot diff names `.git/objects/info/commit-graphs/commit-graph-chain`, `commit-graph-chain.lock` and a `.graph` file. Trace: 195 starts of `git maintenance run --auto --quiet --detach` and 68 of `git commit-graph write --split --reachable --no-progress`.
- Head, same edit, 5 of 5 runs: each 4 files passed, 95 passed, 0 failed, 0 skipped. Trace: 0 maintenance and 0 commit-graph starts (`maintenance.auto=false` from `GIT_CONFIG_COUNT` outranks the book's config).
- Logs: scratchpad `dev113-D-base-run1.log`, `dev113-D-head-run1..5.log`, traces `dev113-trace-*`.

## Gate at the head (CAP-099 form, under the shared suite lock, `timeout -s KILL 1500`)
Static: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs` all exit 0.
- No CI: vitest exit 0, 271 files, 8021 passed, N=0, skip-integrity exit 0 (No findings), `npm test` alone exit 0 (8021/8021, coverage lines 98.85%).
- `CI=true` (GITHUB_ACTIONS not set): vitest exit 0, 271 files, 8021 passed, N=0, skip-integrity exit 0, `CI=true npm test` alone exit 0 (8021/8021).
- Base no CI: vitest exit 0, 8021/8021.
Deviation, stated: the full gates ran on b30fc6b. I then amended the commit once to reword one comment (an earlier comment named `CI=true`, which criterion 10 forbids on a changed line). The amend changes comment lines only; after it, lint, typecheck, prettier, the class A file under CI, no CI and Node 24.11.0, and the heavy guard were re-run and pass. The full gate was not re-run on 4291556.

## Notes
- Deviation from the plan: the temporary class D edit also sets gc.auto=1 and gc.autoDetach=true; it only makes the repro stronger.
- With `maintenance.auto=false` git still logs no start at all, so no detached child exists in test books.

Not checked: macOS and Node 24.x legs, and git 2.56.1 (the runner's); the class D base failure is one run, so its frequency is `UNKNOWN - verify`. The CI proof of criterion 9 waits for a push.
