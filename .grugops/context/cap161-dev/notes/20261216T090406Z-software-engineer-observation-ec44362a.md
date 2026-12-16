---
id: 20261216T090406Z-software-engineer-observation-ec44362a
kind: observation
by: software-engineer
at: 2026-12-16T09:04:06.426Z
verified_by: 
confidence: high
refs:
  - CAP-161
  - ADR-0001
  - 31308bd5
supersedes: 
seal: sha256:1274eda1144deebce91cb3528c0d02ffb93c687a15d68e0aa8a308d11342c379
---

Software Engineer cap161-dev: CAP-161 tasks T1 to T5 done on branch `grugops/ticket-to-pr-CAP-161` (worktree /tmp/capdesk-cap161), head 79fa598d, cut from local main f2630311. T6 (gate) not run: the caller runs it.

## Commits (oldest first)
- e50ed50f test(timeouts): 9 pins `}, 5_000);` in 4 files (before the default).
- afc20926 test(timeouts): `testTimeout: 15_000` in `light` plus new test/build/light-timeout.test.ts (2 tests).
- 11974b10 docs(adr): one dated sub-bullet in ADR-0001, under the gf-arch72 "Which tests change, and the assertion ruling" item.
- 79fa598d docs(test): csv-linear-qe header comment, "default timeout" to "declared 5 s timeout". Separate and last; drop it with `git rebase --onto` or `git revert` if the owner refuses the criterion 5 remark.

## Measured (Node v26.14.0, taskset -c 0, --maxWorkers=1, single files only)
- Red first: light-timeout.test.ts at base config: 1 failed (`expected undefined to be 15000`), 1 passed (heavy guard). After T2: 2 passed, plus heavy-files.test.ts 4 passed.
- Criterion 1: planted `await new Promise(() => {})` (callback made async) in the undeclared `heavy-files.test.ts` "every listed file exists": `Test timed out in 15000ms`, test duration 15016 ms. Reverted, git status clean.
- Criterion 2: T1 red at base, green at head (above).
- Criterion 3: the 9 pins, lines 15/21/27 csv-linear-qe, 265/270/277 csv.test.ts, 67/75 input-file.test.ts, 62 positions-import-input.test.ts; diff shows each only `});` to `}, 5_000);`. I applied the Tech Lead's list and did not repeat its search independently. QE repeats it (R-161-3).
- Criterion 4: planted hang in csv-linear-qe.test.ts:15: `Test timed out in 5000ms`, 5010 ms. Reverted.
- Mutant (countLf `indexOf` form from 5209d9b0 in src/core/positions/csv.ts): `:15` failed on `Test timed out in 5000ms` after 18241 ms, `:21` after 39037 ms, `:27` passed. File 57.4 s. Reverted. (Sync work, so vitest reports it only after the body returns; same as the plan said.)
- Criterion 5: the 4 pinned files hold 79 tests before the pins and 79 after; head total over the 6 touched files (4 pinned + light-timeout + heavy-files) is 85 passed, 0 skipped. Only change in count: +2 structural tests. No assertion or test removed or skipped. Header comment edit is the one change that criterion 5 as written does not allow.
- `npm run lint`, `npm run typecheck`: clean. `prettier --check` on the 6 touched code files: clean.

## Deviations
- ADR-0001 line placed as a sub-bullet of the gf-arch72 "Which tests change, and the assertion ruling" Consequences item, as the plan said "gf-arch72 group" without a line. `prettier --check` on ADR-0001 fails at base already (56 diff lines both before and after my line), so I did not reformat it.
- Pins land in e50ed50f, before the default in afc20926, so no commit has the new default without the pins. The red-first T1 run was a local run before T2, not a separate red commit.
- The new test checks `"testTimeout" in heavy` (key absent), per the plan, not `undefined`.

Not checked: no full suite, no gate, no hosted run (criterion 6), no check that the child-run tests (skip-guard, test-totals, root-guard) still pass with the new default; the plan says only the gate proves it. The independent criterion 3 search was not repeated.
