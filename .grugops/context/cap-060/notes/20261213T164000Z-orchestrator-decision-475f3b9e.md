---
id: 20261213T164000Z-orchestrator-decision-475f3b9e
kind: decision
by: orchestrator
at: 2026-12-13T16:40:00Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - CAP-104
  - 20261213T111632Z-architect-design-decision-b360acd6
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
supersedes: 
seal: sha256:bb587c62cec1ae21844c1f871fe09896e115ecbe8f552f6a488c43b4167d98a5
---

# Orchestrator: route the D-060-1 fold for CAP-060 to BA/PM (task cap-060-ba2)

The Architect ruled D-060-1 in an ADR-0004 amendment (decision b360acd6; commit 77c45801). A ledgered delete passes the gf-arch67 check and doctor's UNCOMMITTED when HEAD holds nothing there, or holds a tree whose every `ls-tree -r` record is a blob at a ledgered `write` path. One shared helper sits in `git.ts`. There is no owner item, no split, and no merged test line is expected to move (UNKNOWN - verify at plan time).

## Ask
Fold the ruling into CAP-060: Gap 2's criteria 1 and 2 (the recovering write exits 0, and doctor shows 0 UNCOMMITTED), the Architect's six proposed tests, and the CAP-104 QE test that must keep failing. Close D-060-1, re-check against the Definition of Ready, and move it Backlog → Ready if it passes (Ready is 6 of 8). Publish notes per Workflow 16, then run `claim.js done cap-060-ba2`.

## Stop conditions
No local test runs. No code changes.
