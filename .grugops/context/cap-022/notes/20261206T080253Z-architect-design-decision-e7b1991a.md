---
id: 20261206T080253Z-architect-design-decision-e7b1991a
kind: decision
by: architect-design
at: 2026-12-06T08:02:53.194Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - FR-04
  - ADR-0017
  - ADR-0002
  - 20261206T075314Z-system-analyst-observation-9c06eeba
  - 20261206T075354Z-orchestrator-decision-4cec216f
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - ADR-0011
  - ADR-0015
  - NFR-01
  - NFR-10
  - NFR-15
  - 20261206T075308Z-system-analyst-observation-cea16935
supersedes: 
seal: sha256:99a753f01d8c5b0edf39bf96b25dd2d5c34882daa29f28bb11c05d16de8b0e15
---

Architect/Design, subtask cap-022-arch, 2026-12-06. Rulings on SA-Q72 and SA-Q73 for CAP-022 (note 2 of 3). Normative text: ADR-0017 decisions 12, 13 and 14 (cap-022-arch). Pointer lines: ADR-0006, ADR-0007 and ADR-0011 (Status, cap-022-arch).

SA-Q72a, THE `compute` DATA (ADR-0017 d12). Not delegated.
- Rules for every key:
  - non-integers are decimal strings; keys holding formatWeight output end in _pct or _pp; counts and ages are integers; stored figures are stored strings;
  - no data-keyed objects (gf-arch16): every per-sleeve, per-instrument, per-account or per-currency figure is a list entry carrying its key;
  - every list is sorted with byCodeUnit on its key fields; sleeves are sorted by id, not kept in policy order;
  - every success has the same key set: weight-based keys are null under WEIGHTS_UNAVAILABLE, never absent;
  - later tickets add keys (CAP-023: concentration, in list form).
- Keys:
  - inputs {policy, positions, prices}: the head ids (sha256:<64hex>) and the selection id. Head ids are in. instruments= is not; CAP-030 builds it.
  - base_currency.
  - prices {closes, fx}: the d13 entries plus age (int) and stale (bool).
  - value (V).
  - coverage {valued, holdings, share_pct}. share_pct is null when M = 0.
  - unvalued {positions, cash}: each entry is the stored row plus reason. Sorted by (account, instrument) and (account, currency).
  - no_sleeve [instrument ids]: valued and with no policy sleeve. This covers SA-Q77's cases.
  - limits {drift_abs_pp, drift_rel_pct, position_max_at_market_pct}: null when the limit side is 1e9 or more.
  - weights {positions, sleeves, cash_no_sleeve}, or null under WEIGHTS_UNAVAILABLE:
    - positions: {instrument, value, weight_pct} if SA-Q69 says instrument; {account, instrument, value, weight_pct} if it says row;
    - sleeves: {sleeve, target_pct, value, weight_pct, drift_pp, drift_rel_pct}. drift_rel_pct is null for target 0 (SA-Q76);
    - cash_no_sleeve: {value, weight_pct} whenever the policy has no `cash` sleeve, also at 0.00; null otherwise. Its own field, so a sleeve named "Cash (no sleeve)" cannot meet it.
  - cash_buckets {cash, permanent, excess, shortfall}, or null.
  - breaches [{type, sleeve, account, instrument}]: type is drift_abs, drift_rel, cap_at_market or cash_excess; unused fields are null; sorted by type in that order, then by subject. [] when none.
- On exit 2, data holds no figure: {} or only what the failing read already returns (data.missing).
- Text mode: fixed-label lines in data order. Sleeve and account ids in the quoted form (gf-arch51). The Tech Lead names the lines and the fixed texts for a null limit and a null relative drift.

SA-Q72b, THE SELECTION AND prices= (ADR-0017 d13).
- id = "sha256:" + hex SHA-256 of canonicalJson({closes:[{instrument, date, close, currency, source}], fx:[{base, quote, date, rate, source}]}).
- closes: one entry per held instrument that has a selected close, sorted by instrument. A held instrument with no close has no entry.
- fx: one entry per needed currency that has a selected rate, sorted by base, with quote = base_currency.
  - Needed = the currencies of the selected closes and of the cash rows, minus the base.
  - A currency whose close ends FIGURE_OUT_OF_RANGE still needs its rate.
- Not in the selection: later-dated closes, closes for instruments not held, unneeded rates, inverse or other pairs, ages and stale flags, correction history.
- So an unneeded rate leaves the id unchanged.
- This is the ADR-0015 field set plus the date (gf-arch8).
- One pure builder, shared by compute, CAP-027, CAP-028, CAP-030, the manifest and CAP-031 verify.

SA-Q73, WHICH PRICES FILES (ADR-0017 d14). Ruled as the SA recommended.
- List prices/ once (the version-read listing; never follow a link).
- Read every <real-date>.yaml on or before the as-of, ascending, through the CAP-021 reader. Never read a later file.
- The first fault is the sole error. This includes a damaged file whose closes are all superseded: exit 2, fail closed.
- A date-named non-regular entry gets the reader's not-regular fault.
- Other names (2026-02-30.yaml, notes.txt, .YAML) are not read; the scan reports them.
- A missing or linked prices/ means no prices. An unlistable prices/ is one FILE_MODIFIED, file: prices, `the directory cannot be listed (<ERRNO>)`.
- Read order: state, policy version, positions version, instruments.yaml, the prices listing, the prices files by date.
- NFR-15: one parse at a time; keep only the latest close per held instrument and the latest rate per X->base pair.
- Wall time on years of dates: UNKNOWN - verify. The Tech Lead measures and records it, never asserted.
