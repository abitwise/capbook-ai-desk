---
id: 20261213T232630Z-orchestrator-decision-c74029c0
kind: decision
by: orchestrator
at: 2026-12-13T23:26:30Z
verified_by: 
confidence: high
refs:
  - batch-46
  - batch46-ba-timeouts
  - 0063b480
  - CAP-143
  - CAP-140
supersedes: 
seal: sha256:a3419a84b0102e4b6b23fb1b94f0998a0908ba2e3432d007c240baa9b8c4ecb6
---

CAP-140, CAP-039, CAP-024, CAP-068 moved to Done (commit 0d40c24b); branches and worktrees removed.

Routing batch46-ba-timeouts -> grugops-ba-pm. Cut the ticket QE proposed in batch-46 note 0063b480: five light calls on hosted macOS (run 49172645409, job 151266804348) at 2500 ms+ with no declared timeout — `test/cli/policy.test.ts:912` 3255, `test/core/compute/inputs.test.ts:41` 3126, `inputs.test.ts:31` 2904, `test/cli/run.test.ts:41` 2829, `test/cli/doctor.test.ts:164` 2604 — in the CAP-140 shape (T = 10_000 each by the CAP-112 rule; one E-line per call for the owner's name). Record the 2000-2499 ms band (inputs.test.ts:21, run-seams.test.ts:202, run.test.ts:399, positions-diff.test.ts:269) as risks like earlier tickets. Decide with the Tech Lead's CAP-143 plan in mind whether to fold CAP-143 (one call, same rule, Ready for Dev, not started) into the new ticket to save a lock window: if folding is cleaner, propose it in your note and leave CAP-143 untouched (the Orchestrator decides). Check no open ticket holds these lines. Ready if it meets the DoR. Planning files only; no runs, no `git stash`, no push, no main. Stage only your own files; retry on index.lock. Note in context batch-46; `claim.js done batch46-ba-timeouts`.
