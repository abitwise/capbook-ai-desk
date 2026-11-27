---
id: 20261127T221603Z-system-analyst-observation-ed072109
kind: observation
by: system-analyst
at: 2026-11-27T22:16:03.433Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-004
  - FEAT-006
  - FEAT-007
  - req:FR-04
  - req:FR-06
  - req:FR-25
  - ADR-0010
  - ADR-0011
  - ADR-0013
  - ADR-0015
  - ADR-0017
  - ADR-0019
  - NFR-01
  - NFR-03
  - NFR-11
  - memory-bank/plans/features/FEAT-004.md
  - memory-bank/plans/features/FEAT-006.md
  - memory-bank/plans/features/FEAT-007.md
supersedes: 
seal: sha256:871023836bf9431f05ae30ff1c462d5534f5ae4708122606eab3b15d7e0d3183
---

M0 behavior map refresh, part 3 of 3: prices, valuation, blocks, verify and the status flow (FEAT-004, FEAT-006, FEAT-007). System Analyst, subtask gf-analysis2. This replaces the matching parts of gf-analysis note 20261127T214007Z-system-analyst-observation-4f1606a4. Full tables: the `## Behavior` sections of FEAT-004.md, FEAT-006.md and FEAT-007.md.

PRICES AND VALUATION (owner decisions 11, 13, 14; ADR-0015, ADR-0017)
- `prices set` is not gated and works with no run open. PRICE_CONFLICT on a differing re-set. A currency that differs from the master is refused (BA/PM rule; code not named). `--correct --reason` is the only correction route (CAP-045 in EPIC-001): it keeps the history, NOTHING_TO_CORRECT, NO_CHANGE.
- The last known price is used and shown with its date and age (civil-day count). Unvalued rows: PRICE_NEVER and FX_NEVER (cash included). V covers valued rows only; unvalued rows are excluded from numerator and denominator, never valued at cost or zero. Coverage = a count of rows. Weight-based blocks carry "Excludes N unvalued holdings (see coverage)." when coverage is below 100%. Missing prices are derived gaps and never go into unknowns.yaml (gf-arch4 is confirming this as the answer to BA/PM's "who writes a missing-price unknown").
- excess_must_be_labelled defaults to false: excess is shown with no breach. Set true explicitly, it gives EXCESS_LABELS_UNAVAILABLE plus breaches. An unsleeved instrument counts in V and is reported as a gap. A target-0 sleeve gets the absolute band only. Compute with no version gives exit 2 (BA/PM rules).

BLOCKS AND VERIFY (ADR-0010, ADR-0013, ADR-0019)
- Ten M0 kinds, including changes, stale and inbox. Stored refs (policy, positions, base) vs derived refs (prices, instruments, unknowns). A moved derived ref gives BLOCK_STALE: refused at submit, a warning on a later verify.
- changes: the default base is the positions id of the latest finished status run; with no such run the body reads "No earlier status pack; nothing to compare.". stale: ok/stale/missing against the policy thresholds (strictly greater than). inbox: one count, open unknowns only, no doctor ref.
- Verify order: front matter -> per-block checks -> ARTIFACT_BLOCK_MISSING (nine required status-pack blocks) and AS_OF_MISMATCH -> SUPERSEDES_INVALID and REVISION_LIMIT -> mentioned record ids (the detection rule is pending in gf-arch4).
- Gated submits: strategy, strategy-digest and profile. Not gated: status-pack and compliance-verdict.
- Prose figures are still outside verify. Owner decision 16 adds the M0 eval check figures_from_core (ADR-0019), run on stored artifacts by the maintainer.

STATUS FLOW (FEAT-007)
- Routing is decided (BA/PM): no policy head goes to setup; status before setup goes to setup; setup on a configured book is offered as status or update; a workflow M0 lacks gets "not available" with no run; an ambiguous request gets asked back.
- run start (RUN_OPEN -> abandon and report; OUT_OF_BAND_PENDING -> adopt or revert first) -> PA renders the nine blocks at the run's as-of -> submit status-pack -> Compliance verdict -> on FAIL, a revision with supersedes, max 3 per chain, then hand back -> run finish finished|failed -> closing message. The closing message quotes FAIL reasons, names valuation gaps, stale rows and open unknowns, and reports any abandoned run.
- A pack that fails Compliance stays in reports/ with its verdict (BA/PM; ADR-0013). Because of ADR-0011 a stored pack can never coexist with a blocking doctor finding.
- New gap: no M0 workflow step enters manual prices (SA-Q30). With no prices the pack shows 0% valuation coverage and still verifies, so the M0 exit could pass with an empty valuation.
