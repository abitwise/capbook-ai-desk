---
id: 20261214T001407Z-architect-design-decision-483796b2
kind: decision
by: architect-design
at: 2026-12-14T00:14:07.013Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ADR-0033
  - ADR-0017
  - ADR-0007
  - ADR-0010
  - FEAT-006
  - NFR-01
  - arch-030-031
  - 6b83d9ae
  - c8b99993
supersedes: 
seal: sha256:77972b98113fafc1bf7a643e70f503a6e83362dbd809a25fb998c5651804813b
---

Architect/Design, task arch-030-031 (routing 6b83d9ae), 2026-12-14. CAP-030 A-030-1 and A-030-2. Read at local main e906931a (code) and ADR-0003, ADR-0007, ADR-0010, ADR-0017 d9/d12-15, ADR-0032. Written: memory-bank/50-decisions/ADR-0033-render-data-and-verify-modes.md (new; decisions 1 and 2), a pointer in ADR-0007 and ADR-0017 Status, and memory-bank/plans/tickets/CAP-030.md.

A-030-1 RULED (ADR-0033 d1, accepted, no owner item): `render --json` data = {kind, refs, body, block}.
- block: begin line, body, end line, each LF-ended; text-mode stdout is exactly these bytes (library parity).
- refs: one key per begin-line ref with its value; {instruments, policy, positions, prices} for the 6 valuation kinds, {unknowns} for unknowns. Fixed ref names, not data (ADR-0002 rule 3), like compute's inputs.
- body: the begin line's body hash. as-of is the envelope's as_of.
- Same key set on every exit 0, WEIGHTS_UNAVAILABLE included. Exit 2: no block; {} or only what the failing read returns (as compute d12).
- Rejected: {block} alone (JSON reader parses the marker); parameters alone (no text).

A-030-2 CONFIRMED with three additions (ADR-0033 d2, accepted, no owner item: no figure added, d9 default is BA/PM's):
(a) a block that shows a breach type also shows the limit it tests from compute's limits (drift: drift_abs_pp, drift_rel_pct; caps: position_max_at_market_pct; concentration: sector_max_pct, country_max_pct, non_base_currency_max_pct), `not checked` for null. Reason: explainability invariant.
(b) concentration under WEIGHTS_UNAVAILABLE also holds the fixed no-figure line (matches compute text, ADR-0017 d15), so all five weight-based bodies hold it; no limit or breach line then; gap counts and ids stay.
(c) warnings per kind, compute's order: OUT_OF_BAND_PENDING every kind; EXCESS_LABELS_UNAVAILABLE cash-buckets only; WEIGHTS_UNAVAILABLE the five weight-based kinds only.

Ticket: criterion 12 amended (first four -> each of the five), criteria 17 (data keys, block == text stdout), 18 (limit lines), 19 (warnings per kind) added. DoR still holds. Column unchanged (Ready 7/8). Size L, P1 unchanged. Nothing open for the Architect.
