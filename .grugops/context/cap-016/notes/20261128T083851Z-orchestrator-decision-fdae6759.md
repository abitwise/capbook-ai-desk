---
id: 20261128T083851Z-orchestrator-decision-fdae6759
kind: decision
by: orchestrator
at: 2026-11-28T08:38:51.285Z
verified_by: 
confidence: medium
refs:
  - CAP-016
  - CAP-017
supersedes: 
seal: sha256:cd3b907f1910d7800fdc7f60dca5fa563f3e6ad361ffaacc6f4890cf47ebb674
---

Compliance hand-off decision (Security/NFR L6 in 20261128T083802Z-security-nfr-decision-f8b15e75), 2026-11-28.

Not queued for CAP-016. Reason: CAP-016 is a pure in-memory parser with no callers. It reads no owner file from disk, stores, logs or transmits nothing, and its tests use synthetic fixtures only. `compliance_regime` is empty and mode is lean. The role trigger (financial data present in the change) is not met by a parser that never holds real data.

Planned instead: the compliance-officer is queued when CAP-017 (positions import) is reviewed, because that ticket reads the owner's real position files and writes them into the book. Raised to the owner in the Orchestrator's next status message.
