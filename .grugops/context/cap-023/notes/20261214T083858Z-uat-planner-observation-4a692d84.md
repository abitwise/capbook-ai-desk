---
id: 20261214T083858Z-uat-planner-observation-4a692d84
kind: observation
by: uat-planner
at: 2026-12-14T08:38:58.050Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-023
  - CAP-023
  - memory-bank/plans/uat/UAT-CAP-023.md
  - memory-bank/plans/tickets/CAP-023.md
  - memory-bank/plans/board.md
  - commit:27fc430f
  - commit:baa7e488
  - 20261214T082130Z-orchestrator-decision-3801b52d
  - 20261214T083855Z-uat-planner-observation-7a4fa8d4
supersedes: 
seal: sha256:89cd17f4d72670fe1df0f2ed9cf8836b036b22cbcae6d96d66f87f4ccec83b57
---

# UAT Planner: UAT-CAP-023 result PENDING (no owner sign-off); rehearsal evidence; CAP-023 Ready for UAT to In UAT (cap023-uat)

## UAT result
PENDING. No human has answered, no sign-off is recorded, and no agent signs. CAP-023 waits In UAT for the owner's answer: accept, accept with notes, or hold. A separate "CAP-023 E-1..E-5" signature is also needed. In lean mode the Orchestrator takes it from In UAT after the answer.

## Rehearsal (not a sign-off)
- 2026-12-14, 08:35:43Z to 08:37:30Z (from `date -u`): Linux, `sh` = dash, Node v26.14.0, npm 11.21.3.
  - U1 to U15 ran end to end, in order, on fresh scratch books in the session scratchpad (`.../cap023-uat/r1`, outside the repo).
  - The blocks were extracted from the pack file itself; only `U` and the checkout path were replaced. U1's `git archive 27fc430f`, `npm ci` and `npm run build` were included.
  - All 226 lines of the pack's expected-output blocks appear verbatim in the output. Every exit code, warning, id and commit count in the bullets matched. Commit counts: 1, 11, 11, 7, 8, 6, 10, 12, 8, 6, 6, 6, 7.
  - An earlier draft run of the same steps (`.../cap023-uat/r0`) gave the same figures.
- Own detached worktree at 27fc430f, scratchpad `.../cap023-uat/wt`: `npm ci` exit 0 and `npm run build` exit 0. Six single-file vitest runs, each `taskset -c 0 timeout 300 npx vitest run <file> --coverage.enabled=false`:
  - compute-concentration 15/15;
  - cap023-qe 23/23;
  - concentration-cap023-qe 4/4;
  - concentration 20/20;
  - master-held 4/4;
  - compute-golden 9/9.
  - That is 75/75. U15 repeated them in the archived tree: 75/75. None is on HEAVY_TEST_FILES.
  - No suite lock was taken, and there was no heavy or full run.
- U13 contrast: a throwaway detached worktree at local main f77493e4 (node_modules symlinked; package.json and package-lock.json are equal to the candidate's; build exit 0). On the U12 and U13 books it showed weights, including `sleeve: "cash", target: 100.00%, value: 1.00, weight: 100.00%`. The candidate gives SHARE_OUT_OF_RANGE on both. This confirms the INFO-2 behaviour change and criterion 15's premise.
- Read-only checks:
  - `git merge-tree --write-tree` of 27fc430f with grugops/integration-batch-47 (b2eff887) and with grugops/qe-CAP-128 (024a44da): exit 0, no conflict.
  - `git diff --stat e906931a f77493e4` under src, test, docs, examples, package.json and vitest.config.ts: empty.
  - The E-file diff stat equals the sum of the five E-commits.
- Both worktrees and every scratch book were removed afterwards. Nothing was pushed, main was not touched, and no `git stash` was used.
- Not rehearsed: zsh and macOS.

## Observed while rehearsing
- Everything behaved as the ticket and decision 15 state. No product defect was found.
- The criterion 17 book rebuilt through the CLI reproduces the golden's policy id d8d28b56 and prices id f2473802. Only the positions id differs, as in U3.
- One thing for the owner to judge, already ruled (INFO-2, L2): CAP-022 alone shows weights for the U13 book. Now everything weight-based is withheld.

## Board
- CAP-023 moved Ready for UAT (1/4 to 0/4) to In UAT (2/4 to 3/4) on `grugops/planning`, with the owner shown as Human owner.
- Ticket: `status: in-uat`, `column: In UAT`, and a Board-notes line added. The board was re-read before the edit.
- Nothing was merged, pushed or deployed, and there was no main fast-forward.
