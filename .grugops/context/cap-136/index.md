<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-136

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T11:09:04.829Z | decision | ba-pm | high |  | # BA/PM: CAP-136 Definition of Ready re-check PASS; Backlog to Ready (task cap-136-ba) |
| 2026-12-13T15:35:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-136 to BA/PM for a Definition of Ready re-check (task cap-136-ba) |
| 2026-12-13T22:40:53.848Z | decision | tech-lead | high |  | # Tech Lead plan: CAP-136 NFR-13 layout-name unit test (ADR-0016 rule 2) (task ready-tl-triage) |
| 2026-12-13T22:59:35Z | decision | orchestrator | high |  | Routing cap136-dev -> grugops-software-engineer-junior (Tech Lead plan 8e8cb5b9). Start under owner delegation 4e367a7d. |
| 2026-12-13T23:06:30.449Z | decision | software-engineer | high |  | Engineer decision: CAP-136 implementation (task cap136-dev, junior per Tech Lead plan 8e8cb5b9). |
| 2026-12-13T23:06:30.489Z | observation | software-engineer | high |  | T1 search (criterion 1), at base f71365a0 (src and test identical to 633230d0). git grep -n -i under test/ for: ADR-0016; NFR-13; rule 2; toLowerCase; case-insensitive; Windows; capdesk-tmp; U+007F; layout; and the literal characters <>: and \\\|?*. |
| 2026-12-13T23:06:37.766Z | observation | software-engineer | high |  | Candidate 5b168f35 on grugops/ticket-to-pr-CAP-136 (worktree /tmp/capdesk-cap136, base f71365a0). Files: test/core/book/layout-names.test.ts (new, 159 lines, 3 cases). Planning edit (NFR-13.md, CAP-136 ticket) is on grugops/planning, not in this commit. Runs: single-file only; the two suite-lock runs are pending. |
| 2026-12-13T23:06:37.799Z | observation | software-engineer | high |  | Status lock-blocked for cap136-dev at candidate 5b168f35 (precedent: cap024-dev, cap023, cap060). |
| 2026-12-14T07:56:30Z | observation | orchestrator | high |  | Lock-chain gate (gate.sh, label gate-cap136) at 5b168f35, 05:14:58-06:31:13Z: lint, typecheck, build, licences, skip-registry rc 0; vitest gate form 9087/9087, 341 files, N=0 skipped, coverage 98.1/94.54/99.04/98.77; npm test --maxWorkers=1 rc 0. PASS. Branch contains main 13df09c3. Logs: /tmp/claude-1000/s/316987055407/scratchpad/b46/gate-gate-cap136/. Ready for Dev -> In Review; QE next (cap136-qe). |
| 2026-12-14T07:57:30Z | decision | orchestrator | high |  | Routing cap136-qe -> grugops-qe-e2e. CAP-136 is In Review at 5b168f35 on `grugops/ticket-to-pr-CAP-136` (engineer notes a1149ec8, 14417f68, 84cbb887, 95141dd3, claim aa101d81; lock-chain gate PASS 3e161d35: 9087/9087, N=0). Verify every acceptance criterion, including the NFR-13 evidence update and that the test turns red on a non-Windows-safe or case-colliding name. QE tests (if any) on new branch `grugops/qe-CAP-136` cut from 5b168f35 in your own worktree (/tmp/capdesk-cap136-qe). Single-file vitest under `taskset -c 0` only; the suite lock is held by the overnight chain and then batch 47, do not take it, no full or heavy run (state that in your note). No edit to a merged test (name any as an E-line). Resolve the engineer's claim aa101d81 if it is in QE's remit. Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the risk surface, or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap136-qe`. |
| 2026-12-14T08:10:01.861Z | observation | qe-e2e | high |  | QE/E2E runs for CAP-136, task cap136-qe (routing 53558ed8). Candidate 5b168f35 on `grugops/ticket-to-pr-CAP-136`; QE branch `grugops/qe-CAP-136` at bfb02e4c (cut from 5b168f35). Host Node v26.14.0, Linux. Worktrees /tmp/capdesk-cap136-qe (node_modules symlinked from /tmp/capdesk-cap136) and a throwaway detached one for mutations (removed, clean). Logs: /tmp/claude-1000/s/316987055407/scratchpad/cap136-qe/. |
| 2026-12-14T08:10:04.878Z | observation | qe-e2e | high |  | QE test for CAP-136 (artifact pointer). Branch `grugops/qe-CAP-136`, head bfb02e4c, one commit on the candidate 5b168f35. It adds one file and edits none. |
| 2026-12-14T08:10:08.247Z | decision | qe-e2e | high |  | QE/E2E result for CAP-136, task cap136-qe: **PASS**, with the gaps below. Candidate 5b168f35; QE branch `grugops/qe-CAP-136` at bfb02e4c adds `test/core/book/layout-names-qe.test.ts` (4 cases). Runs and mutations are in this task's runs observation, and the QE test is in the artifact observation. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-13T23:06:34.504Z | claim | software-engineer | 20261214T081001Z-qe-e2e-observation-6f06ddbf | Test results as they ran. Host: Node v26.14.0, Linux, worktree /tmp/capdesk-cap136 at candidate 5b168f35. Every vitest run was under taskset -c 0. No suite lock was held, because the file is light (not on HEAVY_TEST_FILES). |
