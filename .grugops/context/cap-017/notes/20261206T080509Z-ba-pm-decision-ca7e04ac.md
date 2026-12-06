---
id: 20261206T080509Z-ba-pm-decision-ca7e04ac
kind: decision
by: ba-pm
at: 2026-12-06T08:05:09.061Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FEAT-003
  - EPIC-001
  - FR-02
  - NFR-01
  - NFR-10
  - ADR-0007
  - ADR-0014
  - ADR-0018
  - ADR-0026
  - 20261206T075149Z-system-analyst-observation-42969241
  - 20261206T075926Z-architect-design-decision-1688c5bb
  - 20261206T075940Z-architect-design-observation-98caeda4
supersedes: 
seal: sha256:261758d73eccf739b3f511b4954f23f836dcb40452249269c98bfdb54c6d99bd
---

BA/PM, task cap-017-ba, 2026-12-06. CAP-017 (`positions import`): the Architect rulings A1-A5 (note 20261206T075926Z-architect-design-decision-1688c5bb; ADR-0007, ADR-0014, ADR-0026 cap-017-arch) and SA items B1-B7 (note 20261206T075149Z-system-analyst-observation-42969241) folded into the ticket. Edits are marked "(cap-017-ba)" in memory-bank/plans/tickets/CAP-017.md. Criterion numbers 1-26 and 30 unchanged. Front matter (column, status, size, priority) not touched.

## Criteria
32 in all (1-26, 30-35; 27-29 stay pointers to CAP-122 and CAP-123).
- New 31 (B1, SA G1; A4 mitigation): `AS_OF_BEFORE_HEAD`, `field: as-of`, exit 2, book byte-identical, dry run and apply. Row faults with an early as-of give only the row faults. An equal date is accepted. A later as-of compares with the account's `as_of`, not the top-level one, and the dry-run diff shows the account's new `as_of`.
- New 32 (A1): a nine-case table, one-row file per case. It covers the ADR-0014 Consequences cases (cap-017-arch) plus a case-only difference in the `instrument` cell (SA E4). It pins `reason`, `map_command` (null or the `--map` kind) and the hint per case.
- New 33 (B3, B4, E3): on a dry run `--expect-head` is `FLAG_NOT_APPLICABLE`, `field: expect-head`, whatever the value. On the apply, a value that is neither `none` nor `sha256:` + 64 lowercase hex is `FLAG_VALUE_INVALID`. An empty value gives exactly one `FLAG_VALUE_INVALID`. All three come from argv, before the book is opened.
- New 34 (B2, SA E5): a header-only file is accepted under the recommended default. PENDING THE OWNER, see the observation note.
- New 35 (B6, SA E2): a dry run over an unreadable master or head, after an out-of-band edit. The reader's `FILE_*` error is the only error. `data` has no `errors_total`, `unmapped` or `retry_command`. The master is read for a cash-only file too. The apply is refused by the scan.
- Extended:
  - 1: the first row is an ISIN-only row, so its `--map` kind is `isin`.
  - 3: approval `items` equal `[{kind: positions, id}]`.
  - 5 (B5/G2, A3): the `NO_CHANGE` dry run gives `id: null` and `diff: null`, with `head`, `positions` and `cash` present.
  - 8: no resolving ISIN on the row, so the `--map` kind is `symbol`.
  - 11 (E3): `--account ""` gives exactly 1 error, `FLAG_VALUE_INVALID`.
  - 15 (B5/G4 and the test hint): no `CASH_NEGATIVE` on a refused import; `-0.0` and `-0.00` are not negative.
- Criteria 6 and 15 stand as written (A2). Scope now states the two message exceptions. Security/NFR confirms them at review.

## BA/PM decisions on the B items
- B1: criterion 31.
- B3: `FLAG_NOT_APPLICABLE`. Accepting and ignoring the flag lets a stale id pass silently. This follows the Architect's recommendation in note 98caeda4.
- B4: `FLAG_VALUE_INVALID`. ADR-0007 already names it for a malformed flag value. `HEAD_MOVED` stays for a well-formed id that is not the head.
- B5: `CASH_NEGATIVE` is never on a refusal (ADR-0018 decision 4 precedent). Warning order on a success is the Tech Lead plan's to pin.
- B6: the `FILE_*` error is the only error, with no row-check `data` keys. The master is read for every import that reaches the rows stage. Whether a CSV or header fault is reported before the master read is the Tech Lead's to order.
- B7: the Tech Lead plan names `field` for `ROW_UNMAPPED` and `ROW_DUPLICATE`, and the E8 order. The criteria then assert them (test notes).
- B2: not decided. It needs the owner.
- A5: accepted residual. It is recorded in scope, with no criterion.

## Scope added
- The multi-identifier rule, under the mapping order.
- The fourth `reason` and the wider `map_command: null` condition with per-case hints, in the refused-import contract.
- The `--expect-head` sub-bullets.
- The `AS_OF_BEFORE_HEAD`/`NO_CHANGE` placement.
- `CASH_NEGATIVE` on a refusal and the warning order.
- The `NO_CHANGE` dry-run keys.
- The empty import (pending the owner).
- Unreadable book files.
- The accepted residuals A4 and A5.
- The A2 message exceptions under L3.
No scope beyond the rulings and the SA items.

## Size, priority, DoR
- Size L, top of L, not XL. The new code is the agreement step in the resolution, the two extra reason and hint values, and two `checkFlags` checks, all in files the plan already touches. The other new criteria are tests over existing `buildScoped` and reader behaviour.
- If the Tech Lead's re-score passes the senior band, the cut seam is criteria 33 and 35. Criterion 32 cannot move out (FR-02).
- Priority P1.
- DoR: PASS, at main 43bc461. All ten checks hold. The two owner items (B2, A4) do not block development. B2 must be answered before the cut, because criterion 34 is written on the default.
- The In Design -> Ready for Dev move is the Orchestrator's.

## Follow-up for another ticket (not edited)
CAP-020 (`positions add`, Backlog) has the same `--expect-head` flag. It should take the same B3 and B4 rules at its next refinement, so the two commands agree. The Tech Lead can share one form check.

## Resolved in passing
Criterion 24's `UNKNOWN - verify` on account ids with U+202E is answered: FEAT-003 (ADR-0006 gf-arch25 R4) says an account id is any non-empty string, so the case applies.
