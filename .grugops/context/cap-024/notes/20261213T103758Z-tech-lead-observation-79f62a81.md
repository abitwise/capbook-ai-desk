---
id: 20261213T103758Z-tech-lead-observation-79f62a81
kind: observation
by: tech-lead
at: 2026-12-13T10:37:58.446Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-023
  - 20261213T103705Z-tech-lead-decision-6c97434e
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:319831a9b59920cdc803047244f8c0a06af0a672d31c8bc4c7abd1a1c6080078
---

# Tech Lead: CAP-024 plan addendum: base drift and merge order

- Local main moved from 856c0b9e to 0970f127 while the plan was written. git diff --stat over src, test, docs, vitest.config.ts and package.json is empty, so the plan, the E-1 to E-3 line numbers and the precedents all hold at 0970f127.
- Merge order, adding to decision 6c97434e:
  - CAP-023 (ticket in Ready; ADR-0017 decision 15) also edits src/core/compute/command.ts, where CAP-024 T1 moves loadPolicy and loadPositions to src/core/compute/inputs.ts.
  - Whichever ticket merges second merges forward. compute's read order and outputs stay as the first to merge left them.
  - CAP-024 re-declares any E-line a merge moves.
