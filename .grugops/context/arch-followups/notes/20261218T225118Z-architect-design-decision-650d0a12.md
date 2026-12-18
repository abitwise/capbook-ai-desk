---
id: 20261218T225118Z-architect-design-decision-650d0a12
kind: decision
by: architect-design
at: 2026-12-18T22:51:18.905Z
verified_by: 
confidence: high
refs:
  - CAP-040
  - CAP-041
  - CAP-168
  - CAP-169
  - CAP-170
  - FEAT-034
  - ADR-0036
  - ADR-0005
  - ADR-0004
  - ADR-0026
  - NFR-03
  - NFR-10
  - 30399db3
  - 6bdc44aa
  - 9c40f68b
supersedes: 
seal: sha256:c8cc2769bd774e0c897ebe97e7424cbe0053680a7ddf9dfc962967a48ea1d79a
---

Rulings on the four points of 30399db3. Two are settled and fit the accepted ADRs (1 and 2). Points 3 and 4 each need one owner answer, because part of the ticket contradicts accepted ADR text. No code, ADR, ticket or board file changed.

| Point | Ruling | Owner needed |
|---|---|---|
| CAP-041 F3 | Take out only the adapter section; delete the file only when nothing else is in it. CAP-040 builds it. CAP-041 does not change. | no |
| D-168-1 | Yes, the process that wrote part of a line may cut that part off again. | no |
| CAP-169 | The record may be read first. The order of the reported errors stays. File to folder fits the ADR; folder to file does not. | **OQ-169-1** |
| D-170-1 | Count G1, also when the worktree's directory is gone. Do not count G2. | **OQ-170-1** |

## 1. CAP-041 F3: a marker file that is no longer generated
**Why.** ADR-0036 decision 5 says the two marker files follow the marker rule "instead" of the general rule, that only the text between the markers is the core's, and that this holds "whatever the file's hash". So the line "Unchanged: removed" does not cover owner text in them. ADR-0005 rule 5 says the same: text outside the markers is never touched. This settles how two lines of one decision read together; it decides nothing new.

I reproduced F3 on a scratch build of 433c2282: a `CLAUDE.md` with owner text was deleted with `ok: true`. The same file edited after the generate was refused instead.

**Behaviour,** for `AGENTS.md` or `CLAUDE.md` when it is listed in the record and not in the new file set:

| State of the file | Result |
|---|---|
| absent | dropped from the record |
| one begin line, then one end line | The lines from begin to end go, with the end line's line break. Every other byte stays, and so does the mode. If 0 bytes are left, the file is deleted. |
| no marker line, bytes equal the recorded hash | deleted: the core made the whole file (`@AGENTS.md`) |
| no marker line, other bytes | left as it is, dropped from the record, no error |
| any other marker state, not a regular file, over 65536 bytes, or ledgered | refused, as today |

- **Order.** This cut or delete happens in the clear step, before the record is written. If it came after, a crash between the two would leave a section that no record lists and no rerun removes. The fourth row is what lets a rerun finish after a crash between the cut and the record.
- **Result data.** A file with its section cut is in `data.written`, a deleted one in `data.removed`.
- **Doctor.** A marker file left with owner text gives `FILE_UNTRACKED`, "move it out of the book, or leave it". It does not block writes (measured). So a CAP-040 criterion must not ask for 0 findings there.
- **Small limit.** If the owner's file had no final line break, the generate added one, and it stays.

**Does CAP-041 change now? No.** Its generator always makes both files, the kit cannot change that, and `antigravity` is refused. Only new generator code can reach the fault, and that code is CAP-040. The condition is already on CAP-040.

**For BA/PM:** add the table to CAP-040 as scope with criteria, built before its file set can leave out `CLAUDE.md`, and check its size S. Put the same rule on FEAT-034, because uninstall removes listed files too. If CAP-040 decides that one book may hold both harnesses, the rule is still needed for removal.

**Tests:** one per table row; a fault at the cut and at the record write, then a rerun; mode 0600 kept.

## 2. D-168-1: cutting an unfinished ledger line
**Why it fits.** In ADR-0004 append-only protects entries: one entry per state change, and every line ends with LF. A part of a line is not an entry. It was never reported as written and never committed, because the commit follows the append. ADR-0004 (gf-arch48) also says that capdesk "appends whole lines". Cutting the part off restores that; leaving it there breaks it.

**Behaviour of `appendEntry`:**
1. Under the book lock, as now, take the file size from the open descriptor before writing.
2. Write until every byte is written. A short write that can continue is a success (criterion 1, first option).
3. If a write throws or takes 0 bytes, and the size now equals the old size plus the bytes this call wrote, cut back to the old size and fsync. Then throw the first error. There is no commit.
4. If the size differs, or the cut fails, change nothing more and throw the first error. `doctor` then reports `CHAIN_BROKEN`, as today.

**Never cut:** a whole line (if only the fsync fails, the entry stays), or a torn line found at the start of a later command. Nobody can then say whose bytes they are, and `CHAIN_BROKEN` stays right.

**Measured** on a scratch prototype of these steps, with `prices set`:
- Half a line, then `ENOSPC` (mocked), `autocommit` true and false: exit 1, the ledger byte-identical, `HEAD` the same, no lock left.
- A short write that continues: exit 0. `doctor` had no findings in the one case I checked.
- A real `ulimit -f` limit: exit 1 (`EFBIG`), the ledger byte-identical.

**What criterion 2 can promise.**
- With `autocommit: true` all of it holds; I followed `doctor`'s hints for a changed and for a new prices file.
- With `autocommit: false` no ledger line is lost, but the third bullet fails in one case: the write changed a prices file that git has never held. Git cannot restore it and adopt refuses it (`NOT_ADOPTABLE`). This is the known crash limit of ADR-0011 (revert with git), not a ledger fault. The criteria use `autocommit: true`, so none changes. BA/PM records the limit in the ticket.

**For the plan:** `writeAll` in `writer.ts` needs a module of its own, because `writer.ts` imports both files (note 99dbc973). For the lock, `create` removes the file it has just made when the write fails. It made that file with `wx`, so it is its own.

## 3. CAP-169: the order of checks
**Ruling.** The order may change inside the command: the record is read from a fixed path, so reading it before the generated paths are checked is safe. The order the user sees stays: `PATH_REFUSED` on generated paths, then the record conflict, then `PATH_REFUSED` on listed paths no longer generated, then the per-path conflicts.

**File to folder (criterion 1) fits.** Decision 5 already lets an unchanged `foo` be removed, and the clear does that before anything is written. So `foo/bar.md` is checked against the book as it will be after the clear:
- The spelling check on `foo/bar.md` always runs.
- If its parent `foo` is listed, with the same spelling, and no longer generated, the result for `foo` decides. Unchanged: `foo` is cleared and `foo/bar.md` counts as absent. Otherwise the one error is the one on `foo`, with none on the paths under it (criterion 3).
- Any other file in the way gives `PATH_REFUSED`, as today. So does every symbolic link.

**Folder to file (criteria 2 and 4) does not fit.** Decision 5 refuses "an entry that is not a regular file", and a folder at `foo` is one.

**OQ-169-1 (owner). Should an upgrade also replace a folder with a file of the same name?**
- **A. No (recommended).** Drop criteria 2 and 4, and the criterion 2 half of 3 and 5. The kit gets a written rule: never give a new file the name of an old folder. If someone breaks the rule, the upgrade is refused and nothing is lost. No ADR changes, and capdesk gets no code that removes folders.
- **B. Yes.** Decision 5 gets an exception: a folder may go when the record lists a path under it and it holds only unchanged listed files and empty folders. Any other entry is a conflict that names it. Files go first, then the empty folders one by one, never a recursive delete, all before the record is written.

The ticket is P3 and the shipped kit has no such change, so this can wait.

## 4. D-170-1: what counts as history
**Measured** with git 2.53.0 on Linux, with the flags capdesk uses:

| Shape | `git worktree list --porcelain` | `git rev-list --all` |
|---|---|---|
| G1 | shows commit C | shows C |
| G1, worktree directory deleted | still shows C, marked prunable | shows C |
| G2 (`bad..name` holds C) | shows nothing of it | `bad object`, exit 128 |
| the same ref file holding `garbage` | shows nothing of it | the same error |

No call changed a file in `.git`.

- **G1 counts.** The commit is still git's to keep and git names it. This also holds when the directory is gone, until `git worktree prune` removes the entry. Check: after today's two checks, run `git worktree list --porcelain`; any `HEAD` line whose id is not all zeros is history. If the call fails, the result is as today. Nothing of its output is printed. A worktree on a branch with no commit shows zeros and does not count (measured), so criterion 3 holds.
- **G2 does not count.** No git call I tried tells a real commit under a broken name from `garbage`, which criterion 3 must keep accepting. Only reading files inside `.git` would, and that depends on how git stores refs. BA/PM already accepts this as a limit.

**OQ-170-1 (owner). Approve both?** ADR-0026 (gf-arch21) defines history as a listed ref or a `HEAD` that resolves, so G1 changes an accepted rule, and G2 drops criterion 2.
- **A. Count G1, document G2 as a limit (recommended).** One more read-only git call.
- **B. Change nothing** and close CAP-170 with both as documented limits. Nothing of the owner's is changed or lost today.
- **C. Count both.** capdesk reads ref files inside `.git` itself. Not recommended.

With A, the plan adds a case for G1 with the directory deleted.

## ADR text, drafted and not applied
- **ADR-0036 Status:** "Pointer (Architect/Design, task arch-followups, 2026-12-18; CAP-041 F3). In decision 5, 'Unchanged: removed' does not cover owner text in `AGENTS.md` or `CLAUDE.md`. When one is no longer generated, only the adapter section is taken out, before the record is written, and the file is deleted only when nothing else is left. CAP-040 builds it. No decision changes."
- **ADR-0036 Status, with CAP-169:** "A generated path is checked against the book as it will be after the clear: an unchanged listed file that is no longer generated does not block a path under it."
- **ADR-0004 Status:** "Pointer (Architect/Design, task arch-followups, 2026-12-18; CAP-168). Append-only is about entries. When an append fails part-way, the same call cuts its own unfinished bytes off, under the lock, and only when the file size shows that nothing else was added. A whole line is never cut, and a torn line found later stays `CHAIN_BROKEN`."
- **ADR-0026, only if OQ-170-1 is A,** in the history bullet: "or `git worktree list --porcelain` names a commit as the HEAD of any worktree, also one whose directory is gone. A ref with a broken name does not count, because git does not list it."

## Next
- **Orchestrator:** put OQ-169-1 and OQ-170-1 to the owner. CAP-168 then waits only for CAP-041.
- **BA/PM:** the CAP-040 and FEAT-034 lines, and the CAP-168 limit.

Not checked: macOS; a real full disk (the scratch mount was not permitted); the F3 and CAP-169 behaviour as code (I only reproduced F3 and read the rest); a damaged `HEAD` file inside `.git/worktrees/`. No vitest run.
