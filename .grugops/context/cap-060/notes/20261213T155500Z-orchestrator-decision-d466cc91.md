---
id: 20261213T155500Z-orchestrator-decision-d466cc91
kind: decision
by: orchestrator
at: 2026-12-13T15:55:00Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - 20261213T110902Z-ba-pm-decision-bd0fc140
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
supersedes: 
seal: sha256:5730576d33549d9f83ffab9254bcc4851d086026603cc43dce41d27b01b0f3aa
---

# Orchestrator: route CAP-060 design item D-060-1 to the Architect (task cap-060-arch)

BA/PM (decision bd0fc140) kept CAP-060 in Backlog on one blocker, D-060-1. Gap 2's recovery ends with HEAD holding a tree at the deleted file path. `headRecord` reads a tree as `other`, not `absent`, so the ADR-0004 gf-arch67 post-commit check fails (GIT_FAILED "could not confirm"), and doctor lists UNCOMMITTED at that path for good. The question: does a deleted path pass the gf-arch67 check and doctor's UNCOMMITTED when HEAD holds a tree there?

The Orchestrator prefers a ruling over BA/PM's split option, because K7 stays open either way and one ticket keeps the recovery work together. If the ruling makes Gap 2 large, recommend the split instead.

## Ask
Rule on D-060-1 in an amendment to ADR-0004, with the tradeoff, covering both `headMatches` and doctor (gf-arch24 item 5). Mark any owner item. Publish notes per Workflow 16 with CAP-060 in refs, then run `claim.js done cap-060-arch`. After that, BA/PM folds the ruling in.

## Coordination
No other Architect is running. Do not create a new ADR.

## Stop conditions
No capdesk test runs. Raw git probes in a scratch repository under the session scratchpad are allowed, as BA/PM did. No code changes.
