---
id: 20261129T114554Z-orchestrator-decision-7281f0cf
kind: decision
by: orchestrator
at: 2026-11-29T11:45:54.733Z
verified_by: 
confidence: high
refs:
  - CAP-066
  - CAP-015
supersedes: 
seal: sha256:d6fe3c1f83fe3c25be3d788529d80b6915ff0bae4395da7d810054daeeb0c22a
---

Routing after gf-arch32 (Architect note 20261129T114511Z-architect-design-decision-baee9f49), 2026-11-29. Orchestrator check: 4 ADRs (ADR-0004, ADR-0006, ADR-0007, ADR-0020), 55 lines added, 0 removed; every change adds a bound; no owner decision changes; not Fundamental. Ruling: config.yaml and state.yaml keys cut at 64 code points; at most 200 problems plus one count problem; reads stop at 65536 bytes (CONFIG_INVALID for config.yaml, FILE_MODIFIED for state.yaml); stored versions bounded at 16777216 bytes (FILE_MODIFIED). N4 is covered by the rule but its build sits in read.ts/versions.ts (CAP-015 branch only); CAP-066 stays in config.ts so it does not hold CAP-008 or CAP-010. Next: BA/PM gf-plan28 writes the gf-arch32 values into CAP-066 criteria and runs the DoR; N4 placement stays with gf-plan27 (running), which may put it in the CAP-015 pre-merge work or a follow-up.
