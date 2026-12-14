---
id: 20261214T002135Z-orchestrator-decision-f21e92d3
kind: decision
by: orchestrator
at: 2026-12-14T00:21:35Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - CAP-090
  - CAP-091
  - tl-145-090-091
  - 99558921
  - 54a834bc
  - 4e367a7d
supersedes: 
seal: sha256:f9ffeb262c83ae2273d1256fc40f3d6b350c6021010959f86f50c6ba720c998f
---

Routing tl-145-090-091 -> grugops-tech-lead. Score and plan CAP-145 (Ready, S, P1; BA 99558921; it reuses your CAP-026 T1-T4 from 54a834bc), CAP-090 and CAP-091 (Ready, S, P3; BA notes 1a1f3ef7, 891e1d41). For each: level, sum, tasks, E-lines, lock runs (CAP-145 likely includes `run-heap.test.ts` alone, as your CAP-026 plan said), overlaps with in-flight branches. Ready for Dev has room for 1 (5/6): move CAP-145 (P1; it unblocks CAP-025) under owner delegation 4e367a7d; leave CAP-090/091 planned in Ready with "waits for a Ready for Dev slot". Planning files only; no code, no runs, no `git stash`, no push, no main; commit with `git commit --only -- <your paths>`; retry on index.lock; notes in each ticket's context; `claim.js done tl-145-090-091`.
