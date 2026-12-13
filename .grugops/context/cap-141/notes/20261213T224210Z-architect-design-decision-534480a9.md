---
id: 20261213T224210Z-architect-design-decision-534480a9
kind: decision
by: architect-design
at: 2026-12-13T22:42:10.875Z
verified_by: 
confidence: high
refs:
  - CAP-141
  - cap141-arch
  - ADR-0011
  - ADR-0026
  - NFR-14
  - O-141-1
  - 20261213T223705Z-orchestrator-decision-f6b3a44e
  - 20261213T200251Z-ba-pm-decision-58533507
  - 20261213T181705Z-qe-e2e-observation-037456fa
  - src/core/book/scan.ts
  - src/core/book/writer.ts
supersedes: 
seal: sha256:58b9f287ff96c057414c26dd0e73fc934f74fe7985d00df3aa30380878acbea1
---

# Architect cap141-arch: CAP-141 design point. Option (a): fixed hint text that names the limit. The ADR-0011 amendment is drafted here and NOT applied (owner text). For O-141-1 the Architect recommends 4 hints.

Routing: Orchestrator f6b3a44e. Inputs: BA/PM 58533507, QE 037456fa (context `cap-068`), ADR-0011 gf-arch58, `docs/privacy.md`, and the CAP-097 hint guards. Code read at local main 7ab4d39a. Planning files only: no code, no runs, no stash, no push, no main.

## Decision: option (a)
New `MISSING_HINT` (scan.ts:55-56; `FILE_MISSING` at every path):
`restore it from git if git still holds it, else from a copy kept outside the book; ledger adopt cannot record a deletion`
It replaces: `restore it from git; ledger adopt cannot record a deletion`

New step 2a `OUT_OF_BAND_PENDING.hint` (writer.ts:290):
`run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file (from git if git still holds it, else from a copy kept outside the book), or move a new file out of the book; then run the command again`
It replaces: `run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again`

New docs sentence, on the `FILE_MISSING` line of `docs/commands.md` (line 140), after its messages:
`Git no longer holds a file once a history rewrite has dropped it from every commit and its backup refs and reflog entries are cleared, as "Removing data" in privacy.md describes.`

**Why "if git still holds it".** It is true in each case:
- a hand deletion with HEAD intact (CAP-141 A1): git holds the file, and the restore works;
- a hand deletion the owner then committed: older commits hold it;
- a rewrite that left backup refs or reflog entries: git still holds it;
- a full removal as `docs/privacy.md` describes, or a file never committed under `git.autocommit: false`: git does not hold it, so the hint names the other source.

The hint gives no procedure, so owner ruling O-068-1 (a) holds.

**Checks done here.** These are node string checks in the Architect's scratch, not a test run:
- Every new text matches `^[\x20-\x7e]+$`.
- No new text contains the text it replaces, so a CAP-107 B5-form guard can find the old text.
- `MISSING_HINT` has 0 occurrences of `capdesk ledger adopt`, and the step 2a hint has 1, as before. So the CAP-097 pin of four such hints holds.
- The only path text is `<path>`, which the old step 2a hint already held (NFR-14).

## Rejected
- **(b) A hint chosen by whether git holds the path.**
  - A HEAD test (`ls-tree`, an allowed read) answers the wrong question. It says "no" for a committed hand deletion and for a rewrite that left backup refs or reflog entries, and git can restore both.
  - A history or reflog test needs git commands outside ADR-0004 item 5. gf-arch52 already rejected a history walk.
  - Scan hints are chosen by path only (gf-arch58, gf-arch67 H1/G2 alternatives). A git-dependent hint would make doctor's text depend on whether git can be read.
  - The step 2a warning is one fixed warning per refusal (gf-arch52), so (b) cannot fix it without carrying per-finding state into it.
- **(c) A docs sentence only.** Rejected under the gf-arch67 G2 precedent: "the gf-arch58 rule is about the hint itself, and doctor's own output is where the owner reads it". (a) keeps a docs sentence as well.
- **Name `docs/privacy.md` in the hint.** Rejected. A hint carries no path text (NFR-14), and the docs ship apart from the book.
- **Say "restore it from git or another clone".** Not chosen. It does not name the limit, so the owner cannot tell why git failed. Criterion 3's target needs the limit.

## ADR-0011 amendment text (DRAFT; apply only after the owner approves)
This is not a pointer: it replaces accepted hint text at lines 359 and 379. Under delegation 4e367a7d, owner-approved text stays with the owner. So the ADR is not edited in this task.

Status block, after the last entry (cap-086-arch2):
> Amended <date> (Architect/Design, subtask cap141-arch). Rules CAP-141, the CAP-068 follow-up (QE note 20261213T181705Z-qe-e2e-observation-037456fa; BA/PM note 20261213T200251Z-ba-pm-decision-58533507, context `cap-068`), owner-approved <date> (note <id>). "Remedy hints" gains one bullet, and the `FILE_MISSING` bullet and the step 2a warning bullet each gain a line. Alternatives, Consequences and Rollback gain lines too. All are marked "(cap141-arch)".
> - **The limit.** After a history rewrite drops a stored file from every commit (`docs/privacy.md`, "Removing data"), git can no longer restore it. The two hints that send the owner to git now say so. They change value to name that limit and the other source: a copy kept outside the book.
> - It is a hint change within the rules (ADR-0007: messages may improve). The texts are fixed ASCII, with no path text and no file byte (NFR-14). The code, message, kind, exit, order and envelope do not change. The count of four hints that name `capdesk ledger adopt` holds.

Under "Remedy hints", after the `FILE_MISSING` bullet (line 359), add:
>   - (cap141-arch) The `FILE_MISSING` hint changes value to `restore it from git if git still holds it, else from a copy kept outside the book; ledger adopt cannot record a deletion`. It is true for a hand deletion with history intact, for a committed deletion, after a history rewrite, and for a file never committed under `git.autocommit: false`. The docs `FILE_MISSING` line gains the sentence: `Git no longer holds a file once a history rewrite has dropped it from every commit and its backup refs and reflog entries are cleared, as "Removing data" in privacy.md describes.`

After the step 2a warning bullet (line 379), add:
>   (cap141-arch) The hint changes value to `run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file (from git if git still holds it, else from a copy kept outside the book), or move a new file out of the book; then run the command again`. The message, kind and shape are unchanged.

Alternatives (append):
> - (cap141-arch) **A hint chosen by whether git holds the path.** Rejected. HEAD presence is the wrong test: a committed deletion, or a rewrite that left backup refs, is still restorable. A history test needs reads outside ADR-0004 item 5, and scan hints are chosen by path. The step 2a warning is one fixed text.
> - (cap141-arch) **A docs sentence only.** Rejected, as for gf-arch67 G2. The docs sentence is kept in addition.

Consequences (append):
> - (cap141-arch) CAP-141 carries the change: `src/core/book/scan.ts` (`MISSING_HINT`), `src/core/book/writer.ts` (the `OUT_OF_BAND_PENDING` hint), `docs/commands.md` (the `FILE_MISSING` line and the step 2a paragraph), and the pinned test lines and the CAP-129 golden file listed in CAP-141's Test notes. Each changed pin needs the owner's sign-off by name. A B5-form guard keeps the old texts out of `src`, `test` and `docs`. `docs/privacy.md` quotes neither hint and is not edited. This ADR edits no ticket.

Rollback (append):
> (cap141-arch) Both hints are fixed strings with no stored format. To undo them, restore the old values in scan.ts, writer.ts, the docs and the moved test lines, with the owner's sign-off by name again. The removal gap of QE 037456fa then reopens.

## O-141-1: recommendation (the owner decides; default 2 hints)
**Recommend 4 hints:** the 2 above, plus the 2 below. The CAP-068 `REMOVAL` table reaches both on the same deletion:
- **The `NOT_ADOPTABLE` deletion row** (`src/core/book/adopt.ts:31`; ADR-0011 line 206; `docs/commands.md:175`). `docs/privacy.md` shows it as the `ledger adopt` result.
  - New: `restore the file from git if git still holds it, else from a copy kept outside the book, then run the command again`
  - Old: `restore the file from git, then run the command again`
- **versions.ts `HINT_MISSING`** (`src/core/book/versions.ts:57-58`; ADR-0026 table line 135, gf-arch22). It is the `FILE_MISSING` error of `positions diff` in the `REMOVAL` table (`field: parent` in case a, `positions` in case b), and of the head, `state.yaml`, `instruments.yaml` and `unknowns.yaml` reads. `docs/` does not quote it.
  - New: `restore it from git if git still holds it, else from a copy kept outside the book; capdesk doctor names the path`
  - Old: `restore it from git; capdesk doctor names the path`

Both checked the same way: ASCII, the old text not contained, and no `capdesk ledger adopt`.

Draft lines if the owner accepts:
- ADR-0011: the deletion row of the gf-arch52 table gains "(cap141-arch) hint changed", with the new text in the "Remedy hints" table of rows.
- ADR-0026: a status entry "Amended <date> (Architect/Design, subtask cap141-arch) ...", and in the line 135 cell: "(cap141-arch) Hint: restore it from git if git still holds it, else from a copy kept outside the book; `capdesk doctor` names the path."

Pins that move: `test/core/book/adopt.test.ts:93`, `test/cli/ledger-adopt.test.ts:61`, `test/cli/cap097-hints.test.ts:71`, `test/core/instruments/master.test.ts:89`, `test/core/book/unknowns.test.ts:268` and `test/core/book/cap082-unlisted.test.ts:336`. That is 6 more E-lines. No golden file holds either text.

**Stay out:**
- `CHAIN_HINT`, `MODIFIED_ADOPT_HINT`, `MODIFIED_HINT` and `MODIFIED_STRATEGY_HINT`;
- the other `NOT_ADOPTABLE` rows;
- `INSTALL_DRIFT` (doctor.ts:32) and versions.ts `HINT_MODIFIED`.

Removing data never produces their findings. When capdesk committed the recorded bytes, git HEAD holds them.

**`git.autocommit: false`:**
- The 4 `FILE_MISSING` hints are true there under the new wording.
- The `FILE_MODIFIED` and row hints that say "restore it from git" can fall short when a recorded version was never committed. doctor then also lists the non-blocking `UNCOMMITTED` at that path.
- This is reasoned, not measured: `UNKNOWN - verify`, LOW. Recommend recording it as a known gap, with its own ticket only if the owner asks.

## NFR, migration, test strategy
- **NFR-14 holds.** There is no new git read, so ADR-0004's read limits and CAP-112 timeouts are untouched. There is no new NFR.
- **Migration.** None. There is no stored format, and no ledger or book bytes change.
- **Tests.** CAP-141 criteria 1 to 8 (in the ticket). They cover:
  - the removal book, run (ii), with the hint captured, which closes QE 037456fa's `UNKNOWN - verify`;
  - the common case restored from HEAD, with doctor exit 0 and the next write exit 0;
  - the B5 guard, with the old text built from halves;
  - the CAP-097 criterion 9 docs guard and the four-adopt-hints count, unchanged;
  - `privacy.md` unedited, with its tests passing.

## Ticket and readiness
- CAP-141 now holds the Design section, criteria 1 to 8 (criterion 7 only under O-141-1), test notes with line refs at 7ab4d39a, and the O-141-1 recommendation.
- DoR: still FAIL, and the ticket stays in Backlog. It is missing:
  1. the owner's approval of the drafted ADR-0011 text, and of the ADR-0026 text if O-141-1 widens;
  2. the O-141-1 answer;
  3. the size and priority, from the Tech Lead.
- The Architect's guess at the size, not a score: S either way.

## For the owner
1. Approve or change the 2 hint texts and the docs sentence: option (a), the ADR-0011 amendment above.
2. O-141-1: 4 hints (recommended; this also needs the ADR-0026 line 135 amendment) or the default 2.
3. Accept `git.autocommit: false` for the `FILE_MODIFIED` and row hints as a known LOW gap, or ask for a ticket.

Later, at the plan, the owner signs the moved pins by name (E-lines in CAP-141 Test notes), including the CAP-129 golden file.
