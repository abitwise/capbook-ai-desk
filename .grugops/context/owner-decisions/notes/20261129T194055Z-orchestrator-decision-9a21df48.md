---
id: 20261129T194055Z-orchestrator-decision-9a21df48
kind: decision
by: orchestrator
at: 2026-11-29T19:40:55.348Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - CAP-070
  - CAP-012
  - CAP-072
  - CAP-067
supersedes: 
seal: sha256:cd706eb73d68ef9671afc9b8fa2b3bd048818b1a97ef7002c2ca9ee42533b405
---

Owner decisions (sixteenth set), 2026-11-29. Human: Olger Oeselg (owner). Owner's words, verbatim: "1. pushed to main ; 2. ok go ahead"
1. Push: done. git fetch shows origin/main at a5ee32c (integration batch 7). CAP-070, CAP-012, CAP-072 and CAP-067 close In UAT -> Done. Risks closed on main: R-066-1 (CAP-072), R-066-2 for config.yaml (CAP-070), N4 and R-067-1 (CAP-067).
2. Test-integrity acknowledgement for CAP-075 (checkpoints.test_integrity: block): the owner approves the declared tightening of test/core/model/yaml.test.ts (commit acecd74). Only the assertion at line 84 changes: `toMatchObject({ ok: false })` becomes `toEqual({ ok: false, reason: "YAML aliases (*name) are not allowed", line: 2 })`. It asserts more, not less. CAP-075 still needs QE (running) and Security before UAT.
