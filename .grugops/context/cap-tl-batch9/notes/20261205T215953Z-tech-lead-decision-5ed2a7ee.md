---
id: 20261205T215953Z-tech-lead-decision-5ed2a7ee
kind: decision
by: tech-lead
at: 2026-12-05T21:59:53.011Z
verified_by: 
confidence: high
refs:
  - CAP-126
  - ADR-0029
  - CAP-120
  - CAP-121
  - CAP-127
  - 20261205T215653Z-ba-pm-decision-bcb193cd
supersedes: 
seal: sha256:c67ae42ecb2e27466955b40c9a1d289042b584f748d188060c531e8455dc4c1a
---

Tech Lead plan, CAP-126 (lockfile-only minimatch 11.0.9 -> 11.0.10, GHSA-3924-r96c-gp9w), subtask cap-tl-batch9, 2026-12-05. Planned against local main 43bc461 read-only (clean checkout /tmp/capdesk-batch38). No suite run. Inputs: the ticket; BA/PM note 20261205T215653Z-ba-pm-decision-bcb193cd; ADR-0029 §1, §3, §4; CAP-120 (precedent, Tech Lead note 689024c9); CAP-121 (.npmrc). No Architect note exists or is needed: ADR-0029 §4 routes an in-window, in-range, lockfile-only fix as BA/PM cuts, Tech Lead plans, QE signs.

Checked on main 43bc461 and the registry at 2026-12-05T21:58Z (node v26.12.1, npm 11.20.0): `.npmrc` is exactly `min-release-age=7`. Lockfile `node_modules/minimatch` is 11.0.9, dev true, BlueOak-1.0.0, deps `@isaacs/nonrecursive-glob-match ^1.1.0` and `brace-expansion ^5.0.12`. Dependants: lines 611 and 1839 (`^11.0.5`) and 1437 (`^11.0.1`). `npm view minimatch time`: 11.0.10 at 2026-11-30T19:39:15.988Z; no later 11.x. `npm view minimatch@11.0.10`: BlueOak-1.0.0, integrity sha512-L3/cjhQ5E6lft0VCp/2mO3Ic74RnutKy3rz7iGwp/6w1hKcO262g2rbfacFyw6eBig5OdI0nu5PpuA0/WQs9Tw== (equals the BA/PM probe).

## Scores
- F1 = 0. One file: package-lock.json.
- F2 = 0. The file, the command, the 3 changed lines and the expected hash are all named. Criteria 1-10 give exact checks.
- F3 = 2. Tags: security (advisory remediation, dependency supply chain, release-age control) and config (the lockfile). Same tags as CAP-120.
- F4 = 0. Precedent: CAP-120, the same lockfile-only `npm update <pkg> --package-lock-only --ignore-scripts` bump.
- F5 = 0. No new or changed test. The existing suite and gates are the check.
- F6 = 0. Dev-only. Its consumers are eslint, @eslint/config-array and @typescript-eslint/typescript-estree. `git grep -i minimatch` finds no use in src, scripts or test (BA/PM).
- Sum 2. Rules: 4 (sum 0-3 with F3 != 0 gives mid) and 7 (F3 = 2 gives at least mid). Size XS agrees, so no split.
- Level MID, adapter `grugops-software-engineer-mid`.

## Start condition and release-age proof
- npm compares against the publish instant 2026-11-30T19:39:15.988Z. So 7 days have only passed from 2026-12-07T19:39:15.988Z, under a second after the ticket's 19:39:15Z. Plan: run the resolving command no earlier than 2026-12-07T19:40:00Z. That respects the ticket's bound and leaves margin. Even if it runs too early, criterion 2 catches the silent no-op (R-126-2).
- No bypass: no `--min-release-age*` flag, no `--before`, no `npm_config_*` override, no `.npmrc` edit, no `--force`, no `overrides`.

## Dev tasks
Branch from local main 43bc461 or later, and record `node -v` and `npm -v`. Use npm 11.20.0, or record the version used (R-126-3). Network is needed.
- T1 (red first, at base). `npm ci --ignore-scripts`, then `npm audit`: it exits 1, with 1 low (GHSA-3924-r96c-gp9w, node_modules/minimatch). Record the output.
- T2 (window proof, before resolving, from the repo root):
  - `npm config get min-release-age` prints 7.
  - `npm view minimatch time --json` shows 11.0.10 at 2026-11-30T19:39:15.988Z and no 11.x newer than 11.0.10. If one exists, stop and report (R-126-4).
  - `date -u +%Y-%m-%dT%H:%M:%SZ` prints a time at or after 2026-12-07T19:40:00Z.
  - Guard, in the same shell: `[ "$(date -u +%s)" -ge "$(date -u -d 2026-12-07T19:40:00Z +%s)" ] || { echo too-early; exit 1; }` (on macOS: `date -j -u -f %Y-%m-%dT%H:%M:%SZ 2026-12-07T19:40:00Z +%s`).
- T3 (the one resolving command, exactly): `npm update minimatch --package-lock-only --ignore-scripts`. Record the command text, its exit code and the UTC time from T2. It must exit 0.
- T4 (criteria 1, 2, 9):
  - `git diff --stat <base>` lists only package-lock.json, 3 insertions and 3 deletions.
  - `git diff <base> -- package-lock.json` changes only the `version`, `resolved` and `integrity` lines of `node_modules/minimatch`. Version 11.0.10, resolved `.../minimatch-11.0.10.tgz`, integrity exactly the hash above.
  - A `node -e` read gives: version 11.0.10; dev true; BlueOak-1.0.0; exactly one `minimatch` key in `packages`; the same two dependencies; dependants `^11.0.5`, `^11.0.5` and `^11.0.1`.
  - `git diff <base> -- .npmrc` is empty, and so is the criterion 9 diff.
  - Commit only package-lock.json, one commit.
- T5 (criteria 4-6, network):
  - `rm -rf node_modules dist coverage`, then `npm ci --ignore-scripts` exits 0.
  - `npm ls minimatch` shows only 11.0.10, under eslint, @eslint/config-array and @typescript-eslint/typescript-estree.
  - `npm audit` exits 0 and prints `found 0 vulnerabilities`. `npm audit --audit-level=high` exits 0. Record the full output. With no network, record `UNKNOWN - verify`, never a pass.
  - `node scripts/check-licences.mjs` prints `check-licences: ok`. Record the licence from both sources: the lockfile entry and `npm view minimatch@11.0.10 license`.
- T6 (criteria 7, 8):
  - Full reset (`rm -rf node_modules dist coverage`, then `npm ci`).
  - `npm run lint` exits 0 (use `npx eslint . --ignore-pattern '.claude/'` if agent worktrees are present). This is the direct check of the new minimatch. `npm run typecheck` and `npm run build` exit 0.
  - The gate runs in the CAP-099 form with `timeout -s KILL 1500`. That is the owner decision of 2026-12-01 (note 2c547605) and AGENTS.md on the governance branch; main's AGENTS.md copy still reads 600. Pass `<scratch>` outside the repo, use no filter, and record the vitest exit code.
  - N is 0 from vitest.json, with no guard line. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exits 0. `npm test` alone exits 0.
  - The total equals the base total (8,454 at 43bc461). Record the totals and wall times.
- T7 (criterion 10): after the owner's push, the Orchestrator records the run id. Both gates legs and test totals must conclude success.

## Stop and report
Stop and report on any of these:
- any lockfile line other than those 3;
- a version other than 11.0.10, or a different integrity hash;
- a lockfile left at 11.0.9 after T3 (too early, or the window is not in force);
- a new advisory (R-126-1);
- any need for a release-age bypass, `--force`, `overrides`, a `package.json` edit, a parent bump or an audit-level change.

## Scope, dropped, floor
- Reach: package-lock.json only. There are no callers to change. The dev-only consumers are eslint and typescript-eslint, and lint exercises them.
- Dropped: the ADR-0029 §3 urgent exception; `npm audit fix`; `npm install minimatch@11.0.10` (it would edit package.json); `overrides`; parent bumps; any CI audit-level change.
- Floor:
  - lockfile only;
  - the release-age control stays in force and its evidence is recorded;
  - the patched version is verified by reading the version, not by an exit code;
  - the licence comes from two sources;
  - the gate runs unfiltered;
  - the audit level is unchanged.

## Parallel and batch
CAP-126 touches only package-lock.json, and CAP-127 touches only .github/workflows/ci.yml and test/build/test-totals-ci.test.ts. The files are disjoint, so the two can run in parallel and merge in either order. They can share one integration batch, with one batch gate at the integrated head and one hosted run for CAP-126 criterion 10 and CAP-127 criterion 6. That batch cannot integrate before CAP-126's start condition (2026-12-07T19:40:00Z at the earliest) and CAP-127's owner sign-off on O-1 and O-2. CAP-127 can be built before then.
