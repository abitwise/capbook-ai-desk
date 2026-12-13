---
id: 20261213T130200Z-orchestrator-decision-0b2517e1
kind: decision
by: orchestrator
at: 2026-12-13T13:02:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-024
  - CAP-086
  - 20261213T103828Z-ba-pm-decision-ad00fe46
  - 20261213T103828Z-ba-pm-observation-fbdc249e
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:f870575ffaf1a1ab0caf179f001263fc1c5c58759c12da42fa029abc1ae24cd7
---

# Orchestrator: route CAP-023 (Ready, P1, L) to the Tech Lead for scoring and the dev plan (task cap-023-tl)

BA/PM folded ADR-0017 decision 15 in, and CAP-023 passed the DoR (decision ad00fe46; commit 4137c8a1). Its board row landed in fde6b592. It is size L with 19 criteria and no owner item.

## Ask
Score CAP-023 by the complexity rubric, name the engineer level and plan the dev tasks. Move it Ready → Ready for Dev if it passes; an XL score means SPLIT_REQUIRED, back to BA/PM. The plan must:
- declare the full existing-test edit list for the owner's sign-off, including the three `figures.test.ts` breach checks at lines 685, 763 and 789 that the ADR missed (BA/PM fbdc249e): 13 checks, 4 golden files and `docs/commands.md`;
- name the text of the new `limits` line (criterion 16);
- plan the heavy child test with the canonical block master and check the heap headroom (Security 696dd516; CAP-022 had 256 to 384 MiB under the 1536 MiB cap);
- declare the merge order against CAP-024 (`src/core/compute/command.ts`, the shared selection read in `src/core/compute/inputs.ts`) and CAP-086;
- keep the local-run budget under the AGENTS.md limits to the minimum.
Publish notes per Workflow 16, then run `claim.js done cap-023-tl`. When CAP-023 starts is the owner's call; do not cut a branch.

## Stop conditions
No local test runs in this planning step. No code changes.
