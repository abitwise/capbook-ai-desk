---
id: 20261208T131900Z-software-engineer-observation-9b23b9c9
kind: observation
by: software-engineer
at: 2026-12-08T13:19:00.214Z
verified_by: 
confidence: high
refs:
  - CAP-130
  - 7d62c2ea
supersedes: 
seal: sha256:48e5c7ec7f308c8d01310ee42f51651fa5f7e70864c6d9421d58eae94c512ee2
---

# cap130-dev: CAP-130 built, candidate SHA 0eea59555f18c3254e0823574bdb00036a93fab5, all gates green, criterion 9 pending

Branch `grugops/ticket-to-pr-CAP-130` in /tmp/capdesk-cap130, one commit `0eea5955` (`chore(deps): CAP-130 ...`), worktree clean. Plan: Tech Lead note 7d62c2ea followed (method, runtime PATH, no test edit). No deviation from the method. Scratch logs: /tmp/claude-1000/s/303344377090/scratchpad/cap130-dev/.

## Base
`<base>` = b41baa91 (the worktree's branch point; it contains the CAP-126 merge 191b0ac7). Local main is now 0b7f2578, which differs from b41baa91 only in planning files (memory-bank, the Tech Lead plan commit). All criterion diffs use `<base>` = b41baa91; the code tree equals main's.

## Runtime and baseline (T0, before any edit)
- `node -v` v26.14.0; `npm -v` 11.21.3; `npm config get min-release-age` 7. Every command ran with `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH`.
- At `<base>`: `npm ci --ignore-scripts` exit 0, 0 EBADENGINE; `npm audit` "found 0 vulnerabilities".
- Base CAP-099 gate (1500 s bound): exit 0, 317 files, **8,770 tests, 8,770 passed**, 0 failed, numPendingTests 0, numTodoTests 0, 15m14s.

## Criterion 1 (two files)
`git diff --stat b41baa91`: package-lock.json 18 lines (9+9), package.json 4 lines (2+2); 2 files, 11 insertions, 11 deletions. package.json changed lines: `engines.node` `>=24.11.0` to `>=26.13.0`; `@types/node` `^24.19.4` to `^26.6.11`.

## Criterion 4 (release age, no exception)
- Hand edit of `engines.node`, then UTC 2026-12-08T12:51:09Z ran exactly: `npm install -D '@types/node@^26' --package-lock-only --ignore-scripts` (exit 0, "found 0 vulnerabilities"). No `--min-release-age*` flag, no `--save-exact`.
- `npm view @types/node time --json` (read 2026-12-08T12:51:17Z): 26.6.11 published 2026-11-26T00:49:59.710Z, 12 days before the run; it is the newest 26.x (26.6.10 2026-11-25T07:36:48.386Z).
- `npm view undici-types time --json`: 8.9.0 published 2026-07-24T12:32:56.109Z, 137 days before; the only 8.9.x.
- Both licences `npm view`: MIT.
- `git diff b41baa91 -- .npmrc`: empty (0 bytes).

## Criteria 2 and 3 (node -e on the head files)
- engines.node `>=26.13.0`; `@types/node` `^26.6.11`; lockfile `node_modules/@types/node` version 26.6.11, so c2 true.
- Lockfile root `engines.node` `>=26.13.0`; root devDependency equals package.json; `@types/node` 26.6.11 dev true, license MIT, 1 entry; its `undici-types` range `~8.9.0`; `undici-types` 8.9.0 satisfies it, dev true, MIT, 1 entry.
- Lockfile diff = the 9+9 lines of the plan: root devDependency and engines; `@types/node` version/resolved/integrity (`sha512-uUyQ2XLE...PROyeeQ==`) and its undici-types range; `undici-types` version/resolved/integrity (`sha512-KTDyRTYX...zp0kQg==`). No other entry changed (R-130-2 clear).

## Criterion 5 (reset, install, audit) on the candidate commit
- `rm -rf node_modules dist coverage && npm ci --ignore-scripts`: exit 0, "added 144 packages", 0 EBADENGINE lines.
- `npm ls @types/node undici-types`: @types/node@26.6.11 (vite and vitest deduped to it) and undici-types@8.9.0 only.
- `npm audit --audit-level=high` exit 0; `npm audit` "found 0 vulnerabilities" (same as base). Network was available.

## Criteria 6 and 7 (gates, unfiltered, CI order, candidate commit)
- `npm run lint` exit 0; `npm run typecheck` exit 0 (TypeScript 6.0.3 against @types/node 26.6.11; R-130-1 clear); the CAP-099 gate exit 0 (13m33s): 317 files, 8,770 tests, 8,770 passed, 0 failed, numPendingTests 0, numTodoTests 0, N = 0, success true; coverage 98.16 stmts, 94.69 branches, 98.93 funcs, 98.69 lines (same as base); `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0; `npm run build` exit 0; `node scripts/check-licences.mjs`: `check-licences: ok (package-lock.json)`, exit 0; `npm test` alone exit 0 (13m07s), 317 files, 8,770 passed.
- Total at head 8,770 equals the base 8,770.
- No run died on the kill bound; no rerun needed.

## Criterion 8
`git diff b41baa91 -- .github .npmrc test vitest.config.ts eslint.config.js tsconfig.json tsconfig.build.json scripts src docs AGENTS.md memory-bank`: empty. No test, skip, config or source edit.

## Criterion 9
Pending: the owner's push and the first CI run on origin/main with this commit. Nothing run here.

Not checked: hosted CI on macOS and the `test totals` job (criterion 9); behaviour on a 26.13.x runtime (the box runs 26.14.0; R-130-3 accepted LOW residual); `npm audit signatures` was not asked and not run. Gate runs were sequential on one box, so no concurrent-load kill-bound risk arose.
