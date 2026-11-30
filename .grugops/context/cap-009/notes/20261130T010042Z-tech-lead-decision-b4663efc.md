---
id: 20261130T010042Z-tech-lead-decision-b4663efc
kind: decision
by: tech-lead
at: 2026-11-30T01:00:42.688Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-088
  - ADR-0011
  - ADR-0004
  - ADR-0026
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
supersedes: 20261130T003010Z-tech-lead-decision-a1757f4f
seal: sha256:2b8bdfe5483ab0e79791822f3e0808a74bf2d039e304f30e01d6472890fc849e
---

Tech Lead, subtask cap-009-tl2, 2026-11-30. Re-score and final plan for CAP-009. It replaces the provisional plan in note 20261130T003010Z-tech-lead-decision-a1757f4f (sum 11, F2 = 2). Everything in that note that is not changed here still stands: carried items, floor, NFR list, Security list.
- Inputs read:
  - Architect gf-arch52 note d83bdb06, and the gf-arch52 lines in ADR-0011 (shape, path check, Q2, B1, rejected options, tests), ADR-0004 (rule f bullet, Consequences) and ADR-0026 (adopt order);
  - Orchestrator notes 9ce469e9 and 68191373;
  - BA/PM gf-plan57 note d7e8f153;
  - CAP-009.md (as reworded), CAP-088.md and the complexity rubric.
- Code read at local main ba6a8ac with `git show main:`: src/core/book/{git,doctor,chain,scan,config}.ts. Test files that pin git reads: test/core/book/git-read.test.ts, test/cli/doctor-seam.test.ts, test/cli/cap008-doctor-qe3.test.ts.
- Diff stats of grugops/ticket-to-pr-CAP-062 (batch 15) and grugops/ticket-to-pr-CAP-081 (batch 16) against ba6a8ac.
- Nothing was run except the note tool. No board, ticket, queue or code edit, and nothing committed.

## Result: DISPATCHABLE. Sum 9, senior, adapter grugops-software-engineer-senior
- F2 drops from 2 to 0. Every structural question is ruled (Q1 to Q4, B1 to B3), and the files, changes and test cases are named below.
- CAP-088 is FOLDED into C1. It adds no factor point: F1, F3 and F6 were already 2.
- Branch: `grugops/ticket-to-pr-CAP-009` from ba6a8ac (local main today). Merge local main into it once batches 15 and 16 are on local main (see Branch base).

## Why CAP-088 is folded into C1
- Both change src/core/book/git.ts, and both need the same new piece: a strict parser for the `cat-file -s` size. Two branches would conflict in one function block, and the rule f parser would be written twice.
- Folding closes the residual BA/PM left for Security. After CAP-009 alone, a ledgered path whose finding does not block (an install-listed file outside the core layout, CAP-009 criterion 17 case 2) is still swept into a capdesk commit once HEAD's ledger is over 1 MiB. With the count fixed, step 5 stages only the paths of new entries.
- Cost: one function, one test file, about 30 lines. It is done as the first commit of C1. At that commit every existing writer and git test passes unedited, which is CAP-088 criterion 3, so that criterion stays checkable even though step 2a later causes class A edits.
- CAP-088 then closes as absorbed. The Orchestrator moves its row when CAP-009 merges, and its trace refs go on this note.
- The code choice CAP-088 leaves to the Tech Lead:
  - `committedCount` keeps git(), the commit path with no time limit (the gf-arch48 rule; R-c is unchanged).
  - It runs `cat-file -s HEAD:.capdesk/ledger.jsonl` and parses the size N with the shared strict parser.
  - It then runs `cat-file blob HEAD:.capdesk/ledger.jsonl` with maxBuffer N + 1 for that call. The output is a Buffer, with no utf8 string and no split array, so at most one copy of the blob is held (NFR-15).
  - It counts the non-empty LF-separated segments with an indexOf loop. That is the same count as today's `split("\n").filter(l => l !== "")`.
  - Any failure gives 0, as today: no HEAD, no ledger in HEAD, a bad size, or a failed read.
  - One edge changes. A HEAD whose `.capdesk/ledger.jsonl` is a tree gave a non-zero count from `git show`. Now `cat-file blob` fails, so the count is 0. The core never writes that, and Security rates it together with the failed-count question CAP-088 leaves open.

## Scores (the rubric, on the plan below)
- F1 files = 2.
  - src: git.ts, chain.ts, scan.ts, doctor.ts, writer.ts, config.ts, adopt.ts (new), read.ts, codes.ts, commands.ts, main.ts. Docs: docs/commands.md.
  - About 10 new test files, plus the declared edits.
- F2 spec = 0. The files, changes and Given/When/Then are named. Two small assumptions are stated (A1 and A2 below). Both follow from the existing "smallest failing line" rule, and neither changes a public contract.
- F3 risk = 2.
  - security: the out-of-band guard, R-078-2, adopt laundering, and committedCount's sweep;
  - concurrency: the scan under the lock and the git limits;
  - test integrity: classes A, B and C;
  - data writes, public interface (a new command, 2 new codes, a published warning shape), and config.
- F4 novelty = 1. A new mix of known patterns:
  - the CAP-008 scan (scan.ts, doctor.ts);
  - the CAP-007 guarded writer (writer.ts);
  - the CAP-012 gated commands (approval.ts, test/helpers/approval-commands.ts);
  - gitRead (CAP-008 gf-arch48).
  - The git blob-id prefix hash is new code, but it uses node:crypto only, with no new dependency.
- F5 tests = 2. Core seams (vi.mock of node:child_process with passthrough), CLI, built-CLI child processes (FIFO, memory), and new fixtures: git hooks, install.json, 250 files, ledger tampers, a HEAD ledger over 1 MiB, and a small rule f threshold with real git.
- F6 blast = 2.
  - onLockedBook is the one path of every guarded write; 31 test files call applyChanges*.
  - bookGate gates every read; 19 test files define read commands.
  - Also changed: the codes registry, the shared replay helper, doctor's composition, and commitBook.
- Sum 9. Rules that fired: rule 3 (sum), rule 6 (8 to 12 gives senior), and rule 7 (F3 = 2 gives at least mid). Rule 1 does not fire: the size is M, not XL, and the plan fits one PR as four green checkpoints. Rule 2 does not fire: F2 = 0.
- Optional cut if the Orchestrator wants smaller PRs: after C2. The two halves land in the same batch, because the step 2a hint names `ledger adopt`.

## Assumptions the engineer carries (the Architect may override; both cheap to change)
- A1, rule f step 5 against rules a to e. checkChain runs rules a to e on the disk first, with the HEAD cursor off. A disk-intrinsic failure at line k is reported at line k, as main does today: smallest failing line, and a disk-intrinsic line is always at or before a rule f line. Only an otherwise intact disk gets the no-line "more than 67108864 bytes shorter" finding.
- A2, an unreadable disk ledger counts as 0 bytes for rule f steps 3 to 5.
  - scanBook's not-regular or unreadable CHAIN_BROKEN wins, as today.
  - A failure in steps 1, 2 or 4 still gives GIT_FAILED in doctor.
  - doctor output stays byte-identical, apart from the two cases ADR-0004 names.

## Dev tasks: four ordered checkpoints, one PR
Each checkpoint ends green on lint, typecheck and each touched test file run singly. Never run the full suite mid-plan. The full gate runs once, at the end, after the merge of local main.

### C1: rule f, CAP-088, the shared scan and step 2a (writes)
- C1-T0, git.ts (CAP-088, first commit):
  - `parseBlobSize(bytes)`: ASCII digits plus an optional LF, safe integer, else failure. Shared with C1-T1.
  - `committedCount` as described above.
  - Red first: test/core/book/git-committed-count.test.ts.
  - At this commit, test/core/book/writer*.test.ts, git-read.test.ts and test/cli/book*.test.ts pass unedited.
- C1-T1, git.ts, chain.ts, scan.ts (rule f, ADR-0004 gf-arch52):
  - gitRead gains an optional per-call `maxBuffer`. The default stays 67108864.
  - A new `headLedger(root, disk, slack)`, next to headBlob, follows the five steps:
    1. ls-tree; absent passes; other or failed as headBlob gives them today.
    2. `cat-file -s <id>` through parseBlobSize.
    3. The prefix proof: N is at most disk.length, and sha1 or sha256 of `blob <N>\0` plus disk[0:N] equals the id (sha1 for 40 hex, sha256 for 64 hex). Then it passes, and no blob is read.
    4. When N is at most disk.length + slack: `cat-file blob <id>` with maxBuffer N + 1, giving the bytes.
    5. Otherwise: too-short.
  - Exported constant `HEAD_LEDGER_SLACK_BYTES = 67108864`.
  - headBlob itself is unchanged: doctor's UNCOMMITTED pass keeps it, and the non-ledger half of gap 3 is re-accepted.
  - ScanInput's head input gains the too-short form. Per A1, scanBook gives CHAIN_BROKEN with `file: .capdesk/ledger.jsonl`, no line, message `the ledger is more than 67108864 bytes shorter than the ledger in git HEAD` and CHAIN_HINT. A passed proof is passed to checkChain as `headBytes: null`, which already means "rule f passes".
- C1-T2, doctor.ts: extract the composition into one exported shared scan function, used by doctor, step 2a, the read hook and adopt.
  - It runs: headState; the disk ledger read (no bound, gf-arch32), moved before the git ledger read because the proof needs the bytes; headLedger with a `slack` parameter defaulting to HEAD_LEDGER_SLACK_BYTES; checkInstall's ignored set; scanBook.
  - It returns the ordered findings, the gitFailed flag, the chain and the head state.
  - doctor's output stays byte-identical except in ADR-0004's two named cases. No doctor test, and no test/helpers/doctor.ts snapshot, is edited except the class C list.
- C1-T3, writer.ts onLockedBook: replace the "CAP-009 inserts ADR-0011 step 2a here" comment with the shared scan.
  - Keep the findings with `blocking: true`: CHAIN_BROKEN first, then orderFindings. No git or config entries, no cap, and `blocking` and `raw` stripped.
  - Any finding refuses in the Q1 shape: ok false, exit 2, data {}. errors[] holds exactly those findings. warnings[] holds the lock warnings, then one OUT_OF_BAND_PENDING with the fixed message and hint and no file. Nothing is written, and the lock is released in `finally`.
  - Build the result with its warnings, because result.ts `fail()` sets warnings [].
  - A git failure never refuses.
  - The adopt mode skips the blocking refusal, refuses on CHAIN_BROKEN alone (no warning), and hands the full finding list to the adopt build.
  - applyChangesOrUnchanged goes through the same path. init stays exempt.
- C1-T4, codes.ts: `OUT_OF_BAND_PENDING` `{kind: "warning", exit: null}` and `NOT_ADOPTABLE` (error, exit 2), with their rows in docs/commands.md (the codes table test reads that section).

### C2: the read-side hook
- C2-T5, main.ts bookGate:
  - Applies to `opensBook && !mutates && !diagnoses`, after NOT_A_BOOK and before loadConfig, at the "CAP-009 inserts the read-side out-of-band scan here" point.
  - Each blocking finding becomes one OUT_OF_BAND_PENDING warning, in scan order, no cap: message `<CODE>: <finding message>`, file = the finding's file, line only when the finding has one, hint = the finding's hint, no field.
  - A config refusal keeps the warnings, with data {}. Scan warnings come before the handler's own warnings.
  - doctor is untouched. A clean book gives none.
- C2-T5b, after the merge of local main: the CAP-062 [scan] clauses through `capdesk positions diff --json`, added to test/cli/positions-diff.test.ts in the criterion 6, 7 and 12 describes. The file header says those clauses wait for CAP-009.
- CAP-010's c16 and c20 stay with CAP-010, which is Blocked, unless it reaches local main first.

### C3: `ledger adopt`
- C3-T6, config.ts: readConfig also returns the bytes it read, when ok. Callers: doctor and loadConfig. writer.ts uses loadConfig and is unchanged. Adopt records those bytes for the config, so there is no second read.
- C3-T7, new src/core/book/adopt.ts: the path check (ADR-0011 gf-arch52 Q3).
  - Paths are de-duplicated and sorted byCodeUnit.
  - Per path, the first rule that applies:
    1. no finding at that path (blocking or not): NOTHING_TO_ADOPT;
    2. FILE_MISSING: deletion row;
    3. outside the 4 shapes: class row (stored version, import, policy, master, core file, record, other);
    4. `prices/NNNN-NN-NN.yaml` or `imports/mappings/<one segment>.yaml`: interim row;
    5. strategy.md with a finding other than OWNER_EDIT: not-regular row; the config with a finding other than FILE_MODIFIED: core-file row;
    6. strategy.md with OWNER_EDIT: one readBookFile(root, "strategy.md", 1048576). Not ok gives the not-regular row, with ` (<ERRNO>)` when there is an errno. Too large gives the too-large row. A fatal WHATWG decode failure gives the encoding row (a BOM is valid);
    7. the config with FILE_MODIFIED: accepted, with the readConfig bytes.
  - One check: every refused path is listed together, and any refusal means nothing is adopted.
  - The 12 rows' message and hint strings are copied byte for byte from ADR-0011.
  - Items: one `{kind: "adopt", id: "<path>@sha256:<hex>"}` per accepted path, from the same bytes the change set writes.
- C3-T8, commands.ts `ledgerAdoptCommand`:
  - name `ledger adopt`; opensBook and mutates true; `gated: () => true`; `options: {}`, so `--run` gives FLAG_UNKNOWN;
  - positionals min 1 (ARGUMENT_MISSING), max Number.MAX_SAFE_INTEGER;
  - a text renderer; registered in DEFAULT_COMMANDS; `run: null`; WriteContext.approval passed.
- C3-T9, writer.ts: the adopt entry on onLockedBook in adopt mode. Order: NOT_A_BOOK, PROFILE_DENIED, BOOK_LOCKED, the CHAIN_BROKEN refusal, the config check, APPROVAL_REQUIRED, the path check, then steps 3 to 5. command "ledger adopt".
- C3-T10, test/helpers/ledger-replay.ts: the adopt branch. A `ledger adopt` entry needs an adopt item for every path it writes (G1). The existing ledger-replay*.test.ts files stay unedited.

### C4: J7 and docs
- C4-T11, read.ts readPath: one full-size copy, as planned in a1757f4f. Every existing read*.test.ts stays unedited.
- C4-T12, docs/commands.md:
  - a `ledger adopt` section with the order and the 12 rows;
  - the OUT_OF_BAND_PENDING write and read shapes;
  - the Recovery section: after a crash, revert and re-run; after CHAIN_BROKEN, restore the ledger from git, then doctor, then revert or adopt;
  - the rule f message.

## Criteria: Given/When/Then and test location
Abbreviations:
- OW = test/cli/out-of-band-write.test.ts (new)
- OR = test/cli/out-of-band-read.test.ts (new)
- LA = test/cli/ledger-adopt.test.ts (new, run() or built CLI on real books)
- S2 = test/core/book/step2a.test.ts (new, vi.mock node:child_process with passthrough, doctor-seam pattern)
- RF = test/core/book/rule-f.test.ts (new, real git, small slack)
- AD = test/core/book/adopt.test.ts (new, path-check rows)
- "A write" is the CAP-007 criterion 3 test write. "Byte-identical" means files, ledger, HEAD and commit count. "The OOB warning" means the one OUT_OF_BAND_PENDING warning with the exact message and hint and no file.

1. LA, C3. G: strategy.md edited. W: `ledger adopt strategy.md --approval "<t>"`. T: exit 0; ledger +1 with the new sha256 and the approval, items exactly `[{adopt, strategy.md@sha256:<hex>}]`; commits +1; doctor exits 0.
2. LA, C3. G: a `positions/` version file edited. W: adopt that path. T: exit 2, exactly 1 NOT_ADOPTABLE with the stored-version row text and `file`; byte-identical.
3. LA, C3. G: strategy.md edited, untracked `prices/2026-11-27.yaml` and `imports/mappings/broker-a.yaml`. W: adopt all three with `--json`. T: exit 2; exactly 2 NOT_ADOPTABLE, mappings then prices, interim row message and hint, no line or field; strategy.md not adopted; byte-identical. CAP-086 replaces this test.
4. OW, C1. G: strategy.md edited. W: a write. T: exit 2; errors[] exactly `[OWNER_EDIT file strategy.md]`; warnings[] exactly the OOB warning; byte-identical; no `.capdesk/lock`.
5. OW, C1. G: untracked `export.csv` in the root. W: a write. T: exit 0, ledger +1, no OUT_OF_BAND_PENDING.
6. LA, C3. G: config `dispatch: auto` changed to `role-load`. W: adopt `.capdesk/config.yaml`. T: exit 0, ledger +1 with the hash of the bytes readConfig read, doctor exits 0. G: `dispatch: always`. T: exit 2, exactly 1 DISPATCH_SETTING_INVALID, byte-identical.
7. LA, C3. G: strategy.md edited, config clean. W: adopt `strategy.md .capdesk/config.yaml`. T: exit 2, exactly 1 NOTHING_TO_ADOPT with file `.capdesk/config.yaml`; byte-identical.
8. LA, C3. G: criterion 1's success. W: the new entry is read. T: `run: null`.
9. LA, C3.
   - G: strategy.md edited and config `dispatch: always`. W: adopt strategy.md. T: exit 2, DISPATCH_SETTING_INVALID with file `.capdesk/config.yaml`; byte-identical; doctor still lists OWNER_EDIT and FILE_MODIFIED.
   - W: the config is corrected to `role-load`, then adopt both. T: exit 0, 1 entry naming both paths, 1 approval with 2 items; doctor exits 0.
10. OR, C2. G: config with the unknown key `harness`. W: a read (`--json`). T: exit 2; errors[] holds CONFIG_INVALID with field `harness`; warnings[] exactly 1, OUT_OF_BAND_PENDING, message starting `FILE_MODIFIED: `, file `.capdesk/config.yaml`, the finding's hint; data {}; byte-identical.
11. OR, C2. G: strategy.md edited, valid config. W: a read. T: exit 0, the usual answer, exactly 1 scan warning (`OWNER_EDIT: `, file strategy.md) before any own warning.
    - Also in OR: the registry iteration (every `opensBook && !mutates && !diagnoses` command, plus the test read, warns); a clean book gives warnings [].
12. OW (write halves, C1) and LA (adopt half, C3).
    - G: a regular leftover `.capdesk/lock.break` and no lock. W: a write. T: exit 0, no OUT_OF_BAND_PENDING, ledger +1, the guard byte-identical.
    - W: adopt `.capdesk/lock.break`. T: exit 2, NOT_ADOPTABLE core-file row; byte-identical.
    - G: a directory guard holding `x`. W: a write. T: exit 2, errors[] exactly `[FILE_UNTRACKED .capdesk/lock.break/x]`, the OOB warning.
13. OW, C1. G: unknowns.yaml replaced by a FIFO with no writer. W: a write, spawned with timeout and SIGKILL. T: returns within 10 s; exit 2; errors[] exactly `[FILE_MODIFIED unknowns.yaml]`; the OOB warning; ledger +0; HEAD unchanged; the FIFO present. afterEach releases any reader with an O_WRONLY|O_NONBLOCK open.
14. OW, C1.
    - G: book A, ledger truncated to 0 bytes. W: a write. T: exit 2, exactly 1 error, CHAIN_BROKEN line 1, the OOB warning; ledger still 0 bytes; HEAD unchanged.
    - G: a fresh book whose ledger is a symlink to an outside copy. W: a write. T: exit 2, exactly 1 NOT_A_BOOK, no OUT_OF_BAND_PENDING, no `.capdesk/lock` created, HEAD unchanged, the outside copy byte-identical.
15. OW, C1. G: book A with line 3 removed. W: a write. T: exit 2, exactly 1 error, CHAIN_BROKEN line 3, the OOB warning; the ledger keeps 2 lines; HEAD unchanged.
16. OW, C1. G: autocommit true, `.git` removed. W: a write. T: exit 1, GIT_FAILED; no OUT_OF_BAND_PENDING and no CHAIN_BROKEN; ledger +1.
17. OW, C1.
    - G: 250 untracked `prices/u000.yaml` to `prices/u249.yaml`. W: a write. T: exit 2, exactly 250 FILE_UNTRACKED in byCodeUnit order, no `data.errors_total`, the OOB warning, byte-identical.
    - G: an install.json written through the writer, listing `AGENTS.md`, which then changes; plus a commit failed under a pre-commit `exit 1` hook that was then removed. W: a write. T: exit 0, with neither INSTALL_DRIFT nor UNCOMMITTED in errors[] or warnings[].
18. LA, C3. G: strategy.md edited; untracked `export.csv`, `prices/u000.yaml` and `reports/r.md`; `unknowns.yaml` deleted. W: the criterion 18 command with `--json`, export.csv given twice. T: exit 2, exactly 5 errors in this order:
    - NOTHING_TO_ADOPT `.capdesk/ledger.jsonl`;
    - NOT_ADOPTABLE `export.csv` (other row);
    - NOT_ADOPTABLE `prices/u000.yaml` (other row);
    - NOT_ADOPTABLE `reports/r.md` (record row);
    - NOT_ADOPTABLE `unknowns.yaml` (deletion row).
    Each has the exact row text, no path text and no line or field; byte-identical. AD has one exact message and hint test each for the stored-version, import, policy.yaml, instruments.yaml and core-file rows.
19. LA, C3. G: strategy.md as (a) 1048577 ASCII bytes, (b) 1048576 ASCII bytes, (c) holding FF, (d) a UTF-8 BOM, (e) a FIFO. W: adopt strategy.md. T:
    - (a) exactly 1 NOT_ADOPTABLE, too-large row;
    - (b) and (d) exit 0, items exactly `{adopt, strategy.md@sha256:<hex of disk bytes>}`, doctor exits 0;
    - (c) encoding row;
    - (e) within 10 s, a message starting with the not-regular row, the FIFO present, the R3 release in afterEach.
    Every refusal is byte-identical.
20. LA, C3.
    - G: a book. W: `ledger adopt --approval "<t>"` with no path. T: exactly 1 ARGUMENT_MISSING.
    - G: book A with line 3 removed and strategy.md edited. W: adopt strategy.md with `--json`. T: exactly 1 CHAIN_BROKEN line 3, no OUT_OF_BAND_PENDING, byte-identical.
    - G: the criterion 18 book. W: no `--approval`. T: exactly 1 APPROVAL_REQUIRED and no path error.
21. RF for doctor and the scan (C1). S2 for the write half and the failure seams (C1). The write half overrides HEAD_LEDGER_SLACK_BYTES with `vi.mock(importOriginal)` on git.ts, so no writer option is added.
    - G: HEAD's ledger a byte prefix of the disk and over the slack T. W: doctor, then a write. T: no GIT_FAILED and no CHAIN_BROKEN; the passthrough recorder shows no `cat-file blob` call; the write exits 0, ledger +1.
    - G: the disk more than T shorter than HEAD. T: doctor exits 2 with exactly 1 finding, CHAIN_BROKEN, file the ledger, no line, the fixed message, and no blob read. The write is refused with that one error plus the OOB warning; the ledger and HEAD are unchanged.
    - G: a tail of at most T cut. T: CHAIN_BROKEN at the first missing line, through the blob read.
    - G: ls-tree, `cat-file -s` and `cat-file blob` each failing, and each timing out (ETIMEDOUT). T: doctor GIT_FAILED; a write is not refused on that ground.
    - Also in RF, for A1 and A2: a disk failing rule c at line 2 with HEAD more than T longer gives line 2; an unreadable ledger with healthy git keeps doctor's output identical to main.

Further tests, beyond the 21:
- S2: step 2a makes at most 5 git calls on the healthy path and 6 when the proof fails, every one with `timeout: 10000`. headState failing or timing out gives no refusal.
- OW: R-078-2. A ledger tampered by CRLF, a leading space, a BOM, an FF byte or C3 28, each once uncommitted and once committed: exit 2, CHAIN_BROKEN line 1, the ledger and HEAD unchanged.
- OW: the garbage-ref pin (exit recorded; expected 1 GIT_FAILED).
- OW: the registry writer test (every `mutates && opensBook` spec except `ledger adopt` is refused on a pending OWNER_EDIT).
- OW and LA: NFR-14 markers in an edited strategy.md and in a tampered ledger line appear in no message or hint, in text mode or with --json.
- LA: `--run x` gives FLAG_UNKNOWN; `--profile readonly` gives PROFILE_DENIED; all-or-nothing (one adoptable path plus one refused path gives only the refused error).
- test/helpers/ledger-replay-adopt.test.ts (new, C3): G1. A synthetic adopt entry writing strategy.md gives 0 with the item and exactly 1 without. A config adopt entry with and without its item. An `artifact`-kind item on an adopt entry is flagged.
- test/core/book/read-memory.test.ts (new, C4, child process under `--max-old-space-size`, timeout, SIGKILL): readBookFile of 32 MiB raises arrayBuffers by less than 1.5x. Red on main at about 3x.
- test/core/book/git-committed-count.test.ts (new, C1-T0), the CAP-088 criteria:
  - 88-1: G: a big book with n entries. W: committedCount (through commitBook's staged set). T: exactly n. G: no HEAD, and a HEAD without a ledger. T: 0.
  - 88-2: G: a big book. 1 new entry is written with autocommit false, then a file of entry 1 is hand-edited. W: `commitBook(root, "test", entries)` directly. T: the commit changes exactly `.capdesk/ledger.jsonl` plus the new entry's paths; `git status --porcelain` shows the edited file ` M` (worktree only). Red on ba6a8ac.
  - 88-3: G: a HEAD ledger under 1 MiB. T: the same commit paths as ba6a8ac. The existing writer and git tests pass unedited at the C1-T0 commit.
  - 88-4: these were red first; the gate.
  - Fixture: applyChanges under `git.autocommit: false`. About 35 entries of 100 one-byte files with names of about 200 characters, under a path the writer accepts. Assert the ledger is over 1048576 bytes. Then one helper `git add -A` and commit, so HEAD equals the disk. Per-file timeout 120 s; record the measured time.

## Expected integrity edits (confirmed; each in its own commit after the red discovery run that shows the flip)
- D1, registry count: test/core/codes.test.ts `toHaveLength(55)`.
  - On ba6a8ac it becomes 57 (+2: OUT_OF_BAND_PENDING, NOT_ADOPTABLE).
  - After the merge of local main with batch 15 it becomes 58. CAP-062 registers one code, REF_AMBIGUOUS, and its branch asserts 56 with a group `CAP062` of length 1. Resolve the merge as the union of both sets, and add a CAP-009 group of length 2 in the same style.
  - A mandated registry change, not an integrity edit.
- Class A, mandated by ADR-0011 and ADR-0004 item 3 (step 2a refuses first). A write test that seeds a blocking finding before a write now gets the step 2a refusal. Candidates:
  - test/cli/ledger-not-json, test/core/book/ledger-not-json, test/cli/cap078-qe, test/core/book/cap078-qe, ledger-surrogate and ledger-surrogate-qe. Each asserts the step 2a refusal and keeps every NFR-14 no-leak assertion. parseLedger's fixed text keeps a direct core test; add one if missing.
  - writer.test, writer-qe-gaps, writer-qe, writer-qe2, writer-dotgit-i, cap064-qe, cap064-lock-race-qe, cap076-qe, ledger-nonregular, test/cli/book.test, book-qe3, book-sec, merge-escape-book-qe4 and test/core/positions/store.test.
  - After the merge, also the files batches 15 and 16 change: test/cli/cap062-qe, test/cli/positions-diff*, test/core/book/resolve-ref, test/core/positions/diff-command, test/cli/positionals-counts, and (CAP-081) cap076-qe, config-bounds and test/cli/approval-qe.
- Class B, mandated by ADR-0011 "Read commands" and ADR-0026 gf-arch10. A read test whose book holds a blocking finding gains the scan warning. Candidates: config-bounds*, config-surrogate*, heads-bounds*, main.test, contract-qe*, stderr-lines*, and CAP-062's positions-diff tests. Each replaces the old `warnings: []` or stderr text with the exact scan warning. None removes an assertion.
- Class C (new; mandated by ADR-0004 gf-arch52 rule f): a test that pins the ledger blob read as `cat-file blob` on the healthy path. On the healthy path that read is now `cat-file -s`, with the same call count of 5. Candidates:
  - test/core/book/git-read.test.ts: the books A and B call lists. Each listed subcommand is still in the allowed set, so it is expected to stay green.
  - test/cli/doctor-seam.test.ts: the cat-file fault label. A fault on the first cat-file still gives GIT_FAILED, so it is expected to stay green.
  - test/cli/cap008-doctor-qe3.test.ts: the git argv log.
  - Each flips only if it asserts exact argv. The edit names `cat-file -s` and keeps the count and order assertions.
- Rule: no assertion is deleted or loosened, and nothing is skipped or marked todo (the skip count is unchanged). Any flip outside classes A to C: stop and publish a failed-attempt note. The final list goes in the engineer's note for QE and the human (test_integrity: warn).

## Branch base and merge point
- Local main is ba6a8ac. Batches 15 (CAP-062, which touches codes.ts, commands.ts, main.ts, docs/commands.md and codes.test.ts) and 16 (CAP-081, test-only) wait for the owner's push and are not on local main.
- Start now: `git switch -c grugops/ticket-to-pr-CAP-009 ba6a8ac`. Order: C1, then C4-T11 (read.ts; no batch overlap), then C3, then C2-T5 with OR.
- Merge point: merge local main into the branch (a merge, never a rebase) at the first checkpoint boundary after local main holds both batches. At the latest, merge before C2-T5b and before C4-T12.
  - Expected conflicts: codes.ts and codes.test.ts (union; count 58), commands.ts (DEFAULT_COMMANDS union), main.ts (bookGate next to CAP-062's change), and docs/commands.md.
  - After the merge, re-run the A, B and C discovery on every test file the merge added or changed. Then do C2-T5b, C4-T12 and the gate.
- If C1, C4-T11, C3 and C2-T5 are green and the batches are still not on local main: stop, publish a progress note ("waiting for batches 15 and 16 on local main"), and leave the ticket in In Dev. Never integrate CAP-009 before batch 15.
- If both batches are already on local main when the engineer is spawned, branch from that merge commit instead, and there is no merge step.

## Dropped (in addition to a1757f4f's list)
- A writer option for the rule f slack (tests override the constant).
- Changing headBlob or the UNCOMMITTED pass.
- A time limit on committedCount's reads (R-c; the gf-arch48 rule).
- Deriving the count from the prefix proof instead of reading the blob.
- CAP-087's errno text.
- The prices and mappings checks and PRICE_CONFLICT (CAP-086).

## Floor (unchanged, plus)
- Rule f's failures never refuse a write. The too-short finding never reads the blob.
- committedCount never holds more than one copy of HEAD's blob, and never commits a path of an entry already in HEAD.

## Gate (once, at the end, after the merge)
- `npx eslint . --ignore-pattern '.claude/'`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`.
- The skip count from `npx vitest run --reporter=json --outputFile=<f>`, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`.
- No lockfile change. Every probe runs under `timeout 300` and `node --max-old-space-size=4096`, and nothing is left running.
- Record N1 (git calls per write: +5 healthy, unchanged from the a1757f4f estimate), N2, N3, N4, plus the CAP-088 fixture time.

## Remaining gaps (none blocks dispatch)
- System Analyst: the FEAT-001 write-side row refresh (gf-plan19). Documentation only; the criteria fix the behaviour.
- Security, at review:
  - the committedCount failed-count behaviour and the tree-ledger edge (CAP-088);
  - the gf-arch52 Q4 residuals;
  - the interim refusal;
  - the garbage-ref pin.
- Architect: may override A1 or A2. If either is overridden, only the matching RF test changes.
- Owner: push batches 15 and 16 so the merge point is reached.

## Tech Lead plan
- Level: senior. Adapter: grugops-software-engineer-senior. Sum 9 (F1 2, F2 0, F3 2, F4 1, F5 2, F6 2). Dispatchable: F2 = 0 after gf-arch52 and gf-plan57. Note: this decision note (context cap-009), superseding a1757f4f.
- CAP-088 is folded into C1 as its first commit (committedCount: `cat-file -s`, then `cat-file blob` with maxBuffer N + 1, counting over a Buffer, failures give 0). CAP-088 closes as absorbed when CAP-009 merges.
- Plan: one PR, four green checkpoints:
  - C1: CAP-088, rule f (size, prefix proof, slack parameter), the shared scan, and step 2a in the Q1 shape (2 codes);
  - C2: the read hook (one warning per finding, `<CODE>: ` message) and the CAP-062 [scan] clauses;
  - C3: `ledger adopt` (ADR-0026 order, one path check with the 12 ADR-0011 rows, readConfig bytes, the interim refusal) and the G1 helper branch;
  - C4: the J7 one-copy read and docs.
  - Each of criteria 1 to 21 and CAP-088's 1 to 4 has a named test file.
- Scope: as a1757f4f after B1, plus rule f at any size and committedCount.
- Dropped: prices and mappings checks (CAP-086), CAP-087, the non-ledger half of gap 3, timeouts on the commit path, a writer slack option, and the a1757f4f list.
- Floor: step 2a before the config check and before any byte; the R-078-2 refusals; FIFO and symlink safety; all-or-nothing adopt; validated = hashed = written bytes; fixed-text messages; exit 2 with a byte-identical book on every refusal; rule f failures never refuse.
- Integrity edits: D1 (codes count 58 after batch 15); class A (step 2a), class B (read warnings), class C (`cat-file -s` on the healthy path), each after a red discovery run. Nothing deleted, loosened or skipped.
- Branch: from ba6a8ac now (C1, then C4-T11, C3, C2-T5). Merge local main once batches 15 and 16 are on it, before C2-T5b and C4-T12. Re-run discovery on the merged-in tests, then the gate. Never integrate before batch 15.
- Assumptions A1 (rules a to e before the too-short finding) and A2 (an unreadable ledger counts as 0 bytes for rule f) are stated; the Architect may override them.
