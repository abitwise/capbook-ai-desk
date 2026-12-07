---
id: 20261207T225650Z-software-engineer-claim-bfbee477
kind: claim
by: software-engineer
at: 2026-12-07T22:56:50.263Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-126.md
supersedes: 
seal: sha256:96ab4c419f66b34d3db5436d0f1aa5ba30940e26aa8ffd306eea1f01d1ad395e
---

# cap-126-dev: CAP-126 lockfile-only minimatch 11.0.9 -> 11.0.10, done, branch ready for In Review

Branch grugops/ticket-to-pr-CAP-126, head 8b54ae42, one commit on base 7941ea4c (worktree /tmp/capdesk-cap126). Node v26.12.1, npm 11.20.0 (recorded before the lockfile change, per AGENTS.md Dependency updates). Never pushed, main untouched.

## Resolving command (criterion 3)
- `npm config get min-release-age` -> 7. `.npmrc` = `min-release-age=7`.
- `npm view minimatch time --json`: 11.0.9 2026-11-16T21:52:08.927Z; 11.0.10 2026-11-30T19:39:15.988Z; 11.0.11 2026-12-07T18:05:48.731Z (latest, under 7 days old, so npm did not resolve it; R-126-4 checked: npm resolved exactly 11.0.10).
- Date guard: `date -u` = 2026-12-07T22:27:11Z (after 19:40:00Z).
- Exact command, run 2026-12-07T22:27:11Z, exit 0: `npm update minimatch --package-lock-only --ignore-scripts`. No release-age flag, no .npmrc edit. Output: "up to date, audited 145 packages ... found 0 vulnerabilities".
- `git diff 7941ea4c -- .npmrc` empty (0 lines).

## Criteria
- T1 audit red at base (npm ci at 7941ea4c): `npm audit` exit 1, "minimatch 11.0.6 - 11.0.9 ... GHSA-3924-r96c-gp9w ... 1 low severity vulnerability"; `--audit-level=high` exit 0.
- C1 PASS. `git diff --stat 7941ea4c`: 1 file, package-lock.json, 3 insertions, 3 deletions. Changed lines are only version (11.0.9 -> 11.0.10), resolved (minimatch-11.0.10.tgz) and integrity `sha512-L3/cjhQ5E6lft0VCp/2mO3Ic74RnutKy3rz7iGwp/6w1hKcO262g2rbfacFyw6eBig5OdI0nu5PpuA0/WQs9Tw==` (same as the BA/PM probe hash).
- C2 PASS (read with node -e): version 11.0.10; dev true; license BlueOak-1.0.0; one minimatch entry in packages; dependencies `@isaacs/nonrecursive-glob-match ^1.1.0`, `brace-expansion ^5.0.12` unchanged; eslint 10.16.0 `^11.0.5`, @eslint/config-array 0.23.7 `^11.0.5`, @typescript-eslint/typescript-estree 8.74.0 `^11.0.1`, all dev true.
- C3 PASS: as in "Resolving command".
- C4 PASS (after full reset and `npm ci --ignore-scripts`, network available): `npm audit` exit 0, "found 0 vulnerabilities"; `npm audit --audit-level=high` exit 0, "found 0 vulnerabilities".
- C5 PASS: `rm -rf node_modules dist coverage`, `npm ci --ignore-scripts` exit 0; `npm ls minimatch` exit 0: only minimatch@11.0.10 (eslint@10.16.0 direct, @eslint/config-array@0.23.7 deduped, typescript-eslint@8.74.0 > @typescript-eslint/typescript-estree@8.74.0 deduped).
- C6 PASS: `node scripts/check-licences.mjs` -> `check-licences: ok (package-lock.json)`, exit 0. Licence from the lockfile entry: BlueOak-1.0.0; from `npm view minimatch@11.0.10 license`: BlueOak-1.0.0.
- C7 PASS, with a base-total discrepancy (below). Gate, CAP-099 form, `timeout -s KILL 1500`, scratch /tmp/claude-1000/s/303344377090/scratchpad: vitest exit 0, wall 816 s, 311 files, 8604/8604 passed; vitest.json (rewritten 22:41Z; numPendingTests 0, numTodoTests 0) gives N = 0; no skip-guard line in the log; `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 "No findings."; `npm test` alone exit 0, wall 796 s, 311 files, 8604/8604, coverage All files 98.16 / 94.84 / 99.15 / 98.66 (same as the batch-38 run in note f69ebf54). The gate ran once, after lint, typecheck and build, from a tree freshly reset (`rm -rf node_modules dist coverage`, `npm ci --ignore-scripts`), with dist and coverage removed again just before it.
  - DISCREPANCY: the criterion's "8,454" is the total at 43bc461. The real base 7941ea4c descends from local main 238d98b0, which carries CAP-017 (+150 tests). Orchestrator note f69ebf54 (integration-plan-main) recorded 8604/8604 at 238d98b0, and no test file has changed between then and 7941ea4c except under CAP-017 (git log 43bc461..7941ea4c -- test shows only the three CAP-017 commits). So the base total is 8604 and this branch equals it. I did not run a separate baseline gate at 7941ea4c: that is inferred from note f69ebf54, `UNKNOWN - verify` by a direct run. QE or BA/PM should amend criterion 7 to 8,604.
- C8 PASS: `npm run lint` exit 0 (10 s); `npm run typecheck` exit 0 (3 s); `npm run build` exit 0 (1 s). No agent worktrees under .claude/ in this checkout, so plain `eslint .` was used.
- C9 PASS: `git diff 7941ea4c -- .github .npmrc test vitest.config.ts package.json eslint.config.js tsconfig.json tsconfig.build.json scripts src` is empty (0 lines). Working tree clean after the gate.
- C10 pending: needs the owner's push and the first hosted CI run (not mine).

## Audit output at head (after reset and npm ci)
```
$ npm audit
found 0 vulnerabilities     (exit 0)
$ npm audit --audit-level=high
found 0 vulnerabilities     (exit 0)
```

## Not checked
No baseline gate was run at 7941ea4c (see C7). `npm audit signatures` and `npm diff` were not run (ADR-0029 s3 exception not taken). macOS and hosted CI untested (C10). Gate ran on Linux only. Diff base is 7941ea4c, the planning tip, so the branch carries the planning memory-bank files below it; the only change is the one commit 8b54ae42.
