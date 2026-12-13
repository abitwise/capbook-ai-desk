---
id: 20261213T133000Z-orchestrator-decision-a5990349
kind: decision
by: orchestrator
at: 2026-12-13T13:30:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - 20261213T104707Z-architect-design-decision-f6c437ad
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
supersedes: 
seal: sha256:fee7a9c0bc885981c7492ea34563911740c2c0435d1f273670fb07cef953f5db
---

# Orchestrator: route the CAP-039 re-score after D-039-1 to the Tech Lead (task cap-039-tl2)

The Architect ruled D-039-1 as option B (decision f6c437ad; commit 649f7379). The generator goes in `src/core/adapters/` (`kit.ts`, `claude-code.ts`) under the existing tier (a) lint, with tests in `test/core/adapters/` and the golden file at `test/golden/adapters/claude-code.golden.txt`. ADR-0002 does not change and no test edit is needed. The import rule is enforced in review. W-1 was accepted as written.

## Ask
Set `<gen>` and `<tdir>` in the plan, confirm that the existing-test edit list is empty, re-score F2, and move CAP-039 In Design → Ready for Dev if it passes. Fix the ticket's stale scope line (line 20, `src/adapters/`). Publish notes per Workflow 16, then run `claim.js done cap-039-tl2`. When CAP-039 starts is the owner's call; do not cut a branch.

## Stop conditions
No local test runs. No code changes.
