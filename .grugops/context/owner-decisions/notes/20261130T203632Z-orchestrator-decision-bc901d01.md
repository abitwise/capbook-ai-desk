---
id: 20261130T203632Z-orchestrator-decision-bc901d01
kind: decision
by: orchestrator
at: 2026-11-30T20:36:32.225Z
verified_by: 
confidence: high
refs:
  - CAP-104
  - CAP-106
  - CAP-034
  - CAP-105
supersedes: 
seal: sha256:ba0385ecf87ff8299df7497226d006e25e0fb05f25a390afd0bc9561d67a8523
---

Integration batch 28 merged into LOCAL main (checkpoints.protected_branch_merge = notify; owner pushes). main 898d3c3 -> 569920f.
Merges (--no-ff, no conflicts): grugops/ticket-to-pr-CAP-104 cc76770, CAP-106 62eb7e7, CAP-034 9fb10a5, CAP-105 462e5d9, grugops/agents-md-sync 47d3ef2 (planning-branch AGENTS.md: owner-approved R-1 gate form + c4deb3b bounded-command bullet).
Gate at 569920f (Linux, Node 26.12.1): npm ci, lint, typecheck, build, check-licences exit 0; CAP-099-form vitest run exit 0, 7621/7621, N = 0, no guard line; skip-integrity No findings; npm test alone: first run 1 failed (test/cli/doctor.test.ts "install list shape", default 5 s timeout at load ~12; known load flake, CAP-108), passes alone; second npm test 7621/7621 exit 0.
Board: CAP-104, CAP-106, CAP-034 Ready for UAT -> In UAT; CAP-105 In Security/NFR -> In UAT; CAP-102 In Security/NFR -> Ready for UAT. UAT option A (Orchestrator) for each; acceptance = owner push.
