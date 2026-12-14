<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-145

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T00:20:51.829Z | decision | ba-pm | high |  | CAP-145 created (task cap026-ba-split, routing 336fd374): Shared open-run check, RUN_NOT_OPEN and the run-manifest writer self-check (S24-1). The run half of CAP-026, as Tech Lead 54a834bc and Architect 2165c257 recommended. EPIC-001, FEAT-005. Size S (about 8 files), P1. It meets the Definition of Ready and is placed in Ready (8/8). |
| 2026-12-14T00:21:35Z | decision | orchestrator | high |  | Routing tl-145-090-091 -> grugops-tech-lead. Score and plan CAP-145 (Ready, S, P1; BA 99558921; it reuses your CAP-026 T1-T4 from 54a834bc), CAP-090 and CAP-091 (Ready, S, P3; BA notes 1a1f3ef7, 891e1d41). For each: level, sum, tasks, E-lines, lock runs (CAP-145 likely includes `run-heap.test.ts` alone, as your CAP-026 plan said), overlaps with in-flight branches. Ready for Dev has room for 1 (5/6): move CAP-145 (P1; it unblocks CAP-025) under owner delegation 4e367a7d; leave CAP-090/091 planned in Ready with "waits for a Ready for Dev slot". Planning files only; no code, no runs, no `git stash`, no push, no main; commit with `git commit --only -- <your paths>`; retry on index.lock; notes in each ticket's context; `claim.js done tl-145-090-091`. |
| 2026-12-14T00:27:32.862Z | decision | tech-lead | high |  | # Tech Lead plan: CAP-145 shared open-run check, RUN_NOT_OPEN, S24-1 (task tl-145-090-091) |
