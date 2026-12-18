# ADR-0011: Pending out-of-band edits block writes; `ledger adopt` rules

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0004 (guarded writer, crash recovery, `ledger adopt`). Answers System Analyst question SA-Q10, and decides the proposed `ledger adopt` refusal rules (context `gf-analysis`).

Amended 2026-11-27 (subtask gf-arch4).
- The "its schema" check for `.capdesk/config.yaml` in the adopt table is config schema 1 (ADR-0020). Adopting an invalid `dispatch` value is refused with `DISPATCH_SETTING_INVALID`.
- A dry run given `--run` records a proposal under `runs/` (ADR-0021). It is a write, so step 2a applies to it.
- `runs/**`, proposals included, stays not adoptable.

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0024: `context` with `--run` moves from the read list to the writes, and step 2a applies to it. While a blocking finding is pending, every write in an open run is refused, `run finish` and `run abandon` included. The owner reverts or adopts, and the same run continues.
- ADR-0024: `ledger adopt` works with a run open. It takes no `--run`, is exempt from `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED`, and its ledger entry has `run: null`.
- ADR-0026: a path with no pending finding is refused with `NOTHING_TO_ADOPT`.

Amended 2026-11-27 (subtask gf-arch10).
- ADR-0020 / ADR-0026: read commands warn on blocking findings but refuse on an invalid `.capdesk/config.yaml` (`CONFIG_INVALID` or the field code), keeping the findings in `warnings[]`. The config check runs after the scan.
- `ledger adopt` of any path is refused while the config on disk is invalid; its `CHAIN_BROKEN` refusal comes first. The owner reverts or corrects the config edit first (ADR-0020 rule 3).

Amended 2026-11-28 (Architect/Design, subtask gf-arch24). Answers the CAP-008 System Analyst point SA-C08-7 edge (context `cap-008`, note 20261128T225619Z-system-analyst-observation-6d029a38). The edits are marked "(gf-arch24)". No new code.
- A `FILE_UNTRACKED` finding at exactly `.capdesk/lock.break`, the break guard, does not block. doctor still reports it (CAP-008 criterion 7).
- Step 2a and the read commands run the doctor scan of ADR-0004 (gf-arch24), limited to the blocking findings.

Amended 2026-11-30 (Architect/Design, subtask gf-arch52). Answers Q1 to Q3 and B1 of the CAP-009 Tech Lead plan (context `cap-009`, note 20261130T003010Z-tech-lead-decision-a1757f4f). The edits are marked "(gf-arch52)".
- Q1: the kind and the wire shape of `OUT_OF_BAND_PENDING`, on a refused write, on a read and for `ledger adopt`'s `CHAIN_BROKEN` refusal.
- Q3: the `ledger adopt` path check, its order and the outcomes this ADR left without a code.
- Q2 and B1: where "additions only" finds the recorded price entries, and the interim refusal of the prices and mappings classes if BA/PM splits them out.
- No new code. `OUT_OF_BAND_PENDING` and `NOT_ADOPTABLE` are this ADR's codes; this amendment fixes their kinds and shapes. The registry's one-kind rule and the problem shape (ADR-0007) are unchanged. Q4 (HEAD's ledger over 64 MiB) is ruled in ADR-0004 (gf-arch52).

Amended 2026-11-30 (Architect/Design, subtask gf-arch53). Answers CAP-086 inputs A1 and A2 and the mappings-interim question (BA/PM note 20261130T005355Z-ba-pm-decision-d7e8f153 and Orchestrator note 20261130T005446Z-orchestrator-decision-68191373, context `gf-plan57`). The edits are marked "(gf-arch53)". The gf-arch52 lines and the table are not edited.
- A1: the codes and stages of the prices and mappings class checks. They reuse registered codes (ADR-0026, gf-arch25; ADR-0014; ADR-0026 table). The only code these classes add is `PRICE_CONFLICT`, which this ADR and ADR-0006 already name. Two `NOT_ADOPTABLE` rows are added for a class file that cannot be read.
- A2: the price-file bound is `VERSION_FILE_MAX_BYTES` (16777216 bytes), the bound of the instrument master read.
- A3: the gf-arch52 B1 condition holds for the prices class. The mappings class may keep the interim row in an M0 release under the conditions below.

Amended 2026-11-30 (Architect/Design, subtask gf-arch54). Answers the CAP-009 step 2a cost and the two `ledger adopt` choices that ADR-0026 does not give (context `cap-009`, engineer note 20261130T020107Z-software-engineer-decision-dbe42264, Orchestrator ruling 20261130T020208Z-orchestrator-decision-7fdd0ffa). The edits are marked "(gf-arch54)". No new code, and no rule of the scan changes.
- Step 2a stays doctor's full chain check. Its cost is cut in the escape pass (ADR-0002, gf-arch54), and no line is skipped (ADR-0004, gf-arch54).
- The `NOTHING_TO_ADOPT` message and hint, and the success output of `ledger adopt`. The engineer's text and data shape are confirmed. Each adopted path's text line gains the label `path: `.

Amended 2026-11-30 (Architect/Design, subtask gf-arch58). Answers CAP-009 Security/NFR R1 and QE G2 (context `cap-009`, notes 20261130T082947Z-security-nfr-decision-30f9417e and 20261130T082322Z-qe-e2e-decision-b66f1027). The edits are marked "(gf-arch58)".
- Every fixed hint that names `capdesk ledger adopt` must be true for its path. The `FILE_UNTRACKED`, `FILE_MODIFIED` and `FILE_MISSING` hints change, and so do the step 2a warning hint and two `NOT_ADOPTABLE` rows. An untracked `strategy.md` gets a row of its own in place of the not-regular row. (gf-arch64) Superseded: under proposal A, approved, that row is not added, and an untracked `strategy.md` goes to rule 6.
- These are message and hint corrections within the rules. Nothing new is refused or accepted. Codes, exits and the order stay the same, and every text stays fixed ASCII (NFR-14). (gf-arch64) Proposal A, approved, adds one exception: an untracked `strategy.md` that passes rule 6 is accepted.
- The `FILE_UNTRACKED` hint list of ADR-0004 item 6 (gf-arch29) is amended here, and this ADR wins. ADR-0004 is not edited in this subtask.
- Whether a new `strategy.md` may be adopted is a rule change. It is proposed to the owner (proposal A below) and not ruled here. (gf-arch64) The owner approved it on 2026-11-30.

Amended 2026-11-30 (Architect/Design, subtask gf-arch64). Records the owner's approval of proposal A (owner-decisions note 20261130T103757Z-orchestrator-decision-7c9aeb91, item 2), brings the dependent text in line with it, and rules the two open items of the BA/PM note 20261130T104910Z-ba-pm-decision-140310bd (context `gf-plan65`). The edits are marked "(gf-arch64)". CAP-097 carries the change.
- **Proposal A is ruled.** `ledger adopt` accepts an untracked `strategy.md` that passes rule 6, with the owner's approval as for any adopt. The ruling covers an out-of-band `strategy.md` however it was produced: by hand, derived, or written by another tool. The owner noted that the file that raised this was derived, not hand-made.
- **What follows from it.** The gf-arch58 new-strategy row is not added, so `ADOPT_ROWS` stays at 12 rows. Rule 5 sends an untracked `strategy.md` on to rule 6. `strategy.md` gets the adoptable `FILE_UNTRACKED` hint from CAP-097 on. Four fixed hints in `scan.ts` and `writer.ts` name `capdesk ledger adopt`: that hint, the config `FILE_MODIFIED` hint, `OWNER_EDIT` and the step 2a warning.
- **Open item (a), ruled.** The not-regular row's hint changes to `restore it from git, or move it out of the book if it is new, then run the command again`. That text is true for a new file as well as a recorded one. See "Remedy hints".
- **Open item (b), resolved in part.** Nothing built or specified expects an earlier strategy entry in the ledger: not `artifact submit --kind strategy`, not the strategy digest, and not the artifact chain. One narrower question stays `UNKNOWN - verify` for BA/PM: whether a `strategy.md` first recorded by adopt counts as "stored" for setup's resume rule. See "Proposal A".

Amended 2026-11-30 (Architect/Design, subtask gf-arch67). Rules two LOW follow-ups of the CAP-097 reviews (context `cap-097`): Security/NFR H1 (note 20261130T115357Z-security-nfr-decision-a406d14a) and QE G2, which Security/NFR confirmed (note 20261130T114432Z-qe-e2e-decision-d000e758). "Remedy hints" gains two bullets, and Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch67)".
- **H1.** `FILE_MODIFIED` at `strategy.md` gets a hint of its own: make the file readable and run doctor again, or restore it from git, which discards the edit. The adopt not-regular row is unchanged.
- **G2.** The config `FILE_MODIFIED` hint changes value: fix any fault listed for the file, then adopt. `CONFIG_INVALID` gets no hint.
- Both are hint changes within the rules (ADR-0007: messages may improve). They use fixed ASCII with no path (NFR-14), and no code, exit, order or accepted input changes. The owner is needed only to sign off by name on the existing test lines they move. They go in one follow-up ticket after CAP-097 merges.

Amended 2026-11-30 (Architect/Design, subtask gf-arch69). Rules CAP-104 QE G3 (context `cap-104`, QE note 20261130T125339Z-qe-e2e-decision-026bbc43; Security/NFR note 20261130T130027Z-security-nfr-decision-cb12bfe9, section 3). "Remedy hints" and "Crash recovery" each gain one line, and Alternatives, Consequences and Rollback each gain lines. All are marked "(gf-arch69)".
- **G3.** The `CHAIN_BROKEN` hint changes value. It now says to copy the disk ledger out of the book before restoring it from git, because the disk copy can be the only true one.
- It is a hint change within the rules (ADR-0007: messages may improve). It is fixed ASCII with no path text beyond the fixed ledger name the hint already holds (NFR-14), and no code, exit, order, message or accepted input changes. The owner is needed only to sign off by name on the 5 existing test lines it moves (7 tests in 4 files, measured). It shares one follow-up ticket with ADR-0004 R-104-S1 (gf-arch69), after CAP-104 merges.

Amended 2026-11-30 (Architect/Design, subtask gf-arch77). The "Crash recovery" line gains one sentence, marked "(gf-arch77)": the docs recovery steps restore from HEAD and read with replacement refs off (CAP-107 QE G1 and G3, Security/NFR note 20261130T215604Z-security-nfr-decision-b133bd22). The `CHAIN_BROKEN` hint is unchanged. The text and the follow-up ticket are in ADR-0004 (gf-arch77).

Amended 2026-12-01 (Architect/Design, subtask gf-arch81). Answers design items E1, E4 and E5 of the CAP-021 Tech Lead plan (context `cap-tl-batch4`, note 20261201T134720Z-tech-lead-decision-7dd271de). The edits are marked "(gf-arch81)". No new code.
- E1: the A2 check "the largest file `prices set` can write fits the bound" fails. The bound is not raised; the writer is capped instead (ADR-0026 gf-arch81, ADR-0006 gf-arch81). That narrows what `prices set` accepts, so it is owner item W1 and is marked "owner decision pending". (gf-arch82) The owner approved W1 on 2026-12-01 (note 2c547605).
- E4: adopt stage 7's "every field equal" is byte equality of the strings, as `prices set` compares a re-set.
- E5: a new paragraph, "Reading a prices file in a command", gives the reader, its schema and its fault rows. Stage 4 gains the FX pair form (E2).
- Alternatives, Consequences and Rollback each gain entries.

Pointer (Architect/Design, subtask cap-022-arch, 2026-12-06). Which `prices/` files `compute` reads with the reader of "Reading a prices file in a command" is in ADR-0017 (cap-022-arch), decision 14: every real-date file on or before the as-of, in ascending date order, with the first fault as the sole error; other names are not read and stay with the scan; a `prices/` that cannot be listed is one `FILE_MODIFIED`, `file: prices`. The text below is not edited.

Amended 2026-12-13 (Architect/Design, subtask cap-086-arch). Closes CAP-086 open input H (BA/PM note 20261213T102916Z-ba-pm-decision-920cbac1; Orchestrator notes 20261130T010428Z-orchestrator-decision-405efcac and 20261213T125000Z-orchestrator-decision-9d580348). Two lines are edited, the table's prices row and the gf-arch53 "Text" bullet, and Alternatives, Consequences and Rollback each gain lines. All are marked "(cap-086-arch)". No new code.
- **The M0 hint.** The `ledger adopt` `PRICE_CONFLICT` hint drops the clause `, and change a recorded price with capdesk prices set --correct`. The hint is `restore the file from git; add new prices with capdesk prices set`, the text CAP-086 criterion 1 and FEAT-001 (the adopt table, prices row) hold. The message is unchanged.
- **Why.** CAP-045 (`prices set --correct`, ADR-0015) is off the M0 exit list and still in Backlog. In M0 the clause would name a flag that does not exist, which breaks the gf-arch58 rule that a fixed hint names the remedy that works. M0 scope is not widened for a hint (BA/PM and Orchestrator, note 405efcac).
- **The hint is true in every case that reaches it.** `PRICE_CONFLICT` arises only at stage 7, after stage 6 found HEAD's blob with the ledgered hash. So `restore the file from git` brings back the recorded bytes, and `prices set` adds new prices. The hint offers no way to change a recorded price, because M0 has none (ADR-0015 Consequences).
- **Where the clause comes back.** With CAP-045. The ticket that ships `--correct` restores the clause, as a hint change under ADR-0007, in this table row, the gf-arch53 "Text" bullet, the code, `docs/commands.md` and the adopt tests. The same ticket revisits the `prices set` `PRICE_CONFLICT` hint (CAP-021, `docs/commands.md`: `prices set adds prices; a recorded price is not changed in this version`), which is no longer true once `--correct` exists. The `prices set` tests that pin "no `--correct`" (`test/cli/prices-set.test.ts` line 278, `test/core/prices/set.test.ts` line 205, read at 4137c8a1) then move as declared integrity edits. BA/PM words this in CAP-045; this ADR edits no ticket.
- **Within the rules.** It is a hint change only (ADR-0007: messages may improve). The hint is fixed ASCII (`^[\x20-\x7e]+$`), with no path text and no file byte (NFR-14). The code, exit, message, `file`, the absent `line` and `field`, the stage order and the set of accepted and refused inputs do not change. The table's classes and checks do not change, so the gf-arch52 B1 condition and the gf-arch53 A3 mappings condition ("the table is unchanged") still hold.
- **What it touches.** Nothing shipped. At 4137c8a1, `src/` and `docs/` hold no adopt `PRICE_CONFLICT` (CAP-086 builds it), and no test or source line holds the dropped clause. So no test line moves and no owner sign-off is needed for this amendment.

Pointer (Architect/Design, subtask cap-128-arch, 2026-12-13). "Still answer" under "Read commands" is about the scan's findings. It does not cover a file whose content the reader refuses. An `instruments.yaml` that repeats an `id` is now one such fault: one `FILE_MODIFIED`, with the scan's `OUT_OF_BAND_PENDING` still in `warnings[]` (ADR-0006 and ADR-0026, cap-128-arch). The remedy is the restore from git this ADR names. The text below is not edited.

Amended 2026-12-13 (Architect/Design, subtask cap-086-arch2). Rules CAP-086 pre-dispatch item D-086-1 and confirms plan choice P-2 (Tech Lead note 20261213T105352Z-tech-lead-decision-b5fc4066; Orchestrator note 20261213T141500Z-orchestrator-decision-f30c42af). The edits are marked "(cap-086-arch2)": two lines in gf-arch53 stage 5, one line under "A master fault", one case in the gf-arch52 "Not available" list, and lines in Alternatives, Consequences and Rollback. No new code, row or text.
- **D-086-1: option A, fail closed.** Adopt skips step 2a, so a hand-edited `instruments.yaml` that still parses reaches stage 5. Stage 5 now checks against the recorded master only. If the scan found any pending finding at `instruments.yaml`, that finding is the master fault, and the master is not read. Otherwise `readMaster` runs as before, and its fault is the master fault. Adopt can no longer record a close that only an unrecorded master allows, which `prices set` could never have written (the gf-arch53 principle) and which would break the ADR-0017 gf-arch8 currency premise once the master is restored.
- **Which paths need the master.** Only a path that reaches stage 5 with at least one close. A path whose `closes` list is empty skips stage 5, as `prices set` never reads the master for a rate (`src/core/prices/set.ts`, step 1). This is how "the class paths that needed the master" under "A master fault" is read.
- **P-2 confirmed.** When HEAD's blob has the ledgered hash but fails stage 3 or 4, the recorded entries count as not available. The path gets the fail-closed row: never `PRICE_CONFLICT`, never accepted. In this version the case cannot arise from a capdesk write (see the "Not available" list).
- **Within the rules.** Option A refuses more and accepts nothing new. It reuses the finding doctor already gives, with its fixed code, message and hint (NFR-14). Nothing is shipped: `src/` has no prices class yet, and no existing test line moves. So this amendment needs no owner item. The owner still signs CAP-086 E-1..E-10.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). Owner item D-79-1, drafted in the arch-030-031 decision note (context `cap-079`), would give `CHAIN_BROKEN` a second fixed hint when the finding is the ledger read fault with errno `EACCES` or `EPERM`: `check that you can read the book's folders and .capdesk/ledger.jsonl, then run capdesk doctor again`. That changes gf-arch69's "one hint for every `CHAIN_BROKEN`", so it waits for the owner. The text below is not edited.

Amended 2026-12-18, owner-approved (Architect/Design, task arch-batch54; owner item D-041-1, option A; note 20261218T230324Z-orchestrator-decision-923afe36, context `owner-decisions`, item 1). `adapter generate` keeps its exemption from step 2a for a pending edit, but it now refuses on `CHAIN_BROKEN`, as `ledger adopt` does. Its line in "Exempt from step 2a" is replaced and marked "(D-041-1)". The old line gave as its reason that the command "writes only install files (ADR-0005)", which is no longer true: ADR-0036 decision 5 has it write a ledger entry and commit. The full ruling is note 816fef2f (context `cap041-arch2`). No new code, message or hint.

## Context

§9: the core is the only writer except for `strategy.md`, and `doctor` reports anything changed outside the core. The owner adopts or reverts it. §10.4: the ledger makes an out-of-band edit visible at the next interactive run. ADR-0004 left two things open.
- Whether a write may proceed while an out-of-band change is pending. SA-Q10 asks this for run start and for a write to the affected path.
- What `ledger adopt` may accept. The System Analyst proposed refusing immutable inputs and schema-invalid files.

Two risks shape the answer.
- **Reads.** The core reads mutable files: `instruments.yaml`, `prices/*.yaml`, `unknowns.yaml`, `.capdesk/state.yaml`, `.capdesk/config.yaml` and mappings. A hand edit to any of them would silently flow into computed output and stored artifacts.
- **Writes.** A write to an edited path would overwrite unrecorded content, which could be owner text (invariant 5).

## Decision

**Blocking findings.** These `doctor` findings block writes:
- `CHAIN_BROKEN`
- `FILE_MODIFIED`
- `FILE_MISSING`
- `OWNER_EDIT`
- `FILE_UNTRACKED`, when the path lies under a core-managed location: any path in the ADR-0006 layout (the named root files, `policy/`, `positions/`, `imports/`, `prices/`, `reports/`, `runs/`, `.capdesk/`), minus the ignored paths of ADR-0004.

These findings do not block:
- `UNCOMMITTED`. The next write retries the commit (ADR-0004).
- `INSTALL_DRIFT`. Install files are not book state.
- `FILE_UNTRACKED` elsewhere, for example an export the owner dropped in the book root. The core never reads those paths.
- (gf-arch24) `FILE_UNTRACKED` at exactly `.capdesk/lock.break`, whatever its type. This is an exception to the `.capdesk/` class above. Entries below it, if it is a directory, still block.
  - The guard exists while a breaker holds it, even while another writer holds a live lock. That writer's step 2a would otherwise refuse it for no fault.
  - The core never reads the guard as data. A leftover guard matters only when a stale lock must be broken. That break gives `BOOK_LOCKED` with the fixed hint naming the guard (ADR-0004, gf-arch21 item 4), so the owner learns of it there and from doctor.
  - Adopting it stays `NOT_ADOPTABLE` ("everything else" below).

`doctor` itself is unchanged: it reports every finding and exits 2 on any. (gf-arch24) Its exit is 1 when git cannot read the repository (ADR-0004, gf-arch24 item 5).

**Guarded writer, new step 2a (after the lock, before validation).** Run the doctor scan. If it finds a blocking finding, refuse with exit 2 `OUT_OF_BAND_PENDING`. Each finding goes in `errors[]` with its doctor code and `file`, and the hint names `capdesk ledger adopt <path>` or reverting with git. The book is unchanged. (gf-arch58) Each finding's hint names adopt only where adopt can take that finding. The hints are listed under "Remedy hints" below.

This covers every mutating command, including `run start`. An interactive run therefore cannot start while an edit is pending, which answers SA-Q10 as "refuse until adopt or revert", for the whole book and not only the edited path.

(gf-arch24) **What the step 2a scan is (CAP-009).**
- It is doctor's scan (ADR-0004, gf-arch24): the same book read (item 2) and the same chain rules (item 3), the HEAD prefix rule included. So no entry can hang a write or redirect its reads.
- It computes only the blocking findings. `UNCOMMITTED` and `INSTALL_DRIFT` are not computed.
- The HEAD prefix rule costs one git read for each write. When git cannot read the repository, step 2a skips that rule and does not refuse on that ground. The write then goes on as CAP-007 builds it: `GIT_FAILED` at step 5 under `git.autocommit: true`. doctor is the command that reports `GIT_FAILED` for the scan.
- (gf-arch54) **No line is skipped.** Step 2a checks every ledger line against rules a to f on every write, the lines in HEAD's proven prefix included (ADR-0004, gf-arch54). The prefix proof shows that bytes are committed, not that they were checked: a `git commit` of a hand-edited ledger moves HEAD. So the cost per write is O(ledger), the same as doctor's. Measured after the escape-pass change (ADR-0004 gf-arch54 Consequences): 0.29 to 0.32 s of scan, and a 0.49 to 0.52 s write, on a 20,000-entry ledger, against 4.45 to 4.50 s and 4.67 to 4.84 s before. A book with no HEAD commit, or on an unborn branch, costs the same, because nothing depends on HEAD.
- `errors[]` is in doctor's order, without the git and config entries. It has no cap, as for doctor (ADR-0004, gf-arch24 item 6).
- `ledger adopt`'s `CHAIN_BROKEN` refusal uses the same chain check.
- A read command's `OUT_OF_BAND_PENDING` warnings come from the same scan, in the same order.

(gf-arch52) **The shape of `OUT_OF_BAND_PENDING` (CAP-009 Q1).**
- It is a **warning** code in the registry (`kind: warning`, `exit: null`). The read side must carry it in `warnings[]`, and the registry gives each code one kind (ADR-0007, CAP-006), so it cannot also be an error. A refused write still exits 2, because its findings are errors with exit 2.
- **A refused write (step 2a).** `ok: false`, exit 2, `data: {}`. Nothing is written, and the lock is released.
  - `errors[]` holds exactly the blocking findings, each one as the scan gives it to doctor: `{code, message, file, line?, hint}`, with the doctor code and doctor's fixed message and hint. They are in doctor's order and have no cap. Nothing else goes in `errors[]`. So "exactly 1 error, `CHAIN_BROKEN`" (CAP-009 criteria 14 and 15) and "exactly 250 `FILE_UNTRACKED`" (criterion 17) count these entries only.
  - `warnings[]` holds the lock's warnings first, if any (`LOCK_BROKEN`), then exactly one `OUT_OF_BAND_PENDING`. Its message is `nothing was written: changes made outside capdesk are pending`, and its hint is `run capdesk doctor; record an allowed edit with capdesk ledger adopt <path>, or restore the path from git; then run the command again`. It has no `file`, `line` or `field`.
  - (gf-arch58) The hint is replaced, because "restore the path from git" does not fit a new file. See "Remedy hints" below. The message is unchanged.
  - "Refused with `OUT_OF_BAND_PENDING`", here and in ADR-0024, ADR-0026, the features and the tickets, means this result: exit 2, the findings in `errors[]`, and that one warning.
- **A read.** Each blocking finding becomes one `OUT_OF_BAND_PENDING` warning, in the scan's order, with no cap.
  - `message` is the finding's code, then `: `, then the finding's own fixed message. Example: `OWNER_EDIT: strategy.md was edited outside the core`. The leading code is a registered code and is part of this code's contract: a client reads the doctor code as the text before the first `: `. The text after it may improve, like any message.
  - `file` is the finding's `file`. `line` is the finding's `line`, present only when the finding has one (`CHAIN_BROKEN`). `hint` is the finding's own hint. There is no `field`.
  - The scan warnings come before the read's own warnings. A config refusal keeps them, with `data: {}` (ADR-0026, gf-arch10). A clean book gives no scan warning.
- **`ledger adopt`'s `CHAIN_BROKEN` refusal.** `errors[]` holds exactly the one `CHAIN_BROKEN` finding, in the same form. There is no `OUT_OF_BAND_PENDING` warning, because adopt skips step 2a.
- A finding's internal fields (`blocking`, a name's raw bytes) never reach the result.
- `message` and `hint` hold only fixed text and registered codes, as ADR-0007 (gf-arch15) allows. `file` stays a data slot (ADR-0007, gf-arch24).

Exempt from step 2a:
- `init`, because no book exists yet.
- `adapter generate`, so that a pending edit elsewhere in the book does not stop an install. (D-041-1) It still refuses on `CHAIN_BROKEN`, in the same form as `ledger adopt`, because it writes a ledger entry and commits the ledger (ADR-0036 decision 5). Committing a changed ledger would remove the HEAD copy that rule f compares with.
- `ledger adopt`, which is the remedy. It still refuses on `CHAIN_BROKEN`.

**Read commands** (`compute`, `render`, `context`, `show`, `verify`, `policy show|validate`, `positions diff`, `run status`) run the same scan. They add the blocking findings to `warnings[]` as `OUT_OF_BAND_PENDING` and still answer. Nothing they produce can enter the book until the findings clear, because the submit is a write.

**`ledger adopt <path>… --approval <text>|--approval-file <path>`.** The approval is the owner's acceptance (ADR-0012), so an agent cannot launder its own direct edit without an approval record naming the paths. Adopt is all-or-nothing across its paths (NFR-10). Each path must carry a pending finding. A path's class decides what is allowed:

| Path class | Adoptable | Checks |
|---|---|---|
| `strategy.md` | modified (`OWNER_EDIT`); (gf-arch64) or new, from CAP-097 on (proposal A) | valid UTF-8 (rule 6 of the path check) |
| `.capdesk/config.yaml` | modified | its schema |
| `prices/<YYYY-MM-DD>.yaml` | modified or new | schema; filename date valid; every instrument exists in the master; `source: manual`; **additions only**. A changed or removed existing entry is `PRICE_CONFLICT`, ~~with the hint `prices set --correct` (ADR-0015)~~ (cap-086-arch) with the M0 hint of the gf-arch53 "Text" bullet, which does not name `prices set --correct`; that clause (ADR-0015) comes back with CAP-045 |
| `imports/mappings/<source>.yaml` | modified or new | schema (ADR-0014); every target instrument exists |
| everything else | **refused**, `NOT_ADOPTABLE` | the error names the class and the remedy |

"Everything else" covers:
- The content-addressed files: `policy/*`, `positions/*`, and raw files in `imports/` (invariant 2).
- `policy.yaml`, because it must equal its head version. Policy changes go through `policy set`.
- `instruments.yaml`, which goes through `instruments set` (ADR-0009).
- `unknowns.yaml`, which the core maintains.
- `.capdesk/state.yaml`, because heads move only with their command.
- `.capdesk/ledger.jsonl`.
- `reports/**` and `runs/**`, because adopting them would let unverified prose bypass `artifact submit`.

Adopting a deletion (`FILE_MISSING`) is refused for every path. The remedy for a refused path is to revert it with git (or delete an untracked file) and run the proper command.

(gf-arch52) **The `ledger adopt` path check (CAP-009 Q3).**
- **Order** (ADR-0026, gf-arch13 and gf-arch52):
  1. usage: at least 1 path (`ARGUMENT_MISSING` with none); no command-level maximum;
  2. `NOT_A_BOOK`, `PROFILE_DENIED`, `BOOK_LOCKED`;
  3. the `CHAIN_BROKEN` refusal (Q1 shape above);
  4. the config check;
  5. `APPROVAL_REQUIRED` (group 4);
  6. the path check (group 5).

  Groups 2, 3 and 6 hold nothing for adopt (ADR-0024 exemptions).
- **One check.** The path check is one check. It lists every refused path together, with at most one error per distinct path, in path order with `byCodeUnit`. When any path is refused, nothing is adopted.
- **Paths.**
  - An argv path is compared with each finding's `file`, code unit for code unit, with no normalisation. A repeated path counts once.
  - An argv path is never opened. The only bytes the check reads are those of `strategy.md` (rule 6 below) and the config bytes the config check already read.
  - "A pending finding" is any finding the step 2a scan computes at the path, blocking or not. `UNCOMMITTED` and `INSTALL_DRIFT` are not computed, so a path whose only finding would be one of them has none.
  - With an intact chain the ledger file carries no finding, so `ledger adopt .capdesk/ledger.jsonl` gives `NOTHING_TO_ADOPT`.
- **Each path gets the first rule that applies:**
  1. no finding: `NOTHING_TO_ADOPT` (ADR-0026), with `file`;
  2. `FILE_MISSING`: `NOT_ADOPTABLE`, deletion row;
  3. a path outside the four adoptable classes: `NOT_ADOPTABLE`, its class row. The classes are matched by shape: `strategy.md`; `.capdesk/config.yaml`; `prices/` followed by `NNNN-NN-NN.yaml` in ASCII digits (whether the date is valid is that class's own check); `imports/mappings/` followed by one segment ending `.yaml`;
  4. the prices or mappings class while the B1 interim holds (below): `NOT_ADOPTABLE`, interim row;
  5. `strategy.md` with any finding other than `OWNER_EDIT` (it is a `FILE_MODIFIED` that is not a regular file, or cannot be read; or it is untracked): `NOT_ADOPTABLE`, not-regular row. `.capdesk/config.yaml` with any finding other than `FILE_MODIFIED`: `NOT_ADOPTABLE`, core-file row. (gf-arch58) A `strategy.md` with `FILE_UNTRACKED` gets the new-strategy row ("Remedy hints", below), not the not-regular row. The not-regular row stays for a `FILE_MODIFIED` `strategy.md`. (gf-arch64) Superseded by proposal A, approved: rule 5 does not refuse a `strategy.md` with `FILE_UNTRACKED`, and there is no new-strategy row. Rule 5 refuses a `strategy.md` only when it has `FILE_MODIFIED`, with the not-regular row. An untracked `strategy.md` goes to rule 6, whatever its type, and a FIFO, a symlink or an absent file gets the not-regular row there;
  6. `strategy.md` with `OWNER_EDIT`, (gf-arch64) or with `FILE_UNTRACKED` (proposal A), the same way: read once through the book read (ADR-0004, gf-arch24 item 2), with a bound of 1048576 bytes. This is the input-file cap (ADR-0026, gf-arch15, `INPUT_FILE_MAX_BYTES`), so adopt can record any `strategy.md` that `artifact submit` could write. The gf-arch32 rule gives every read that returns bytes a bound.
     - A read that is not a regular file, or fails: not-regular row.
     - More than the bound: too-large row.
     - Not valid UTF-8, by the WHATWG decoder with `fatal` set (a BOM is valid UTF-8): encoding row.
     - Otherwise it is accepted;
  7. `.capdesk/config.yaml` with `FILE_MODIFIED`: accepted. The config check (step 4) already read and validated it. This is one validation, so a field code is reported once (ADR-0026, gf-arch10), and the bytes recorded are the bytes the config check validated.
- **What an accepted adopt records.** The change set maps each path to the exact bytes that were read and validated. The approval's items hold one `{kind: adopt, id: <path>@sha256:<hex>}` per path, with the hex of those bytes (ADR-0012). So the bytes validated, hashed and written are the same bytes.
- **`NOT_ADOPTABLE` rows.** Each message and hint is fixed ASCII text. No path text appears in either; the path is in `file`. Each error has `file` and no `line` or `field`.

  | Row | Paths | `message` | `hint` |
  |---|---|---|---|
  | deletion | any path with `FILE_MISSING` | `a deletion cannot be adopted` | `restore the file from git, then run the command again` |
  | stored version | `policy/**`, `positions/**` | `a stored version cannot be adopted` | `restore it from git, or remove it if it is new; a new version comes only from its capdesk command` |
  | import | `imports/**`, except the mappings class | `an imported file cannot be adopted` | `restore it from git, or remove it if it is new; imports come only from capdesk positions import` |
  | policy | `policy.yaml` | `policy.yaml cannot be adopted` | `restore it from git; change the policy with capdesk policy set` |
  | master | `instruments.yaml` | `instruments.yaml cannot be adopted` | `restore it from git; change the master with capdesk instruments set` |
  | core file | `unknowns.yaml`; `.capdesk/**` other than an adoptable config change (`state.yaml`, the lock, the guard and anything else) | `this file is maintained by the core and cannot be adopted` | `restore it from git, or remove it if it is new and no capdesk process is running` |
  | record | `reports/**`, `runs/**` | `a report or run record cannot be adopted` | `restore it from git, or remove it if it is new; reports and run records come only from capdesk commands` |
  | other | every other path, `.gitignore`, `.gitattributes`, a misnamed `prices/` file and a root export included | `this path cannot be adopted` | `restore it from git, or move it out of the book` |
  | interim | the prices and mappings classes, while the B1 interim holds | `adopting prices and mapping files is not supported in this version` | `restore it from git, or move it out of the book, then run the command again` |
  | not regular | `strategy.md`, rule 5 or a failed read in rule 6 | `strategy.md is not a regular file that can be read`; when the read failed with a system error code, ` (<ERRNO>)` is added, as doctor does | `restore it from git, then run the command again` |
  | too large | `strategy.md`, rule 6 | `strategy.md is larger than 1048576 bytes` | `the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git` |
  | encoding | `strategy.md`, rule 6 | `strategy.md is not valid UTF-8` | `save it as UTF-8, or restore it from git, then run the command again` |

  (gf-arch58) The policy row's hint changes, and a new-strategy row is added, under "Remedy hints" below. The other rows stand.

  (gf-arch64) Under proposal A the new-strategy row is not added, and the table keeps 12 rows. The not-regular row's hint changes ("Remedy hints", below). The not-regular, too-large and encoding rows also cover an untracked `strategy.md` that fails rule 6.

  The class rows cover the "everything else" list above, and each names its class and its remedy, as the table requires. The deletion, not-regular, too-large and encoding rows reuse `NOT_ADOPTABLE` rather than adding codes: each has one remedy that the hint carries (ADR-0004, gf-arch29 precedent).
- (gf-arch54) **`NOTHING_TO_ADOPT` text** (rule 1). `message`: `there is no pending change at this path to adopt`. `hint`: `run capdesk doctor to list the pending changes`. Both are fixed ASCII text, as for the rows above. The path is in `file`, and there is no `line` or `field`.
- (gf-arch54) **The result of an accepted adopt.**
  - `ok: true`, exit 0, `data: {seq, adopted}`. `seq` is the new ledger entry's `seq`, a number. `adopted` is the entry's `files[].path` in entry order (sorted with `byCodeUnit`, each path once), exact in `--json`.
  - `warnings[]` holds the lock's warnings, if any. There is no `OUT_OF_BAND_PENDING`, because adopt skips step 2a.
  - Text mode, on stdout: one line `adopted <n> path in ledger entry <seq>` when `<n>` is 1, and `adopted <n> paths in ledger entry <seq>` otherwise. Then one line per adopted path, in `adopted` order: `  path: <path>`, with the path value-escaped (ADR-0007, gf-arch15).
  - Why the label: a mappings file name is free text. Every other line that copies a value starts with fixed text and a label, such as `  entry: <name>` (ADR-0007, gf-arch31). The line has one value and it ends the line, so it is not quoted (ADR-0007, gf-arch51).
  - A refused adopt carries the lock's warnings, and `data: {}`.

(gf-arch52) **Prices "additions only": where the recorded entries come from (CAP-009 Q2).** The ticket that builds the prices class builds this rule.
- Only a prices file with `FILE_MODIFIED` needs them. A new file (`FILE_UNTRACKED`) has no recorded entries, so every entry in it is an addition.
- **The source.** The recorded bytes are HEAD's blob at the path. They are read by `ls-tree` then `cat-file blob` through `gitRead`, with its time limit and no lazy fetch (ADR-0004, item 5 and gf-arch48). They are used only when their SHA-256 equals the path's ledgered `sha256`. The read has the price-file bound that the prices ticket names for the file on disk; a larger blob counts as not available.
- **Not available.** In these cases the additions-only check cannot be made, and it fails closed:
  - git cannot read the repository, or a read timed out;
  - HEAD is unborn, or holds no blob at the path;
  - the blob's SHA-256 differs from the ledger, for example under `git.autocommit: false` or after an entry whose commit failed;
  - the blob is over the bound;
  - (cap-086-arch2) the blob has the ledgered hash but fails stage 3 or 4 of the prices class check (decode, parse, shape), run on the blob as on the file on disk. The blob's own fault is not reported. In this version the case cannot arise from a capdesk write: every recorded prices file was written by `prices set`, under the bound and the parse-work budget (W1) and from checked values, or by adopt after the same stages 2 to 4. It can arise only after a later version narrows the prices shape or lowers the bound. For this case the row's message is not exact (the recorded bytes are in HEAD, but this version cannot read them) and its hint may not work. The change that makes the case reachable rules that text in the same amendment.

  The result is `NOT_ADOPTABLE`, with the message `the recorded version of this prices file is not in git HEAD, so the edit cannot be checked` and the hint `undo the hand edit, then add new prices with capdesk prices set`. It is not `PRICE_CONFLICT`, which says that an entry changed, and that is not known here.
- **Why HEAD.** The ledger keeps only the hash. HEAD is the one copy the core can read with the allowed git reads, and the hash check proves the bytes are the recorded ones.

(gf-arch52) **B1: the prices and mappings classes before their ticket lands.** If BA/PM moves these two classes to their own ticket, CAP-009 refuses both in the meantime, with the interim row above.
- This adds no rule and loosens none. Each class's checks need readers that are not built yet: the price schema (CAP-021), the instrument master (CAP-011) and the mapping schema (CAP-018, ADR-0014). Adopting without those checks would be looser than this ADR. Until then, the classes are unbuilt, like their commands.
- Conditions:
  - the new ticket is on the M0 exit path, so no M0 release carries the interim refusal;
  - this ADR's table is unchanged;
  - the new ticket replaces the interim tests and registers `PRICE_CONFLICT`.

(gf-arch53) **The prices and mappings class checks (CAP-086 A1 and A2).** The ticket that builds a class replaces rule 4 (the interim) with these checks for that class. They run inside the one path check, so each path still gets at most one error: the first fault in the stage order below. A failed stage ends that path's checks.
- **The principle.** A prices file is adoptable when `prices set` could have written each of its entries for that date, and the recorded entries are kept (additions only). A mapping file is adoptable when `positions import` could have saved each of its entries (ADR-0014). The faults reuse the codes those commands and the policy check already give.
- **Stages for a prices path** (`prices/` followed by `NNNN-NN-NN.yaml`):
  1. **Filename date.** The name must be a real calendar date, checked by the parser that `prices set --date` uses. Otherwise the path gets `NOT_ADOPTABLE`, other row (a misnamed `prices/` file). Nothing is read.
  2. **Read.** The file is read through the book read (ADR-0004, gf-arch24 item 2) with the price-file bound (below). If it is not a regular file, or the read fails (a missing file included), the path gets the class not-regular row. If it is over the bound, it gets the class too-large row.
  3. **Decode and parse.** Fatal UTF-8 decoding, then `parseBook` with the ADR-0001 options (every alias refused). A failure gives `YAML_MALFORMED`, with `line` when the parser gives one and no `field`.
  4. **Shape.** The file must match the ADR-0006 prices schema as CAP-021 writes it. The ADR-0026 gf-arch25 rules apply: `null` counts as absent, an empty string as missing, one error per path, an unknown key cut at 64 code points, and the S3 sort. A fault gives `VALUE_MISSING` or `VALUE_INVALID`, with `field`. The shape includes:
     - a close or rate that is not a positive decimal in the value grammar of `prices set`;
     - a currency that `prices set --currency` would refuse;
     - `source` other than `manual`: `VALUE_INVALID` at `closes[i].source` or `fx[i].source` (`VALUE_MISSING` when absent);
     - an instrument repeated in `closes`, or a `base` and `quote` pair repeated in `fx`: `VALUE_INVALID` at the later entry, `closes[i].instrument` or `fx[i]`.
     - (gf-arch81) a rate's `base` or `quote` that is not three capital letters (`^[A-Z]{3}$`): `VALUE_INVALID` at `fx[i].base` or `fx[i].quote`; a `quote` equal to its `base`: `VALUE_INVALID` at `fx[i].quote`. `prices set` refuses both (ADR-0026, gf-arch81).

     Entry order is not checked. No price read depends on it, and the next `prices set` for that date rewrites the file sorted. The path's error is the first fault in the S3 order.
  5. **The master.** `instruments.yaml` is read once per command, through the read and with the two codes of ADR-0026 (gf-arch25 item 6) and its bound (ADR-0006, gf-arch42). Then each close is checked in document order:
     - an instrument that is not in the master gives `INSTRUMENT_UNKNOWN` at `closes[i].instrument`;
     - a close currency other than the instrument's master currency gives `CURRENCY_MISMATCH` at `closes[i].currency`. `prices set` refuses this when it writes a close (ADR-0026), and ADR-0017 (gf-arch8) relies on the two agreeing. Adopt keeps that agreement. The check refuses more and accepts nothing new.
     - (cap-086-arch2) **The recorded master only (D-086-1).** Before the read, if the scan found a pending finding at `instruments.yaml` (in a book that `init` made, `FILE_MODIFIED` or `FILE_MISSING`; the first in the scan's order if there were more), that finding is the master fault, and `instruments.yaml` is not read. It goes into `errors[]` as the scan gives it to doctor: `{code, message, file, hint}`, with doctor's fixed message and hint and without the internal fields (gf-arch52). With no finding there, the read runs, and its `FILE_MISSING` or `FILE_MODIFIED` is the master fault. Adopt skips step 2a, so without this step a hand-edited master that still parses would decide which closes are accepted.
     - (cap-086-arch2) **Which paths need the master.** A path needs it when it reaches this stage with at least one close. A path with an empty `closes` list skips this stage and goes on to stage 6, because `prices set` never reads the master for a rate. The master, or the finding, is looked up at most once per command, on the first path that needs it.
  6. **The recorded entries** (`FILE_MODIFIED` only). They come from the source given in the gf-arch52 Q2 section. When they are not available, the path gets the fail-closed row.
  7. **Additions only.** Every recorded close (keyed by instrument) and every recorded rate (keyed by pair) must be in the file on disk with every field equal, compared the way `prices set` compares a re-set (an identical re-set is a no-op, not a conflict). Otherwise the path gets `PRICE_CONFLICT`, with `file` and no `line` or `field`, because a removed entry has no path on disk.
     - (gf-arch81) **"Equal" is byte equality** of each field's string, as `prices set` compares a re-set (ADR-0026 gf-arch81, E4). A recorded `close: "101.25"` edited to `"101.250"` is `PRICE_CONFLICT`. The two strings have the same value, but the selection id hashes the string (ADR-0006), and `prices set` could not have written the edit: a re-set of `101.250` over `101.25` is refused, not stored.
- **Stages for a mapping path** (`imports/mappings/` followed by one segment ending `.yaml`):
  1. **Source name.** The segment before `.yaml` must match the ADR-0014 grammar `[a-z0-9][a-z0-9-]{0,63}`. Otherwise the path gets the other row.
  2. **Read**, then 3. **decode and parse**, as for prices. The read bound is the one the mappings ticket names (below).
  4. **Shape.** The file must match ADR-0014's `{schema: 1, entries: [{kind: isin|symbol, value, instrument}]}`, with the same rules and codes. A repeated `(kind, value)` gives `VALUE_INVALID` at the later `entries[i].value`.
  5. **The master.** As for prices. A target that is not in the master gives `INSTRUMENT_UNKNOWN` at `entries[i].instrument`.

  There is no additions-only stage, because the table allows a changed mapping.
- **A master fault** (stage 5) is one error with its own code and `file: instruments.yaml`. It is listed once, whatever the number of class paths that needed the master, and it is sorted by `file` with `byCodeUnit` among the other errors. Those class paths get no error of their own. When `instruments.yaml` is also an argv path, only its own path-check error is listed. `init` ledgers it, so a master fault always comes with a pending finding there, and that row also says to restore it.
  (cap-086-arch2) Under D-086-1 a hand-made master fault is that pending finding itself, with its hint (`restore it from git; ledger adopt cannot record a change to this file`, or the deletion hint). A fault from the read is left for a recorded master that this version's reader refuses, which no capdesk write in this version makes, and for an edit made after the scan ran. The rules above (listed once, sorted by `file`, no error for the class paths, the argv case) apply to both.
- **Text.** Each message of `YAML_MALFORMED`, `VALUE_*`, `INSTRUMENT_UNKNOWN` and `CURRENCY_MISMATCH` here is fixed ASCII, as in the policy check, and the Tech Lead proposes them at the plan. No byte of the file appears in a message or hint (NFR-14). Input text appears only in `field`, and only as a cut key. The hints are fixed:
  - a prices class fault (stages 3 to 5): `correct the file, or restore it from git and add prices with capdesk prices set; then run the command again`;
  - a mapping class fault (stages 3 to 5): `correct the file, or restore it from git; then run the command again`;
  - `PRICE_CONFLICT`: message `an existing price in this file was changed or removed`, hint ~~`restore the file from git; add new prices with capdesk prices set, and change a recorded price with capdesk prices set --correct`~~ (cap-086-arch) `restore the file from git; add new prices with capdesk prices set`. The clause `, and change a recorded price with capdesk prices set --correct` comes back with CAP-045, the ticket that ships the flag (ADR-0015). See the cap-086-arch amendment.
- **Two more `NOT_ADOPTABLE` rows.** The gf-arch52 row rules apply to both: fixed ASCII text, `file`, and no `line` or `field`.

  | Row | Paths | `message` | `hint` |
  |---|---|---|---|
  | class not regular | a prices or mapping path, stage 2 | `this file is not a regular file that can be read`, plus ` (<ERRNO>)` when the read failed with a system error code | `restore it from git, or move it out of the book, then run the command again` |
  | class too large | a prices or mapping path, stage 2 | `this file is larger than <N> bytes`, where `<N>` is the bound | `the limit is <N> bytes; restore it from git, or move it out of the book` |

- **The price-file bound (A2).** It is 16777216 bytes, the constant `VERSION_FILE_MAX_BYTES`, imported and never written as a second literal.
  - It is the bound of the instrument master read (ADR-0006, gf-arch42). A prices file holds at most one close per master instrument (stages 4 and 5).
  - It applies to the file on disk (stage 2) and to HEAD's blob (stage 6, where a larger blob counts as not available). A file or blob over the bound is refused, never accepted unchecked.
  - The prices ticket's Tech Lead checks the following at the plan, and the Architect confirms them:
    - the largest file `prices set` can write for one date fits the bound. This is `UNKNOWN - verify`: no grammar bounds a value's length yet. Measure it as ADR-0006 (gf-arch39) did. ~~If it does not fit, the bound is raised by an amendment here;~~ (gf-arch81) **It does not fit, and no read bound can.** A date may hold any number of FX pairs, and a value has no length cap. A close for every instrument of the largest canonical master (205676 entries) is 17893833 bytes and counts 147264451, over both limits (measured, gf-arch81). So the bound stays 16777216 bytes, and the writer is capped instead: (owner decision pending, item W1; gf-arch82: owner-approved 2026-12-01, note 2c547605) `prices set` refuses a built file over the bound or over the parse-work budget with `VERSION_TOO_LARGE` (ADR-0026, gf-arch81 bullet), as the version writers and `instruments set` do (the CAP-072 principle). With W1, every file `prices set` writes fits the bound by construction;
    - CAP-021's read of an existing prices file uses the same constant, so every price-file reader has one bound. This is a recommendation, and CAP-021's plan decides it; (gf-arch81) decided by the CAP-021 plan and confirmed: the read is `readBookFile` with `VERSION_FILE_MAX_BYTES`, passed as a parameter. Its fault rows are below;
    - the bound is a parameter of the check, so a test can use a small value (CAP-086 criterion 5 (d)).
  - The mappings ticket names its bound with CAP-018's reader, and the Architect checks the same rule there.

(gf-arch81) **Reading a prices file in a command (CAP-021 E5).** CAP-021 builds the first reader of `prices/<date>.yaml`. `prices set` reads the file for its `--date` at step 5 of its group 5 (ADR-0026, gf-arch81). CAP-022 and later readers use the same reader. They add no second schema. Adopt keeps its own staged check above, because it must name the entry at fault.
- **How.** The book read (ADR-0004 gf-arch24, never through a link) with the bound as a parameter, `VERSION_FILE_MAX_BYTES` in production, so a test can pass a small value. Then fatal UTF-8, `parseBook` (P4 included) and the schema.
- **The schema.** A strict map with exactly the keys `closes` and `fx`, each a list. A close is a strict map of exactly `instrument` (the master id pattern), `close` (a decimal string greater than 0), `currency` (`^[A-Z]{3}$`) and `source` (`manual`). A rate is a strict map of exactly `base` and `quote` (each `^[A-Z]{3}$`, and different), `rate` (a decimal string greater than 0) and `source` (`manual`). No instrument appears twice in `closes`, and no pair twice in `fx`. Entry order is not checked, as in adopt stage 4. The master is not read: whether an instrument is in the master is adopt's stage 5 and `prices set`'s step 2, not the reader's.
- **A missing file is not a fault.** It means the date has no prices yet, and `prices set` writes a new file. A ledgered file that is missing is `FILE_MISSING` at the step 2a scan, before this read.
- **Faults.** Any fault is exactly one `FILE_MODIFIED`, with `file: prices/<date>.yaml`, no `field` or `line`, and the `FILE_MODIFIED` hint the master reader uses. It is the sole error of the command. The messages are fixed ASCII, as for the master and `unknowns.yaml` (ADR-0009, gf-arch76):

  | Fault | Code | Message |
  |---|---|---|
  | not a regular file | `FILE_MODIFIED` | `the prices file is not a regular file` |
  | larger than the bound, never decoded or parsed | `FILE_MODIFIED` | `the prices file is larger than <N> bytes`, where `<N>` is the bound passed (16777216 in production) |
  | cannot be read | `FILE_MODIFIED` | `the prices file cannot be read (<ERRNO>)` |
  | not UTF-8 | `FILE_MODIFIED` | `the prices file is not valid UTF-8` |
  | over the parse-work budget | `FILE_MODIFIED` | `the prices file needs more parse work than the limit allows` |
  | does not parse | `FILE_MODIFIED` | `the prices file is not valid YAML` |
  | fails the schema | `FILE_MODIFIED` | `the prices file does not fit the prices schema` |

- **When a row is reached.** A hand edit of a ledgered prices file is a blocking finding, so a write stops at step 2a first. These rows are the fail-closed path for a file whose bytes still match the ledger but that this reader refuses, for example a file adopted under another version's rules.
- **NFR-15.** A `prices set` for a close parses the master at step 1 and the prices file at step 5, one after the other. The first parse is released before the second, and only the plain values are kept (as ADR-0009 gf-arch76 does for the master and `unknowns.yaml`).

(gf-arch53) **The B1 interim after the split (A3).**
- **The prices class.** The gf-arch52 condition holds as written. In M0, `prices set` (CAP-021) writes price files and the valuation reads them. So the prices class ticket is on the M0 exit path, and no M0 release refuses a prices adopt that the table allows.
- **The mappings class.** It may keep the interim row in an M0 release while all of these hold:
  - no command in that release writes or reads `imports/mappings/`. In M0, only CAP-018 does: saved mappings, `--map`, and the `mapping` proposal. CAP-027's mapping context follows a proposal;
  - the mappings class ticket merges no later than CAP-018, so no release has a command that writes mapping files while adopt refuses them;
  - the table is unchanged.

  While nothing reads a mapping file, a hand-made one changes no output. The interim row's remedy, to move the file out, is the same remedy as for a stray file. The refusal is stricter than the table, never looser.
- **When the prices class lands first,** the interim row covers the mappings class only. Its message becomes `adopting mapping files is not supported in this version`, because messages may improve (ADR-0007). The hint is unchanged.

(gf-arch58) **Remedy hints (CAP-009 Security R1, QE G2).**
- **The problem.** A hand-made `strategy.md` in a book with none ledgered is an untracked file under a core-managed location, and it blocks every write. Three texts tell the owner what to do, and they disagree:
  - doctor's hint says to record it with `ledger adopt`, or remove it;
  - the step 2a warning says to adopt it or restore it from git;
  - adopt itself refuses with `strategy.md is not a regular file that can be read` and the hint `restore it from git`. Both are untrue for a new regular file.

  Only moving the file out works. The same doctor hint names adopt for every untracked file under `policy/`, `positions/`, `imports/`, `reports/`, `runs/` and `.capdesk/`. Adopt refuses those for good, not only until CAP-086. The `FILE_MODIFIED` hint names adopt for every edited path, but adopt takes an edit only of the config. The `FILE_MISSING` hint offers to "record the removal" with adopt, but adopt refuses every deletion.
- **The rule.** A fixed hint names `capdesk ledger adopt` only when adopt, in the same version, can accept that finding at that path. Every other hint names the remedy that works.
- **What adopt can take.** The path check above decides this. The hints follow it.

  | Finding | After CAP-009 | After CAP-086 (prices class) | After CAP-089 (mappings class) |
  |---|---|---|---|
  | `OWNER_EDIT` (`strategy.md`) | accepted, after the rule 6 checks | same | same |
  | `FILE_MODIFIED` | `.capdesk/config.yaml` only, when the config check passes | also a prices path (stages 1 to 7) | also a mapping path (stages 1 to 5) |
  | `FILE_UNTRACKED` | never | a prices path (stages 1 to 5) | also a mapping path |
  | `FILE_MISSING` | never | never | never |
  | `CHAIN_BROKEN` | never; adopt refuses it | never | never |

  (gf-arch64) Under proposal A, from CAP-097 on, `FILE_UNTRACKED` at `strategy.md` is also accepted after the rule 6 checks, in every column.

  An untracked file is refused for good at these paths: anything under `policy/`, `positions/`, `reports/`, `runs/` or `.capdesk/`; anything under `imports/` outside the mappings class; `policy.yaml`, `instruments.yaml`, `unknowns.yaml`, `.gitignore` and `.gitattributes`; any `prices/` path outside the class shape; and `strategy.md`, unless the owner approves proposal A. (gf-arch64) The owner approved it, so from CAP-097 on `strategy.md` is not on this list.
- **The doctor hints** (`src/core/book/scan.ts`). Step 2a's `errors[]` and the read warnings carry the same hints. Each is fixed ASCII and holds no path text.
  - `FILE_UNTRACKED`, under a core-managed location where adopt cannot take a new file (every core-managed path today). The hint is `the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again`. It replaces `the core manages this location: record it with capdesk ledger adopt, or remove it`.
  - `FILE_UNTRACKED`, under a core-managed location where adopt can take a new file. The hint is `the core manages this location: record it with capdesk ledger adopt, or move it out of the book`. It is for the prices class shape from CAP-086 on, and the mappings class shape from CAP-089 on. The ticket that builds a class moves that class's paths to this hint. No path gets it before then, so the hint ticket does not add it. (gf-arch64) Superseded by proposal A: the hint ticket (CAP-097) adds this hint for `strategy.md`, chosen by path whatever the entry's type, because doctor does not read the file. CAP-086 and CAP-089 add their classes to the same hint.
  - The guard, lock and other `FILE_UNTRACKED` hints are unchanged. So `FILE_UNTRACKED` keeps four hints until CAP-086 and has five after it. This amends ADR-0004 item 6 (gf-arch29), which lists four. (gf-arch64) Under proposal A, `FILE_UNTRACKED` has five hints from CAP-097 on, because the adoptable hint arrives with it. CAP-086 and CAP-089 add no sixth.
  - `FILE_MODIFIED` at `.capdesk/config.yaml`, and at the prices and mappings class shapes once their tickets land. The hint `restore it from git, or record it with capdesk ledger adopt` is unchanged.
  - `FILE_MODIFIED` at every other path, a `strategy.md` that is not a regular file included. The hint is `restore it from git; ledger adopt cannot record a change to this file`.
  - `FILE_MISSING`, at every path. The hint is `restore it from git; ledger adopt cannot record a deletion`. It replaces `restore it from git, or record the removal with capdesk ledger adopt`.
  - (gf-arch67) **H1: `FILE_MODIFIED` at `strategy.md`** (CAP-097 Security/NFR H1, LOW).
    - **The problem.** A recorded `strategy.md` can hold an edit the ledger does not have yet and also become unreadable (mode 000, a FIFO, a symlink or a directory). doctor gives `FILE_MODIFIED` with the hint above (`restore it from git; ledger adopt cannot record a change to this file`). Adopt's rule 5 gives the not-regular row. Both lead with "restore it from git", and a restore discards the owner's edit. Neither names the remedy that keeps the edit: make the file readable, after which doctor gives `OWNER_EDIT` and adopt takes it.
    - **When it happens.** At `strategy.md`, `FILE_MODIFIED` arises only when the file cannot be hashed: an `lstat` errno, not a regular file, or a failed read. A hashed `strategy.md` that differs is `OWNER_EDIT`. So the case is fixed by path, like the other hints.
    - **Ruled.** `FILE_MODIFIED` at `strategy.md` gets its own hint: `make it a readable regular file and run capdesk doctor again, or restore it from git, which discards any unrecorded edit`. It is fixed ASCII (`^[\x20-\x7e]+$`) with no path and no file byte (NFR-14). It does not name `capdesk ledger adopt`, so the gf-arch58 rule holds and the count of four hints that name adopt (gf-arch64) is unchanged. Once the file is readable, doctor shows `OWNER_EDIT`, and that hint names adopt. Every other path keeps the hint above.
    - **The adopt not-regular row is unchanged** (gf-arch64 text). Its message already names the fault ("is not a regular file that can be read"). Changing its hint would move the two lines the owner is asked to sign for CAP-097 (`adopt.test.ts` line 102 and `ledger-adopt.test.ts` line 89) and CAP-097's `R_NOTREGULAR` pins. Residual, LOW, accepted (owner architect-design): an owner who runs adopt before doctor is offered restore or move first.
  - (gf-arch67) **G2: `FILE_MODIFIED` at `.capdesk/config.yaml` when the config check fails** (CAP-097 QE G2, LOW, from before CAP-097).
    - **The problem.** A recorded config that is no longer valid gets the adopt hint above: invalid YAML, a bad key or value, not a regular file, or unreadable. Adopt then refuses with the config check's `CONFIG_INVALID`, which has no hint. doctor does list the `CONFIG_INVALID` finding (with `line` or `field`) beside the hint, so the cause is visible. But the hint offers an adopt that will refuse.
    - **Ruled.** The config `FILE_MODIFIED` hint (the "T3" of CAP-097's tests, `MODIFIED_ADOPT_HINT` in `scan.ts`) changes value to `restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt`. It is fixed ASCII with no path text (NFR-14). It is true when the config is valid (nothing is listed, and adopt takes it) and when it is not: doctor lists the config check's faults with `file: .capdesk/config.yaml`, and so does adopt's refusal. It still names adopt, at a path where adopt can take the finding once the check passes, so the gf-arch58 rule and the count of four hold.
    - **CAP-086 and CAP-089** add their class shapes to this same hint (gf-arch58). The new text holds for them only if each class refusal carries `file` naming the path. Their tickets must keep that true or give the class its own hint. `UNKNOWN - verify` until they are planned.
    - **`CONFIG_INVALID` stays without a hint** (Alternatives).
  - `OWNER_EDIT` and `CHAIN_BROKEN` are unchanged. Adopt takes an owner edit; a file that is too large or not UTF-8 gets its own row, which says what to do. (gf-arch69) `CHAIN_BROKEN`'s hint changes; see the next bullet.
  - (gf-arch69) **G3: `CHAIN_BROKEN`** (CAP-104 QE G3, LOW, owner architect-design; pre-existing since the gf-arch52 rule f).
    - **The problem.** A hook can stage other bytes of `.capdesk/ledger.jsonl` into capdesk's commit and leave the disk as written. The write exits 0, because step 5's check skips the ledger file (ADR-0004 gf-arch67 item 6). doctor and the next write then give `CHAIN_BROKEN` (rule f), which is correct. But the hint, `restore .capdesk/ledger.jsonl from git, then run capdesk doctor again`, overwrites the disk ledger with HEAD's raced copy. Here the disk ledger is the only true record, and it was never committed, so following the hint loses it. A benign hook that rewrites and re-stages a `.jsonl` file would lead to the same place (reasoned, not probed). CAP-104 QE G4 measured the filter case: a clean filter on `*` gives `CHAIN_BROKEN` at `init`. When rule f fails, doctor cannot tell which copy is true.
    - **Ruled.** `CHAIN_HINT` in `src/core/book/scan.ts` changes value to `copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again`.
      - It is one hint for every `CHAIN_BROKEN`, as before. For a disk-side break (a torn line, a bad hash, a symlinked ledger), restoring from git is still the remedy, and keeping a copy first costs nothing. For a rule f break, it keeps the true record whichever side holds it.
      - It is fixed ASCII (`^[\x20-\x7e]+$`), with no path text beyond the fixed name `.capdesk/ledger.jsonl` the old hint held, and no file byte (NFR-14). It names no `capdesk ledger adopt`, which still refuses `CHAIN_BROKEN`, so the gf-arch58 rule and the count of four hints that name adopt hold.
      - The message, `file`, `line`, code, exit and order are unchanged. Step 2a's `errors[]`, the read warnings and adopt's `CHAIN_BROKEN` refusal carry the finding's own hint, so they change with it. The `OUT_OF_BAND_PENDING` hint is unchanged.
    - **Not covered.** A ledger that cannot be read for lack of permission (`(EACCES)` in the message) still gets a hint that does not fit. That stays with CAP-079 (ADR-0004 gf-arch55). If CAP-079 later changes this hint, it moves the same test lines again.
  - Doctor matches a class with the same shape test as rule 3 of the path check. One definition serves both, so the two cannot drift. A path that matches the shape but fails a later stage still gets the adopt hint. For example, `prices/2026-02-30.yaml` fails stage 1. Adopt's own error then names the fault and its remedy, so the two texts still agree.
- **The step 2a warning** (`OUT_OF_BAND_PENDING` on a refused write, `src/core/book/writer.ts`). Its hint becomes `run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again`. The message, the kind and the shape are unchanged. The read warnings carry each finding's own hint, so they change only through the hints above.
- **The `NOT_ADOPTABLE` rows** (`ADOPT_ROWS` in `src/core/book/adopt.ts`). The gf-arch52 row rules apply: fixed ASCII text, the path in `file`, and no `line` or `field`.

  | Row | Paths | `message` | `hint` |
  |---|---|---|---|
  | new strategy (new; (gf-arch64) **not added**, proposal A approved) | `strategy.md` with `FILE_UNTRACKED`, whatever its type (rule 5) | `strategy.md is not in the ledger, and only an edit of a recorded strategy.md can be adopted` | `move it out of the book, then run the command again; a new strategy.md comes only from capdesk artifact submit --kind strategy` |
  | policy (hint changed) | `policy.yaml` | `policy.yaml cannot be adopted` (unchanged) | `restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set` |
  | (gf-arch64) not regular (hint changed) | `strategy.md`: `FILE_MODIFIED` (rule 5); a failed rule 6 read with `OWNER_EDIT` or `FILE_UNTRACKED` | `strategy.md is not a regular file that can be read`, plus ` (<ERRNO>)` as before (unchanged) | `restore it from git, or move it out of the book if it is new, then run the command again` |

  - The not-regular row keeps its text, and now covers a `FILE_MODIFIED` `strategy.md` (rule 5) and a failed read in rule 6. `ADOPT_ROWS` goes from 12 rows to 13. The code stays `NOT_ADOPTABLE`, as gf-arch52 rules for each one-remedy row. (gf-arch64) Under proposal A, `ADOPT_ROWS` stays at 12 rows, and the not-regular row's hint changes as the table shows. Its message is unchanged. The too-large and encoding rows keep their text: "shorten it" and "save it as UTF-8" work for a new file too.
  - The policy hint changes because `init` does not write `policy.yaml`. A hand-copied one in a new book is untracked (ADR-0026 has that case), so `restore it from git` alone has nothing to restore.
  - The master and core-file rows need no change. `init` ledgers `instruments.yaml`, `unknowns.yaml`, `.gitignore`, `.gitattributes`, the config and `state.yaml`, and adopt never records a deletion, so none of them can be untracked in a book that `init` made. The stored-version, import, core-file, record, other and interim rows already offer to remove or move a new file.
- **Within the rules.** Every change is a message or hint (ADR-0007: messages may improve), or the split of one `NOT_ADOPTABLE` row into two with the same code. The set of refused and accepted inputs, the codes, the exits, the check order and the result shapes are unchanged. NFR-14 holds: every text is fixed ASCII and holds no path or file byte. The gf-arch52 rollback says a change to the published `OUT_OF_BAND_PENDING` text is an amendment here, plus docs and new tests; this is that amendment. (gf-arch64) Proposal A, approved, is the one change to the accepted inputs: an untracked `strategy.md` that passes rule 6 is accepted. Codes, exits, the check order and the result shapes stay unchanged.
- (gf-arch64) **The not-regular hint for a new file (BA/PM gf-plan65 open item (a)).**
  - **The problem.** Under proposal A, an untracked `strategy.md` that is a FIFO, a symlink or a file that cannot be read reaches rule 6 and gets the not-regular row. Its hint, `restore it from git, then run the command again`, has nothing to restore for a new file. That breaks the gf-arch58 rule that a hint names the remedy that works. Moving the file out works.
  - **Ruled.** One row covers both cases, so its one hint must be true for both. The hint becomes `restore it from git, or move it out of the book if it is new, then run the command again`. It follows the R-policy wording ("or move it out of the book if it is new"). The message is unchanged.
  - **Within the rules.** It is fixed ASCII (`^[\x20-\x7e]+$`), with no path text and no file byte (NFR-14). It is a hint change only (ADR-0007: messages may improve). The code, the row key, the row count, the errno suffix on the message and the check order are unchanged.
  - **What it touches.** `src/core/book/adopt.ts` (`ADOPT_ROWS.notRegular.hint`) and the `ledger adopt` table in `docs/commands.md`. The cap009-qe docs drift guard walks `ADOPT_ROWS`, so it passes unedited once the docs match. Two existing assertions pin the old hint at local main 9990a2e, and neither is on the owner's signed-off list: `test/core/book/adopt.test.ts` line 102 and `test/cli/ledger-adopt.test.ts` line 89. Each needs the owner's sign-off by name before merge. The Orchestrator can put them in the same pre-merge confirmation already owed on `adopt.test.ts` line 141.
  - **If the owner does not sign off** on those two lines, CAP-097 ships the old hint. The hint is then true for a recorded file and leaves out the remedy for a new one. This is recorded as a known gap, not hidden.
- **Proposal A, for the owner (not ruled): adopt a new `strategy.md`.** (gf-arch64) **Ruled: approved by the owner on 2026-11-30** (owner-decisions note 20261130T103757Z-orchestrator-decision-7c9aeb91, item 2). The approval covers an out-of-band `strategy.md` however it was produced. CAP-097 carries it (BA/PM, gf-plan65).
  - Under A, rule 5 no longer refuses a `strategy.md` with `FILE_UNTRACKED`. It goes to rule 6: the same bounded no-follow read, the 1048576-byte bound and the fatal UTF-8 decode. A file that is not regular gets the not-regular row there. The table's `strategy.md` row reads "modified (`OWNER_EDIT`) or new". The new-strategy row is dropped, and `strategy.md` moves to the adoptable `FILE_UNTRACKED` hint.
  - For: design §9 makes `strategy.md` the one file the owner may write by hand, "the owner then adopts or reverts it". `init` writes no `strategy.md`, so an owner who writes one before the first `artifact submit --kind strategy` hits this case. The approval still records the owner's acceptance, and the checks are the ones an edit already gets.
  - Against: it accepts a file the table refuses today, so it is a rule change and the owner's call. `UNKNOWN - verify`: whether `artifact submit --kind strategy`, the strategy digest or ADR-0023's artifact chain expects a prior strategy entry in the ledger. None of them is built at local main 8d13e89.
  - The Architect recommends A. If the owner approves it before the hint ticket is planned, BA/PM folds it into that ticket. If not, the ticket ships the new-strategy row. (gf-arch64) The owner approved it before the plan, and BA/PM folded it into CAP-097 (gf-plan65). The new-strategy row is not shipped.
  - (gf-arch64) **The `UNKNOWN - verify` above (BA/PM gf-plan65 open item (b)).** Read at local main 9990a2e and in the specs:
    - **Code.** In `src`, only `src/core/book/scan.ts` (the `OWNER_EDIT` finding) and `src/core/book/adopt.ts` name `strategy.md`, and `init.ts` names it in a comment (`git grep -i strategy 9990a2e -- src`). No artifact command, strategy digest or artifact chain is built. Nothing built expects an earlier strategy entry.
    - **`artifact submit --kind strategy`** (FEAT-006, CAP-033, ADR-0006). It "replaces `strategy.md`". `init` writes no `strategy.md`, so the first submit must already work with no earlier strategy entry. After an adopt, `strategy.md` is a recorded path with no finding, which a submit replaces through the guarded writer, as it would replace a submitted one. Resolved: there is no expectation.
    - **The artifact chain** (ADR-0013, ADR-0023). A chain lives in one run's manifest `artifacts[]`. `supersedes` must name an artifact in the same run, and `SUPERSEDES_REQUIRED` and `ARTIFACT_DUPLICATE` read only that run's `artifacts[]`. An adopt entry has `run: null` (gf-arch6) and is in no manifest, so it is never a chain head and never counted. The first strategy submit in a run starts a chain whether or not an adopted `strategy.md` exists. Resolved: no interaction.
    - **The strategy digest.** It is a separate artifact under `reports/strategy-digest/`. No spec links it to a strategy ledger entry. Resolved: no expectation.
    - **The ledger form.** An adopt entry for `strategy.md` already exists for an `OWNER_EDIT` (CAP-009). Proposal A adds no new entry form, only an adopt entry that may be the first entry at that path. The ADR-0012 replay check holds: the entry carries an approval whose items name the file.
    - **Still `UNKNOWN - verify`, owner BA/PM.** CAP-035 and CAP-037 (BA/PM rule on SA-Q36, context `gf-plan3`) count a book as configured when every setup output is "stored", `strategy.md` among them. Setup then "continues from the first item not yet stored", and stored items are not proposed or approved again. Two readings exist for a `strategy.md` whose first entry is an adopt. If it counts as stored, setup skips the strategy proposal and its gate-1 Compliance review. If it does not, setup proposes a strategy, and the submit replaces the adopted file. This is a setup rule, not an adopt rule. It belongs to the ticket that builds the resume check (CAP-037, with CAP-035), and BA/PM rules it there, asking the owner if it changes a confirmed rule. It does not block CAP-097: no CAP-097 criterion reads setup state.

**Crash recovery (amends ADR-0004).** A crash between the file renames and the ledger append leaves files that `doctor` reports. The recovery is revert and re-run, not adopt. Every M0 command is safe to repeat, and most of what a crash leaves behind is not adoptable anyway.

To recover from `CHAIN_BROKEN`, restore `.capdesk/ledger.jsonl` from git, run `doctor` again, then revert or adopt what remains. These steps belong in the user docs. (gf-arch69) First copy the disk ledger out of the book, because it may hold entries that git lacks (G3 above). (gf-arch77) In the docs, the restore is from HEAD, and both the restore and the compare read with replacement refs off, so they read what doctor reads. ADR-0004 Consequences (gf-arch77) gives the exact text.

## Alternatives

- **Warn and continue.** Rejected: hand-edited prices or instruments would flow into stored artifacts with the core's verification on them, which defeats the purpose of the ledger.
- **Block only writes to the edited path.** Rejected: it does not cover reads of edited inputs, so a second rule would be needed. One book-wide rule is simpler to state and test.
- **Block on every finding, including stray untracked files and `UNCOMMITTED`.** Rejected: an export dropped in the book root would block the import of that very export, and a git hiccup would block its own retry.
- **Let adopt accept any schema-valid file.** Rejected: adopting `policy.yaml`, `instruments.yaml` or reports would bypass the approval, sync and verify rules that their dedicated commands enforce.
- (gf-arch24) **A leftover guard blocks writes**, as the `.capdesk/` class gave before. Rejected. A live break makes another writer's step 2a refuse for no fault, and the guard does no harm until a stale lock must be broken. The break then names it.
- (gf-arch24) **Step 2a skips the guard only while the scanner holds the lock** (the System Analyst's form). Rejected. The writer that sees a breaker's guard is exactly the one holding the lock, so this is the same rule with a condition that is always true.
- (gf-arch24) **Ignore the guard entirely**, like `.capdesk/lock`. Rejected. ADR-0004 (gf-arch21 item 4) put it outside the ignored paths so that the owner can find a leftover one.
- (gf-arch52) **`OUT_OF_BAND_PENDING` as an error, listed first in `errors[]`.** Rejected. "Exactly 1 error, `CHAIN_BROKEN`" would become 2 errors, and reads would need a second code for their warnings, under a name that the ADRs, features and tickets do not use.
- (gf-arch52) **Two codes, an error for writes and a warning for reads.** Rejected for the same reason: it renames the read code everywhere it is named.
- (gf-arch52) **The doctor code in `field`.** Rejected. `field` names a field of a file (ADR-0007), and a client would have to know that one code uses it differently.
- (gf-arch52) **`data.findings[]` on reads.** Rejected. `data` is each command's own slot, and a config refusal carries `data: {}` (CAP-007 criterion 13).
- (gf-arch52) **Allow an error code in `warnings[]`.** Rejected. It changes the registry's one-kind rule and the CLI check of every result (ADR-0007), for one code.
- (gf-arch52) **One warning per finding on a refused write too.** Rejected. It doubles an uncapped list, and `errors[]` already names every finding with its own code.
- (gf-arch52) **Adopt's per-path faults as ordered checks** (`NOTHING_TO_ADOPT` first, then the class faults). Rejected. The paths do not depend on each other, so one pass that lists every fault saves round trips. ADR-0026 (gf-arch13) orders checks only where one depends on another.
- (gf-arch52) **`BOOK_FILE_MAX_BYTES` (65536) for `strategy.md`.** Rejected. `artifact submit` may write a `strategy.md` of up to the 1 MiB input cap, and adopt must be able to record what the core itself can write.
- (gf-arch52) **Prices "additions only" from git history: any commit whose blob has the recorded SHA-256.** Rejected. git ids are not SHA-256 of the content, and a history walk needs git commands outside the allowed reads (ADR-0004, item 5). **Keep a copy of each price file:** rejected, because it is a new stored format.
- (gf-arch53) **A new `NOT_ADOPTABLE` row for each class fault** (schema, unknown instrument, `source`). Rejected. The owner needs to know which entry is at fault, and the reused codes carry it in `field`. The config class already reuses its own reader's codes (gf-arch4).
- (gf-arch53) **`FILE_MODIFIED` for a class fault**, the ADR-0026 (gf-arch25) code for a core file holding what the core did not write. Rejected. That is the doctor finding already at the path, it does not say what is wrong, and adopt is where the owner's edit gets checked.
- (gf-arch53) **List every fault of a class path**, as the policy check does. Rejected. The path check gives at most one error per path (gf-arch52). The owner fixes the file and runs adopt again.
- (gf-arch53) **`INPUT_FILE_MAX_BYTES` (1 MiB) as the price-file bound.** Rejected. The master may be 16 times larger, so `prices set` could write a file that no reader accepts.
- (gf-arch53) **A row of its own for an invalid filename date.** Not chosen. It is a misnamed `prices/` file, which the other row already covers.
- (gf-arch81) **Raise the price-file bound**, the gf-arch53 fallback. Rejected. A date may hold any number of FX pairs, so no finite read bound holds every file `prices set` could write. A higher bound also costs memory that NFR-15 does not have.
- (gf-arch81) **Compare a re-set and adopt stage 7 by decimal value** (`101.25` equal to `101.250`). Rejected. The selection id hashes the stored string, so adopt would accept an edit that changes `prices=`, and the file on disk would hold an entry `prices set` could not have written. One comparison serves both places, and positions already compare stored strings (ADR-0026 gf-arch22 item 4).
- (gf-arch81) **The prices reader checks the master** (instrument known, close currency equal to the master's). Rejected. Every price read would also read and depend on the master, and a later master change would make dates already recorded unreadable. The master checks belong to the commands that add an entry: `prices set` steps 2 and 4, and adopt stage 5.
- (gf-arch53) **Leave out the close currency check**, because the table does not name it. Rejected. ADR-0017 (gf-arch8) values a close in its own currency on the premise that it equals the master currency. Adopt would be the one route that breaks that premise.
- (gf-arch53) **Require the mappings class in M0.** Rejected. It would pull CAP-018 (size M) onto the exit path, for a file that no M0 command reads.
- (gf-arch54) **Step 2a skips rules c and d over HEAD's proven prefix.** Not chosen here: it changes "the same chain rules" above and weakens a tamper guarantee, so it is an owner proposal in context `gf-arch54` (ADR-0004, gf-arch54 Alternatives).
- (gf-arch58) **Drop adopt from every hint and say only "run capdesk doctor".** Rejected. The owner's common case, an edited `strategy.md` or config, would lose the one remedy that records the edit.
- (gf-arch58) **Let adopt take every untracked core-managed file that passes a schema check.** Rejected. It would bypass the commands that own those files, as the "Let adopt accept any schema-valid file" alternative above says. A new `strategy.md` alone is proposal A.
- (gf-arch58) **"Remove it" in the new hints, as before.** Not chosen. Moving the file out keeps the owner's text or data, and it clears the finding just as well. The existing row hints that say "remove it if it is new" are not wrong, so they stay.
- (gf-arch58) **Doctor runs adopt's path check to pick each hint.** Rejected. Doctor would then read `strategy.md` and depend on the config check. A shared class-shape test gives the same answer without either.
- (gf-arch58) **A new code for an untracked `strategy.md`.** Rejected. `NOT_ADOPTABLE` with its own row carries the one remedy (the gf-arch29 and gf-arch52 precedent).
- (gf-arch64) **Keep the not-regular hint as `restore it from git, then run the command again`.** Rejected. Under proposal A an untracked FIFO or symlink `strategy.md` reaches that row, and for it the hint names a remedy that does not exist, against the gf-arch58 rule.
- (gf-arch64) **A separate `NOT_ADOPTABLE` row for an untracked `strategy.md` that fails the rule 6 read**, with the hint `move it out of the book, then run the command again`. Rejected. `ADOPT_ROWS` would go to 13 rows, rule 6 would branch on the finding, and the row would need a message of its own, because the cap009-qe docs drift guard finds each row's docs line by its message. One hint that names both remedies does the same job with one string.
- (gf-arch64) **Choose the not-regular hint by finding at run time.** Rejected. A row is one fixed message and one fixed hint (gf-arch52). A per-finding hint is a second row under another name.
- (gf-arch54) **Adopt text lines as a bare indented path** (`  <path>`, as first built). Replaced by `  path: <path>`, for the reason above. JSON is unchanged.
- (gf-arch67) **H1: also change the adopt not-regular row's hint** to lead with "make it a readable regular file". Not chosen now. The owner is signing that row's CAP-097 text (`adopt.test.ts` line 102, `ledger-adopt.test.ts` line 89). Moving it again would also move CAP-097's `R_NOTREGULAR` pins, and the row's message already names the fault. It can be its own amendment if the owner asks.
- (gf-arch67) **H1: choose the doctor hint by whether the file is unreadable or not regular.** Rejected. Every `FILE_MODIFIED` at `strategy.md` is a file that cannot be hashed, and one remedy fits all of them. A hint chosen by path is the gf-arch58 pattern.
- (gf-arch67) **G2: give `CONFIG_INVALID` a fixed hint** (`fix .capdesk/config.yaml, or restore it from git`). Rejected for this LOW gap. Every command and doctor give `CONFIG_INVALID` (ADR-0020 rule 1). At CAP-097 head 56bcada it appears in 33 test files, about 130 times, and many exact-object pins carry no `hint`. Each one would need the owner's sign-off. The doctor hint reaches the same owner with one changed value.
- (gf-arch67) **G2: choose the config hint by whether the config check passes.** Rejected. The step 2a scan and the read warnings carry the scan's hints, and the scan does not run the config check. Doing so would change the scan's read set and its order against ADR-0026.
- (gf-arch69) **G3: a hint of its own for a rule f break only.** Not chosen. The scan would have to carry which rule failed into the finding, which adds a branch for a LOW gap. It moves the same test lines anyway, because the rule f tests pin the hint. The one hint is true for every `CHAIN_BROKEN`.
- (gf-arch69) **G3: name `git show HEAD:.capdesk/ledger.jsonl` in the hint**, as Security/NFR suggested. Not chosen. Comparing two ledgers by eye is not a remedy the owner can finish. Keeping a copy is enough to undo a wrong restore, and the docs can show the compare command.
- (gf-arch69) **G3: keep the hint and accept the gap.** Rejected. The remedy text itself would destroy the only true record, which breaks the gf-arch58 rule that a hint names the remedy that works.
- (gf-arch67) **G2: accept with a docs sentence only.** Rejected. The gf-arch58 rule is about the hint itself, and doctor's own output is where the owner reads it.
- (cap-086-arch) **Keep the `--correct` clause and put CAP-045 on the M0 exit list.** Rejected here, as BA/PM and the Orchestrator chose (note 405efcac). It widens M0 scope to keep one hint clause. ADR-0015's recommendation that EPIC-001 carry the flag is not changed by this; only the M0 exit list is.
- (cap-086-arch) **Keep the clause in the ADR and let the ticket's text differ.** Rejected. This ADR fixes the hint text, and a ticket that differs from it leaves the Tech Lead two sources for one string.
- (cap-086-arch) **Word the clause as conditional** (for example "once available"). Rejected. A fixed hint is true in the version that prints it (gf-arch58). A hint about a later version is not a remedy the owner can follow now.
- (cap-086-arch2) **Option B for D-086-1: stage 5 reads the master on disk, as gf-arch53 was written.** Rejected. Adopt skips step 2a, so a hand edit to `instruments.yaml` that still parses would decide what adopt accepts. Adopt could record a close for an instrument, or in a currency, that only the unrecorded edit holds. `prices set` could never have written it, because step 2a refuses every write while that finding is pending. Once the owner restores the master, the recorded close breaks the ADR-0017 gf-arch8 premise that a close's currency is its master currency, and `compute` values it without noticing. B accepts more than the principle allows and gains nothing: the owner must restore the master before any other write anyway.
- (cap-086-arch2) **Check stage 5 against HEAD's master blob with the ledgered hash**, as stage 6 does for the prices file. Rejected. It adds a second bounded git read and a second fail-closed case, for a book that cannot take any other write until the master is restored. The finding already names the fault and its remedy.
- (cap-086-arch2) **A new `NOT_ADOPTABLE` row for "the master has a pending change".** Rejected. The finding doctor gives already carries a true fixed hint, so a row would add text and a test without adding information. The CAP-086 criterion 11 (f) pin (the code and `file` only) holds either way.
- (cap-086-arch2) **Every path that reaches stage 5 needs the master, closes or not.** Not chosen. A rate never depends on the master, and `prices set` never reads it for a rate. Refusing an FX-only file because of the master would name a fault the file does not have. Either choice is safe, because neither accepts a close the recorded master does not allow.
- (cap-086-arch2) **P-2: `PRICE_CONFLICT` for a recorded blob that this version cannot read.** Rejected. It would say an entry changed, which is not known. **Accept the file unchecked.** Rejected: additions only would not be checked. **A row of its own, or a wider fail-closed message, now.** Not chosen. The case cannot arise from a capdesk write in this version, and the ticket that makes it reachable knows which remedy then works.

## Consequences

- An owner's hand edit of `strategy.md` must be adopted before the next run starts. The Desk Lead sees `OUT_OF_BAND_PENDING` at `run start` and asks the owner to adopt it.
- Because blocking findings refuse the submit, a stored status pack can never show a blocking finding in its inbox. A doctor count there (SA-Q15) could only show non-blocking ones.
- Each write runs a doctor scan, which hashes every ledgered file. For an M0 book this is small. The cost for a book after years of daily price files has not been measured (`UNKNOWN - verify` when the M2 monitor writes daily). The design states no CLI latency target, so none is set here.
- Tests needed:
  - a blocked write for each blocking code, and `run start` blocked;
  - each non-blocking code allowed;
  - each read command warning;
  - each adopt class accepted or refused, with `PRICE_CONFLICT` and `NOT_ADOPTABLE`;
  - adopt refused on a broken chain;
  - adopt without an approval refused.
- (gf-arch24) CAP-009 tests. BA/PM adds the criteria; this ADR edits no ticket or feature file.
  - A leftover `.capdesk/lock.break` and no lock: a write succeeds, with no `OUT_OF_BAND_PENDING`. This changes the FEAT-001 row that the System Analyst wrote from the ADRs as they read before.
  - A FIFO at a ledgered path: the write is refused `FILE_MODIFIED` and does not hang.
  - An emptied ledger: refused `CHAIN_BROKEN` at line 1, so no second genesis is written (CAP-007 QE gap 9).
  - A tail cut from committed entries: refused.
  - `.git` removed under `git.autocommit: true`: the write is not refused at step 2a, and it ends `GIT_FAILED` at step 5.
- (gf-arch52) CAP-009 tests for Q1 and Q3. BA/PM may align criterion wording; this ADR edits no ticket.
  - A refused write: `errors[]` equals the scan's blocking findings, byte for byte as doctor gives them; `warnings[]` ends with exactly one `OUT_OF_BAND_PENDING` with the fixed message and hint; exit 2; `data` is `{}`.
  - A read: one `OUT_OF_BAND_PENDING` per blocking finding, with `message` starting `<CODE>: `, and the finding's `file`, `line` and `hint`.
  - Adopt with a broken chain: exactly one `CHAIN_BROKEN` error and no `OUT_OF_BAND_PENDING`.
  - Each rule of the path check, in order. Among them: a deletion; a non-UTF-8 `strategy.md`; a `strategy.md` of 1048577 bytes (and one of exactly 1048576 bytes, accepted); a FIFO `strategy.md`; `ledger adopt .capdesk/ledger.jsonl` giving `NOTHING_TO_ADOPT`; a mix of `NOTHING_TO_ADOPT` and `NOT_ADOPTABLE` listed together in path order; a repeated path counted once.
- (gf-arch53) Class ticket tests. BA/PM adds the criteria; this ADR edits no ticket.
  - prices: each stage's fault, each giving exactly 1 error with the code and `field` above: `prices/2026-02-30.yaml` (other row); a FIFO (class not-regular row); a file over a small test bound (class too-large row); invalid YAML (`YAML_MALFORMED`); `source: provider` (`VALUE_INVALID`, `closes[0].source`); a repeated instrument; an unknown instrument (`INSTRUMENT_UNKNOWN`); a close currency other than the master's (`CURRENCY_MISMATCH`); a changed and a removed close (`PRICE_CONFLICT`);
  - a broken master with two prices paths: exactly 1 master error, `file: instruments.yaml`;
  - the order inside a path: a file with both an unknown instrument and a changed close gives `INSTRUMENT_UNKNOWN` only;
  - while the mappings interim holds: a mapping path gives the interim row with the narrowed message;
  - mappings, in their own ticket: an invalid source segment (other row), a repeated `(kind, value)`, and an unknown target (`INSTRUMENT_UNKNOWN`, `entries[i].instrument`).
  - (gf-arch81) prices: a recorded close `101.25` edited to `101.250` gives `PRICE_CONFLICT`; a rate with `base` equal to `quote` gives `VALUE_INVALID` at `fx[0].quote`.
- (gf-arch81) CAP-021 builds the prices reader. BA/PM words the criteria; this ADR edits no ticket. One case per row of the reading table, each with a small bound passed and exactly 1 `FILE_MODIFIED`, `file: prices/<date>.yaml`, the book unchanged; and an absent file for the date, which is written as a new file.
- (gf-arch24) Neither the `errors[]` of step 2a nor the warnings of the reads is capped. Blocking findings come only from hand edits, and each one blocks every write. Whether a real book ever lists hundreds is `UNKNOWN - verify`. A cap would change NFR-04's wording, so it would go to the owner (ADR-0004, gf-arch24 item 6).
- (gf-arch58) The hint ticket. BA/PM cuts it after CAP-009 merges and puts it on the M0 exit path (Security R1: fix before the M0 release). This ADR edits no ticket.
  - Code: `src/core/book/scan.ts` (`MODIFIED_HINT`, `MISSING_HINT`, `UNTRACKED_CORE_HINT`, `untrackedHint`, and a hint choice by path for `FILE_MODIFIED`); `src/core/book/writer.ts` (the `OUT_OF_BAND_PENDING` hint); `src/core/book/adopt.ts` (`ADOPT_ROWS`: the new-strategy row and the policy hint; the rule 5 split; the class shape exported for scan.ts). `src/core/book/doctor.ts` needs no change, because the hints live in scan.ts.
  - Docs: `docs/commands.md`. That covers the doctor hint list (the `FILE_MODIFIED`, `FILE_MISSING` and `FILE_UNTRACKED` lines), the step 2a write paragraph with the warning hint, and the `ledger adopt` table (the new row, the policy hint, and the not-regular row's paths cell).
  - Tests whose pinned text changes: `test/core/book/adopt.test.ts` (the rule 5 test, the row pins, and the row count 12 to 13); `test/cli/cap009-qe.test.ts` (its docs drift guard walks `ADOPT_ROWS`, so the docs table must hold the new row); `test/cli/out-of-band-write.test.ts` and `test/core/book/rule-f.test.ts` (the warning hint); `test/cli/doctor.test.ts`, `test/cli/cap008-doctor-qe.test.ts`, `test/cli/cap008-doctor-qe2.test.ts`, `test/cli/doctor-unsearchable.test.ts`, `test/cli/out-of-band-read.test.ts` and `test/cli/positions-diff.test.ts` (the doctor hint literals). The Tech Lead confirms the list with `git grep` at the plan.
  - New tests:
    - a new book with a hand-made `strategy.md`. doctor gives `FILE_UNTRACKED` with the new core hint. A write is refused with the new warning hint. Adopt gives exactly one `NOT_ADOPTABLE`, the new-strategy row, `file: strategy.md`. After the file is moved out, the write exits 0;
    - an untracked file under each of `policy/`, `positions/`, `imports/`, `reports/`, `runs/` and `.capdesk/` gives the new core hint, and adopt gives its class row unchanged. An untracked `prices/2026-01-02.yaml` gives the new core hint and the interim row until CAP-086;
    - a hand-edited `instruments.yaml` gives the new `FILE_MODIFIED` hint. A hand-edited config keeps the adopt hint. A deleted ledgered file gives the new `FILE_MISSING` hint. A hand-copied `policy.yaml` in a new book gets the changed policy hint from adopt;
    - a pin: no fixed hint in scan.ts or writer.ts names `ledger adopt` except the config and class `FILE_MODIFIED` hint, `OWNER_EDIT`, the warning, and (from CAP-086) the adoptable `FILE_UNTRACKED` hint. A docs drift guard for the doctor hints, like the cap009-qe one, is recommended.
  - CAP-086 and CAP-089 each gain one criterion. Their class shape moves to the adoptable `FILE_UNTRACKED` hint and the adopt `FILE_MODIFIED` hint, with a test for each.
  - (gf-arch64) Under proposal A, approved, the hint ticket is CAP-097, and the lines above change as follows. CAP-097's criteria are BA/PM's; this ADR edits no ticket.
    - Code: `adopt.ts` gets no new-strategy row and no rule 5 split. Rule 5 passes an untracked `strategy.md` to rule 6. The policy hint and the not-regular hint change. `scan.ts` gives the adoptable `FILE_UNTRACKED` hint at `strategy.md`.
    - Docs: the `ledger adopt` text says that `strategy.md` is adopted when modified or new. The table holds the policy and not-regular hints, and has no new-strategy row.
    - Tests: the row count stays 12, so `adopt.test.ts` line 112 and `cap009-qe.test.ts` lines 322 and 332 are not edited. The not-regular hint pins `adopt.test.ts` line 102 and `ledger-adopt.test.ts` line 89 change, and each needs the owner's sign-off by name ("Remedy hints", gf-arch64).
    - New tests: the first one above becomes the proposal A loop. doctor gives the adoptable hint, and a write is refused with the new warning hint. Adopt with an approval exits 0 and records the bytes, and afterwards doctor is clean and the write exits 0. Moving the file out also clears the write. An untracked FIFO or symlink gives the not-regular row with the new hint, and a file over the bound or one that is not UTF-8 gets its row.
    - The pin: four fixed hints in `scan.ts` and `writer.ts` contain `capdesk ledger adopt`. They are the config and class `FILE_MODIFIED` hint, `OWNER_EDIT`, the warning, and the adoptable `FILE_UNTRACKED` hint, which is now there from CAP-097 on rather than from CAP-086.
- (gf-arch54) CAP-009 tasks and red-first tests are in the decision note in context `gf-arch54`. The adopt text line changes in `test/cli/ledger-adopt.test.ts` (the `  strategy.md` line becomes `  path: strategy.md`) and in docs/commands.md. This ADR edits no ticket.
- (gf-arch67) H1 and G2 make one ticket for BA/PM, P3, size S. It comes after CAP-097 merges, because both hints arrive with CAP-097. Deadline: before CAP-086 or CAP-089 enters development, since each adds its class to the config hint and would pin the old text. This ADR edits no ticket.
  - Code: `src/core/book/scan.ts` only. The `MODIFIED_ADOPT_HINT` value changes, and a new strategy `FILE_MODIFIED` constant is chosen by path in `modifiedHint`. `adopt.ts`, `writer.ts` and `config.ts` do not change.
  - Docs: the `FILE_MODIFIED` line of the doctor hint list in `docs/commands.md` (line 136 at 56bcada) takes the new config text and names the strategy hint at `strategy.md`. The cap097-docs guard requires every `*_HINT` of `scan.ts` to be in the docs.
  - Existing test lines that move, each a value-only change. The line numbers are at CAP-097 head 56bcada, and the Tech Lead re-reads them after the merge. Each needs the owner's sign-off by name:
    - H1: `test/cli/cap097-hints.test.ts` line 162 (`hint: T4` becomes the new strategy hint) and `test/core/book/cap097-adopt-untracked.test.ts` line 270 (`["strategy.md", T4]`).
    - G2: `test/helpers/cap097.ts` line 18 (the `T3` value; the T3 assertions in cap097-hints, cap097-qe, cap097-adopt-untracked and cap097-docs follow it with no line edited), `test/cli/cap008-doctor-qe.test.ts` line 290, `test/cli/doctor.test.ts` line 790, and `test/cli/out-of-band-read.test.ts` line 116.
  - Additive only: a new helper constant, its entry in the criterion 10 ASCII list in cap097-adopt-untracked, and new tests. The new tests: a recorded `strategy.md` at mode 000 with an edit gives the strategy hint, and once made readable it gives `OWNER_EDIT`, adopt exits 0, and doctor is clean. A config made invalid YAML gives the new config hint beside `CONFIG_INVALID`; fixed and adopted, doctor is clean.
  - Unchanged: the count of four hints that name `capdesk ledger adopt`, `ADOPT_ROWS` (12 rows) and every `NOT_ADOPTABLE` text.
- (gf-arch69) G3 shares one ticket with ADR-0004 R-104-S1 (gf-arch69): BA/PM, P2, size S, after CAP-104 merges. Deadline: before EPIC-001 (M0) closes. This ADR edits no ticket.
  - Code: the `CHAIN_HINT` value in `src/core/book/scan.ts` only.
  - Docs: the `CHAIN_BROKEN` line of the doctor hint list in `docs/commands.md` (line 131 at cc76770), and the recovery steps: copy the ledger out, restore it, run doctor, and compare the copy with `git show HEAD:.capdesk/ledger.jsonl` if doctor is still not clean. Once CAP-097 is on main, the cap097-docs guard requires every `*_HINT` of `scan.ts` in the docs, so the docs line must change with the constant.
  - Existing test lines that move, each a value-only change. Measured 2026-11-30 at CAP-104 head cc76770, with only `CHAIN_HINT` changed in a scratch worktree: 7 tests fail in 4 files, and 5283 others pass. The Tech Lead re-reads the line numbers after CAP-104 merges. Each line needs the owner's sign-off by name:
    - `test/cli/doctor.test.ts` line 221 (criterion 3) and line 369 (criterion 14);
    - `test/cli/out-of-band-read.test.ts` line 164 (a cut ledger tail);
    - `test/core/book/rule-f.test.ts` lines 47 and 48, the `CHAIN_HINT` constant. Three rule f tests follow it with no other line edited;
    - `test/core/book/scan.test.ts` line 357 (a symlinked ledger).
  - New tests: the hint is fixed ASCII (`^[\x20-\x7e]+$`); the gf-arch69 G3 case (a pre-commit hook stages other ledger bytes and restores the disk) gives doctor `CHAIN_BROKEN` with the new hint; and the write that follows refuses with it.
  - If the owner does not sign off, the ticket ships ADR-0004's R-104-S1 line alone, and G3 stays open as a known LOW gap.
- (cap-086-arch) The M0 `PRICE_CONFLICT` hint of `ledger adopt` offers no way to change a recorded price, because M0 has none: ADR-0015's Consequences ("If BA/PM leaves it out") hold until CAP-045 merges. CAP-086 builds the hint with the M0 text (its criterion 1). CAP-045 restores the clause and revisits the `prices set` `PRICE_CONFLICT` hint, and moves the two `prices set` test lines that pin "no `--correct`". No test line moves now.
- (cap-086-arch2) D-086-1 and P-2 for CAP-086. BA/PM words the criteria; this ADR edits no ticket.
  - New criterion 11 (g): **given** a ledgered `instruments.yaml` edited by hand to add an instrument `NEW` (still valid YAML) and an untracked `prices/2026-11-28.yaml` with one close for `NEW`, **when** it is adopted, **then** it exits 2 with exactly 1 error, `FILE_MODIFIED`, `file: instruments.yaml`, with the scan's message and hint for that finding, no error naming the prices path, and the book byte-identical.
  - Criterion 11 (f): each of its two prices files holds at least one close, so that both need the master. Its error is now the scan's `FILE_MODIFIED` finding, not the read's "not valid YAML" fault. The criterion pins only the code and `file`, so its text holds.
  - A case for the empty-`closes` rule: with the criterion 11 (g) master edit pending, an untracked valid FX-only prices file (`closes: []`, one rate) is accepted. The Tech Lead places it in the plan.
  - P-2 needs one test (Tech Lead plan, T2): a modified path whose HEAD blob has the ledgered hash but fails stage 3, which gives the fail-closed row. Its fixture needs a ledger entry that no capdesk command writes in this version, built with the test write helpers.
  - No existing test line moves for this amendment. The E-1..E-10 list is unchanged.
  - The scan and the master read are not one atomic step. An out-of-band write to `instruments.yaml` after the scan and before the read is not caught by the finding rule, as for `prices set`, which also reads the master after step 2a. This ADR accepts that, as it does for every command.
  - CAP-089 inherits the finding rule through mapping stage 5 ("As for prices"). Whether a mapping file with an empty `entries` list skips stage 5 is CAP-089's plan to propose under the same reading.
  - CAP-128 (a repeated id in the master). Only an out-of-band edit can repeat an id, because `instruments set` refuses one (ADR-0009). Such an edit is a pending `FILE_MODIFIED` at `instruments.yaml`, so under D-086-1 adopt stage 5 never builds its id-to-currency lookup from a master with a repeated id. Adopt needs no no-pick rule of its own. That holds under R1, which cap-128-arch ruled (`readMaster` refuses a repeated id; adopt stage 5 is one more `readMaster` caller, not built yet, so it is not in that ruling's reader list), and under R2 if the owner prefers it (R-128-1), in whichever order CAP-086 and CAP-128 merge.

## Rollback

Before M7: loosen or tighten the blocking set or the adopt table, and supersede this ADR. The rules are code in `src/core/book`, with no stored format attached.

(gf-arch52) The shape of `OUT_OF_BAND_PENDING` becomes a published output contract once CAP-009 merges. Changing it after that is an amendment here, plus a docs/commands.md change and new tests. The path check and its rows are code, with no stored format attached. The adopt items record bytes that were validated under these rules, and a later change to the rules does not touch entries already written.

(gf-arch53) The class checks, their codes and the bound are code with no stored format attached. Changing a code after a class ticket merges is an amendment here, a docs/commands.md change and new tests. Raising the bound only refuses less, and it needs an amendment here.

(gf-arch81) The prices reader, its rows and the byte comparison are code with no stored format attached. Changing the comparison to a decimal one accepts more re-sets and must change adopt stage 7 in the same change, or adopt and `prices set` disagree. Removing the `prices set` write check needs the owner (W1), and it lets the core write a prices file that its own read refuses.

(gf-arch58) The hint and row texts are fixed strings with no stored format attached. To undo them, restore the old strings in scan.ts, writer.ts and adopt.ts, the docs and the tests. Proposal A, if approved, is undone by restoring rule 5's refusal of an untracked `strategy.md`. Entries already adopted under A stay valid, because each records bytes that rule 6 checked.

(gf-arch64) Proposal A is approved. Undoing it needs the owner, because it narrows what the owner approved. It is undone as the line above says, plus two text changes: add back the gf-arch58 new-strategy row, and move `strategy.md` back to the core-managed `FILE_UNTRACKED` hint. The not-regular hint is a fixed string. To undo it, restore the old string in `adopt.ts`, the docs and the two test pins.

(gf-arch67) Both hints are fixed strings in `scan.ts` with no stored format. To undo them, restore the CAP-097 values (the config hint and `MODIFIED_HINT` at `strategy.md`) in `scan.ts`, the docs and the moved test lines. That needs the owner's sign-off by name again.

(gf-arch69) The `CHAIN_BROKEN` hint is a fixed string in `scan.ts` with no stored format. To undo it, restore the old value in `scan.ts`, the docs and the moved test lines. That needs the owner's sign-off by name again, and G3 reopens.

(cap-086-arch) The M0 hint is a fixed string with no stored format, and nothing shipped holds it yet. To undo the amendment, put the clause back in the table row and the gf-arch53 "Text" bullet. Once CAP-086 has merged, also restore it in the code, `docs/commands.md` and the moved test lines, with the owner's sign-off by name on those lines. Doing that before CAP-045 merges makes the hint name a flag that does not exist.

(cap-086-arch2) D-086-1 and the empty-`closes` rule are code with no stored format attached, and nothing shipped holds them yet. Option A refuses more than option B. Moving to B accepts more and needs an amendment here with the reason; entries already adopted under A stay valid, because each close was checked against a recorded master. P-2 is the fail-closed default, and loosening it needs an amendment here.
