---
id: 20261129T115914Z-orchestrator-decision-0e11e151
kind: decision
by: orchestrator
at: 2026-11-29T11:59:14.090Z
verified_by: 
confidence: high
refs:
  - CAP-069
  - ADR-0004
supersedes: 
seal: sha256:81e6ee35860df91490e73da3109d4265df4f3c40906f7f211b9910ed4b77acc2
---

Routing after gf-arch34 (Architect note 20261129T115829Z-architect-design-decision-497ff372), 2026-11-29. Orchestrator check: ADR-0004 (+43) and ADR-0006 (+3), 0 lines removed; rulings narrow access only. P1 code and docs (docs section in CAP-068 privacy page); P2 book root 0700 via one chmod in init, files 0600 and directories 0700 via fixed modes on create calls, .git left to git, no process.umask read (ADR-0002), git ids unchanged; P3 existing books not migrated or reported. P4 (init chmods an existing empty directory the owner made to 0700) needs the owner: queued as an owner question; if declined, init leaves an existing directory mode as found. Next: BA/PM gf-plan30 writes the gf-arch34 criteria into CAP-069 with P4 marked pending and runs the DoR; CAP-068 must merge first.
