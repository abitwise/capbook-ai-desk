---
id: 20261127T220557Z-architect-design-decision-1ed00cb3
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.083Z
verified_by: 
confidence: high
refs:
  - ADR-0010
  - memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md
  - ADR-0017
  - NFR-01
  - NFR-03
  - EPIC-001
  - FEAT-006
supersedes: 
seal: sha256:c40b455f23fa02e04fd28688537e85ffa676a35a7fb1b8c1a6c435f6f5ef2568
---

ADR-0010 amended in place (block inputs and status-pack blocks). File: memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md. Records owner decisions 11 and 14 through ADR-0017.

- `stale` block: the conditional "judgement column only if BA/PM adds thresholds" is replaced. Each row has a status: ok; stale, when the age is strictly greater than monitoring.stale_price_days for closes and FX, or monitoring.stale_positions_days for accounts; or missing, when never priced at the as-of. The policy= ref now also supplies the thresholds.
- Valuation kinds: weights cover valued holdings only. Below 100% valuation coverage, weights, drift, caps, cash-buckets and concentration each carry the fixed line "Excludes N unvalued holdings (see coverage).", and `coverage` gains a "Valuation coverage" section.
- No ref is added, so the begin-line length and marker v=1 are unchanged.
