---
id: 20261129T111336Z-tech-lead-decision-a57b64bb
kind: decision
by: tech-lead
at: 2026-11-29T11:13:36.846Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
  - CAP-007
  - CAP-015
  - ADR-0005
  - ADR-0026
  - NFR-04
  - NFR-14
  - 20261129T000235Z-tech-lead-decision-6bcd448b
  - 20261129T105646Z-ba-pm-decision-ec1aa826
  - 20261129T110045Z-architect-design-decision-59bf561b
  - 20261129T101335Z-architect-design-decision-54528164
supersedes: 
seal: sha256:4b72c644262c995bc4daba12bfee4acde308d857950e2401e2e93d186d0d6e53
---

Tech Lead plan amendment, CAP-008 `doctor` (Workflow 04 step 2), subtask cap-008-tl7, 2026-11-29. This note amends plan gf-tl6 (note 20261129T000235Z-tech-lead-decision-6bcd448b). It does not replace that note: every part of gf-tl6 not named below stands.

Result: dispatchable, NO split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2), the same sum and level as gf-tl6. Rule 6 (8-12) gives senior; rule 7 (F3 = 2) agrees.

Sources read:
- ticket memory-bank/plans/tickets/CAP-008.md (criterion 28 and the gf-plan24 scope bullet);
- BA/PM gf-plan24 note 20261129T105646Z-ba-pm-decision-ec1aa826;
- Architect gf-arch29 note 20261129T110045Z-architect-design-decision-59bf561b, and the ADR-0004 "(gf-arch29)" lines (Status, the doctor paragraph, item 2, item 6, Alternatives, Consequences, Rollback);
- Architect gf-arch26 note 20261129T101335Z-architect-design-decision-54528164 (R1, R2);
- Orchestrator notes in cap-008: 9ca72ff7 (sequencing: CAP-015 owns read.ts), 02fc9291 and 19c76528 (routing);
- cap-015 notes 05ea8f44, 43365587 and 6d020053 (CAP-015 now stacked on acfd594, head 3bf0359 on branch grugops/ticket-to-pr-CAP-015-r3);
- cap-007 notes 5cc3955f and 53d0c516 (the G1/G2 hand-off, src/cli/commands.ts initCommand only, from d3a2bba).
Code checked with git show: grugops/ticket-to-pr-CAP-015-r3 src/core/book/read.ts (EntryKind, DirEntry {name, kind}, listDir, readBookFile, no io seam) and src/core/codes.ts (FILE_MODIFIED and FILE_MISSING registered, error exit 2); grugops/ticket-to-pr-CAP-007 at d3a2bba src/core/book/paths.ts (LOCK_FILE, BREAK_FILE, SCRATCH_DIR) and src/cli/commands.ts (CommandSpec line 29, initCommand line 59, DEFAULT_COMMANDS line 94).

## A. Criterion 28: the plan changes (ADR-0004 gf-arch29)

T1 (read.ts, walkBook):
- `.capdesk/lock` leaves the skip set. The skip set is now the root `.git` and `.capdesk/scratch` only.
- Parameter shape (my choice, the ADR leaves it open): `walkBook(root, {skip, listOnly}, io?)`. `skip` holds exact book-relative paths that are neither yielded nor descended. `listOnly` holds exact paths that are yielded with their lstat kind and never descended, opened, read or followed. The scan passes `listOnly: [LOCK_FILE]` from paths.ts. A `.git` entry in any letter case below the root keeps its built-in "yield, do not descend" handling (R4).
- The match is by exact name, on the raw bytes. `.capdesk/LOCK`, `.capdesk/lock.break` and `.capdesk/lock/` contents are ordinary entries. A lock under a symlinked `.capdesk` is never reached, because the walk does not descend a symlink.
- The lstat that builds the listing is the only call on `.capdesk/lock`. No readlink, readdir or open.
- G/W/T, new cases in test/core/book/read-walk.test.ts (see section C for why a new file):
  - Given a `.capdesk/lock` directory holding `x`, when walkBook runs, then it yields `.capdesk/lock` with kind dir, yields no `.capdesk/lock/x`, and the io recorder shows no readdir and no open of `.capdesk/lock`.
  - Given `.capdesk/lock` as a symlink to an outside file, as a FIFO, and as a dangling symlink, then each is yielded once with kind symlink, other and symlink, and the recorder shows no open of the lock or of the target.
  - Given a regular `.capdesk/lock`, then it is yielded with kind file and not opened.
  - Given `.capdesk/scratch` as a directory holding a file, then nothing under it is yielded (skip set unchanged).

T3 (scan.ts, scanBook):
- At exactly `.capdesk/lock`: kind file gives no finding. Any other kind (symlink, dangling or not; FIFO; socket; device; directory) gives one `FILE_UNTRACKED` with `file: .capdesk/lock`, the ordinary `FILE_UNTRACKED` message class, the lock hint class, and `blocking: true`.
- The blocking rule as written in gf-tl6 ("FILE_UNTRACKED blocks under a core-managed location, not at exactly `.capdesk/lock.break`") already gives true. The engineer keeps that rule and the test pins it.
- On `CHAIN_BROKEN` the lock finding is not reported, like every ledger-derived finding (item 3; gf-arch29 Alternatives).
- `FILE_UNTRACKED` hint classes are now four: core-managed location; the guard hint (`.capdesk/lock.break`); the lock hint (`.capdesk/lock`); any other path.
- Lock hint class (fixed ASCII; the engineer pins the exact words in docs/commands.md): it names `.capdesk/lock`, says it is not a regular file, and says to remove it when no capdesk process is running, then run the command again. No link target, no errno, no interpolation. It must differ from the guard hint, the core-managed hint, the other-path hint and the held-lock BOOK_LOCKED hint ("wait for it to finish").
- G/W/T, new cases in test/core/book/scan.test.ts:
  - Given a fresh book whose `.capdesk/lock` is a symlink to an outside file, a FIFO, a dangling symlink, and (stubbed lstat) a character device, when scanBook runs, then each gives exactly 1 finding, `FILE_UNTRACKED` at `.capdesk/lock` with the lock hint class and `blocking: true`, and the open recorder shows no open of `.capdesk/lock` or of any link target.
  - Given a `.capdesk/lock` directory holding `x`, then exactly 1 finding at `.capdesk/lock`, none at `.capdesk/lock/x`, and no readdir of the lock.
  - Given a regular `.capdesk/lock`, then 0 findings.
  - Given a FIFO `.capdesk/lock` and ledger line 3 torn on book A, then exactly 1 finding, `CHAIN_BROKEN` with `line: 3`.
  - Given `.capdesk/lock.break` as a symlink to an outside file, then exactly 1 finding, `FILE_UNTRACKED` at `.capdesk/lock.break` with the guard hint class and `blocking: false`, and no open of the guard or its target.

T8 (docs/commands.md and the helper):
- docs/commands.md, doctor section: the four `FILE_UNTRACKED` hints, the lock hint word for word.
- test/helpers/doctor.ts `fullSnapshot` needs no change: it is lstat-driven, uses readlink for links, never opens a FIFO, and lists a directory lock's contents as part of the snapshot. It already handles the criterion 28 fixtures (gf-arch29 Consistency).

T7 (test/cli/doctor.test.ts), criterion 28 at the CLI:
- Given a fresh book with no capdesk process running and `.capdesk/lock` replaced in turn by (a) a symlink to an outside regular file holding a marker string, (b) a FIFO no process writes to, (c) a directory holding `x`, when `capdesk doctor --json` runs on each, then each returns within the test timeout, exits 2, and `errors[]` holds exactly 1 entry: `FILE_UNTRACKED`, `file: .capdesk/lock`, with the lock hint. The hint is not equal to any of the three hints from the criterion 23 fixtures (`prices/x.yaml`, `x.txt`, `.capdesk/lock.break`). No entry names `.capdesk/lock/x`. The marker string is in neither stdout nor stderr. The full snapshot is equal before and after, and the outside file is byte-identical.
- Given a fresh book with `.capdesk/lock.break` replaced by a symlink to an outside regular file, then it exits 2 with exactly 1 finding, `FILE_UNTRACKED` at `.capdesk/lock.break` with the guard hint.
- A regular `.capdesk/lock` gives no finding: criterion 25 bullet 1, unchanged.
- Text mode, one run of case (a): the hint line is the lock hint, and `file` goes through the ADR-0007 value escape like every other finding.

## B. Readings R1 and R2 (gf-arch26): confirmed, small plan effect
- R1 confirmed (ADR-0026 gf-arch26). T7 stands as planned: `notABookEntry`, CommandSpec `diagnoses`, bookGate runs only the existence check for doctor. The T7 FIFO-ledger plan test and criterion 14 stand. No change from gf-arch29: a symlinked `.capdesk` gives `CHAIN_BROKEN` with no line, and the lock is never listed (criterion 14 already asserts exactly 2 findings there).
- R2 confirmed with two added clauses: `files` sorted by `path` with byCodeUnit, and no path twice. I keep both. The Architect's open question named "T5". In gf-tl6 the install.json reader is T6 (doctor.ts), and doctor.ts is tested at the CLI layer. So:
  - T6: the R2 shape check adds the sort and duplicate rules. A failure gives exactly one `INSTALL_DRIFT` naming `.capdesk/install.json`, and no listed path is read.
  - Two new cases in test/cli/doctor.test.ts: Given an install.json whose `files` lists `b.txt` before `a.txt` (both valid, both present), then the findings include `INSTALL_DRIFT` naming `.capdesk/install.json` and no `INSTALL_DRIFT` naming either listed path. Given an install.json listing `AGENTS.md` twice with the same sha256, then the same.
  - Also from gf-arch29 Consistency: Given an install.json listing `.capdesk/lock`, then `INSTALL_DRIFT` naming `.capdesk/install.json` (a reserved path fails item 3e) and the lock is not opened. This is a third case in the same test block.
- R3, R4 and R5 stay readings (low, not asked, not ruled). They do not block.

## C. Sequencing: where CAP-008 starts (this changes the gf-tl6 dependency note)
Facts now:
- CAP-007 is not on main. Its branch holds main (merge acfd594, QE commit d3a2bba). H1 to H4 landed there (71f7a75, a6b8fff). The G1/G2 fix (subtask cap-007-r5) changes src/cli/commands.ts initCommand only.
- CAP-015 owns src/core/book/read.ts (Orchestrator 9ca72ff7). Its T1-T7 are done on grugops/ticket-to-pr-CAP-015-r3 at 3bf0359, stacked on acfd594. It registers FILE_MODIFIED and FILE_MISSING. It created test/core/book/read.test.ts.

What changes in the plan:
1. gf-tl6's "T1 imports nothing from CAP-007 and can start now, on main" is withdrawn. T1 now extends CAP-015's read.ts, so every task of CAP-008 waits on CAP-015's read.ts and on CAP-007.
2. gf-tl6's "Do not stack on the CAP-007 branch" is withdrawn. Its reason (H1, H2 and H4 pending in open.ts, config.ts and paths.ts) no longer holds: they are on the branch, and main is merged in.
3. Start point, in order of preference:
   - (a) Default: pull when CAP-007 and CAP-015 are both on main, and branch `grugops/ticket-to-pr-CAP-008` from main.
   - (b) Early start, if the Orchestrator wants it: stack on the CAP-015 branch head (3bf0359 today, or its head after it rebases on CAP-007's fixed head). Start only after cap-007-r5 has committed, so that src/cli/commands.ts is settled. T7 adds a CommandSpec field and `doctorCommand` next to `DEFAULT_COMMANDS`. Those lines are next to initCommand, but they are not the same lines. Expect at most an adjacent-hunk conflict at a rebase. The PR opens only after CAP-007 and CAP-015 are on main and CAP-008 is rebased on main.
   - Not: stacking on the CAP-007 branch alone. That base has no read.ts, and T1 would have to write the primitives a second time.
4. Merge order stands: CAP-007, CAP-015, CAP-008, CAP-009, CAP-010.
5. ACTION (Orchestrator): CAP-015's branch name. Engineer note 6d020053 left the work on `-r3`, because the old branch is held by a stale worktree. Whichever name the Orchestrator keeps is CAP-008's base under (b).

Effects of the new base on the tasks:
- T1: src/core/book/read.ts becomes EDITED, not new. The changes are compatible extensions:
  - DirEntry gains `raw: Buffer` and `utf8: boolean`. listDir reads names with Buffer encoding.
  - listDir and readBookFile gain an optional trailing `io` argument (the recorder and stub seam), with node:fs as the default.
  - hashBookFile and walkBook are added.
  - readBookFile's open moves into the one private opener, shared with hashBookFile. Behaviour does not change.
  - CAP-015's test/core/book/read.test.ts and every CAP-015 test stay byte-unchanged and green. Its exported names and result shapes are unchanged.
- T1 tests go into a NEW file, test/core/book/read-walk.test.ts, not into read.test.ts. That keeps the floor rule "the test diff shows only new files plus the codes.test.ts extension". The gf-arch29 map item "a read.test.ts walk case" lands there.
- T8 codes.ts: CAP-008 registers CHAIN_BROKEN, FILE_UNTRACKED, OWNER_EDIT, UNCOMMITTED and INSTALL_DRIFT (error, exit 2) only. FILE_MODIFIED and FILE_MISSING come from CAP-015 and are reused unchanged (criterion 27 already allows this). codes.test.ts gets a CAP008 list of those 5, extended only.
- File count is unchanged at 20: read.ts moves from new to edited, and read.test.ts is replaced by the new read-walk.test.ts.

## D. Criterion to test (gf-tl6 map plus criterion 28)
- 1, 2, 4-7, 14, 16, 20-23, 25 bullet 1, 26: test/cli/doctor.test.ts.
- 3, 8-13: test/cli/doctor.test.ts for the result; test/core/book/chain.test.ts for the rule edges.
- 13, 15, 18, 26 "never opened": the open recorder in scan.test.ts.
- 15 device: the scan.test.ts stub.
- 17, 19, 24: test/cli/doctor.test.ts.
- 25 bullet 2: every helper run. 25 bullet 3: git-read.test.ts.
- 27: codes.test.ts.
- 28 (new):
  - test/cli/doctor.test.ts: the CLI result, the timeout, the exact single finding, the lock hint against the other three hints, no `.capdesk/lock/x`, the marker absent, the snapshot, the outside file, and the symlinked guard;
  - test/core/book/scan.test.ts: the open recorder (no open of the lock, the guard or any link target; no readdir of the lock), `blocking: true` for the lock and false for the guard, and the CHAIN_BROKEN edge;
  - test/core/book/read-walk.test.ts: a directory lock is yielded and not descended.

## E. Scope, dropped, floor: changes only
- Scope: the same 20 files. read.ts is edited (CAP-015's) instead of new, and test/core/book/read-walk.test.ts is new instead of read.test.ts. No new export beyond gf-tl6 except the `listOnly` option on walkBook.
- Dropped (nobody asked): a new code for the lock; opening, fstat or readlink of the lock; descending a directory lock; reporting the lock beside CHAIN_BROKEN (all rejected in the ADR-0004 gf-arch29 Alternatives); the CAP-009 read-warning case and the CAP-064 BOOK_LOCKED hint pointer (Architect pointers for their owners); any change to criterion 28's wording.
- Floor additions:
  - `.capdesk/lock` gets exactly one lstat, through the listing, and nothing else: no open, readlink or readdir;
  - every other book read still uses lstat on each component, O_RDONLY|O_NONBLOCK|O_NOFOLLOW and fstat;
  - CAP-015's tests stay byte-unchanged, like CAP-007's;
  - no code-point range table under src outside escape.ts. CAP-055's escape-source test is now in the base and fails on one, as it did for CAP-007's paths.ts. Text output goes through escapeValue.

## Scores (re-checked)
- F1 files touched = 2: 20 files, unchanged (10 src, 1 docs, 9 test and helper).
- F2 spec completeness = 1: files, functions, names and G/W/T are named. R1, R2 and gf-arch29 are ruled. R3 to R5 are open low readings, and the engineer pins the exact hint words.
- F3 risk surface = 2. Tags: security (NFR-14: no open or follow of the lock, the guard or any link target); test integrity (recorders; CAP-007 and CAP-015 tests byte-unchanged); concurrency (no lock taken; a swap after the lstat can only hide or show the finding); config; public interface.
- F4 novelty = 1: the lock case reuses the "list, do not descend" shape of `.git` below the root. Precedents are as in gf-tl6.
- F5 test burden = 2: core and CLI layers, FIFOs, symlinks, a directory lock, real git, recorders.
- F6 blast radius = 2: read.ts is now CAP-015's shared module, which this ticket extends; scan.ts is the shared CAP-009 contract.
- Sum 10, senior (rule 6); rule 7 agrees. The sum and the level are unchanged.

## Board
CAP-008 stays in Ready for Dev. Pull it under C.3: (a) by default, or (b) as an early start. No board, queue, code or ADR edit was made, and nothing was committed. The only ticket edit is to the `## Tech Lead plan` pointer.
