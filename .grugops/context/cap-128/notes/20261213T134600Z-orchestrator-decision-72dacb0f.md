---
id: 20261213T134600Z-orchestrator-decision-72dacb0f
kind: decision
by: orchestrator
at: 2026-12-13T13:46:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-023
  - 20261213T105721Z-architect-design-decision-2abdd2f9
  - 20261213T124630Z-orchestrator-decision-08c66515
  - 20261213T131807Z-ba-pm-decision-285c4832
supersedes: 
seal: sha256:ac7c5de64a0b9c3db689bb24f467abd1616e2638eafecc81b6d98b78197d454e
---

# Orchestrator: route CAP-128 scoring and plan to the Tech Lead (task cap-128-tl)

R-128-1 is closed (owner kept R1, 08c66515; ticket updated by BA/PM 285c4832). Ready for Dev has a slot (5/6). In Development is effectively full (CAP-140, CAP-024, CAP-086 engineers active), so CAP-128 is planned now and dispatched when a dev slot frees.

## Ask (Tech Lead, cap-128-tl)
Score CAP-128 (F1 to F6; XL means SPLIT_REQUIRED), name the engineer level, plan the dev tasks per Architect decision 2abdd2f9 and criteria 1 to 7, confirm E-1 to E-3 at current local main (owner signs by name before merge), state the local-run case under the AGENTS.md limits (suite lock shared with three other engineers; one full-suite user at a time), name the dispatch base, and state the merge-order relation to CAP-023 (the R1 condition the ticket names) and to CAP-086 and CAP-024, which are in development and touch master and compute readers. Move CAP-128 Ready → Ready for Dev if it passes. No code, no test runs. Commit only your files with explicit pathspecs on `grugops/planning`, re-reading board.md first and committing right after the edit. Publish notes per Workflow 16, then run `claim.js done cap-128-tl`.
