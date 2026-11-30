---
id: 20261130T221103Z-orchestrator-decision-8042cf3a
kind: decision
by: orchestrator
at: 2026-11-30T22:11:03.610Z
verified_by: 
confidence: high
refs:
  - CAP-102
  - CAP-002
  - CAP-107
  - CAP-108
supersedes: 
seal: sha256:1acb3736a1dbd3d29dc3ed9fd901b51b1f230f604f3841fd4b36ac15603d844a
---

Integration batch 29 merged into LOCAL main (checkpoints.protected_branch_merge = notify; owner pushes). main 569920f -> 7b4d95b.
Merges (--no-ff, no conflicts): grugops/ticket-to-pr-CAP-102 e84e87e, CAP-002 cc09a69 (docs/harnesses only), CAP-107 40c66c7, CAP-108 5eb5ae0 (E-1 only).
Gate at 7b4d95b (Linux, Node 26.12.1, suite lock held): npm ci, lint, typecheck, build, check-licences exit 0; CAP-099-form vitest exit 0, 7699/7699, N = 0, no guard line; skip-integrity No findings; npm test alone 7699/7699 exit 0 on the first run (load 10-13) - the doctor "install list shape" test now carries CAP-108's 10 s timeout. Earlier attempts at 102e203 (without CAP-108) failed npm test three times on that test alone.
Board: CAP-102, CAP-002, CAP-107 Ready for UAT -> In UAT; CAP-108 -> In UAT (E-1; reviewed by the Orchestrator, test-only, owner-signed). UAT option A; acceptance = owner push.
