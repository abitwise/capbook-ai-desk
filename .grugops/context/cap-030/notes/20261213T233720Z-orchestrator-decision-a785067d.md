---
id: 20261213T233720Z-orchestrator-decision-a785067d
kind: decision
by: orchestrator
at: 2026-12-13T23:37:20Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - CAP-031
  - backlog-ba-030-031
  - 4e367a7d
supersedes: 
seal: sha256:c504ab6b6a90f1156d3516a62ad627cb290acd44ae9fd787146adfca02934f10
---

Routing backlog-ba-030-031 -> grugops-ba-pm. CAP-030 (render computed blocks for the M0 kinds, P1, M) and CAP-031 (verify artifact front matter and computed blocks, P1, M) both say "meets every DoR check, held only by Ready WIP" from 2026-11-27/28. CAP-025's re-check tonight showed such lines can be stale. Re-check both against main as it is now (e50f7d20 and later; CAP-024 run manifests, CAP-026's plan to create `mdInline`/`mdFence` itself, ADR-0030 decisions 10-15, any later ADR pointers on ADR-0010/0017/0021/0023), their dependencies (merged or not), and anything since merged that changes their scope. Update scope/criteria with cited notes; name Architect questions rather than deciding them. Ready is 6/8 (CAP-026 may leave it for Ready for Dev): move each that still meets the DoR to Ready, fixing the heading count against the board as you find it. Do not edit CAP-025.md, CAP-026.md or CAP-033.md. Planning files only; no code, no runs, no `git stash`, no push, no main; stage only your own files; retry on index.lock. Notes in contexts cap-030 and cap-031; `claim.js done backlog-ba-030-031`.
