---
id: 20261213T235540Z-orchestrator-decision-2f2311d8
kind: decision
by: orchestrator
at: 2026-12-13T23:55:40Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-dev2
  - a2694c28
  - 3710fd37
  - src/core/compute/command.ts
  - CAP-024
supersedes: 
seal: sha256:c5e41581f596963205cedd149716f374bc2b8a37cd9a3b9c18ec03205467fcd8
---

Routing cap023-dev2 -> grugops-software-engineer-senior. The suite lock is free (cap128-dev3 released it ~23:55Z). CAP-023 is code complete at d6702c50 (notes a2694c28, 3710fd37); its lock-blocked work remains.

1. Merge main's product (633230d0, CAP-024 et al.) into `grugops/ticket-to-pr-CAP-023` with a normal merge commit in /tmp/capdesk-cap023. `git merge-tree` shows one content conflict, `src/core/compute/command.ts` (CAP-024 moved compute's input reads into `src/core/compute/inputs.ts`), plus clean auto-merges in docs/commands.md, src/cli/commands.ts, test/cli/compute.test.ts and vitest.config.ts. Resolve it keeping both tickets' behaviour; name the resolution in your note. If the resolution needs an edit to a merged test beyond the E-lines already declared (E-1..E-5), name it as E-6, do not treat it as signed. Typecheck, lint, single-file runs of the compute files under `taskset -c 0`.
2. Then under the suite lock (AGENTS.md: mkdir, owner file, EXIT trap; `taskset -c 0`; `timeout -s KILL 5400`; `--maxWorkers=1`): the heavy runs (`compute-concentration-heap.test.ts`, `compute-heap.test.ts`), the 1280 MiB headroom check, and the 2 candidate full runs (gate form, then `npm test -- --maxWorkers=1`), all at the merge commit. If the lock is held when you reach it, stop and report.
On green: Ready for Dev -> In Review with Board line and board.md move. Never `git stash`, never push, never touch main. Stage only your own files; retry on index.lock. Notes in context cap-023; `claim.js done cap023-dev2`.
