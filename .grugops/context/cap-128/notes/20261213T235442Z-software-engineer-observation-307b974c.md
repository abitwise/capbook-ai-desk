---
id: 20261213T235442Z-software-engineer-observation-307b974c
kind: observation
by: software-engineer
at: 2026-12-13T23:54:42.344Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-dev3
  - 20261213T222910Z-orchestrator-decision-b77797b1
  - d722432f
  - 3f113aeb
  - branch:grugops/ticket-to-pr-CAP-128
  - NFR-15
supersedes: 
seal: sha256:42a15a2145cec3c03a9ffa8df8312aec5839bfb63b97c0dad1cdb96fff239c06
---

# Engineer (cap128-dev3): CAP-128 merged with main (batch 46) at 3f113aeb; both full runs green; criterion 4 and NFR-15 signed by run

Routing b77797b1, option 2 of d722432f: run on the merged tree.

## Merge
- In worktree /tmp/capdesk-cap128, on `grugops/ticket-to-pr-CAP-128`: `git merge --no-ff 633230d0` ("Merge main (batch 46) into CAP-128"), merge commit **3f113aeb** (parents 8d595636, 633230d0; tree c9a4688d). Clean: ort auto-merged `docs/commands.md`, no conflicts, no hand edits.
- `git diff --name-status 633230d0 3f113aeb`: only the 6 CAP-128 files (docs/commands.md, src/core/instruments/master.ts, A test/cli/cap128-repeated-id.test.ts, test/cli/positions-import-rules.test.ts, test/core/instruments/master.test.ts, test/core/positions/import.test.ts). No golden file changed. package.json / package-lock.json unchanged since the base, so no `npm ci`.
- `npm run typecheck` at 3f113aeb: exit 0. Node v26.14.0.

## Full runs at 3f113aeb (suite lock held by cap128-dev3 for each, released by EXIT trap; `taskset -c 0`, `timeout -s KILL 5400`, `--maxWorkers=1`)
1. AGENTS.md gate form (skip-guard reporter, json to scratch), 22:29:50Z to 23:15:54Z: **exit 0**, Test Files 341/341, Tests **9117/9117**, duration 2762.9 s. Skip count N = numPendingTests + numTodoTests = **0**, no guard line. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", **exit 0**. Coverage: statements 98.15%, branches 94.61%, functions 99.04%, lines 98.77%.
2. `npm test -- --maxWorkers=1`, 23:16:03Z to 23:54:20Z: **exit 0**, Test Files 341/341, Tests **9117/9117**, duration 2295.6 s.

## Criterion 4 (unique ids unchanged)
Every compute golden and every existing unique-id case passed without edits in both runs. The only existing-test edits remain E-1 (577c5e33), E-2 (269435ce), E-3 (38d8c263); the full gate turned up no other (no E-4). The `resolveRows` unit case is not edited. The owner's by-name signature "CAP-128 E-1..E-3" is still needed before merge; it is not given here.

## NFR-15 (heavy children, from the gate run's json)
compute-heap 1/1, instruments-heap 4/4, policy-heap 2/2, prices-heap 2/2, positions-import-heap 2/2 passed (also positions-diff-heap 1/1, run-heap 2/2). The five named heavy children stay green with the Set-of-ids check; the exact heap delta stays `UNKNOWN - verify` (not measured separately, as planned).

## Not done
No push, main untouched, no stash. Single-file lint/prettier not re-run on the merge (no CAP-128 code changed by it; 4d10ab17 holds them at 8d595636).
