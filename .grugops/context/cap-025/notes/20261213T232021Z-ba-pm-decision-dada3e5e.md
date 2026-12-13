---
id: 20261213T232021Z-ba-pm-decision-dada3e5e
kind: decision
by: ba-pm
at: 2026-12-13T23:20:21.097Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-024
  - CAP-026
  - CAP-033
  - CAP-050
  - EPIC-001
  - FEAT-005
  - ADR-0030
  - ADR-0013
  - ADR-0021
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - FR-05
  - backlog-ba-025-026
  - fc850568
  - 7f421c75
  - 5a0a3623
supersedes: 
seal: sha256:2abac6fad5c9ac1f3aabdef55f70249b6c491f58f575dccab771b8792db6cef0
---

CAP-025: re-checked against main after CAP-024 landed (633230d0). Stays in Backlog. It no longer meets the Definition of Ready (open design blockers; acceptance shapes not yet measurable), and "held only by Ready WIP" is stale. Size S -> M (UNKNOWN - verify; may reach L on D-25-2 or D-25-5), P1. Routing 5a0a3623.

What CAP-024 already built: finishRun always sets finished and finished_at (full tier, no status check, no outcome). The schema has the 4 status values but no outcome_reasons and no abandon reason. run status verified_artifact uses the d6 path half only.

What CAP-025 still adds:
- RUN_OPEN (group 2; startRun leaves it empty "until CAP-025")
- run abandon (new command, full tier, ledger run = id)
- the finish outcome in finishRun (both halves of ADR-0021 d6)
- the two manifest fields
- outcome_reasons in run status (ADR-0013 "quotes the reasons from run status")
- S24-2 (fc850568, R-024-2): run finish refuses a non-open run with RUN_NOT_OPEN; takes in QE gap 7f421c75 (re-finish exits 0)

S24-1 moves to CAP-026, which merges first.

Criteria 10 to 16 added: S24-2 on finished, failed and abandoned runs; RUN_NOT_FOUND and the reader fault on abandon; the full-tier VERSION_TOO_LARGE on abandon; the finish that does not fit, with abandon as the way out (cap-024-ba3, ADR-0030 d7(a)); run status outcome_reasons; the runs/ listing fault order (d3, d4); the abandon fields and ledger. Criterion 2 needs no CAP-027 builder (RUN_NOT_OPEN is group 2, PACK_UNDEFINED is group 5 in CAP-026).

Dependencies: CAP-009, CAP-055 and CAP-024 are merged. CAP-026 moved to Ready today. CAP-033 (waits on CAP-031) and CAP-050 (waits on CAP-033 and CAP-026) are in Backlog. Fixtures could come from CAP-024's addToRun plus a ledgered reports/ helper. Whether CAP-025 may build before CAP-033 and CAP-050 depends on D-25-5 and the gf-arch85 order, so it is not decided here.

Architect questions (full text in the ticket's Readiness section):
- D-25-1: outcome_reasons and reason. Presence rule, entry shape, and whether manifests CAP-024 wrote stay readable under the strict d6 schema.
- D-25-2: how RUN_OPEN finds the open run. All manifests or the latest run id only; what a damaged closed manifest does (risk of lock-out); non-RUN_ID entries; cost bound under NFR-15.
- D-25-3: run abandon on a non-open run. BA reads ADR-0013 as RUN_NOT_OPEN; not cut until the Architect confirms.
- D-25-4: --reason. A length rule (d7(b)) and a step 1 well-formedness refusal.
- D-25-5: the stored-artifact read for the d6 hash half. Bound, faults, group, a reader shared with CAP-033, and the build order.
- D-25-6: run status verified_artifact uses the path half only. Once run finish uses both halves, a finished setup run can show verified_artifact false.
