---
id: 20261128T174534Z-ba-pm-observation-ffd12b69
kind: observation
by: ba-pm
at: 2026-11-28T17:45:34.821Z
verified_by: 
confidence: medium
refs:
  - CAP-017
  - CAP-020
  - CAP-038
  - CAP-011
  - CAP-010
  - CAP-015
  - CAP-019
  - CAP-012
  - CAP-055
  - CAP-056
  - ADR-0007
  - ADR-0002
  - ADR-0026
  - ADR-0006
  - NFR-14
  - NFR-10
  - memory-bank/plans/traceability/CAP-020.md
supersedes: 
seal: sha256:869e3458290232beb149eefc2d94c0e186bb502af41428f119ff679cbc61bd8d
---

BA/PM, gf-plan9: open items and owner-facing dependencies found while folding gf-arch15, gf-arch16 and gf-arch17. None of these is decided here.

A. The two gf-arch17 items the Architect wants the owner to hear. BA/PM does not decide them; this records which tickets depend on them.
- (a) `data.unmapped[]` is capped along with `errors[]`. CAP-017 criterion 19 depends on it: "data.unmapped[] holds exactly 200 entries, for lines 2 to 201". CAP-038 (the update skill) hands the owner `data.unmapped[]` after a refused import. It has no criterion with more than 200 unmapped rows, and its hand-back loop does not yet say what the Bookkeeper does when `data.errors_total` is greater than the length of `errors[]` (re-run after fixing the shown rows). That is a gap for a later CAP-038 refinement, not decided here.
- (b) The cap also applies to `positions add`. CAP-020 criterion 18 depends on it.
- If the owner overrides either point, those criteria change. No other ticket depends on them.

B. Still open with architect-design, and now a named dependency of CAP-011 and CAP-017: Security/NFR question 3, escaping CSV-sourced text in the YAML and markdown the core writes (ADR-0002 Consequences, gf-arch15). It must be ruled before the first ticket that writes CSV-sourced text into a book file. CAP-017 writes cell values into `positions/<NNNN>-<id16>.yaml` (ADR-0006). CAP-015, the version writer, may also be in its path: `UNKNOWN - verify`.

C. Open per gf-arch17 ("Open"): whether `policy validate` (CAP-010) or `instruments set` (CAP-011) can list more than 200 faults from a 1 MiB file. `UNKNOWN - verify`, owner architect-design. It is recorded in both tickets' test notes. No criterion yet.

D. CAP-019 (generic JSON import through the same mapper) is `positions import` too. Whether the 200 cap and the input-file reader apply to it is `UNKNOWN - verify`. The rule speaks of `positions import`'s row check, so they likely do, but CAP-019 was not in this brief and was not edited.

E. Not folded, outside the brief: POSIX shell quoting of `add_command`, `map_command` and `retry_command`. Security/NFR L5 (cap-016) and ADR-0007 Output (gf-arch15) say it is CAP-017's. CAP-017 has no criterion for it. The quoting form is `UNKNOWN - verify`, for the Architect or the Tech Lead plan. It is recorded in CAP-017's test notes.

F. Sizes changed: CAP-012 S to M (it creates the shared reader), CAP-017 M to L. CAP-055 is M against the Architect's S estimate. CAP-012 is in Ready for Dev, so the Orchestrator should see its size change before pulling it.

G. `node tools/grugops/state-check.js .` reports `memory-bank/plans/traceability/CAP-020.md` stale (trace-stale). This was seen before this pass's notes were written. `trace-render.js` was not run here, because the brief did not include it. CAP-055 and CAP-056 will need a render as well.
