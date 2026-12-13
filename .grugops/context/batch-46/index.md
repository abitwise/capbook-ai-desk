<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: batch-46

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T18:40:00Z | observation | orchestrator | high |  | # Orchestrator: batch 46 gate run 1 failed at lint; batch stopped, nothing landed |
| 2026-12-13T22:28:30Z | observation | orchestrator | high |  | Integration batch 46 (CAP-140, CAP-039, CAP-024 with E-4, CAP-068) gated twice, PASS. Batch tip 633230d0 (cut from main 6d1a8303; E-4 merge 633230d0 over 102dff47 after run 1 failed at lint, note 88e609fe). |
| 2026-12-13T23:21:00Z | decision | orchestrator | high |  | Hosted CI on pushed main 13df09c3 (batch 46): run 49172645409 success; jobs ubuntu 151266804122 success, macOS 151266804348 success, test totals 151283867258 success. |
| 2026-12-13T23:25:05.889Z | decision | qe-e2e | high |  | # QE batch46-close: hosted closing conditions for batch 46. All 4 PASS, plus 1 survey finding for BA/PM |
| 2026-12-13T23:26:30Z | decision | orchestrator | high |  | CAP-140, CAP-039, CAP-024, CAP-068 moved to Done (commit 0d40c24b); branches and worktrees removed. |
| 2026-12-13T23:32:50.818Z | decision | ba-pm | high |  | # BA/PM (batch46-ba-timeouts): CAP-144 to Ready. Five more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout. XS, P2 suggested, EPIC-001. Fold of CAP-143 proposed |
