---
id: 20261127T221855Z-architect-design-decision-2d24fc06
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.516Z
verified_by: 
confidence: high
refs:
  - ADR-0012
  - memory-bank/50-decisions/ADR-0012-owner-approval-records.md
  - ADR-0021
  - ADR-0020
  - CAP-012
  - CAP-020
  - CAP-037
  - CAP-038
  - NFR-10
supersedes: 
seal: sha256:41d1b75abcc38e5e5d7653c1953007bad065bd6035fd35475f6bf88f8606ee17
---

ADR-0012 amended (Status paragraph only). File: memory-bank/50-decisions/ADR-0012-owner-approval-records.md. Records owner decision 10 through ADR-0021.
- A gated write with `--run` also needs a PASS verdict in that run on each approved item, matched by kind and content hash (VERDICT_REQUIRED).
- A gated write without `--run` while a run is open is refused (RUN_FLAG_REQUIRED).
- With no run open, the owner's own terminal write needs no verdict, as before.
- `--approval` on a dry run stays APPROVAL_NOT_APPLICABLE, also when the dry run records a proposal.
- `approval_mode` now sits inside config schema 1 (ADR-0020).
Nothing about where approvals are stored changes, and the ledger-replay assertion is unaffected.
Affected tickets: CAP-012, CAP-037, CAP-038, CAP-020.
