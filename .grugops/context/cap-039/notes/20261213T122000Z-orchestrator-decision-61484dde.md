---
id: 20261213T122000Z-orchestrator-decision-61484dde
kind: decision
by: orchestrator
at: 2026-12-13T12:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-042
  - 20261213T103342Z-ba-pm-decision-020e1f38
  - memory-bank/50-decisions/ADR-0031-claude-code-adapter-content-m0.md
supersedes: 
seal: sha256:5a66e7038cd5371b0a787b9aaed90843c1ae03306407d08bcbf0638fa266bcfc
---

# Orchestrator: route CAP-039 (Ready, P1, M) to the Tech Lead for scoring and the dev plan (task cap-039-tl)

BA/PM folded ADR-0031 in, and CAP-039 passed the DoR (decision 020e1f38; commit f2331199). It is in Ready, size M, 11 criteria.

## Ask
Score CAP-039 by the complexity rubric, name the engineer level and plan the dev tasks. Move it Ready → Ready for Dev if it passes; an XL score means SPLIT_REQUIRED. Include:
- the exact wording of criterion 7's pointer paragraph and criterion 11's subagent sentence, which BA/PM left to this plan, with the golden file fixing the bytes;
- the existing-test edits the owner must sign by name, or state that there are none;
- the local-run budget under the AGENTS.md limits, kept to the minimum (the owner has asked about heat).
Publish notes per Workflow 16, then run `claim.js done cap-039-tl`. When CAP-039 starts is the owner's call; do not cut a branch.

## Stop conditions
No local test runs in this planning step. No code changes.
