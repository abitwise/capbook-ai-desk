---
id: 20261128T173650Z-software-engineer-observation-9e5f4cd9
kind: observation
by: software-engineer
at: 2026-11-28T17:36:50.759Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - src/cli/main.ts
  - test/cli/main.test.ts
  - test/cli/contract.test.ts
  - test/cli/contract-qe-r2.test.ts
  - docs/commands.md
supersedes: 
seal: sha256:6269edc2700b7027d339af9ed6dd99469f194f26b686b85e58f23c6b1c078481
---

CAP-006 fix round, subtask cap-006-r3, Software Engineer (senior). Implements H1 (G2) and H2 (N6) from the Tech Lead move note 20261128T092827Z-tech-lead-decision-017829cd, confirmed by 20261128T172914Z-tech-lead-decision-4f4af79a, against QE verdict 20261128T092435Z-qe-e2e-observation-c3359b48. Branch grugops/ticket-to-pr-CAP-006, base 18c2a75, head 51fc1f8. Not pushed, not merged.

## Commits
- 827e426 fix(cli): CAP-006 a lone - given to --as-of is echoed in as_of (QE G2). This is H1.
- 51fc1f8 fix(cli): CAP-006 a thrown value that cannot be read still gives one INTERNAL_ERROR document (QE N6). This is H2.

## H1 (G2)
- src/cli/main.ts: one helper, `optionLike(v) = v.length > 1 && v.startsWith("-")`. Its comment cites Node parseArgs' isOptionLikeValue. It is used in the stage 2 echo (`inlineValue || !optionLike(value)`) and in parseFailure (`!inlineValue && optionLike(value)`). The stage 2 comment now names the helper. Nothing else changed.
- docs/commands.md `## Output`, the `as_of` bullet now reads: "... and in the `--as-of <v>` form unless `v` starts with `-` and is longer than one character".
- Tests were written first and failed at 18c2a75 (10 failures across the 3 files, including QE's R1 property once "-" was added):
  - main.test.ts: 4 new it.each cases at both clocks, so 8 tests: `probe --as-of -`, `--version --as-of -`, `-` as the last repeated value, and `--as-of - --book -x` naming field book.
  - contract.test.ts: 1 new test, `probe --as-of - --json` under the fake clock at 2026-01-15 and 2028-01-15 (byte-identical), plus assertDeterministic with expectStatus 2.
  - contract-qe-r2.test.ts: "-" added to AS_OF_VALUES, and the exclusion comment deleted.
- The move note's no-regression cases (`--as-of -1`, a trailing `--as-of`, `--as-of=-1`, `--as-of=`) are the existing R1 cases. They are unedited and pass.
- G2 repro, with probe-bin and the fake-clock preload at 2026-01-15T12:00:00.000Z, then 2028-01-15T12:00:00.000Z:
  - Before (18c2a75): `"as_of":"2026-01-15"`, then `"as_of":"2028-01-15"`. Both AS_OF_INVALID, exit 2. `--as-of - --book -x` gave FLAG_VALUE_INVALID field as-of.
  - After (51fc1f8): `"as_of":"-"` both times, byte-identical, AS_OF_INVALID field as-of, exit 2. `--as-of - --book -x` gives FLAG_VALUE_INVALID field book, exit 2.

## H2 (N6)
- src/cli/main.ts: one helper, `readThrown(err)`. It reads `err.message`/`String(err)` and `err.stack`, each in its own try/catch, including the instanceof check.
  - If the message cannot be read, the message is the fixed "a thrown value could not be read", which echoes nothing.
  - If the stack cannot be read, the stack is the message.
  - It is used in internal() and in the run() serialisation-fallback message.
  - parseFailure's read of a parseArgs error is unchanged.
- Tests were written first. At 18c2a75, run() rejected with an unreadable value, and that crashed the vitest worker (exit code 7).
- main.test.ts gets a new describe "a thrown value that cannot be read (QE N6)" with 5 tests:
  - a message getter that throws;
  - a stack getter that throws, where stderr holds the message;
  - a thrown `{ toString() { throw value } }`;
  - text mode: stdout is empty and stderr has `capdesk: INTERNAL_ERROR:`;
  - a data getter that throws such a value, on the serialisation-fallback path, giving data {}.
- On the last case: canonicalJson reaches the getter. succeed() does not copy data, checkResult only checks the prototype, and encode reads `value[key]` for own enumerable keys. So the case was kept.
- No eslint-disable was needed. The thrown non-Error values are typed `unknown`.

## Gate (final head 51fc1f8, worktree, one run after `rm -rf node_modules dist coverage`)
- npm ci: exit 0. It warned that esbuild's postinstall is not in allowScripts. It is not run, and nothing failed.
- `npm run -s lint`: exit 0.
- `npm run -s typecheck`: exit 0.
- `npx vitest run`: 28 files, 630 of 630 passed. That is 616 at 18c2a75 plus 14 new: 8 + 1 for H1, 5 for H2.
- `npm test` (coverage): 630 of 630 passed.
  - All files: 97.97 statements, 96.06 branches, 100 functions, 98.33 lines.
  - src/cli/main.ts: 98.61 / 95.6 / 100 / 98.99.
  - Lines are >= 80.
- `npm run -s build`: exit 0.
- `node scripts/check-licences.mjs`: "check-licences: ok (package-lock.json)", exit 0.
- prettier --check on the 5 changed files: all clean.
- Skip integrity, measured with `vitest run --reporter=json`: numPendingTests 0 + numTodoTests 0 = N 0. No `.skip`/`.todo`/`.only` under test/ or src/.
- Test integrity: `git diff 18c2a75 -- test` deletes 0 assertion lines. The only deleted lines are the 3-line AS_OF_VALUES exclusion comment and the old one-line AS_OF_VALUES array. The array is re-added with "-", spread over several lines in prettier's layout.
- The one eslint-disable under test/ is pre-existing (test/core/model/canonical.test.ts:56) and not part of this diff.

## git diff 18c2a75 --stat
```
 docs/commands.md                |   2 +-
 src/cli/main.ts                 |  44 +++++++++--
 test/cli/contract-qe-r2.test.ts |  15 +++-
 test/cli/contract.test.ts       |  23 ++++++
 test/cli/main.test.ts           | 163 ++++++++++++++++++++++++++++++++++++++++
 5 files changed, 236 insertions(+), 11 deletions(-)
```
These are only the files the move note names. No new file.

## Deviations and open
- The spawn-count comment in contract.test.ts ("About 60 spawns: 4 matrix runs of 12 and 13 single runs.") is now stale: the new test adds 1 matrix run of 12 and 2 single spawns. I left it unedited, because the test-integrity rule allows only one deletion, the AS_OF_VALUES comment. The Tech Lead or QE may update it.
- Per step 17, the `Resolved:` decision note and the move from Blocked to Ready for Dev / In Review are left to the Orchestrator/Tech Lead. My instructions for this subtask were to publish an observation and not touch the board or ticket.
- Next, per the move note: Tech Lead diff check, QE re-review, then the full Security/NFR review (step 13), which rates N6.
