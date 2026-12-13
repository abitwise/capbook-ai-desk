---
id: 20261213T233410Z-orchestrator-decision-29881d37
kind: decision
by: orchestrator
at: 2026-12-13T23:34:10Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-026
  - CAP-033
  - cap025-ba-ready
  - cap026-tl
  - 10a2de11
  - 9f1fc5a4
  - 4e367a7d
supersedes: 
seal: sha256:ea8ec0561b8bc6cd5e85199812e62df516c628eff01230e43567ddb2acba0c1a
---

Architect answered D-25-1..6 and D-26-1 as ADR-0030 decisions 10-15 (notes 10a2de11, 9f1fc5a4; commit 3b4f12a3). Correction for the record: my batch-46 note dd43863e carries `at` 23:36:30Z, about 2.5 min ahead of the real clock (written ~23:34Z).

Routing:
1. cap025-ba-ready -> grugops-ba-pm. Confirm CAP-025's size (Architect view M) and the Definition of Ready against the updated criteria 1-22, move Backlog -> Ready (Ready 5/8) if it holds. Add to CAP-033 the criterion for the required `artifacts[].hash` (ADR-0030 decision 11) with a Board note. Do not edit CAP-026.md (the Tech Lead is on it). Planning files only.
2. cap026-tl -> grugops-tech-lead. Score and plan CAP-026 (Ready, P1, size L per BA 4b40eea0; D-26-1 answered by decision 15). Name level, tasks, E-lines, lock runs (heavy?), overlap with in-flight branches (CAP-060 git.ts/writer.ts/versions.ts; CAP-083 versions.ts; CAP-086 writer.ts/git.ts; CAP-128 and CAP-023 master/compute), and whether it splits. Move Ready -> Ready for Dev if it meets DoR (Ready for Dev is 5/6), start under 4e367a7d. Do not edit CAP-025.md or CAP-033.md. Planning files only.
Both: no code, no runs, no `git stash`, no push, no main; stage only your own files; retry on index.lock; notes in the ticket's context; `claim.js done <task>`.
