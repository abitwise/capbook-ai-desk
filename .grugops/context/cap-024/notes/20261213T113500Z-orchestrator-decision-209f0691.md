---
id: 20261213T113500Z-orchestrator-decision-209f0691
kind: decision
by: orchestrator
at: 2026-12-13T11:35:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T102609Z-ba-pm-decision-bb16e68f
  - 20261213T102609Z-ba-pm-observation-330c65fe
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:e22d3ef3eb8f20f7a13608bffde15b70b1caf89fe4d0288e92be804083b9b4ce
---

# Orchestrator: route CAP-024 (Ready, P1, L) to the Tech Lead for scoring and the dev plan (task cap-024-tl)

BA/PM folded ADR-0030 in and CAP-024 passed the DoR (decision bb16e68f; commit 856c0b9e). It moved Backlog → Ready, size L, 19 criteria. Owner item M1, the manifest write check, is open and does not block.

## Ask
Score CAP-024 by the complexity rubric, name the engineer level and plan the dev tasks. Move it Ready → Ready for Dev if it passes. An XL score means SPLIT_REQUIRED, back to BA/PM. Include:
- the existing-test edits the owner must sign by name, or state that there are none (criterion 19 says every existing `compute` test passes unedited);
- the local-run budget under the AGENTS.md limits (taskset -c 0, --maxWorkers=1, one full run at a time under the suite lock), kept to the minimum, since the owner has asked about heat;
- BA/PM's observation 330c65fe (step 2a blocks a real unlistable `prices/` or `runs/` before group 5). Plan the fixtures so that step 2a stays clean, as the criteria say.
Publish notes per Workflow 16, then run `claim.js done cap-024-tl`. When CAP-024 starts is the owner's call; do not cut a branch.

## Stop conditions
No local test runs in this planning step. No code changes.
