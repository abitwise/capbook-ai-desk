---
id: 20261127T223541Z-ba-pm-decision-6fe6fcc4
kind: decision
by: ba-pm
at: 2026-11-27T22:35:41.056Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - ADR-0002
  - ADR-0010
  - ADR-0017
  - ADR-0018
  - ADR-0019
  - FEAT-003
  - FEAT-004
  - FEAT-006
  - FEAT-007
  - CAP-014
  - CAP-020
  - CAP-022
  - CAP-030
  - CAP-046
  - CAP-049
  - req:FR-03
  - req:FR-04
  - req:FR-06
  - NFR-01
  - NFR-02
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:ebdf1c3075c48aa4c53503f8359b984147702a2d7b8aeca7651ee24e8f1d484a
---

gf-plan3 alignment of tickets with ADR-0017, ADR-0018 and ADR-0019 (BA/PM). These tickets contradicted the ADRs or lacked their contract.

CAP-022 compute (Backlog, M, P1):
- Excess cash defaults to false, so excess is shown with no breach. An explicit true gives a breach plus EXCESS_LABELS_UNAVAILABLE.
- PRICE_NEVER and FX_NEVER rows. V covers valued rows only.
- Valuation coverage is a count: "valued N of M holdings (x.xx%)".
- Ages are counted in civil days. A row is stale when its age is strictly greater than the threshold.
- 7 criteria, including the 7-day and 8-day boundary and "valued 3 of 4 holdings (75.00%)".
- Content meets the Definition of Ready. Criteria 1 and 2 need CAP-014, which waits on CAP-013.

CAP-046 stale, changes, inbox (Backlog, S, P1):
- The `stale` status column: ok, stale or missing. Boundary criteria: closes at 7 and 8 days, accounts at 45 and 46 days.
- The inbox gains the unvalued-holdings source (decision in the product-decisions note). Refs: policy, positions, prices, unknowns. 6 criteria.

CAP-030 render (Backlog, M):
- The fixed line "Excludes N unvalued holdings (see coverage)." in the 5 weight-based kinds.
- A "Valuation coverage" section in `coverage`.
- Criteria 4 and 5.

CAP-020 positions add (Backlog, raised from M to L, P1):
- Flags, the batch schema 1 with buy, sell, deposit and withdrawal, the exact decimal.ts arithmetic, the 8 refusal codes and the version shape, all from ADR-0018.
- Inherits the CAP-050 and CAP-051 proposal and verdict steps.
- 7 criteria with figures, for example cash_change "-507.15".
- Still BLOCKED on the owner's partial-sell cost basis (criterion 3).
- Deposit and withdrawal are kept in scope because schema 1 holds them. Splitting them out would need a new refusal code.

BA/PM keeps the three Architect defaults (ADR-0018, ADR-0017):
- CASH_NEGATIVE stays a warning. The owner states the trade, and brokers allow overdrafts.
- A trade batch does not advance accounts[].as_of. A delta does not re-confirm a whole account.
- Coverage is a count of rows. A never-priced holding has no value, so a value share cannot include it honestly.

Out of CAP-020 scope, recorded there:
- opening balances stated in chat (ACCOUNT_UNKNOWN);
- cross-currency settlement;
- `positions close` for a removal that is not a sale.

CAP-049 eval cases (Backlog, raised from S to M):
- Location, case schema 1, the two check kinds and the runner, all from ADR-0019.
- The three proposed cases are ticketed: status-figures-example, status-figures-gaps and status-figures-after-update.
- 6 criteria, including 6 result files (3 cases x 2 harnesses), each with an attempt count of at most 3.
- The format blocker is cleared. It is still blocked through CAP-014 and CAP-013. Owner: qe-e2e.

CAP-014 example fixture (Backlog):
- Criterion 4: every held instrument and every non-base currency is priced on or before the as-of, with 0 missing.
- The inputs are laid out for .capdesk/scratch/inputs/.
- Still blocked by CAP-013.

The stale-boundary criteria (CAP-022 criterion 3, CAP-046 criterion 3) follow the accepted ADR-0017 reading. The owner has not confirmed that reading. If the owner reads it otherwise, only those two criteria change.
