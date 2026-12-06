---
id: 20261130T111352Z-software-engineer-decision-d48bf37b
kind: decision
by: software-engineer
at: 2026-11-30T11:13:52.975Z
verified_by: 
confidence: high
refs:
  - CAP-099
  - CAP-095
supersedes: 
seal: sha256:1c414d8827bc4ab94dee47c834063e72df0d109eef1cf99ff16b4e05678f3f79
---

CAP-099 Software Engineer (senior), subtask cap-099-dev. Branch grugops/ticket-to-pr-CAP-099 from local main 9990a2e; head 625bc446d812498ba662de17b2f53738dd16b704. Not pushed. Followed the Tech Lead plan (note 20261130T105910Z-tech-lead-decision-6c6c6489), T1 to T8, red first, one commit per step. Host Linux, Node 26.12.1, vitest 5.1.2, uid 1000.

## Commits
- 07977a5 T1 red: no-skip.test.ts planted cases (7 runIf, 2 skipIf) and 3 negatives. Red: the 7 runIf cases failed; the 2 skipIf cases and the negatives passed.
- bae2ec7 T2 red: 4 new FORMS entries. Red: "the scan of test/ finds nothing" gave exactly test/cli/doctor.test.ts:704 and test/core/book/read-walk.test.ts:333.
- 4125b55 T3 red: test/helpers/non-utf8.test.ts. Red: "Cannot find module './non-utf8.js'".
- e28a0dd T4: test/helpers/non-utf8.ts (createNonUtf8Names, entriesStartingWithF, fakeNamesEnv, walkWithFakeNames) and test/helpers/fake-names.mjs (the --import preload seam). T3 green, 11/11.
- 706e95a T5: the two tests rewritten in the guard-clause shape. The T2 scan turns green.
- b1979b3 T6 red: test/build/skip-guard.test.ts. Red: (a), (b), (c), (d), (h) failed (child exit 0) and (i) failed (reporters undefined); (e), (f), (g) passed as controls.
- 625bc44 T7: test/helpers/skip-guard.ts (the reporter) and vitest.config.ts `reporters: [...configDefaults.reporters, <abs skip-guard.ts>]`. T6 green, 9/9. globalSetup is unchanged.

## Deviation from the plan (recorded)
- T2: the plan's third regex `/\.runIf(?:\s+\(|\s*[;,)\]}]|\s*$)/` matches its own source line, because `\.runIf(?:` holds the text `.runIf(`, which `/\.runIf\(/` matches. The self-scan test failed with [43]. I used `/\.(?:runIf)(?:\s+\(|\s*[;,)\]}]|\s*$)/`, which matches the same texts and has the same shape as the existing skip pattern `/\.(?:skip|skipIf|only|todo)(?:...)/`. A comment on the line says why. No existing pattern was edited.
- T5 doctor: I added one expect at the end of the accepted branch, `expect(s.errors).toEqual(r.errors)`. On a volume that accepts the names, the seam's findings must equal the real findings in the same run. This is an added line, not a changed one.
- The reporter's filter rule also counts `testNames`, `testTagsFilter` and `config.tagsFilter` as a filter. That mirrors vitest 5.1.2's own isPartialRun (cli-api chunk), minus `.only` and cancel, as the plan says.

## Existing-test edits (criterion 7), each declared
- test/cli/doctor.test.ts:43, old `const linux = process.platform === "linux";`, new: removed (unused).
- test/cli/doctor.test.ts:704, old `it.runIf(linux)(`, new `it(`, plus `TIMEOUT,` as the third argument (4 doctor child runs now). Why the claim still holds: the test runs on every leg.
- test/cli/doctor.test.ts:708-713, old: the create loop over 0xff and 0xfe (writeFileSync of `${root}/` + [0x66, b]); new `const outcome = createNonUtf8Names(root);`. The default create writes the same bytes, in the same order. Then come the seam half (new lines) and `if (outcome === "refused") { expect(entriesStartingWithF(root)).toEqual([]); return; }`.
- test/core/book/read-walk.test.ts:333, old `it.runIf(process.platform === "linux")(`, new `it(`.
- test/core/book/read-walk.test.ts:337-344, old: the rootBuf and slash consts and the create loop; new `const outcome = createNonUtf8Names(root);`, then the seam half (walkWithFakeNames(tempDir(), WALK, [FF, FE]) toEqual the same two-entry literal) and the refused guard clause.
- Import additions: doctor.test.ts imports createNonUtf8Names, entriesStartingWithF, fakeNamesEnv, FE and FF from ../helpers/non-utf8.js. read-walk.test.ts adds a `const {...} = await import("../../helpers/non-utf8.js")`, after its vi.mock and its other dynamic imports. Its vi.mock wrapper is untouched.
- test/build/no-skip.test.ts: additions only (4 FORMS, 9 planted, 3 negatives, comments).
- No existing `expect` line was changed or removed: `git diff -U0 main` shows `-` lines only for the runIf wrappers, `const linux`, and the create-loop lines. Branch (a) lines are byte-identical, with no re-indent. test/build/root-guard.test.ts is untouched (57-60 unchanged). Owner sign-off needed: none. No change was stopped.

## Gate (non-root, uid 1000)
- npm ci: ok. npm run lint: 0. npm run typecheck: 0. npm run build: 0.
- npx vitest run --coverage --coverage.reportOnFailure=true: exit 0, 220 files, 4823 passed, 0 skipped, 0 todo, lines 98.95%.
- npm test (vitest run --coverage, with the reporter): exit 0, 4823 passed, 0 skipped, no guard line, 78.5 s.
- node scripts/check-licences.mjs: ok. node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- git grep -n runIf -- test: 14 hits, all in test/build/no-skip.test.ts (patterns, planted cases, negatives).
- With GITHUB_ACTIONS=true and the agent env unset (so configDefaults.reporters includes github-actions): skip-guard.test.ts 9/9, exit 0.
- No file timed out under load, so no re-runs were needed.

## Full-run exit behaviour of the reporter
- M1: I added test/zz-dev99-mut.test.ts, a test with `{ skip: off }`, where off is computed at run time. The static guard does not see this form. Full `npm test`: exit 1, 4823 passed | 1 skipped, the exact line `the test run reported skipped or todo tests, and a skipped test is a failure (owner ruling R5)`, then `  skipped: test/zz-dev99-mut.test.ts > dev99 mutation`. File removed.
- A filtered developer run (`-t "own text"` on no-skip.test.ts, 60 filtered-out tests): exit 0, no line.

## Mutations (each reverted; the tree is clean at HEAD)
- M2: a temp copy of read-walk.test.ts with its first `it(` turned into an it-dot-skip call, in test/core/book/. Static scan red ("test/core/book/zz-dev99-copy.test.ts:143"), and the reporter listed the skipped test; exit 1.
- M3: the reporter entry dropped from vitest.config.ts. T6 (a), (b), (c), (d), (h), (i) red; (e), (f), (g) green.
- M4: the reporter counts filtered-out tests (the filter line removed). T6 (g) red only.
- M5: a runIf put back on read-walk.test.ts. Scan red ("test/core/book/read-walk.test.ts:340").
- M6: fake-names.mjs injects nothing. Both seam halves red (doctor criterion 23 and walk).
- Refused branch, exercised on Linux: createNonUtf8Names forced to "refused" through a temp env hook. Both tests pass through the seam half and the guard clause (2 passed, exit 0 in a -t run). The hook was reverted. The classifier's refusal half is unit-tested: EILSEQ on darwin is refused; EILSEQ on linux throws "the Linux volume refused a non-UTF-8 name"; EACCES is named; a mixed outcome is named "66 ff: created, 66 fe: EILSEQ"; an error with no code is named.

## Still UNKNOWN - verify
- The macOS create errno (EILSEQ is expected). The first CI run answers it; any other outcome fails red by (c).
- The seam on the Node 24.11.0 leg (--import and syncBuiltinESMExports both predate it).
- The child configs in skip-guard.test.ts get env {PATH, HOME} only, so in a child configDefaults.reporters is ["default"]. (i) compares in the parent process.
