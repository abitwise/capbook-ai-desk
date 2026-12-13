---
id: 20261213T104140Z-architect-design-decision-e56dfb40
kind: decision
by: architect-design
at: 2026-12-13T10:41:40.699Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - ADR-0011
  - ADR-0015
  - ADR-0007
  - CAP-045
  - CAP-021
  - FEAT-001
  - NFR-14
  - 20261213T125000Z-orchestrator-decision-9d580348
  - 20261213T102916Z-ba-pm-decision-920cbac1
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
supersedes: 
seal: sha256:42ec126dd704a818797fbf501190e2f26deb5ce0d80d4415ca6cc6d0ba1b58f5
---

# Architect: CAP-086 open input H closed - ADR-0011 amended (cap-086-arch); the M0 PRICE_CONFLICT adopt hint drops the `prices set --correct` clause

## Decision
ADR-0011 amendment "cap-086-arch" (2026-12-13), memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md. No new ADR, no new code, no new NFR. ADR-0030 and ADR-0006 not touched.
- The `ledger adopt` `PRICE_CONFLICT` hint is now `restore the file from git; add new prices with capdesk prices set`. The message stays `an existing price in this file was changed or removed`. This is the text CAP-086 criterion 1 and FEAT-001 (adopt table, prices row, line 103) already hold, so the ADR, the ticket and the feature now agree word for word.
- Edited lines, both marked "(cap-086-arch)" with the old text struck through: the table's `prices/<YYYY-MM-DD>.yaml` row and the gf-arch53 "Text" bullet. A status block and lines in Alternatives, Consequences and Rollback were added.

## Why
CAP-045 (`prices set --correct`, ADR-0015) is off the M0 exit list and still in Backlog (board line 131). In M0 the clause would name a flag that does not exist, which breaks the gf-arch58 rule that a fixed hint names a remedy that works. Following BA/PM and the Orchestrator (note 405efcac), M0 scope is not widened for one hint clause.

The new hint is true wherever it appears. PRICE_CONFLICT comes only from stage 7, after stage 6 has found HEAD's blob with the ledgered hash, so restoring from git brings back the recorded bytes.

## Where the clause comes back: CAP-045
The ticket that ships `--correct` restores the clause as a hint change under ADR-0007. It goes back in the ADR-0011 table row, the gf-arch53 Text bullet, the code, docs/commands.md and the adopt tests. Two more things change with it:
- The same ticket revisits the `prices set` PRICE_CONFLICT hint (CAP-021, docs/commands.md line 259: `prices set adds prices; a recorded price is not changed in this version`). That hint stops being true once `--correct` exists.
- Two `prices set` tests pin that the hint has no `--correct`: test/cli/prices-set.test.ts line 278 and test/core/prices/set.test.ts line 205 (read at 4137c8a1). They then move as declared integrity edits.

Open item for BA/PM: CAP-045's ticket says none of this today. ADR-0011 edits no ticket.

## Rules unchanged
This is a hint change only (ADR-0007: messages may improve). The text is fixed ASCII with no path and no file byte (NFR-14). None of these change: code, exit, message, `file`, the absence of `line` and `field`, the stage order, and which inputs are accepted or refused. The table's classes and checks do not change, so two conditions still hold: the gf-arch52 B1 condition and the gf-arch53 A3 mappings condition ("the table is unchanged").

## Dependency check (git grep at 4137c8a1, working tree)
Nothing else relies on the old text:
- src/ and docs/ have no adopt PRICE_CONFLICT yet, because CAP-086 builds it. No source, docs or test line holds the dropped clause.
- No test line moves, so this amendment needs no owner sign-off.
- Other ADRs mention `--correct` only for the flag itself, not for this hint: ADR-0015, ADR-0026 line 524, and ADR-0007's amendment list. ADR-0006 line 230 names PRICE_CONFLICT without a hint.
- CAP-021's tickets and tests already keep `--correct` out of the `prices set` hint.
- The CAP-086 criteria that use the hint are 1, 2 and 13(a). They match the amended ADR. Criterion 12, named in the routing note, covers the doctor hints (T2 and G2) and not this hint. It matches ADR-0011 gf-arch58/gf-arch67 as written.

## Next
- Open input H is closed. CAP-086 stays in Ready for the Tech Lead plan. Architect owns no board move, because the ticket is not In Design.
- BA/PM may mark H resolved in the CAP-086 ticket. The "Still open" line under Open inputs is stale now.
- Tech Lead: CAP-086 has no design item left with the Architect. Check 3 of A2 (the bound as a parameter) and the message texts stay with the plan, as BA/PM recorded.
