---
id: 20261214T084314Z-software-engineer-observation-2212dfb6
kind: observation
by: software-engineer
at: 2026-12-14T08:43:14.162Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - CAP-143
  - cap144-dev
  - 0bdee4f7
  - cf5ec7f3
  - 20c40909
  - 14022920
  - ADR-0001
  - gf-arch72
  - 400d67c0
  - 408e8b63
  - test/cli/policy.test.ts
  - test/core/compute/inputs.test.ts
  - test/cli/run.test.ts
  - test/cli/doctor.test.ts
  - test/core/positions/cap015-qe2.test.ts
supersedes: 
seal: sha256:1cd1fa58c46bd8656c88f41d351d22d518cbe3acea1b16b5f41d43242d027a7e
---

# cap144-dev (software-engineer, mid): CAP-144 E-1..E-6 edited and committed, branch grugops/ticket-to-pr-CAP-144, lint/typecheck/build green; lock-blocked runs not made

Task cap144-dev, 2026-12-14. Brief: orchestrator decision 0bdee4f7 (fold of CAP-143 as E-6). Plan: cf5ec7f3 (fold delta), 20c40909, 14022920. No vitest run was made (the suite lock was held by gate-cap145 since 07:47:38Z).

## Where
- Branch `grugops/ticket-to-pr-CAP-144`, worktree `/tmp/capdesk-cap144`, cut from local main f77493e4. `npm ci --ignore-scripts` under Node v26.14.0, npm 11.21.3.
- Commit 1, 400d67c0: `test(CAP-144): E-1..E-5 timeout 10_000 on 5 light calls (owner sign-off pending)`.
- Commit 2, 408e8b63: `test(CAP-144): E-6 cap015-qe2.test.ts:233 timeout 10_000 (owner sign-off pending)`. A separate commit so that an unsigned E-6 (R-143-1) drops by one revert.

## Base check at f77493e4 (T1)
- Blobs: policy.test.ts 9f02d1f7, inputs.test.ts 03366135, run.test.ts 90da02bb, doctor.test.ts 3bc8a6fb, cap015-qe2.test.ts c342f0e3. All equal the ticket's.
- `git diff 633230d0 f77493e4` and `git diff 13df09c3 f77493e4` over `test src scripts vitest.config.ts tsconfig.json tsconfig.build.json package.json package-lock.json .github tools .grugops/test-skips.md` are empty.
- Call lines, closes and old texts match the Scope at every line: policy 912/940, inputs 31/39 and 41/47, run 41/81, doctor 164/173, cap015-qe2 233/244/245. No drift.
- Hosted runs after 49172645409 (`gh run list --branch main`, 08:41Z): none. The reuse inputs b46r1/b46r2 hashes were not re-read (T1 item, left with the lock-blocked runs; the scratchpad copy may be needed).

## Edits (Form: trailing literal `10_000`, T expected 10_000 from the hosted maxima; T3 sum not worked, it needs the c1 alone data)
- E-1 `test/cli/policy.test.ts` 940: `  });` becomes `  }, 10_000);`.
- E-2 `test/core/compute/inputs.test.ts` 47: same. E-3 same file, 39: same.
- E-4 `test/cli/run.test.ts` 81: same.
- E-5 `test/cli/doctor.test.ts` 173: same, the literal; `const TIMEOUT = 30_000;` on line 55 untouched.
- E-6 `test/core/positions/cap015-qe2.test.ts`: one new line `    10_000,` after line 244 (`    },`), before `  );`. Later lines move down by one (E-28's call 258-271).
- Each hunk was mapped to its call by the nearest preceding `it(` line: all 5 line edits fall in E-1..E-5 by old text.

## Diff
- `git diff f77493e4 --stat` (candidate head 408e8b63): 5 files, 6 insertions, 5 deletions. policy 1/1, run 1/1, doctor 1/1, inputs 2/2, cap015-qe2 1/0. Commit 1: 4 files, 5/5. Commit 2: 1 file, 1/0.
- `git diff -w f77493e4 -- test`: only 5 `  });` lines removed, 5 `  }, 10_000);` lines and 1 `    10_000,` added.
- `git diff f77493e4 -- src scripts vitest.config.ts package.json package-lock.json .github`: empty. 6 timeouts added, 6 lines awaiting signature.

## Checks run (no lock needed)
- `npx prettier --check` on the 5 files: exit 0, no reflow. `npx eslint` on the 5 files: exit 0.
- `npm run typecheck`: exit 0. `npm run lint` (eslint .): exit 0. `npm run build`: exit 0. All under `taskset -c 0`. `git status` clean in the worktree.

## Owner list
"CAP-144 E-1", "CAP-144 E-2", "CAP-144 E-3", "CAP-144 E-4", "CAP-144 E-5", "CAP-144 E-6" (the last also accepts R-143-1, the cancelled-run times).
