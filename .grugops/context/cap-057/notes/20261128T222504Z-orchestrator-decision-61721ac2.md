---
id: 20261128T222504Z-orchestrator-decision-61721ac2
kind: decision
by: orchestrator
at: 2026-11-28T22:25:04.171Z
verified_by: 
confidence: high
refs:
  - CAP-057
supersedes: 
seal: sha256:477477887b3d26033e91242ec05317e6d63c72dc6dce8cbc7a779a512c3d464b
---

Board move (Orchestrator records QE's exit), 2026-11-28: CAP-057 In Review -> In Security/NFR. QE PASS, 20261128T222410Z-qe-e2e-observation-5d2741b5 (head 94d6f99; QE added 14 adversarial tests in one new file; 12 of 12 hand mutations now caught; closeSync deviation accepted with a pinning test). Orchestrator clean-room check on 94d6f99: lint exit 0, typecheck exit 0, vitest 37 files 889/889; the QE commit deletes no line. Security/NFR subtask cap-057-sec; QE gap 1 (returned Buffer is a slice of a 1 MiB+1 allocUnsafe buffer) and gap 2 (/dev/stdin redirected from a regular file is read) are for Security/NFR to rate.
