---
id: 20261129T195449Z-software-engineer-decision-2ec426c6
kind: decision
by: software-engineer
at: 2026-11-29T19:54:49.659Z
verified_by: 
confidence: high
refs:
  - CAP-008
supersedes: 
seal: sha256:bcd60b9b6a8676f96c5268a4047f420362e6b96e70d36d52449cc871058faa0f
---

Software Engineer (senior), subtask cap-008-dev, CAP-008 `doctor`. Built to the Tech Lead plan 20261129T191842Z-tech-lead-decision-df5818f9 (tasks T1 to T8). Branch `grugops/ticket-to-pr-CAP-008`, from local main a5ee32c, head 2af47cd. Not pushed, not rebased. Main has since moved to 46df4f9 (CAP-063). `git merge-tree --write-tree main HEAD` is clean (tree 4d9284b). Every changed src file lints clean under main's eslint.config.js (CAP-063 rules).

## Commits (a5ee32c..2af47cd)
- 33e12fe T1 read.ts: walkBook, hashBookFile, one private opener.
- f9ccae7 T2 chain.ts (rules a to f, approval shape, gf-arch37); paths.ts exports spellingFault and SCRATCH_DIR.
- 731d4d2 T4 git.ts: gitRead, headState, headBlob.
- 88360d5 T5 config.ts: loadConfig on readBookFile, readConfig, criterion 30, R3. Holds 3 declared edits (see below).
- c779e2d T8 codes.ts: 5 codes; docs Codes rows. Holds the codes.test.ts declared edit.
- f849c64 T3 scan.ts, and test/helpers/doctor.ts.
- 9733f49 T6/T7 doctor.ts, open.ts notABookEntry, commands.ts doctorCommand and `diagnoses?`, main.ts bookGate. Holds the book.test.ts declared edit.
- 1dd782a T8 docs/commands.md: the doctor section and the Book checks sentences.
- 2af47cd in-process install-check cases (coverage of doctor.ts branches).

## Files (24, exactly the plan's list)
src: core/book/{read,chain,scan,git,config,doctor,paths,open}.ts, core/codes.ts, cli/{commands,main}.ts. docs/commands.md. New tests: test/core/book/{read-walk,chain,scan,git-read,config-read}.test.ts, test/cli/{doctor,doctor-seam}.test.ts, test/helpers/doctor.ts. Declared edits: test/core/codes.test.ts, test/cli/book.test.ts, test/core/book/config-race-qe.test.ts, test/core/book/config-race.test.ts. `git diff a5ee32c..HEAD --stat -- test/` shows 12 files: the 8 new plus the 4 declared.

## Criteria to tests
- 1, 2, 5, 6, 7: test/cli/doctor.test.ts. 1 also checks the text line `no findings (1 ledger entries, 6 ledgered paths)`.
- 3, 8, 9, 10, 11, 12, 13: doctor.test.ts for the CLI result. test/core/book/chain.test.ts covers the rule edges. 13's "not opened" is in scan.test.ts and doctor-seam.test.ts.
- 4: doctor.test.ts, with one fixture per code. See deviation D1 for the INSTALL_DRIFT fixture.
- 14: doctor.test.ts (a symlinked ledger; a symlinked .capdesk). config-read.test.ts covers the R-066-2 half.
- 15: doctor.test.ts (a symlink, a strategy.md symlink, a socket). scan.test.ts covers the stubbed character device and the open recorder.
- 16, 17: doctor.test.ts.
- 18: doctor.test.ts. The mode-000 cases are skipIf(root). The FIFO "not opened" checks are in scan.test.ts and doctor-seam.test.ts.
- 19, 20, 21, 22, 24: doctor.test.ts.
- 23: doctor.test.ts. The non-UTF-8 case is runIf(linux). The raw-byte order is also covered in scan.test.ts (orderFindings) and read-walk.test.ts.
- 25: bullet 1 in doctor.test.ts. Bullet 2: every runDoctor call asserts that fullSnapshot (lstat-driven, .git included, type, mode, mtime, bytes, link target) is equal before and after the run. Bullet 3: git-read.test.ts, with a recorder over doctor on book A, book B and an unborn repository.
- 26: doctor.test.ts. The recorder halves are in scan.test.ts and doctor-seam.test.ts.
- 27: codes.test.ts.
- 28: doctor.test.ts, scan.test.ts and read-walk.test.ts.
- 29: doctor.test.ts (65537 and 65536 bytes) and doctor-seam.test.ts (bytes read, AGENTS.md opens). See D2.
- 30: config-read.test.ts (EOPNOTSUPP and ENXIO stubs, ELOOP, ENOENT) and the declared edit to config-race-qe.test.ts (a real socket).
- S1 trigger 4 containment: git-read.test.ts, doctor-seam.test.ts, doctor.test.ts (a forged LF path, and a mode-000 LF-named directory) and read-walk.test.ts.
- core.fsmonitor: git-read.test.ts. The marker is absent after doctor runs. A control case shows that `git status` does run the hook. This closes the gf-arch24 UNKNOWN for rev-parse, ls-tree and cat-file.

## Declared test edits (hunks)
1. test/core/codes.test.ts (commit c779e2d):
   - adds `const CAP008 = ["CHAIN_BROKEN","FILE_UNTRACKED","INSTALL_DRIFT","OWNER_EDIT","UNCOMMITTED"]`;
   - the first test's title gains ", the 3 approval codes and the 5 CAP-008 codes";
   - adds `expect(CAP008).toHaveLength(5)`;
   - `toHaveLength(49)` becomes `toHaveLength(54)`;
   - the union gains `...CAP008`.
   It also adds one new test, "criterion 27: ...": the 7 doctor codes are error exit 2 and documented once, and GIT_FAILED keeps exit 1. Nothing else in the file changed.
2. test/cli/book.test.ts:151 (commit 9733f49): `toEqual([["init", false, true]])` becomes `toEqual([["init", false, true], ["doctor", true, false]])` (prettier splits it over 4 lines). The opensBook loop covers doctor unedited.
3. test/core/book/config-race-qe.test.ts:223 (commit 88360d5):
   - the title "... the open error is rethrown, as other errnos are" becomes "... it is not a regular file (CAP-008 criterion 30)";
   - the comment now says criterion 30 maps ENXIO and EOPNOTSUPP to not regular;
   - the try/catch with `expect(result).toBeUndefined()` and the errno check is replaced by `expect(loadConfig(root)).toEqual(REFUSED)`;
   - `h.fds.size` 0 and `h.bytesRead` 0 are kept.
4. config-race-qe.test.ts:249 and :257 (commit 88360d5):
   - the titles drop ", and rethrows that error";
   - `expect(() => loadConfig(root)).toThrow(h.fstatThrows)` (and `h.readThrows`) becomes `expect(loadConfig(root)).toEqual({ok:false, errors:[{code:"CONFIG_INVALID", message:"the config file cannot be read (EIO)", file: CONFIG_FILE}]})`;
   - opens 1 and closes 1 are kept.
5. test/core/book/config-race.test.ts:176 (commit 88360d5):
   - the title "any other open error is rethrown" becomes "any other open error is CONFIG_INVALID with its errno (CAP-008 R3)";
   - `toThrow(h.openThrows)` becomes the same CONFIG_INVALID `(EIO)` result.
Edits 4 and 5 go beyond criterion 30's "no other CAP-070 test changes". The BA/PM wording update is still pending (plan section L), and each commit message declares them.

## Red first (each new test run before its code)
- read-walk: 19 of 19 failed (walkBook and hashBookFile missing).
- chain: the suite failed to load (chain.ts missing).
- git-read: 21 of 21 failed.
- config-read: 12 failed and 2 passed. The 2 that passed (ELOOP/ENOENT, and the size bound) already held before the change. The R-066-2 case failed on main: the outside key reached the result.
- codes: 2 failed.
- scan: the suite failed to load.
- doctor.test.ts plus book.test.ts: 42 failed and 20 passed (41 doctor cases plus the registry assertion).
- After T5, the 4 declared CAP-070 tests failed until they were edited.

## Gate (Node 26.12.1, Linux, not root, from a clean `rm -rf node_modules dist coverage`)
- `npm ci`: exit 0.
- `npm run lint`: exit 0. The worktree holds no nested agent worktrees.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.
- `npx vitest run --coverage`: exit 0. 129 files, 2589 tests passed, 0 failed. The coverage report printed: statements 97.88%, branches 93.73%, functions 99.68%, lines 98.54%. doctor.ts lines 94.94%; its dist-bin runs are not measured.
- `node scripts/check-licences.mjs`: ok.
- `npx prettier --check` on all 24 changed files: clean.
- Skip count from `--reporter=json`: numPendingTests + numTodoTests = 0. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings", exit 0.
- No test timed out, so nothing was re-run.

Review greps:
- node:fs and node:child_process imports in src: the base list minus config.ts; chain.ts, scan.ts and doctor.ts are not in it.
- `.message|.stderr|.stdout|.stack` in git, read, doctor, scan, chain and config: 1 hit, the read.ts header comment. It copies no thrown text.
- pathProblems, diskFault, realpathSync, readListedFile, readLedger, appendEntry and takeLock in doctor, scan and chain: 0 hits.
- 65536 in doctor.ts: 0 hits.
- `readListedFile(` 2, `appendEntry(` 2. Trigger (a): the same 4 call sites (init.ts:176, init.ts:189, store.ts:45, store.ts:52). All unchanged.
- New host globals: Buffer and TextDecoder only. No process, no console, no node:util.

## Deviations and readings
- D1 (reading): a listed install path that is absent gives INSTALL_DRIFT naming it, "the installed file is missing". ADR-0004 item 2 does not cover the absent case. A changed listed file is not ignored (Scope: only unchanged listed paths are ignored), so it is INSTALL_DRIFT plus FILE_UNTRACKED at the same path. For that reason criterion 4's "exactly that code and path" INSTALL_DRIFT fixture is the absent AGENTS.md. The changed case is tested separately with both findings. QE/BA may want criterion 4 read this way.
- D2 (criterion 29 byte count): install.json is ledgered in the fixture, so doctor opens it twice. The first open is the install check's bounded read (65537 bytes at most). The second is the scan's streamed hash of a ledgered file (unbounded by ADR-0004 gf-arch32, holding no bytes). The seam test asserts that each descriptor reads at most 65537 bytes. The total is 131074. Nothing is held beyond 65537. Security/QE should confirm this reading of "at most 65537 bytes read".
- D3: in the seam fs-fault table, an lstat throw drops the entry (walk) or reads as missing (locate), which is the read.ts design. The finding there is FILE_MISSING with no errno, not "(EACCES)". The test pins this, and nothing is echoed.
- D4 (shortcut, marked in code): headState treats a readable repository whose `HEAD^{commit}` does not resolve as unborn. A HEAD naming a lost object reads the same way.
- D5: the scan skips `.capdesk/ledger.jsonl` in the untracked comparison. It is the core file that the chain check reads, and no entry lists it.
- D6: `data.paths` counts the ledgered paths in write state; delete states are not counted.
- D7: the message and hint words are mine, pinned in the docs/commands.md doctor section:
  - the GIT_FAILED hint is "check that git is installed and that .git is a git repository; the git checks were skipped";
  - the lock hint is ".capdesk/lock is not a regular file: if no capdesk process is running, remove it";
  - the guard hint is the BOOK_LOCKED guard hint word for word;
  - the hints name `capdesk ledger adopt` (CAP-009, not built yet), the ADR-0011 remedy.
- D8: walkBook decodes with ignoreBOM, so a name starting with EF BB BF keeps its U+FEFF. This is tested.
- D9: chain approval items may be empty and may repeat an equal (kind, id) pair, because buildApproval sorts but does not dedupe. install.json refused-spelling paths give one INSTALL_DRIFT naming install.json, and every other valid listed path is still checked.
- D10: the snapshot also compares mtime, which is stronger than the criterion's "type, mode and bytes".

## Not checked
macOS: EOPNOTSUPP is covered by a stub only. Running as root: the mode-000 cases skip. Node 24. A part-written append that a concurrent reader can see stays UNKNOWN - verify, as in ADR-0004. Risk for a human: D1 and D2 are readings that QE/Security should confirm. The criterion 30 wording for edits 4 and 5 is still with BA/PM.
