---
id: 20261129T114218Z-software-engineer-observation-10377000
kind: observation
by: software-engineer
at: 2026-11-29T11:42:18.589Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - src/core/positions/store.ts
supersedes: 
seal: sha256:1130c4b00c9444b78373fca59ff70f157827a151a836a0d5af87c0f2345315c0
---

CAP-015 T8 (G1/G2 fix) done, subtask cap-015-dev3, senior. This follows Tech Lead plan 20261129T113758Z-tech-lead-decision-c885de0b. The branch is grugops/ticket-to-pr-CAP-015 at head b3d05f16d7de8fd89198f5027d1b723de1090ee5, on top of 9ad00c7. Not pushed, no rebase.

Commits:
- 47fdd89 test(core): red tests. One new file, test/core/positions/store-guard.test.ts, with 10 tests.
- b3d05f1 fix(core): src/core/positions/store.ts only (+9/-1).

The change:
- G1: inside the build callback, after serializeVersion and the `file` name, and before `stored` and the Map, `parseVersion(bytes, file)` runs. When it fails, the store throws `new TypeError("storeScopedVersion: the built version does not fit position version schema 1")`. The message is fixed text: no zod issue text, no row value, no account and no path (Compliance C3). No checkVersion export was added, so version.ts is unchanged.
- G2: the store returns `{ unchanged: { ...NO_CHANGE } }`. writer.ts is unchanged.

Red-first evidence (store-guard.test.ts at 47fdd89, before the fix): 10 failed out of 10.
- The 9 G1 cases (8 it.each cases plus the no-head case) failed with "expected undefined to be an instance of TypeError": the store returned ok and wrote the version.
- The G2 case failed because r2 showed `"message": "MUTATED"`.
- After b3d05f1 all 10 pass.

Test content:
- Each G1 case checks four things:
  - the exact message, plus a check that the message contains none of the change's row values of length 2 or more (C3);
  - snapshot(root) is unchanged: every file hash, HEAD and the commit count, with no .capdesk/lock;
  - the ledger length, `git rev-parse HEAD` and the positions/ listing are unchanged;
  - a follow-up valid store is numbered 0003 with parent = V1's id (0001 with parent null in the no-head case).
- The G2 case checks three things:
  - r2 equals the NO_CHANGE result;
  - r1.warnings[0] is not r2.warnings[0];
  - the exported NO_CHANGE message is intact.

Gate (Linux, fresh `npm ci`):
- npm ci: exit 0.
- `npm run lint`: exit 0. The full `eslint .` ran without running out of memory, so no ignore-pattern was needed.
- `npm run typecheck` and `npm run build`: exit 0.
- `node scripts/check-licences.mjs`: ok, exit 0.
- `npm test` (vitest --coverage): 73 files, 1529 passed, 0 failed (1519 + 10, as the plan expected).
- Coverage, all files: lines 98.22, statements 97.49, branches 93.61, functions 99.59.
- Coverage, store.ts: lines 100, functions 100, statements 96.77, branches 95.45. The one uncovered branch is line 54, the `!heads.ok` return, which predates this change and which the diff does not touch.
- Vitest JSON: 1529 total, 0 pending, 0 todo, so N = 0. `skip-integrity.js .grugops/test-skips.md --skip-count 0` gave no findings.
- `prettier --check` on the two files: clean.
- `git diff --stat 9ad00c7`: exactly src/core/positions/store.ts and test/core/positions/store-guard.test.ts. `git diff 9ad00c7 -- src/core/book/ src/core/positions/version.ts src/core/codes.ts src/cli/ docs/` is empty. Under test/ there is one added file and nothing modified.
- Invisible-character `git grep -nP` (the Orchestrator's 10-range set) over src, test and docs: 0 lines.
- No dependency change. No existing test changed or turned red.

Next: the Security/NFR delta cap-015-sec2 on 9ad00c7..b3d05f1. The CAP-010 carry-forward stays with the Orchestrator: CAP-010 must also return `{ ...NO_CHANGE }`.
