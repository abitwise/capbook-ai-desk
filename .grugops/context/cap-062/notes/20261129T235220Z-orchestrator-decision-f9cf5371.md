---
id: 20261129T235220Z-orchestrator-decision-f9cf5371
kind: decision
by: orchestrator
at: 2026-11-29T23:52:20.612Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:137ea634b0d137690d24c14382265f0510cc56cdc11ab31ec52c863f9ed2a67b
---

CAP-062 accepted, 2026-11-29. Security PASS_WITH_RISKS (note 5e1168e7; no required fix). Accepted under UAT option A (owner delegation).
Compliance condition: CAP-015 Compliance C5 is already placed by gf-plan27: disclosure in CAP-068 (docs/privacy.md) and the source rule in CAP-017 criterion 26 (e4000aae). Security item 8 confirms the diff data holds no origin source or format. So no new Compliance check is needed for CAP-062.
Risks accepted under the owner's delegation (all LOW):
- R62-1: ARGUMENT_UNEXPECTED echoes argv. ADR-0007 allows it, with escaping. BA/PM fixes the ticket Scope wording; argv length cap and removal belong to a possible ADR-0007 amendment.
- R62-2: 401 vs 402 errors (count-problem dedupe). XS follow-up.
- R62-3: text-mode spoofing via a free-text account id. JSON is exact. The Architect decides on quoting free-text values across ADR-0007 text renderers.
- R62-4: NFR-15 headroom; the minimum heap is UNKNOWN - verify. Follow-up: measure it on an idle host. T7 is never skipped.
Routed: BA/PM gf-plan56 cuts follow-ups for S80-1 (cap-080 f25e7eb0) and R62-1 to R62-4.
Board: In UAT is at its 4/4 limit (CAP-076, 008, 078 merged, waiting for the owner's push; CAP-080 awaiting batch 14). CAP-062 moves In Security/NFR -> Ready for UAT and waits there. It merges as batch 15 after CAP-080 (Tech Lead order), with a merge-tree re-check and the full gate (Security item 6 of cap-080).
