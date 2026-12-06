---
id: 20261130T011713Z-software-engineer-decision-ce8dff28
kind: decision
by: software-engineer
at: 2026-11-30T01:17:13.991Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-088
supersedes: 
seal: sha256:0783b8738e954d535c1f06ce849e70ba923ed40206430b2a92f9f3c29bff7047
---

Software Engineer (senior), subtask cap-009-dev, 2026-11-30. Branch grugops/ticket-to-pr-CAP-009 (based on ba6a8ac). Plan: Tech Lead note b4663efc. Outcome: STOPPED during C1 discovery. One test outside the planned integrity classes flips. Per the dispatch rule I edited no existing test and did not continue.

## Commits
- 78d4e4e: C1-T0, CAP-088. Green. committedCount runs `cat-file -s HEAD:.capdesk/ledger.jsonl`, checks the size with the strict parseBlobSize, then reads the blob as a Buffer with maxBuffer N + 1 and counts the non-empty LF segments. Any failure gives 0. Through git(), with no time limit. Both functions are exported for the test.
- 1d37129: WIP for C1-T1 to T4. NOT GREEN and not a checkpoint; it is kept so the work is not lost (a patch copy is in the session scratchpad as c09-c1-wip.patch). Contents:
  - git.ts: gitRead takes an optional maxBuffer (default 64 MiB). headRecord (ls-tree parse) is extracted from headBlob, whose behaviour is unchanged. Adds headLedger(root, disk, slack), which follows the 5 steps of rule f, and the exported HEAD_LEDGER_SLACK_BYTES.
  - scan.ts: headBytes also takes "too-short". Following A1, checkChain runs on the disk first, and only an intact disk gets the no-line CHAIN_BROKEN with the fixed message. Adds stripFinding.
  - doctor.ts: outOfBandScan(root, slack) is the shared scan: headState, the ledger read, headLedger (A2: an unreadable ledger counts as 0 bytes), checkInstall, scanBook. It returns head, gitFailed, chain and the ordered findings. doctor() uses it and then reads the config.
  - writer.ts: step 2a in onLockedBook, in the Q1 shape (blocking findings in errors[], lock warnings then one OUT_OF_BAND_PENDING; a git failure never refuses). Adds the exported OUT_OF_BAND_PENDING warning.
  - codes.ts: OUT_OF_BAND_PENDING (warning) and NOT_ADOPTABLE (error, exit 2). docs/commands.md has their two table rows.
  - The adopt mode of onLockedBook is NOT built yet (moved to C3, where its tests are).

## Red-first evidence
- C1-T0: git-committed-count.test.ts on ba6a8ac code. 88-2 failed for the planned reason: the commit held [ledger, new.txt, unknowns.yaml], so the hand edit was swept in. 88-1 and parseBlobSize failed because the functions did not exist yet. All 5 pass after the fix. At 78d4e4e the existing writer, git and book tests pass unedited: 21 files, 262 tests (88-3).
- C1: test/cli/out-of-band-write.test.ts had 19 of 26 red before step 2a (criteria 4, 12 dir guard, 13, 14 case 1, 15, 17 case 1, all 10 R-078-2 tampers, registry, NFR-14). Writes went through, and the BOM tamper ended GIT_FAILED.
- C1: rule-f.test.ts had 4 of 6 red, and step2a.test.ts had 5 red (no `cat-file -s`, no proof, the ledger blob read on the healthy path, no step 2a calls).
- With the WIP: those 3 files and git-committed-count pass, 50 of 50.

## Criteria status
- Covered by tests at 1d37129 (WIP):
  - OW: criteria 4, 5, 12 (write halves), 13 (child process, 10 s bound, FIFO release in afterEach), 14 (both cases), 15, 16, 17 (both cases); R-078-2 x10; the garbage-ref pin (exit 1 GIT_FAILED, no OUT_OF_BAND_PENDING); the registry writer test; NFR-14 markers.
  - RF: criterion 21 doctor and scan bullets, A1, A2.
  - S2: criterion 21 failure seams; 5 calls on the healthy path and 6 when the proof fails, each with timeout 10000 and SIGKILL.
  - CAP-088: 88-1, 88-2 and 88-3 green at 78d4e4e. 88-4 still needs the gate.
- Left:
  - criteria 1, 2, 3, 6 to 9, 12 (adopt half), 18, 19 and 20 (C3);
  - criteria 10 and 11 (C2-T5);
  - C2-T5b, the CAP-062 [scan] clauses (batch 15 is not on local main: `git log main` head is ba6a8ac);
  - C4-T11 (J7) and C4-T12 (docs);
  - G1 (the ledger-replay adopt branch);
  - the full gate.

## Discovery (C1, with the WIP in place): 55 flips in 19 files
- D1 registry (2 tests), test/core/codes.test.ts:
  - `toHaveLength(55)` must become 57;
  - the warning list in "uses upper snake case" gains OUT_OF_BAND_PENDING. The plan named only the count assertion, so this second assertion is a deviation, but it is the same registry change.
- Class A by reason (51 tests): a blocking finding is seeded before a write, and step 2a now refuses first.
  - In the plan's candidate files: cap078-qe (16), ledger-not-json (2), ledger-surrogate (1), ledger-surrogate-qe (1), cap076-qe (5), ledger-nonregular (3), writer.test (2), book.test (2, the write half of criterion 10), book-qe3 (2), store.test (2).
  - In files NOT on the candidate list, same reason:
    - test/cli/approval-qe (1) and test/cli/approval (2): approval_mode edited in the config;
    - writer-approval (1) and writer-approval-unchanged-qe (2): an invalid config;
    - cap015-qe (3): state.yaml hand edit, a schema-failing head, positions/ as a symlink giving FILE_UNTRACKED instead of PATH_REFUSED;
    - cap067-qe (2): an oversized head and an oversized state.yaml;
    - cap080-qe (4): a head with lstat EACCES or EIO, a missing head, and the 0002 lstat case.
- OUTSIDE classes A, B and C (2 tests), and the reason I stopped: test/core/book/writer-append-line-qe.test.ts, "canonicalJson per write (perf ruling 80b00245)", both the ungated and gated cases.
  - The test asserts that the ledger's canonicalJson calls per applyChanges are exactly 2.
  - Step 2a's checkChain runs rule c (canonicalJson of each line) and rule d (canonicalJson of the body), so a fresh one-line book now shows 4. The count grows by 2 per ledger line.
  - This is inherent to ADR-0011 step 2a ("each write runs a doctor scan"), but it conflicts with the CAP-072 perf ruling 80b00245.
  - Decision needed from the Tech Lead/QE (and the perf ruling's owner). For example: narrow the assertion to writeChangeSet's own calls (the entry body and the entry), or amend the ruling for step 2a.
- Class C: no flip. git-read.test.ts, doctor-seam.test.ts and cap008-doctor-qe3.test.ts stay green with the shared scan. All doctor, scan, git and chain tests pass unedited (17 files, 213 tests, run before the writer change).

## Deviations
- The CAP-088 fixture appends entries with the core's makeEntry and appendEntry and makes one hand commit. It does not use applyChanges under autocommit false. The ledger is still chain-valid and over 1 MiB. Measured: 947 ms for the fixture plus the commit.
- committedCount and parseBlobSize are exported, so 88-1 can assert exactly n.
- headBlob's ls-tree parse is extracted into headRecord, shared with headLedger. headBlob's behaviour is unchanged.
- The adopt mode of onLockedBook moves from C1-T3 to C3.
- The garbage-ref pin records exit 1 GIT_FAILED, as expected.

## Not checked
The full gate was not run because work stopped mid-plan; the WIP head is red by design. N1 to N4 are not measured, apart from the step 2a git call count (+5 on the healthy path, +6 when the proof fails, in S2). Security still has to rate the tree-ledger edge of committedCount (it now counts 0).
