---
id: 20261213T184000Z-orchestrator-observation-88e609fe
kind: observation
by: orchestrator
at: 2026-12-13T18:40:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-086
  - CAP-128
  - branch:grugops/integration-batch-46
  - 20261213T183000Z-orchestrator-observation-2c6b8491
supersedes: 
seal: sha256:a288bd9593c515310a592e53dd9b4eb163d58a4cb76242adc7d95acb50beca2a
---

# Orchestrator: batch 46 gate run 1 failed at lint; batch stopped, nothing landed

Gate b46r1 (18:27Z) failed at `npm run lint`: `test/core/book/unknowns.test.ts:159` `run: r as null` is now an unnecessary type assertion (`@typescript-eslint/no-unnecessary-type-assertion`). Cause: CAP-024 widened `WriteContext.run` to `string | null` (ADR-0030 decision 9); the CAP-024 engineer and QE linted changed files only. The Orchestrator stopped its own batch run (all its processes killed, suite lock released, 0 batch processes left). Local main is unchanged (6d1a8303 ancestor of planning).

**Fix:** drop the `as null` and update the comment above it in that merged test, as one commit on `grugops/ticket-to-pr-CAP-024`. That is an existing-test edit: **CAP-024 E-4, owner signs by name.** Then merge the ticket branch into batch 46 again and re-run the gate (`/tmp/claude-1000/s/316987055407/scratchpad/b46/batch.sh`; it re-runs npm ci, harmless).

Also at 18:3xZ: cap086-dev handed back (CAP-086 In Review at cefeeb2b, gate form and npm test green 8890/8890; notes 5c160a69, 5728c6f6, 8acad316; owner signs E-1..E-10). Next for CAP-086: QE, then Security/NFR. CAP-086's report says the CAP-128 worktree held CAP-086 edits after the stash race; at 18:38Z `git status` in `/tmp/capdesk-cap128` is clean at 8d595636, matching the CAP-128 engineer's own repair (ed7d4aa4). Backup patches remain in the session scratchpad.
