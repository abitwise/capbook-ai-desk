---
id: 20261206T075940Z-architect-design-observation-98caeda4
kind: observation
by: architect-design
at: 2026-12-06T07:59:40.702Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - ADR-0007
  - ADR-0014
  - ADR-0026
  - NFR-01
  - 20261206T075926Z-architect-design-decision-1688c5bb
  - 20261206T075149Z-system-analyst-observation-42969241
supersedes: 
seal: sha256:4e812cb23e2c7682e3715188cfd764dd984f25248f462f14e30ee4e50ecb1143
---

Architect/Design, task cap-017-arch, 2026-12-06. Hand-off for BA/PM, and the owner item, after decision 20261206T075926Z-architect-design-decision-1688c5bb.

## Needs-human
- Needs-human (owner, non-blocking): residual A4. A mistyped future `--as-of` on an applied import locks that account against every later true date (`AS_OF_BEFORE_HEAD`). M0 has no way back. Architect position: no clock check in M0, because it would break NFR-01. The diff shows the new `as_of` before approval. Owner options: (1) accept for M0, or (2) ask BA/PM for a correction ticket (a later milestone, design not started). Recorded in ADR-0014 Consequences (cap-017-arch).

## For BA/PM: criteria to add from the rulings (this task edits no ticket)
- A1: the multi-identifier cases in ADR-0014 Consequences (cap-017-arch).
  - `IDENTIFIERS_DISAGREE` with `map_command: null` and its fixed hint. Cases: ISIN of I + symbol of J; instrument cell I + ISIN of J; ISIN not in the master + symbol whose one candidate has another ISIN.
  - An instrument cell not in the master, beside an ISIN in the master: `NOT_IN_MASTER`, `map_command: null`, the gf-arch86 hint.
  - Rows that map: an unknown ISIN + a symbol with no master ISIN; ISIN of I + a symbol that matches nothing; ISIN of I + a symbol with 2 candidates including I.
  - Criterion 8: its row must carry no ISIN that resolves.
  - `docs/commands.md` lists four `reason` values.
- A2: criteria 6 and 15 stand. Optional: a criterion that the `CASH_NEGATIVE` message's account comes from `--account`.
- A3 / G2: the `NO_CHANGE` dry run without `--run` gives `data.id: null`, `data.diff: null`, and `head`, `positions` and `cash` present.

## On the B items (recommendations, not rulings; BA/PM decides the wording)
- B2 (empty import): no Architect rule blocks accepting it. The version schema at main 43bc461 allows an `accounts[]` entry with zero rows (version.ts, no per-account row minimum). Accepting it matches ADR-0014 "rows replaced whole". If the owner wants a refusal, it needs an ADR-0026 code amendment by the Architect first.
- B3 (`--expect-head` on a dry run): ADR-0007 gf-arch8 `FLAG_NOT_APPLICABLE field: expect-head` fits the existing usage rule. The alternative of "accepted and ignored" lets a stale id pass silently.
- B4 (malformed `--expect-head`): ADR-0007 already names `FLAG_VALUE_INVALID` for a malformed flag value. Form: `none` or `sha256:` + 64 lowercase hex, checked in `checkFlags` before the book opens. `HEAD_MOVED` stays for a well-formed id that is not the head.
- B5: `CASH_NEGATIVE` on a refused import: none, as ADR-0018 decision 4. Warning order on success is the Tech Lead's to pin.
- B6, B7: Tech Lead or BA/PM, as the SA note says. There is no Architect rule.

## Not changed
No board column moved and no ticket criterion edited (dispatch instruction). The ticket stays In Design until BA/PM folds the rulings and B1-B7. Then In Design -> Ready for Dev.
