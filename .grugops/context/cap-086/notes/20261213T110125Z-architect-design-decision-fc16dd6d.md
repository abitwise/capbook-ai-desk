---
id: 20261213T110125Z-architect-design-decision-fc16dd6d
kind: decision
by: architect-design
at: 2026-12-13T11:01:25.179Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - ADR-0011
  - ADR-0017
  - ADR-0009
  - CAP-128
  - CAP-089
  - CAP-021
  - NFR-14
  - 20261213T141500Z-orchestrator-decision-f30c42af
  - 20261213T105352Z-tech-lead-decision-b5fc4066
  - 20261213T105721Z-architect-design-decision-2abdd2f9
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
supersedes: 
seal: sha256:214680b6edba1ee313ec3285b7ed00b1538e94c1a50bdc57f66d65c7c7ce9414
---

# Architect: CAP-086 D-086-1 ruled option A (fail closed: stage 5 uses the recorded master only); P-2 confirmed; ADR-0011 amended (cap-086-arch2)

Read at local HEAD f2e753c8 (grugops/planning) and code at the same tree. Nothing run, no code changed.

## Decision
ADR-0011 amendment "cap-086-arch2", memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md. No new ADR, no new row, no new text, no new NFR. ADR-0006 and ADR-0026 not touched (cap-128-arch's files).

1. **D-086-1: option A.** In gf-arch53 stage 5, before the master read: if the scan found a pending finding at `instruments.yaml` (in an init-made book FILE_MODIFIED or FILE_MISSING; the first in scan order if more), that finding is the master fault, and the master is not read. It goes into `errors[]` as doctor gives it: `{code, message, file, hint}`, no `blocking`/raw fields. With no finding there, `readMaster` runs and its fault is the master fault. The "A master fault" rules are unchanged: listed once, sorted by `file` with byCodeUnit, no error for the class paths, and only the argv row when `instruments.yaml` is itself an argv path.
2. **Which paths need the master (clarification the plan needs).** A path needs it only when it reaches stage 5 with at least one close. An empty `closes` list skips stage 5 and goes to stage 6, because `prices set` never reads the master for a rate (src/core/prices/set.ts header, step 1: "A pair never reads it"). The lookup (finding or read) happens at most once per command, on the first path that needs it. The Tech Lead's "lazy lookup" in T2 matches this.
3. **P-2 confirmed.** A HEAD blob with the ledgered hash that fails stage 3 or 4 (run on the blob as on the disk file) counts as not available, and the path gets the fail-closed row. Never PRICE_CONFLICT, never accepted. The blob's own fault is not reported. Added as a case in the gf-arch52 "Not available" list.

## Why A
- The gf-arch53 principle: a prices file is adoptable when `prices set` could have written each entry. `prices set` cannot write while the master finding is pending (step 2a). Under B, adopt could record a close for an instrument or currency that only the unrecorded master holds. Once the master is restored, that close breaks the ADR-0017 gf-arch8 premise (a close's currency is its master currency), and compute never reads the master to notice.
- A refuses more and accepts nothing new. It reuses the doctor finding, whose fixed hint (`restore it from git; ledger adopt cannot record a change to this file`, or the deletion hint) is the true remedy. The owner has to restore the master before any other write anyway.
- Under A, adopt stage 5 never builds its id-to-currency lookup from a master with a repeated id. Only a hand edit can repeat an id, and a hand edit is the finding. So CAP-086 needs no no-pick rule under CAP-128 R1 (ruled, note 2abdd2f9) or R2 (if the owner prefers it, R-128-1), in either merge order.

## Rejected
- B (readMaster alone, gf-arch53 as written): accepts closes `prices set` could not have written.
- Checking against HEAD's master blob with the ledgered hash: a second git read and a second fail-closed case, for a book that cannot take any other write until the master is restored.
- A new NOT_ADOPTABLE row for a pending master change: adds text and a test, adds no information.
- Every stage-5 path needs the master even with no closes: not chosen. It would refuse an FX-only file for a fault the file does not have. Either choice is safe.
- P-2 as PRICE_CONFLICT (says an entry changed, which is not known), or accepted unchecked (additions only not checked).

## P-2 caveat (recorded in the ADR)
The fail-closed row's message (`... is not in git HEAD ...`) is not exact for P-2, and its hint (`undo the hand edit, then add new prices with capdesk prices set`) may not work there. Accepted because P-2 cannot arise from a capdesk write in this version. By static reading, every recorded prices file comes from `prices set` (W1 cap: bound and parse work, and checked values) or from adopt after the same stages 2 to 4. The only writer of `prices/` in src is src/core/prices/set.ts. The change that makes P-2 reachable (a narrower prices shape or a lower bound) rules that text in the same amendment.

## Accepted residual
The scan and the master read are not one atomic step. An out-of-band write to `instruments.yaml` between them is not caught by the finding rule. `prices set` has the same pattern (master read after step 2a). This ADR accepts that, as it does for every command.

## Owner items
None from this amendment. It refuses more, nothing is shipped, and no existing test line moves. The owner still signs CAP-086 E-1..E-10 by name before merge, unchanged. No one-way decision, so not BLOCKED.

## For BA/PM (ticket edits are BA/PM's; this ADR edits no ticket)
- Add criterion 11 (g) as the Tech Lead worded it (b5fc4066): hand-edited master adds `NEW` (valid YAML), untracked `prices/2026-11-28.yaml` with one close for `NEW`. It exits 2 with exactly 1 error, FILE_MODIFIED, `file: instruments.yaml`, with the scan's message and hint, no error naming the prices path, and the book byte-identical.
- Criterion 11 (f): say that each of its two prices files holds at least one close. The error there is now the scan's FILE_MODIFIED finding, not the read's "not valid YAML". The pin (code and `file`) holds.
- Scope "A master fault" bullet: add the finding-first rule and the empty-closes rule.

## For the Tech Lead / engineer
- T2 stage 5 under option A as planned. Use the finding from the `findings` the check already receives, filtered by `file === "instruments.yaml"`, built as a plain problem (no `stripFinding` import, as T2 notes).
- Add one case: with the 11 (g) master edit pending, an untracked valid FX-only file (`closes: []`, one rate) is accepted.
- P-2 test as planned (T2). Its fixture needs a ledger entry no capdesk command writes in this version, so build it with the test write helpers.
- CAP-089 inherits the finding rule through mapping stage 5 ("As for prices"). Whether an empty `entries` list skips stage 5 is CAP-089's plan to propose.

## Observation, no design change
Stage 5 checks every close on disk, the kept recorded ones included. `instruments set` replaces an entry whole (ADR-0009), so it may change an instrument's currency. `UNKNOWN - verify`: no guard against that was found in ADR-0009. After such a change, a date file that holds an older close for that instrument fails adopt with CURRENCY_MISMATCH on the kept close, so a hand addition to that date cannot be adopted. `prices set` still adds to that date, because it checks only the close it sets. This refuses more, and the class-fault hint ("restore it from git and add prices with capdesk prices set") names a remedy that works. QE may want a case for it, but it is not required.

## Board
CAP-086 stays in Ready for Dev. The Architect makes no board move, and board.md is not edited. Dispatch is the owner's call.
