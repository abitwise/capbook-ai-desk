---
id: 20261127T220556Z-architect-design-decision-4c24459d
kind: decision
by: architect-design
at: 2026-11-27T22:05:56.844Z
verified_by: 
confidence: high
refs:
  - ADR-0017
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
  - ADR-0006
  - ADR-0010
  - NFR-01
  - NFR-10
  - CAP-022
  - EPIC-001
  - FEAT-002
  - FEAT-004
  - FEAT-006
supersedes: 
seal: sha256:c24a36835b3014d4a60d1fbdc50296b1e2edf1fac610cc8d8f81aa9050f2d87a
---

ADR-0017 Valuation at the as-of: accepted. Records owner decisions 11, 13 and 14, which answer System Analyst SA-Q7, SA-Q16 and SA-Q17. File: memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md. This is the M0 compute/valuation ADR. It amends ADR-0006 and ADR-0010.

- Last known price: the ADR-0006 selection is unchanged (latest close or FX on or before the as-of). Every selected date is shown with its age in days, computed from the ISO dates by a civil-day count and never from the clock. Stale prices are still used.
- Unvalued rows: PRICE_NEVER means no close on or before the as-of. FX_NEVER means a close exists but there is no rate to base. Cash in a currency with no rate is FX_NEVER. Portfolio value V = valued holdings + valued cash. Weights, drift, cap at market, cash buckets and concentration use V, and unvalued rows are excluded from numerator and denominator: never at cost, never at zero.
- Coverage = a count of rows, "valued N of M holdings (x.xx%)". The `coverage` block gets a "Valuation coverage" section listing each unvalued row with its quantity and cost basis in its own currency. Below 100%, each weight-based block carries the fixed in-block line "Excludes N unvalued holdings (see coverage)." A count rather than a value share is the Architect's choice, and BA/PM may change it.
- Missing prices are derived gaps, NOT stored in unknowns.yaml: compute and render are pure reads, and the gap clears when a price arrives. If BA/PM puts them in the M0 inbox, they come in as a derived source under prices=.
- The `stale` block gains a status column: ok, stale or missing. A close or FX row is stale when its age is strictly greater than monitoring.stale_price_days; an account row is stale when its age is greater than monitoring.stale_positions_days. Thresholds come from the policy= version, so verify recomputes them. Reading of decisions 11 and 14 together (UNKNOWN - verify with owner): "flagged stale" applies past the threshold, and the date and age are always shown.
- Policy schema 1: cash.excess_must_be_labelled becomes optional, default false. If set true explicitly in M0, excess is shown as a breach and the warning EXCESS_LABELS_UNAVAILABLE is returned. A new optional monitoring block holds stale_price_days (default 7) and stale_positions_days (default 45), integers >= 0, as the design 9.1 subset. Defaults are materialised by policy set, so a stored version never relies on a default. The M0 preset writes all three explicitly. Turning labels on in M1 for an existing book is a journal policy change.
