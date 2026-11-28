---
id: 20261128T085233Z-qe-e2e-observation-b8b8b68c
kind: observation
by: qe-e2e
at: 2026-11-28T08:52:33.689Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
  - CAP-001
  - package.json
  - scripts/check-licences.mjs
  - src/core/model/canonical.ts
  - src/core/model/num.ts
supersedes: 
seal: sha256:e14d3b843f56aba57f92b424e24f7afc77447643f6ccabd50236f8ece99d42ba
---

CAP-005 QE re-review gate run (Workflow 04 step 12, Workflow 05), subtask cap-005-qe3. These are results QE ran itself, not copied from the engineer. They are not a gate stamp: this host has none, so no verdict stands behind them.

Environment: Linux, isolated worktree, branch grugops/ticket-to-pr-CAP-005. Base CAP-001 8b99e6a. Reviewed 8b99e6a..9bef2b1, then QE's test commit 16a2b42 on top.

Run 1, at 9bef2b1, after `rm -rf node_modules dist coverage`:
- `npm ci`: exit 0. 0 vulnerabilities. It prints the informational esbuild 0.28.2 allowScripts warning, which is rated under CAP-001.
- `npm run lint`: exit 0. `grep -rn eslint-disable src`: 0 hits.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 21 files, 437 passed, 0 failed.
  - Coverage: statements 96.66% (145/150), branches 95.27% (121/127), functions 100% (36/36), lines 97.08% (133/137). The threshold is lines 80.
  - src/core/model is fully covered. The uncovered lines are scripts/check-licences.mjs 166-169 and the src/cli/main.ts line 37 branch.
- `npm run build`: exit 0. `node dist/cli/index.js --version` prints 0.0.0.
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx vitest run --reporter=json`: 437 total, 437 passed, 0 failed, 0 pending, 0 todo.
- `npx vitest run test/lint`: 7 files, 196 passed.
- `TZ=Pacific/Kiritimati LANG=de_DE.UTF-8 LC_ALL=de_DE.UTF-8 npx vitest run test/core`: 7 files, 178 passed.
- `npx prettier --check src/core/model test/core/model eslint.config.js`: clean.
- These match the engineer's numbers in 20261128T084417Z-software-engineer-observation-9e4d4a22.

Run 2, at 16a2b42 (9bef2b1 plus QE's new test file), with no reinstall:
- lint 0, typecheck 0, build 0, check-licences 0.
- `npm test`: exit 0. 22 files, 463 passed. Coverage is unchanged.
- vitest json: 463 total, 463 passed, 0 failed, 0 pending, 0 todo.
- The working tree is clean after the run.

Skip count N = 0, measured two ways:
- vitest json reports 0 pending and 0 todo;
- a grep of test/ for .skip, .only, .todo, xit, xdescribe, xtest, skipIf and runIf finds 0 (fixtures excluded).

`node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`, run from the main repo: exit 0, "No findings." The registry grants no skips, and none are needed.

Mutation checks. They ran in a scratch copy of src/ and test/, so the worktree's src/ was never edited:
- Remove R5's bound (`&& Number(key) < value.length`): 4 engineer tests fail.
- Change `<` to `<=`: no engineer test fails. QE's new sparse length-2^32-1 test fails. This was the one surviving mutant.
- Replace `i in value` with `Object.hasOwn(value, i)`: nothing fails. The two forms differ only under prototype pollution (gap 2 in the verdict note).
- R6 mutants fail 1 to 8 tests each: drop the array name, go back to `a ${typeof x}`, or use `String(x)`.

Not run:
- host-protection, trace-render and state-check. These are Orchestrator steps.
- The Node 24.11.0 floor and macOS are UNKNOWN - verify until CAP-004's CI matrix runs (NFR-01).
