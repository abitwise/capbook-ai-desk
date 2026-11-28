---
id: 20261127T221855Z-architect-design-decision-b1961cd0
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.665Z
verified_by: 
confidence: high
refs:
  - NFR-02
  - memory-bank/plans/nfr/NFR-02.md
  - memory-bank/plans/nfr-catalog.md
  - ADR-0005
  - ADR-0020
  - CAP-043
  - CAP-042
supersedes: 
seal: sha256:9b787efc8d5329e6f474e41b3638ddd8d948c7ad5a91f4ed0cbebf1eae094fc9
---

NFR-02 Portability across harnesses: "Verified by" amended. File: memory-bank/plans/nfr/NFR-02.md.
- The M0 acceptance run uses a fresh book built by init and adapter generate, then setup from the example inputs (owner decision 9, ADR-0005 rule 4). It no longer uses "a copy of the example book".
- The forced run's book is created with `capdesk init --dispatch role-load`, and its manifests record `dispatch_mode: role-load` and `dispatch_forced: true` (ADR-0020).
- The target is unchanged. The owner is unchanged (qe-e2e). The catalog line is unchanged; only its _Updated_ line was bumped.
