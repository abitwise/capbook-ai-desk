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
| 2026-12-13T23:36:30Z | decision | orchestrator | medium |  | Fold of CAP-143 into CAP-144 (BA recommendation b0c462a8): not folded tonight. The owner's Q3 rule says one ticket per hosted run, and CAP-143 comes from a different run (48060265482) than CAP-144 (49172645409); reading that rule loosely is the owner's call, not the Orchestrator's. Neither ticket can get a lock window before the owner wakes (the lock queue is ~8 h deep), so asking costs no time. Morning question for the owner: fold CAP-143 into CAP-144 as E-6 to save one lock window (~80-100 min), yes/no. |
| 2026-12-13T23:50:57.855Z | observation | tech-lead | high |  | Tech Lead (cap144-tl): CAP-144 is planned in context cap-144, decision 20261213T235033Z-tech-lead-decision-cf5ec7f3 (mid, sum 5; Ready -> Ready for Dev; fold of CAP-143 as E-6 planned both ways). This pointer is here because the subtask's ref line names batch-46 while routing 6def0f44 put the plan in cap-144; the plan is not restated here. |
