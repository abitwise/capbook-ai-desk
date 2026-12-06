---
id: 20261130T084432Z-software-engineer-decision-ba71fc35
kind: decision
by: software-engineer
at: 2026-11-30T08:44:32.777Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-082
supersedes: 
seal: sha256:ed11abc31ca247dae0deecbf4c1fbc76f0c7326e5fce8fbcff0cbcadf129af9d
---

Software Engineer (senior), subtask cap-009-dev6, 2026-11-30. Integration round: CAP-009 merged with local main fbe71ac (CAP-082, CAP-073). Branch grugops/ticket-to-pr-CAP-009, f4192cb -> 07fc6a3. Not pushed; main untouched. No src change (Security's src review at 7f98d52 still covers all src).

## Commits
- 9f2b21b merge: main fbe71ac into the branch, no textual conflict.
- 07fc6a3 test: harness/fixture changes in the two CAP-082 files (no assertion changed) plus a new CAP-009 file test/core/book/cap009-cap082.test.ts.

## Diagnosis of the 10 failures
Root cause, all 10: step 2a (guarded writes, ADR-0011) and the read-side scan (reads) run outOfBandScan before the command's own logic. scanBook lists positions/ once in walkBook, and once more per ledgered positions/ file through hashBookFile -> locate. The CAP-082 seams fault from the first listing of the folder, so the scan met the fault, not the store or diff.
- cap082-unlisted criterion 1 (6 cases, :124 and :144). Combined code returns the step 2a refusal: errors [FILE_UNTRACKED positions "the directory cannot be listed (<ERRNO>)" (core hint), FILE_MISSING per ledgered positions file "the ledgered file cannot be reached (<ERRNO>)"], warnings [OUT_OF_BAND_PENDING]. Nothing is written and no second 0001 exists. Case 2 (the hand-placed 0001 with no record) would block at step 2a anyway, on an untracked core file.
- cap082-qe store (3 cases, :160, listings 3 vs 2). The scan's walk used the one good listing, then both hash locates failed: errors were 2x FILE_MODIFIED "the ledgered file cannot be read (<ERRNO>)" plus OUT_OF_BAND_PENDING. The store never ran.
- cap082-qe positions diff with positions: null (:234, listings 1 vs 0). That 1 listing is the read-side scan's walk. The diff itself never lists, and its errors were still [POSITIONS_HEAD_NONE].

## Which behaviour is right
The product is right; the CAP-082 test assumptions were stale.
- ADR-0011 puts step 2a after the lock and before the config and the command's own logic.
- ADR-0004 "Exact names" says: a ledgered path below a directory that cannot be listed is FILE_MISSING, and the entry in the way is reported at its own path (FILE_UNTRACKED when it is not ledgered).
- The write refusal carries every blocking finding in doctor order, plus the one OUT_OF_BAND_PENDING.
- NFR-10 holds: refused before any write, 0 bytes changed, no second 0001.
- CAP-082's single FILE_MODIFIED is the store's and the read path's own refusal (candidates()). It still holds when the store's own listing is what fails: a fault that starts after the scan, which is the intermittent case. Making the scan emit CAP-082's FILE_MODIFIED instead would contradict ADR-0004's doctor table, which doctor shares.
- A read lists positions/ in its scan by design, because every read command runs the read-side scan (ADR-0011). The "never listed" claim is about positions diff's own logic.

## Resolution (fixtures/harness only; no assertion changed)
- Both CAP-082 files: the seam gains a pass-through count. scanListings(root, kind) measures how many times outOfBandScan lists the folder, and armAfterScan lets that many listings pass uncounted before the fault and its count start. Fault and count then apply to the command's own listings, as each test's comment says.
- Where armAfterScan is used:
  - cap082-unlisted: criterion 1 (both cases).
  - cap082-qe: the store case, the no-argument head-read diff case, the 9 "<V1> <V2> after N" cases, and the positions: null case.
  - Why the head-read and "after N" cases: they passed, but for the wrong reason. The scan used up the good listings (3 on bookV1V2), so the intermittent paths they name were never reached. They now are, and they pass.
- Criterion 1 case 2: the hand-placed 0001 is recorded with recordHandEdit, the class B precedent (state.yaml stays positions: null).
- New test/core/book/cap009-cap082.test.ts, 12 cases x EACCES/EIO/ESTALE. It pins the case where the folder is unlistable from the scan on:
  - storeScopedVersion on V1+V2: exactly the step 2a refusal above, 1 listing, nothing written.
  - positions: null with a recorded 0001: step 2a refusal, no second 0001.
  - A fault after the walk: 2x FILE_MODIFIED "cannot be read", 3 listings.
  - positions diff with no argument: exit 2, errors exactly CAP-082's one FILE_MODIFIED, warnings exactly the 3 OUT_OF_BAND_PENDING scan findings. No marker, scandir text or root path leaks.
- cap082-qe.test.ts was not prettier-clean on main already. I kept my edit minimal and did not reformat it (reformatting would touch two assertion lines).

## Gate at 07fc6a3 (worktree)
- npm ci ok; lint 0; typecheck 0; build 0.
- vitest --coverage (load 6.5 to 17): 186 files, 3750/3750 passed, exit 0. Statements 98.38%, branches 94.89%, functions 99.72%, lines 98.98%. No load-sensitive rerun needed.
- check-licences ok; skip-integrity --skip-count 0: no findings, exit 0.

## For QE / owner
- No proposed assertion change.
- Integrity edits for review (test_integrity: warn): the seam harness in cap082-unlisted and cap082-qe, and the recorded 0001 in cap082-unlisted criterion 1 case 2.
- Not checked: a real 0300 folder (seam only, as in CAP-082).
