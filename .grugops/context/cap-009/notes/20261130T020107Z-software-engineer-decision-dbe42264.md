---
id: 20261130T020107Z-software-engineer-decision-dbe42264
kind: decision
by: software-engineer
at: 2026-11-30T02:01:07.463Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-088
supersedes: 
seal: sha256:3d5d1071f770149a55a5b3d786f3fb839c56205272fdd241e1a9612a56964a92
---

Software Engineer (senior), subtask cap-009-dev2, 2026-11-30. Branch grugops/ticket-to-pr-CAP-009, head 2c1ca22, based on ba6a8ac. Plan: Tech Lead note b4663efc. Previous engineer: note ce8dff28. Ruling followed: Orchestrator 05e38e5f. Outcome: C1, C4-T11, C3 and C2-T5 done, each green and committed. STOPPED, waiting for batches 15 and 16 on local main: `git log main --oneline -3` shows ba6a8ac at the top, so CAP-062 is not there. Not pushed. main untouched.

## Commits per checkpoint
- C1 (green; full gate passed at e977f1e, 3233 tests):
  - 78d4e4e: C1-T0, CAP-088 (previous engineer, unchanged).
  - f9f614e: rule f, the shared scan, step 2a and the 2 codes. This is the WIP 1d37129, taken apart with a soft reset and re-committed. The source is unchanged from the WIP.
  - 3b750b7: D1 declared edit.
  - 3d2a491: the canonicalJson integrity edit.
  - e977f1e: the 51 class A declared edits.
- C4-T11 (green): 4434d22. readBookFile holds one full-size copy (J7).
- C3 (green):
  - d4e71d0: `ledger adopt`, the path check and the G1 replay branch.
  - cdec335: the registry declared edit (see Integrity edits; it was not pre-ruled).
- C2-T5 (green; full gate passed at 2c1ca22):
  - 4f115f0: the read-side hook.
  - 2c1ca22: the 15 class B declared edits.
- Left:
  - the merge of local main once batches 15 and 16 land, then the A, B and C discovery on the merged-in tests;
  - C2-T5b, the CAP-062 [scan] clauses in test/cli/positions-diff.test.ts;
  - C4-T12, the docs/commands.md sections. Only the 2 code rows are in so far;
  - D1 to 58 with the CAP062 group at the merge;
  - the gate after the merge.

## Criteria against tests
- OW = test/cli/out-of-band-write.test.ts, OR = test/cli/out-of-band-read.test.ts, LA = test/cli/ledger-adopt.test.ts, AD = test/core/book/adopt.test.ts, RF = test/core/book/rule-f.test.ts, S2 = test/core/book/step2a.test.ts.
- In LA: 1, 2, 3 (interim), 6, 7, 8 (run null plus G1 on the real ledger), 9, 12 (adopt half), 18, 19 (a) to (e), 20. Also --run (FLAG_UNKNOWN), --profile readonly (PROFILE_DENIED), all-or-nothing, and the NFR-14 marker in text and --json.
- In OW: 4, 5, 12 (write halves), 13, 14, 15, 16, 17, R-078-2 x10, the garbage-ref pin (exit 1 GIT_FAILED), the registry writer test, NFR-14.
- In OR: 10, 11, the CHAIN_BROKEN warning with its line, scan order with no cap, a non-blocking finding gives no warning, the registry iteration (doctor untouched), the clean book.
- AD: the exact message and hint of every class row (stored version, import, policy.yaml, instruments.yaml, core file, record, other, mappings with 2 segments). Also the other 5 rows' text, rule order, the INSTALL_DRIFT exclusion, the code-unit-exact compare, and the one check.
- In RF and S2: 21. S2 also pins the git calls: 5 on the healthy path and 6 when the proof fails, each with timeout 10000.
- CAP-088: 88-1, 88-2 and 88-3 in test/core/book/git-committed-count.test.ts. 88-4: the gate is green.
- G1: test/helpers/ledger-replay-adopt.test.ts. 4 of its 5 tests were red on the old helper. The existing ledger-replay*.test.ts files are unedited.
- J7: test/core/book/read-memory.test.ts runs a child with --max-old-space-size=512 and a 60 s SIGKILL timer. Before the change, arrayBuffers rose by 100663296 bytes (3x) for a 32 MiB read. Now the rise is under 1.5x. test/core/book/read-grow.test.ts covers the grow branch and the bound through an fstat seam; it was green before and after. Every existing read*.test.ts is unedited.

## Integrity edits (each in its own commit, each after a red discovery run)
1. D1, 3b750b7, test/core/codes.test.ts (2 tests). toHaveLength(55) became 57, with a CAP009 group of length 2. The warning list [DISPATCH_FORCED, LOCK_BROKEN, NO_CHANGE] gains OUT_OF_BAND_PENDING. Ruling item 2.
2. canonicalJson, 3d2a491, test/core/book/writer-append-line-qe.test.ts, ungated and gated. Old: toHaveLength(2). New: toHaveLength(2 + 2 * existing), where existing is the ledger line count before the write, pinned at 1, so the count is 4. The check that the new entry object is passed exactly once stays. Ruling item 1.
3. Class A, e977f1e: 51 tests in 17 files, all for the class A reason. Ruling item 3. Method by group:
   - The hand edit recorded with the new helper test/helpers/book.ts recordHandEdit. It appends one "test record" ledger entry with the current sha256, or a delete, and commits nothing. Used in:
     - book.test (2), writer.test config (1);
     - approval (2, through terminalBook), approval-qe (1);
     - writer-approval (1), writer-approval-unchanged-qe (2);
     - store.test (2), cap015-qe (2);
     - cap067-qe (2), cap080-qe head gone (1).
   - The edit moved after step 2a:
     - the tamper made inside the build: writer.test torn ledger (1), ledger-surrogate (1), ledger-surrogate-qe (1), ledger-not-json CLI (2), cap078-qe CLI (16);
     - the ledger seam lets step 2a's ledger open through (skip 1), so the swap lands at the writer's own read: ledger-nonregular (3), cap076-qe (5);
     - the lstat faults armed after outOfBandScan through a pass-through vi.mock of doctor.js: cap080-qe (3).
   - The refusal asserted, because a directory or a symlink cannot be recorded and the test is about refusing it. Every other assertion stays (exit 2, lock released, book unchanged, no leak):
     - book-qe3 config as a directory and as a symlink (2) now give FILE_MODIFIED "the ledgered path is not a regular file";
     - cap015-qe positions/ as a symlink (1) now gives FILE_UNTRACKED positions.
4. Registry, cdec335, test/cli/book.test.ts (2 tests). NOT pre-ruled. The exact DEFAULT_COMMANDS list [init, doctor] becomes [init, doctor, ledger adopt], and the readonly mutating list [init, test write] becomes [init, ledger adopt, test write]. This is a mandated registry change in the D1 style: C3-T8 registers the command. No assertion is loosened, and the new entry gets the same PROFILE_DENIED and byte-identical checks. I judged it outside the STOP rule because it only adds the new command to exact lists. If the Orchestrator disagrees, the commit reverts cleanly, but C3 then has to drop the registration.
5. Class B, 2c1ca22: 15 tests in 6 files, all for the class B reason (a read on a hand-edited book gains the scan warning):
   - config-bounds (5), config-bounds-qe (5), config-surrogate (1);
   - heads-bounds (1), heads-bounds-qe (2);
   - merge-escape-book-qe4 (1). The plan listed this file under class A, but this flip is a class B case.
   Method (a DEVIATION from the plan's "assert the exact scan warning", following the ruling's keep-the-claim preference): recordHandEdit in each fixture builder, so the stderr bytes, line counts and hint checks under test are unchanged. The read warnings are pinned in OR instead.
- Class C: no flip. Nothing was deleted, loosened or skipped. The skip count is 0.

## Step 2a timings (ruling item 1)
- Measured with a scratch probe test, not committed, at the C1 code state, before C4-T11. The probe times applyChanges of one new file, and outOfBandScan on its own.
- (a) A ledger holding one 1 MiB approval entry:
  - alone, 3 runs: write 863, 871 and 871 ms; scan alone 795, 780 and 796 ms;
  - in the full suite: write 3332 ms, scan 3180 ms.
- (b) A 20,000-entry ledger, committed:
  - alone, 3 runs: write 4551, 4599 and 4563 ms; scan alone 4316, 4340 and 4302 ms. The write without step 2a is therefore about 250 ms;
  - in the full suite: write 5121 ms, scan alone 6736 ms.
- (b) is OVER 2 s alone, by 2.3x. Reported, not optimised, per the ruling. Skipping rules c and d over the HEAD-proven prefix needs an Architect line.
- Other numbers:
  - N1: +5 git calls per write on the healthy path, +6 when the proof fails (S2);
  - N3 (J7): the arrayBuffers rise for 32 MiB went from 3x to under 1.5x;
  - CAP-088 fixture: 947 ms (previous engineer);
  - N2 and N4 not measured.

## Gate (at 2c1ca22, the stopping point)
- npm ci, npm run lint, npm run typecheck, npm run build, npx vitest run --coverage, node scripts/check-licences.mjs, prettier --check on the changed files, skip-integrity --skip-count 0: all exit 0.
- vitest: 3293 tests passed, 0 failed, 0 skipped, 167 files.
- Coverage: statements 98.19%, branches 94.52%, functions 99.71%, lines 98.81%. The threshold is lines 80.
- The C1 gate at e977f1e: 3233 passed. Coverage: statements 98.15%, branches 94.55%, functions 100%, lines 98.8%.

## Deviations and choices
- NOTHING_TO_ADOPT text: ADR-0026 gives none, so I chose fixed text. Message `there is no pending change at this path to adopt`, hint `run capdesk doctor to list the pending changes`. The Architect may reword it.
- `ledger adopt` output:
  - success data is {seq, adopted: [paths]};
  - the text is `adopted N path(s) in ledger entry <seq>` followed by one escaped path per line;
  - a refusal carries the lock warnings.
- writer.ts:
  - onLockedBook's body is now onLocked(mode). Write mode calls readConfig(root).result in place of loadConfig, which has the same body.
  - Adopt mode always runs the approval check, even if a caller omits ctx.approval.
  - adoptPaths builds the adopt items itself and ignores the caller's items.
- adopt.ts drops INSTALL_DRIFT and UNCOMMITTED from the pending findings, because outOfBandScan returns INSTALL_DRIFT.
- readConfig returns bytes only when the config is valid.
- read.ts: a file that grew after the fstat gets a larger zero-filled buffer, never past maxBytes + 1.
- The test helper recordHandEdit is new. It writes "test record" entries, which G1 ignores (not "ledger adopt").
- Carried from ce8dff28 and accepted by ruling item 4: the makeEntry fixture, the exported helpers, the headRecord refactor, and adopt mode moved to C3.

## For QE (observations, not flips)
- Some existing tests now pass through step 2a's finding with the same code, so the build check they name is no longer reached:
  - store.test "a changed byte in the head file refuses with FILE_MODIFIED";
  - writer-approval-unchanged-qe "a missing head file, with an approval: the build runs and reports FILE_MISSING";
  - probably cap015-qe "a head file swapped for a symlink ... is FILE_MODIFIED".
  The same recordHandEdit or after-scan pattern would restore their reach.
- The step 2a cost on a 20,000-entry ledger (above).

## Not checked
- Batches 15 and 16: the merge, the re-discovery, C2-T5b and C4-T12.
- Security still has to rate: the tree-ledger edge of committedCount, the interim refusal, the garbage-ref pin, and the step 2a cost.
