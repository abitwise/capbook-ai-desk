---
id: 20261218T220856Z-architect-design-decision-20e4e3d3
kind: decision
by: architect-design
at: 2026-12-18T22:08:56.324Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0036
  - ADR-0005
  - ADR-0011
  - ADR-0026
  - NFR-10
  - NFR-14
  - 98705310
supersedes: 
seal: sha256:b27d327697ea28947a83739ea4ff95db1143675635fc6d0ff938803b4288b8ed
---

CAP-041 design rulings (task cap041-arch). Code read at 8aceb41e against base e644e595. No ruling changes a criterion or what an accepted ADR decides, so there is no owner item.

**Verdict.** The four choices stand; choice 2 is amended by R2. The deviations stand, except the "restore from git" hint, which R2 replaces. All three gaps are fixed in this ticket: R1, R2 and R3. Code review and QE start after R1 to R3 are built.

## The plan's four choices
1. **Reader shape: confirmed.** Criterion 18 and ADR-0036 decision 7 make a non-string `kit_version` misshapen. The same test on `core_version` and `harness` follows from decision 7, which fixes those keys. An absent or extra key stays accepted (ADR-0005 gf-arch26).
2. **Trust floor: confirmed for a record that is present, amended for one that is absent (R2).** A present record counts only when the reader accepts it and its bytes are the ledger's last recorded write of it. A path the ledger holds as written is a conflict. ADR-0036 decision 7 relied on step 2a to stop a hand edit, and this command skips step 2a, so the floor is needed.
   - Accepted limit: the floor reads the ledger without checking its chain (ADR-0011 exempts this command). Someone who forges both the ledger and the record can make generate remove an unledgered file. That person can already delete the file directly, and `doctor` reports `CHAIN_BROKEN`. Security/NFR should see this line.
3. **`KIT_INVALID` at exit 1: confirmed.** The caller did not name the kit. ADR-0026 (gf-arch15) keeps exit 1 for faults in the book, git and the program. NFR-10's exit 2 is for validation failures. The book is still unchanged.
4. **`ADAPTER_ANCESTOR_FILE`: confirmed.** Names and exits stand, so the two lists in E-041-4 are the right ones. Approving that edit stays with QE/E2E.

## The deviations
- **Commit after the adapter files: confirmed.** One ledger entry and one commit, as before. A failed commit leaves a complete install, and the next successful commit includes the record.
- **"Restore from git" hint: replaced, see R2.** It loops when git holds the same refused bytes, or holds no copy.
- **A kit with no file is `KIT_INVALID`, `file: kit`: confirmed.** Accepted limit: a kit that lacks only some files is not detected. Reinstall and generate again restores them. QE G2 stays out of scope.
- **A listed, unchanged `CLAUDE.md` with no markers is the core's whole file: confirmed.** Decision 5 allows writing a listed, unchanged path, and criterion 13 needs it. Accepted: if the owner adds text to that file, the next generate appends the marked section, so `@AGENTS.md` appears twice. That is the ADR-0005 rule 5 text as written.
- **Another spelling on a case-folding disk is a conflict: confirmed,** untested on Linux.
- **`data.written` includes `.capdesk/install.json`: confirmed.** It was written, and the docs say so.
- **One temp-file helper in `writer.ts`: confirmed.**

## R1. Crash during an upgrade: fix in this ticket
**Why now.** ADR-0036 decision 5 makes a second generate the way to move to a new kit, and the write order is set here. My probe (a fault at each rename of an upgrade, then a rerun) reproduced two faults:
- a fault on the first adapter file: the rerun is refused with `ADAPTER_FILE_CONFLICT .capdesk/kit/charter.md`, "changed since capdesk wrote it";
- a fault on a later file: the rerun succeeds, but the file due for removal stays, unlisted, under `.capdesk/kit/`. `doctor` then reports one finding. By ADR-0011 an untracked file there blocks every write.

**Behaviour.** After every check has passed, `applyInstall` works in this order:
1. Clear. In code-unit order, remove each present, listed, unchanged path that is either no longer generated or about to get other bytes. Never clear `AGENTS.md` or `CLAUDE.md` when they are being rewritten.
2. Write the record with its ledger entry, as now.
3. Write the adapter files in code-unit order, the marker files included, each by temp file and rename.
4. Commit when autocommit is on.

At every stop point each non-marker path is then absent, or holds the bytes the current record lists. Both are states decision 5 already allows, so no ADR rule changes. The marker files recover through the marker rule. `data` is unchanged: a cleared path that is rewritten is in `written` only. After the clear no refusal can follow except `GIT_FAILED`: the checks on the record's own path have already passed. I probed this order with the clear simulated by hand: after a fault at each rename, the rerun succeeded and `doctor` was clean.

**Cost.** For a moment a rewritten file is absent instead of old. If `.claude/settings.json` changes in an upgrade and the process dies there, the ask-rule is missing until the rerun, and `doctor` reports `INSTALL_DRIFT`. A first install has the same window. Security/NFR should see this.

**Rejected.**
- Accept a present file whose bytes equal the generated ones: decision 5 refuses a present unlisted file, so that would change the ADR.
- A journal file: a new stored file for the same result.

**Test.** New light file `test/core/book/adapter-crash.test.ts`, with `vi.mock("node:fs")` as in `test/core/run/cap025-race-qe.test.ts`.
- Old kit: the shipped kit plus `gone.md`. New kit: `charter.md` changed, `gone.md` left out, `new.md` added, version `1.0.1`.
- Use a fresh book for each fault point: each `rmSync` of a cleared path, and each `renameSync`. Derive the points by counting the calls of a clean upgrade, and assert the count is above 0.
- After each fault, rerun with the new kit and no fault. Expect: no errors; `doctor` has no errors; every listed hash matches the disk; `gone.md` is absent.
- Ledger case: fail the `openSync` of `.capdesk/ledger.jsonl` that carries `O_APPEND`. The rerun gives exactly one conflict, on `.capdesk/install.json`. After `git checkout -- .capdesk/install.json` the next run succeeds and `doctor` is clean.
- Marker case: before the upgrade, replace the text between the `AGENTS.md` markers and add owner text outside them. Fault the `AGENTS.md` rename. After the rerun the section is the generated one and the owner text is byte-identical.

## R2. A ledgered record the reader refuses: fix in this ticket
**Why.** The command has no way out today. My probe also confirmed that deleting the record is refused. Refusing an absent record protects nothing: with no record nothing is listed, so nothing can be removed or overwritten except the text between markers. ADR-0036 decision 5 refuses only a *present* unreadable record.

**Behaviour.**
- An absent `.capdesk/install.json` means "nothing is listed", whether or not the ledger holds it. The run goes on: absent paths are written, the marker files follow the marker rule, and every other present generated path is "present and was not written by capdesk". On success the new record gets its ledger entry, which also ends the `FILE_MISSING` finding.
- A present record that the reader refuses, or whose bytes are not the ledger's, stays the one conflict with the same message.
- Every record conflict has one fixed hint, with no branch: `move the file out of the book, or restore it from git if it was changed, and run the command again`.

**Accepted cost.** After moving the record out, the owner must also move out the files capdesk wrote earlier. One refusal lists all of those still generated.

**Tests** (`test/core/book/adapter-install.test.ts`; these are this ticket's own tests, so no E-line):
- Replace the "deleted" row. Delete only the record of a generated book: one conflict per generated path except `AGENTS.md` and `CLAUDE.md`, sorted, none on `.capdesk/install.json`, book unchanged. Then remove those paths and run again: no errors, one new ledger entry, `doctor` has no errors.
- Ledgered misshapen record (`{"files":[],"kit_version":5}`): the one conflict with the new hint. Delete it and run again: no errors, `doctor` has no errors.
- The hand-edited and unledgered cases keep their result and assert the new hint.

## R3. `AGENTS.md` that grows past 65536 bytes: fix in this ticket
**Why.** The command must not write a file that its own next run refuses. The probe confirmed it: 65077 owner bytes give 65536 and a clean rerun; 65078 give 65537, and the rerun is refused.

**Behaviour.** For `AGENTS.md` and `CLAUDE.md`, when the merged result is larger than `BOOK_FILE_MAX_BYTES`, report one `ADAPTER_FILE_CONFLICT` on that path, in the same sorted list, with the hint `move the file out of the book and run the command again` and the message `the file with the adapter section would be larger than 65536 bytes`. Nothing is written. Exactly 65536 is accepted.

Accepted limit: an owner who later grows the file past the bound gets the existing "larger than 65536 bytes" refusal and shortens it.

**Test** (`adapter-install.test.ts`), for each marker file. Compute the section length in the test. Owner text that makes the result exactly 65536 bytes: success, and a second run writes nothing. One byte more: exactly that conflict, book unchanged.

## Docs to change with the code
In `docs/commands.md`, section `adapter generate`:
- step 4: the new hint, and that an absent record lists nothing;
- step 5: the new message;
- the write order: the clear, the record with its ledger entry, the files, then the commit.

Also the comment on `applyInstall`.

## Pointer text, drafted and not applied
- **ADR-0026 Status:** "Pointer (Architect/Design, subtask cap041-arch, 2026-12-18; CAP-041). `adapter generate` adds five codes. Exit 2: `ADAPTER_TARGET_REFUSED` (ADR-0005 rule 2), `ADAPTER_FILE_CONFLICT` (ADR-0036 decision 5) and `HARNESS_UNAVAILABLE` (ADR-0036 decision 6, step 1). Exit 1: `KIT_INVALID`, a fault in the kit shipped with capdesk, `file: kit/<path>` or `kit`. Warning: `ADAPTER_ANCESTOR_FILE`, the ADR-0005 rule 2 ancestor warning. After the config check the order is: target, kit, `PATH_REFUSED` on the generated paths, the install record, `PATH_REFUSED` on the listed paths no longer generated, then the per-path conflicts. The text below is not edited."
- **ADR-0036 Status:** "Pointer (Architect/Design, subtask cap041-arch, 2026-12-18). How CAP-041 applies decision 5. A present record is trusted only when its bytes are the ledger's last write of it. An absent record lists nothing. Listed files to be rewritten or removed are cleared before the record is written, so an interrupted run can be repeated. A marker file whose merged result would pass 65536 bytes is refused. No decision changes."

## Facts checked
- The record is 2445 bytes (engineer's measurement), under the 16384 that ADR-0004 gf-arch35 names, so no bound amendment is needed for Claude Code. CAP-040 measures Antigravity.
- The probe was a scratch script outside the repository, run on the `dist/` already built in the worktree (built 3 minutes before the commit; I did not rebuild). No vitest run, and the worktree is clean.

**Next.** The engineer builds R1 to R3 on the same branch. QE/E2E rules on E-041-1 to E-041-4. Security/NFR sees the two lines marked above. I changed no code, ADR, ticket or board.
