---
id: 20261130T003010Z-tech-lead-decision-a1757f4f
kind: decision
by: tech-lead
at: 2026-11-30T00:30:10.991Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0011
  - ADR-0004
  - ADR-0026
  - NFR-04
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:b29314b4709af7c5d95300f8fb88b81100269d4dd2b4caaac3f38e05298e18e4
---

Tech Lead, subtask cap-009-tl, 2026-11-30. CAP-009 (out-of-band edits: `ledger adopt` and the step 2a pending-edit check, ADR-0011). Code read with `git show main:` at local main ba6a8ac: src/core/book/{scan,chain,doctor,writer,git,read,open,config,approval,paths}.ts, src/cli/{main,commands,index}.ts, src/core/codes.ts, test/helpers/{ledger-replay,book}.ts, and the list of write-path and read-command tests. Also read: CAP-009.md, ADR-0004 (gf-arch24, 29, 45, 48 lines), ADR-0005 rule 5, ADR-0011, ADR-0012 items table, ADR-0024, ADR-0026 (refusal order, gf-arch10, gf-arch13, gf-arch26), FEAT-001. Notes read: cap-008 316927bd, 7165ad66, 7702dfdf, 5db0f63f, 511a6494; gf-arch48 23d9a205 and 2463fa21; cap-078 bf9d6bd2 and 1395c53b; cap-062 3f740d8c, 56d126b0, 2b1baf00 and 9b6af4e8; cap-010 063a3f62 and the CAP-010 branch replay helper diff; cap-080 941a6030. The cap-009 context was empty. Nothing was run: this was a read-only plan, and the QE load check is running on this host. No board, ticket, queue or code edit was made, and nothing was committed.

## Result: NOT DISPATCHABLE YET (F2 = 2). Provisional level: senior.
Three Architect rulings are missing (Q1 to Q3 below). Q1 blocks every refusal and warning assertion in criteria 4 and 10 to 17. BA/PM has three items (B1 to B3). One of them is a dependency gap, and I propose a split for it. The dev plan below is complete apart from those answers. Once they arrive, the Tech Lead re-scores (F2 is expected to drop to 0, sum 9, still senior) and dispatches without re-planning from scratch.
Recommended move (the Orchestrator owns it, because the ticket is in Ready, not Ready for Dev): keep CAP-009 out of Ready for Dev. Route Q1 to Q3 to the Architect, and B1 to B3 to BA/PM, in parallel.

## Open Architect questions (exact)
Q1 (blocking). What is the wire shape of `OUT_OF_BAND_PENDING`?
- The registry (src/core/codes.ts, CAP-006) gives each code exactly one kind, and src/cli/main.ts copyProblem refuses an error code in `warnings[]` or a warning code in `errors[]`.
- The write side is specified as "exit 2 `OUT_OF_BAND_PENDING`, each finding listed in `errors[]` with its doctor code and file" (ADR-0011, FEAT-001), and criteria 14 and 15 say "exactly 1 error, `CHAIN_BROKEN`".
- The read side is specified as "each blocking finding goes to `warnings[]` as `OUT_OF_BAND_PENDING` with its doctor code and `file`" (ADR-0011, ADR-0026 tables, criteria 10 and 11). But the problem shape `{code, message, file?, line?, field?, hint?}` has no slot for a second code.
- So the questions are:
  - Is `OUT_OF_BAND_PENDING` an error code or a warning code?
  - On a refused write, where does it appear, so that `errors[]` can still hold exactly the findings (criterion 14: exactly 1 error)?
  - On a read, what does each warning hold: `code` OUT_OF_BAND_PENDING, with the doctor code where (message text, `field`, something else)? Do `file` and `line` carry over? What are the fixed message and hint?
  - Does `ledger adopt`'s `CHAIN_BROKEN` refusal take the same shape as step 2a's?
- Not answering this means the engineer invents a public contract.

Q2 (blocking only if the prices class stays in CAP-009; see B1). For the prices adopt class, "additions only" needs the entries as they were before the hand edit. The ledger holds only their sha256.
- Where do the earlier bytes come from? For example: HEAD's blob at that path through gitRead, accepted only when its sha256 equals the ledgered hash.
- What is the outcome when they are not available: `git.autocommit: false`, an uncommitted entry, git unreadable, or a timed-out read?

Q3 (blocking). Adopt outcomes that ADR-0011 leaves without a code or an order:
- (a) the code for adopting a deletion (`FILE_MISSING`); `NOT_ADOPTABLE`?
- (b) the code for `strategy.md` that is not valid UTF-8;
- (c) the code for an adoptable-class path whose finding is `FILE_MODIFIED` because the entry is not a regular file or cannot be read (errno);
- (d) group 5's order for adopt (ADR-0026 gf-arch13 says the ticket names it): is it one check, so that `NOTHING_TO_ADOPT`, `NOT_ADOPTABLE`, the deletion refusal and the class faults are listed together? Or are they ordered checks, and in what order?
- (e) the read bound for the bytes of `strategy.md` that adopt validates and records. There is no ADR bound: is it `BOOK_FILE_MAX_BYTES` (65536), the ledger's no-bound rule, or another bound, and what is the code over it?
Assumptions I will carry unless the Architect overrides them (cheap to change):
- adopt paths from argv are compared code-unit-exact with the scan's `file`, with no normalisation, and are never opened directly;
- a repeated path counts once;
- a path whose only finding would be `UNCOMMITTED` (not computed) is `NOTHING_TO_ADOPT`;
- on a read, the scan warnings come before the command's own warnings.

Q4 (does not block dispatch; blocks merge by the 5db0f63f deadline). QE gap 3, HEAD's ledger over 64 MiB. The Orchestrator wrote "Architect and Security own it at CAP-009's plan", and no ruling exists.
- Today step 2a sees `headBlob` failed and, by ADR-0011 ("git cannot read"), skips the HEAD prefix rule silently at write time. doctor stays loud.
- Either rule a fix or re-accept it past CAP-009's merge. A possible fix: compare HEAD's blob id with the git blob id of the disk ledger's first `cat-file -s` bytes, which proves the prefix without loading the blob. That is a design choice, so it is not planned here.

## BA/PM items
B1 (dependency gap; split proposed). The prices class needs:
- the price-file schema (CAP-021, Ready);
- the instrument master read, for "every instrument exists in the master" (CAP-011, Ready);
- the Q2 baseline.
The mappings class needs the mapping schema (ADR-0014, CAP-018, Backlog). None of these is on main or in CAP-009's Dependencies; on main, src/ has no price, instrument or mapping reader. CAP-009 is on the M0 exit path (CAP-042 depends on it).
Proposal:
- (i) CAP-009 keeps everything except criterion 3 and the prices and mappings class checks.
- (ii) A new ticket, "adopt classes for prices and mappings", takes criterion 3 (`PRICE_CONFLICT`) and the mapping class. It depends on CAP-009, CAP-021, CAP-011, CAP-018 and Q2.
- (iii) In between, CAP-009 refuses those two classes with the same code as "everything else". That is stricter than ADR-0011, so nothing unvalidated enters the book. The Architect must accept the interim refusal (or name another code) as part of Q3. `PRICE_CONFLICT` is then registered by the new ticket.
- The alternative is to add CAP-021, CAP-011 and CAP-018 as dependencies of CAP-009, which holds the M0 exit path behind CAP-018.
B2. Criterion 4 runs `capdesk run start --workflow status`, which does not exist (CAP-024, Backlog). Reword it to "a write" (the CAP-007 criterion 3 test command), and leave the `run start` half to CAP-024, whose FEAT-005 row already covers it.
B3. Criterion 14's second case (a symlinked `.capdesk/ledger.jsonl`) cannot give `OUT_OF_BAND_PENDING`:
- writer.ts onLockedBook and the CLI book gate both call open.ts notABook, which uses the lstat (CAP-007 H1) form, so the write stops at `NOT_A_BOOK`, exit 2, before the lock and before step 2a (ADR-0026 gf-arch26: "Every other command uses the CAP-007 H1 form").
- The criterion was written in gf-plan19, before that rule. Reword the expected outcome to `NOT_A_BOOK`, with the outside copy byte-identical. The plan tests that.

## Carried items: what the plan does with each
- CAP-012 G1 (merge condition): the helper on main matches item ids and ignores kinds, so by reading, the literal check (an adopt entry writing `strategy.md`: 0 with the item, exactly 1 without) already holds at ba6a8ac. Not run.
  - CAP-009 still edits test/helpers/ledger-replay.ts (C3-T8).
  - A `ledger adopt` entry must name every path it writes with `{kind: adopt, id: <path>@sha256:<hex>}`, so config adopts are covered, and CAP-010's kind check (criterion 22, on its Blocked branch) composes when CAP-010 rebases.
  - The G1 check becomes a test.
- CAP-008 J7 (deadline before CAP-009 merges): C4-T9 cuts readBookFile's ledger hold from about 3 copies to 1.
  - Other items with the same deadline in 5db0f63f:
    - Gap 3: Q4.
    - Garbage branch ref reads unborn: step 2a takes doctor's headState, so the ref reads unborn, `headBytes` is null and rule f passes. That is the same outcome as git unreadable: no refusal on that ground, and under autocommit the write ends `GIT_FAILED` at step 5. C1 pins it in a test, and Security re-rates it.
    - QE gap A (an unsearchable root gives NOT_A_BOOK with no errno; owner Architect or BA/PM): not in CAP-009's files. The Orchestrator either routes it or moves its deadline.
  - The listDir and J5 pointer is closed on main by CAP-080 (1d96a75).
- R-c (init's and step 5's git hang on a FIFO): no gitRead change and no ruling are needed for CAP-009.
  - Step 2a's git reads are headState and headBlob, which already go through gitRead (10 s limit, SIGKILL, GIT_NO_LAZY_FETCH inherited from src/cli/index.ts). One write runs at most 5 git reads under the lock, and one timed-out read ends the git part (one limit).
  - The commit path (adopt included) is writeChangeSet, then commitBook, through git(), which has no limit by the gf-arch48 rule (owner hooks and signing are never cut short). Its reads (show, ls-files, ls-tree, config --get) are not on gitRead's list.
  - With a FIFO in `.git/config`, a write after CAP-009 waits 10 s at step 2a, skips rule f, writes, then hangs at step 5. Before CAP-009 it wrote, then hung at step 5. The exposure and its precondition (a write into `.git`) are the same, and takeLock still breaks a dead-pid lock once.
  - R-c stays accepted LOW. Bounding step 5's reads would need its own Architect ruling and ticket; it is not CAP-009 scope.
- R-078-2 (CAP-078 Security): step 2a runs checkChain on the raw bytes (rule c canonical spelling, a fatal UTF-8 decoder) before readLedger and the append, so CRLF, leading or trailing space, a BOM and invalid UTF-8 are refused as `CHAIN_BROKEN` before any byte is written.
  - Rule c runs even when git is unreadable; only rule f is skipped.
  - C1 tests each tamper, both committed and uncommitted.
  - The risk becomes MEDIUM if step 2a is dropped, so step 2a is in C1 and is never cut.
- [scan] clauses (second lander):
  - CAP-062 (c6 second case; c7 bullet 1; c12 bullets 5 and 6) is accepted and merges as batch 15. CAP-009 carries those tests through the real `capdesk positions diff` (C2-T4b).
  - CAP-010 (c16, c20) is Blocked, so it is expected to land after CAP-009 and carry its own. CAP-009 adds them only if CAP-010 reaches local main first, through the real policy show, validate and set.
  - No test is skipped or marked pending in between.

## Branch base
- If the batch 15 merge (CAP-062, and CAP-081 if it is in the batch) is on local main when the engineer is spawned, branch `grugops/ticket-to-pr-CAP-009` from that merge commit. CAP-081 edits config-bounds and approval-qe tests, which C2 may also have to touch, so this base avoids a conflict.
- Otherwise branch from ba6a8ac. Do C1 and C3 first, then merge local main into the branch once batch 15 lands, and only then do C2-T4b and the C2 discovery run.
- CAP-009 must not integrate before CAP-062. If it ever would, the Orchestrator records that CAP-062 carries the clauses (CAP-055 pattern), which re-opens an accepted ticket. Avoid that by ordering batch 15 first.

## Scope, dropped options, floor
- Scope (after the B1 split): step 2a on every guarded write except the three exemptions; the read-side hook in the CLI book gate; `ledger adopt` with the strategy.md and config classes, the rest-of-table refusal, the deletion refusal, `NOTHING_TO_ADOPT`, the config check and the approval; criteria 1, 2, 4 (write form), 5 to 17 and the CAP-062 [scan] clauses; G1, J7 and R-078-2; user docs.
- Dropped:
  - a second scanner, or a step-2a-only walk;
  - computing UNCOMMITTED or INSTALL_DRIFT in step 2a (the install list is still read to build the ignored set; see C1-T1);
  - a cap on `errors[]`;
  - normalising adopt paths;
  - any `--run` option on adopt;
  - caching the scan across commands;
  - timeouts on step 5's git;
  - the gap 3 fix, unless Q4 rules it;
  - the prices and mappings checks (B1);
  - a `config set`;
  - refactoring checkChain or replay.
- Floor (never cut):
  - step 2a before the config check and before any byte is written, with the lock released in `finally`;
  - the R-078-2 tamper refusals;
  - FIFO and symlink safety through the book read (criterion 13);
  - all-or-nothing adopt;
  - the approval on every adopt, with items naming exactly the validated bytes' sha256 (the bytes validated = the bytes hashed = the bytes written);
  - fixed-text messages, with no book bytes or path text outside `file`;
  - exit 2 with a byte-identical book (files, ledger, HEAD, commit count) on every refusal.

## Dev tasks: four ordered checkpoints, each green, one PR
Each checkpoint ends with lint, typecheck and the touched test files passing singly (never the full suite while the host is under load). The full gate runs once, at the end.

### C1: the shared scan and step 2a (writes)
- C1-T1, src/core/book/doctor.ts: extract the scan composition doctor already runs into one exported function, used by doctor, step 2a and the read hook. It runs headState and headBlob (gitRead), checkInstall's ignored set, readBookFile of the ledger (no bound, gf-arch32) and scanBook. It returns the ordered findings, a git-failed flag and the chain.
  - Step 2a keeps the findings with `blocking: true`, CHAIN_BROKEN first, then orderFindings, with no git or config entries and no cap.
  - The install list is read for its ignored set only. A changed listed path then gives FILE_UNTRACKED, blocking or not by location (ADR-0004 gf-arch45; `.capdesk/kit/` is under `.capdesk/`). Its INSTALL_DRIFT findings are dropped, and UNCOMMITTED is not computed.
  - doctor's output must stay byte-identical: no doctor test or test/helpers/doctor.ts snapshot is edited.
- C1-T2, src/core/book/writer.ts onLockedBook: replace the "CAP-009 inserts ADR-0011 step 2a here" comment with the scan. Any blocking finding refuses in the Q1 shape, with nothing written and the lock released.
  - A git failure never refuses on that ground (ADR-0011).
  - Add a mode for adopt: it skips the blocking refusal, refuses on CHAIN_BROKEN, and passes the full finding list to its build.
  - applyChangesOrUnchanged gets step 2a through the shared path, so an "unchanged" build is refused too. init still calls writeChangeSet directly and is exempt.
- C1-T3, src/core/codes.ts: add `OUT_OF_BAND_PENDING` (kind per Q1), `NOT_ADOPTABLE` (error, exit 2) and any code Q3 adds. Add their rows to docs/commands.md.
- Tests: new test/cli/out-of-band-write.test.ts through the built-in test write command (the CAP-007 criterion 3 command), plus test/core/book/step2a.test.ts for the seams.
  - c5: GIVEN an untracked `export.csv` in the book root, WHEN a write runs, THEN exit 0 and the ledger has 1 new entry.
  - c4 (write form, B2): GIVEN `strategy.md` edited, WHEN a write runs, THEN exit 2 with the Q1 refusal, the OWNER_EDIT finding naming `strategy.md`, the book byte-identical and no `.capdesk/lock` left.
  - ADR-0011 tests:
    - one refused write per blocking code: CHAIN_BROKEN, FILE_MODIFIED (`unknowns.yaml`), FILE_MISSING, OWNER_EDIT, and FILE_UNTRACKED under `prices/`;
    - one allowed write per non-blocking code: UNCOMMITTED, INSTALL_DRIFT, FILE_UNTRACKED elsewhere.
  - c12: three cases as written. The guard stays byte-identical, and the write with a directory guard is refused with FILE_UNTRACKED naming `.capdesk/lock.break/x`.
  - c13: GIVEN `unknowns.yaml` replaced by a FIFO, WHEN a write runs (spawned with timeout and SIGKILL), THEN it returns within 10 s, exit 2, FILE_MODIFIED naming `unknowns.yaml`, ledger +0, HEAD unchanged, the FIFO still present. afterEach releases any reader with an O_WRONLY|O_NONBLOCK open (gf-arch48 R3 pattern).
  - c14 case 1: 0-byte ledger in book A gives exactly 1 error, CHAIN_BROKEN line 1. The ledger stays 0 bytes and HEAD is unchanged.
  - c14 case 2 (B3): the symlinked ledger gives NOT_A_BOOK and the outside copy stays byte-identical.
  - c15: line 3 removed gives exactly 1 error, CHAIN_BROKEN line 3. The ledger keeps 2 lines and HEAD is unchanged.
  - c16: `.git` removed under autocommit true gives exit 1 GIT_FAILED, no OUT_OF_BAND_PENDING or CHAIN_BROKEN, and ledger +1.
  - c17 case 1: 250 untracked files `prices/u000.yaml` to `prices/u249.yaml` give exactly 250 FILE_UNTRACKED in byCodeUnit order, no `data.errors_total`, and the book unchanged.
  - c17 case 2:
    - Fixtures: `.capdesk/install.json` written through the test write, listing a path outside the core layout (for example `AGENTS.md`) whose bytes then change; then a write whose commit fails under a pre-commit hook `exit 1`, after which the hook is removed.
    - Result: the write exits 0, with neither INSTALL_DRIFT nor UNCOMMITTED in `errors[]` or `warnings[]`.
  - R-078-2: GIVEN a ledger tampered with CRLF, a leading space, a UTF-8 BOM, an FF byte in a string, or C3 28 in a string, each once uncommitted and once committed as HEAD, WHEN a write runs, THEN exit 2, CHAIN_BROKEN line 1, the ledger bytes unchanged and HEAD unchanged.
  - Garbage ref pin: GIVEN `refs/heads/<branch>` holding garbage under autocommit true and nothing else pending, WHEN a write runs, THEN no OUT_OF_BAND_PENDING. Record the exit, expected 1 GIT_FAILED from step 5. This pins the current behaviour for Security.
  - Seam (vi.mock node:child_process, doctor-seam pattern): headBlob failing (the 64 MiB stand-in) or headState timing out gives no refusal at step 2a. Step 2a issues at most 5 git calls, all with `timeout: 10000`.
  - Registry: every registered spec with `mutates && opensBook`, except `ledger adopt`, is refused on a pending OWNER_EDIT (the readonly precedent). On main this covers the test write only. The CAP-062 batch adds no writer.
  - NFR-14: a marker string inside the edited `strategy.md` and inside a tampered ledger line appears nowhere in stdout or stderr, in text mode or with --json.
- C1 discovery (red first, before any declared edit): with T1 to T3 in place, run each candidate file below singly and list every test that flips, with its reason. Every flip must fall into class A or B (Declared edits). Any other flip: stop and publish a failed-attempt note. Do not edit it.

### C2: the read-side hook
- C2-T4, src/cli/main.ts bookGate: for `opensBook && !mutates && !diagnoses`, after NOT_A_BOOK and before loadConfig ("CAP-009 inserts the read-side out-of-band scan here"), run the C1-T1 scan.
  - Blocking findings become warnings in the Q1 shape. A config refusal keeps them, and a handler result gets them before its own warnings.
  - bookGate returns errors and warnings. The handler's own result still passes checkResult unchanged.
  - doctor (diagnoses) is untouched.
- C2-T4b: the CAP-062 [scan] clauses through `capdesk positions diff --json`, as assertions added to CAP-062's existing cases:
  - c6 case 2: the copied version file gives exit 0 and the warning for FILE_UNTRACKED on the copy;
  - c7 bullet 1: one changed byte in V1 gives exit 2, FILE_MODIFIED, and the warning for the same path;
  - c12 bullet 5: an untracked file in a core path gives exit 0 and the warning;
  - c12 bullet 6: a `state.yaml` hand edit gives exit 0, answers from V1, and the warning for FILE_MODIFIED on `.capdesk/state.yaml`.
- Tests: new test/cli/out-of-band-read.test.ts, using the test read command (`opensBook`, not `mutates`) and `positions diff` when present.
  - c10: GIVEN the config with an unknown key `harness`, WHEN a read runs, THEN exit 2, `errors[]` holds CONFIG_INVALID with field `harness`, `warnings[]` holds the FILE_MODIFIED finding for `.capdesk/config.yaml` in the Q1 shape, `data` holds no result, and the book is unchanged.
  - c11: GIVEN `strategy.md` edited and a valid config, WHEN a read runs, THEN exit 0, the usual answer, and the OWNER_EDIT warning.
  - Every registered read command warns: iterate the registry (`opensBook && !mutates && !diagnoses`, plus the test read so the set is never empty).
  - A non-regular `.capdesk/lock` gives a read warning (gf-arch29, optional case).
  - A clean book gives `warnings: []`.
- C2 discovery, as in C1.

### C3: `ledger adopt`
- C3-T5, new src/core/book/adopt.ts: the adopt build (group 5, per the Q3 order). It takes the scan findings and the argv paths.
  - A path with no finding gives `NOTHING_TO_ADOPT`, one error per such path, with `file`.
  - Class table:
    - `strategy.md` with OWNER_EDIT: a valid UTF-8 check;
    - `.capdesk/config.yaml` with FILE_MODIFIED: already proven by the group 1 config check (one validation, so the field code is reported once);
    - prices and mappings: the interim refusal (B1);
    - everything else, `.capdesk/lock.break` included: NOT_ADOPTABLE, naming the class and the remedy in fixed text;
    - FILE_MISSING: the Q3(a) code.
  - The bytes are read once through readBookFile (Q3(e) bound). The change set maps each path to exactly those bytes, so the validated, hashed and written bytes are the same.
  - Items: one `{kind: adopt, id: <path>@sha256:<hex>}` per path.
- C3-T6, src/cli/commands.ts: `ledgerAdoptCommand`:
  - name `ledger adopt`, `opensBook` and `mutates` true;
  - `gated: () => true` (always gated);
  - `options: {}`, so `--run` is FLAG_UNKNOWN by the existing parse;
  - positionals min 1, max a fixed bound, or as Q3 says;
  - a text renderer;
  - registered in DEFAULT_COMMANDS.
  - The handler passes WriteContext.approval (Security R-a contract) and `run: null`.
- C3-T7, src/core/book/writer.ts: an `applyAdopt`-style entry on the shared onLockedBook path, in the adopt mode from C1-T2. The order is NOT_A_BOOK, profile, lock, CHAIN_BROKEN refusal, config, approval (group 4), adopt build (group 5), then steps 3 to 5. Entry `command` is "ledger adopt", with `run: null`.
- C3-T8, test/helpers/ledger-replay.ts: the adopt branch. A `ledger adopt` entry needs an `{adopt, <path>@sha256:<hex>}` item for every path it writes. New test/helpers/ledger-replay-adopt.test.ts covers:
  - the G1 check (0 entries with the item, exactly 1 without);
  - a config adopt entry with and without its item;
  - an adopt entry carrying an `artifact`-kind item for `strategy.md`, which is flagged.
  - The existing ledger-replay*.test.ts files stay unedited and green.
- Tests: new test/cli/ledger-adopt.test.ts (built-CLI or `run()` with real books).
  - c1: GIVEN `strategy.md` edited, WHEN `ledger adopt strategy.md --approval "<text>"` runs, THEN 1 new entry with the new hash and the approval (its items as above), 1 new commit, and doctor exits 0.
  - c2: a position version file edited gives NOT_ADOPTABLE, exit 2, and the book byte-identical.
  - c6:
    - `dispatch: auto` to `role-load` is adopted: 1 entry, and doctor exits 0;
    - `dispatch: always` gives DISPATCH_SETTING_INVALID once, exit 2, and the book unchanged.
  - c7: exactly 1 NOTHING_TO_ADOPT, with file `.capdesk/config.yaml`; `strategy.md` is not adopted; the book is unchanged.
  - c8: the entry has `run: null`.
  - c9:
    - adopt `strategy.md` with the config at `dispatch: always`: DISPATCH_SETTING_INVALID with file `.capdesk/config.yaml`, nothing adopted, the book unchanged, and doctor still reports OWNER_EDIT and FILE_MODIFIED;
    - then, after the config is corrected to `role-load`, adopt both paths: exit 0, 1 entry naming both paths, 1 approval with 2 items, and doctor exits 0.
  - c12 adopt half: `.capdesk/lock.break` gives NOT_ADOPTABLE and the book unchanged.
  - Refusals, each with exit 2 and the book unchanged:
    - every rest-of-table class: `policy/*`, `positions/*`, a raw `imports/*` file, `policy.yaml`, `instruments.yaml`, `unknowns.yaml`, `.capdesk/state.yaml`, the ledger, `reports/**`, `runs/**`;
    - a deletion (Q3(a));
    - an untracked `export.csv` in the root;
    - a broken chain: CHAIN_BROKEN in the Q1 shape, before the config check;
    - no approval: APPROVAL_REQUIRED;
    - `--run x`: FLAG_UNKNOWN;
    - `--profile readonly`: PROFILE_DENIED;
    - all-or-nothing: one adoptable path and one refused path gives nothing adopted and only the refused path's error.
  - ADR-0024 "adopt with a run open" cannot be built until runs exist (CAP-024); CAP-051 tests the exemption.

### C4: J7 and docs
- C4-T9, src/core/book/read.ts readPath:
  - Hold one full-size copy: an fstat-sized buffer read in place, then a check for EOF. The Buffer itself is returned as the Uint8Array, with no final copy.
  - Results, reasons, errno classes and the maxBytes bound are unchanged, and every existing read*.test.ts passes unedited.
  - New child-process test (`--max-old-space-size`, timeout and SIGKILL): readBookFile of a 32 MiB file raises `process.memoryUsage().arrayBuffers` by less than 1.5x the file size. The base is about 3x, so the test is red on main.
- C4-T10, docs/commands.md:
  - a `ledger adopt` section;
  - `OUT_OF_BAND_PENDING` on writes and reads (Q1 shape);
  - the new codes' rows;
  - a Recovery section: after a crash, revert and re-run; after CHAIN_BROKEN, restore `.capdesk/ledger.jsonl` from git, run doctor again, then revert or adopt (ADR-0011).
  - If a docs/codes consistency test exists, it stays unedited apart from the declared count edit.

## Declared edits to existing tests
- D1, test/core/codes.test.ts (and the docs table test, if it counts): the registry count goes from 55 to 55 + n, where n is the number of new codes. A mandated registry change, not an integrity edit.
- Class A (integrity edits, mandated by ADR-0011 and ADR-0004 item 3 "once CAP-009 lands, step 2a refuses first"): a test that seeds a blocking finding and then writes, and asserted a later refusal or a success, now gets the step 2a refusal. Known candidates to check in C1 discovery:
  - test/cli/ledger-not-json.test.ts, test/core/book/ledger-not-json.test.ts, test/cli/cap078-qe.test.ts, test/core/book/cap078-qe.test.ts, test/core/book/ledger-surrogate.test.ts and ledger-surrogate-qe.test.ts. These asserted parseLedger's `ledger: line <n> is not an entry` through the write path.
    - Each edit asserts the step 2a refusal instead and keeps every NFR-14 no-leak assertion.
    - parseLedger's fixed text and writeChangeSet's own throw keep a direct core test. Add one if the file has none, so no coverage is lost.
  - test/core/book/writer.test.ts, writer-qe-gaps, writer-qe, writer-qe2, writer-dotgit-i, cap064-qe, cap064-lock-race-qe, cap076-qe, ledger-nonregular, test/cli/book.test.ts, book-qe3, book-sec, merge-escape-book-qe4 and test/core/positions/store.test.ts. Each flips only where the test leaves an untracked or changed file in a core path before a write.
- Class B (integrity edits, mandated by ADR-0011 "Read commands" and ADR-0026 gf-arch10): a read test whose book holds a blocking finding gains the scan warning, so an asserted `warnings: []` or exact stderr text changes. Candidates:
  - test/cli/config-bounds*.test.ts, config-surrogate*.test.ts, heads-bounds*.test.ts (hand-edited config or state);
  - main.test.ts, contract-qe*.test.ts and stderr-lines*.test.ts, if they read an edited book;
  - CAP-062's positions diff tests, for the [scan] clauses.
  - Each edit replaces the old value with the exact scan warning. None removes an assertion.
- Every class A or B edit lands in its own commit, "test(...): declared integrity edits, step 2a (CAP-009)", listing the file, the test and the reason, after the red run that shows the flip.
- No assertion is deleted or loosened, and nothing is skipped or marked todo (the skip registry count stays unchanged).
- The final list goes in the engineer's note for QE and the human (test_integrity: warn).

## Red first
- C1: write c13, c14, c15 and the R-078-2 cases first. They are red on ba6a8ac (writes go through; the 0-byte ledger starts a second genesis). Then build T1 to T3.
- C2: c10 and c11 first; they are red, with no warnings.
- C3: c1 and c7 first; they are red, with COMMAND_UNKNOWN.
- C4: the memory test first; it is red at about 3x.

## Gate (once, at the end, not while the QE load check runs)
- `npm ci` only if the lockfile changed; it must not change, because no dependency is added.
- `npx eslint . --ignore-pattern '.claude/'`, `npm run typecheck`, `npm test` (coverage threshold), `npm run build`, `node scripts/check-licences.mjs`.
- Skip count N from `npx vitest run --reporter=json --outputFile=<f>`, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`.
- Bound every probe with `timeout 300` and `node --max-old-space-size=4096`, and leave nothing running.

## NFR measurements (record numbers, no target: ADR-0011 sets none)
- N1: git children per write. Expected +5: 3 rev-parse calls, then ls-tree and cat-file. Use a PATH shim count as in QE 9011505c.
- N2: wall time of one test write, and of one read, on a fresh book and on a book with 1000 ledger entries and 500 ledgered price files, on base and on the branch (median of 5 runs, under timeout 300).
- N3: J7. The arrayBuffers peak for 32 MiB before and after.
- N4: the full-suite duration before and after, from the gate runs.
- NFR-04 and NFR-10: every refusal test asserts exit 2 and a byte-identical snapshot (files, ledger, HEAD, commit count). NFR-14: the marker checks in C1.

## Security/NFR review list
1. Step 2a reads only through the book read (O_NONBLOCK, O_NOFOLLOW, lstat per component). No ledgered entry can hang a write or redirect a read (c13; a symlinked ledger is NOT_A_BOOK).
2. R-078-2 closed: each tamper is refused before any byte is written, committed or not.
3. Lock hold time: at most one 10 s git limit at step 2a, and the lock is released on every path.
4. R-c unchanged (see above). Adopt adds a commitBook caller and no new exposure.
5. Q4 gap 3 and the garbage-ref pin: re-rate or close.
6. Adopt laundering:
   - always gated;
   - one adopt item per path, holding the sha256 of the validated bytes;
   - the validated, hashed and written bytes are the same (no TOCTOU between check and record);
   - CHAIN_BROKEN is refused first;
   - the config is validated before any adopt.
7. Adopt opens only paths the scan found, never an argv path. Argv paths are compared literally and appear only in `file`, escaped (ADR-0007).
8. Exemptions are exactly `init`, `ledger adopt` and (later) `adapter generate`. The registry test proves no other writer skips step 2a.
9. The read-side hook writes nothing and adds only warnings, and a config refusal keeps them.
10. NFR-14: no book bytes or thrown text in any new message or hint.
11. J7 closed (one copy).
12. The declared integrity edits list (classes A and B): no assertion is weakened, and parseLedger's direct coverage is kept.
13. The G1 helper: the adopt kind is enforced for every path of a `ledger adopt` entry.
14. The interim refusal of prices and mappings (B1) is stricter than ADR-0011, never looser.

## Scores (the rubric, on the plan above after the B1 split)
- F1 files = 2. Product and docs: doctor.ts, writer.ts, adopt.ts (new), read.ts, codes.ts, commands.ts, main.ts, docs/commands.md. Tests: out-of-band-write, step2a, out-of-band-read, ledger-adopt, ledger-replay.ts, ledger-replay-adopt, the read memory test, codes.test.ts, plus the class A and B edits. That is 16 or more files.
- F2 spec = 2. Q1 (the public wire shape of OUT_OF_BAND_PENDING) and Q3 (adopt codes and order) are unruled. Q2 also applies if B1 is declined.
- F3 risk = 2. Security (the out-of-band guard; R-078-2), concurrency (the scan under the lock, git timeouts), test integrity (classes A and B), data writes, public interface (a new command, new codes), config.
- F4 novelty = 1. A new mix of known patterns: the scan (scan.ts, doctor.ts, CAP-008), the guarded-writer steps (writer.ts, CAP-007), gated commands (approval.ts, test/helpers/approval-commands.ts, CAP-012).
- F5 tests = 2. Core seams, CLI and built-CLI child processes (FIFO, memory), plus new fixtures (git hooks, install.json, 250 files, ledger tampers).
- F6 blast = 2. onLockedBook is the one path of every guarded write (applyChanges and applyChangesOrUnchanged; src callers writer.ts and positions/store.ts; 31 test files call them). bookGate gates every read (19 test files define read commands). Also the codes registry and the shared replay helper (CAP-037, CAP-010).
- Sum 11, senior. Rules that fired:
  - Rule 2 (F2 = 2): not dispatchable, so back to design for Q1 and Q3.
  - Rule 6 (8 to 12): senior.
  - Rule 7 (F3 = 2): at least mid.
- Size: not XL, and the file plan fits one PR as four green checkpoints, so no SPLIT_REQUIRED. B1 is a dependency split, not a size split.
- If the Orchestrator wants smaller PRs, the cut is after C2 (scan, step 2a and the read hook) and before C3 and C4 (adopt, J7, docs). The step 2a hints already name `ledger adopt` (CAP-008 D7), so the two halves should land in the same batch.
- Expected after the rulings: F2 = 0, sum 9, senior.
- Adapter: grugops-software-engineer-senior (not to be dispatched until Q1 and Q3 are answered and BA/PM rules on B1 to B3).

## Tech Lead plan
- Level: senior, provisional. Adapter: grugops-software-engineer-senior. Sum 11 (F1 2, F2 2, F3 2, F4 1, F5 2, F6 2).
- NOT dispatchable: F2 = 2, so it goes back to design.
  - Architect: Q1, the wire shape of OUT_OF_BAND_PENDING in errors[] and warnings[] given the one-kind registry and "exactly 1 error"; Q3, adopt codes and order (deletion, invalid UTF-8, non-regular, group 5 order, strategy.md read bound); Q4, the gap 3 ruling before merge.
  - BA/PM: B1, split the prices and mappings adopt classes (criterion 3) into a new ticket after CAP-021, CAP-011, CAP-018 and Q2, with an interim refusal; B2, criterion 4 uses a write instead of `run start`; B3, criterion 14 case 2 is NOT_A_BOOK.
- Plan: one PR, four green checkpoints. C1 shared scan plus step 2a (R-078-2 closed here); C2 read hook plus the CAP-062 [scan] clauses; C3 `ledger adopt` plus the G1 replay-helper adopt branch; C4 J7 one-copy read plus docs. The class A and B integrity edits are declared after a red discovery run.
- Branch from the batch 15 merge commit if CAP-062 is on local main, otherwise from ba6a8ac, merging main before C2-T4b. CAP-009 integrates after CAP-062. CAP-010 carries its own [scan] clauses unless it lands first.
- R-c: no gitRead change and no ruling needed (step 2a is already limited; the commit path keeps the accepted LOW).
- Note: this decision note (context cap-009).
