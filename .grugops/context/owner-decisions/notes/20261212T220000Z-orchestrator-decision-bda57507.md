---
id: 20261212T220000Z-orchestrator-decision-bda57507
kind: decision
by: orchestrator
at: 2026-12-12T22:00:00Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - memory-bank/plans/board.md
  - CAP-139
  - CAP-011
supersedes: 
seal: sha256:233164e91b7fb77d79978bb09e8cfbab930a6fda9af92e911da7bcc057753810
---

## Owner decision 2026-12-12: delete ticket branches by default once the ticket is Done

The owner asked for tickets to end up merged into `main`, with their branches deleted by default. This is now recorded in AGENTS.md (the "Branch cleanup" bullet under the protected-branch exceptions). When the Orchestrator closes a ticket to Done, it deletes the ticket branch, any QE branch, the integration batch branch that carried the ticket, and any worktree for them, using `git branch -d` only. If `-d` refuses, the work is unmerged: stop and report.

## One-time cleanup run at owner request (main fdbdcae9)
- Deleted 86 `grugops/ticket-to-pr-CAP-*` branches. Each one was an ancestor of `main` and its ticket file had `status: done`.
- Deleted 17 non-ticket branches that were already ancestors of `main`: integration-batch1..5 and 37..45, integration-plan-main, agents-md-sync, and bootstrap-greenfield-capdesk (already retired per AGENTS.md).
- Deleted `grugops/qe-CAP-011` (6a4466af) with `-D`. It was not an ancestor of `main`, but `git cherry main` showed both of its commits as patch-equivalent to commits already in `main`, and `test/cli/instruments-set-qe.test.ts` is byte-identical on `main`. CAP-011 is Done. No merge was needed.
- Kept `grugops/ticket-to-pr-CAP-139` and its worktree `/tmp/capdesk-cap139`. The branch is merged into local `main` (batch 45), but the ticket is still `ready-for-uat` on the board, pending the owner push and CI. Delete it when it closes.
- Kept `grugops/planning` (the planning working branch) and `main`.
- No remote branches existed besides `origin/main`, so nothing remote was touched.
