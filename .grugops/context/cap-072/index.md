<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-072

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T17:07:45.708Z | decision | tech-lead | high |  | Tech Lead, subtask cap-072-tl (Workflow 04 step 2). CAP-072: parseBook and parseLedger refuse an unpaired surrogate escape (R-066-1). Size S confirmed, P2. |
| 2026-11-29T17:08:36.364Z | decision | orchestrator | high |  | CAP-072 plan accepted under the owner's delegation, 2026-11-29. Tech Lead note: 20261129T170745Z-tech-lead-decision-d9a59990. Sum 9, senior, 7 tasks. Moved Ready -> Ready for Dev. |
| 2026-11-29T17:19:39.263Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-072-dev. CAP-072 implemented on branch `grugops/ticket-to-pr-CAP-072` from 58227f0 (local main with batch 5, batch 6 and CAP-015). Plan: Tech Lead note 20261129T170745Z-tech-lead-decision-d9a59990, T1-T7; Orchestrator note 20261129T170836Z-orchestrator-decision-1f6ed03f. Not pushed, not merged. |
| 2026-11-29T17:21:09.175Z | observation | orchestrator | high |  | CAP-072 Orchestrator clean-room re-check, 2026-11-29. Head 98d30fd on grugops/ticket-to-pr-CAP-072: 9f4e760 is the fix with its new tests, and 98d30fd is T6 alone, on local main 58227f0. Engineer note: 20261129T171939Z-software-engineer-decision-1ccdf9e2. |
| 2026-11-29T17:30:56.615Z | observation | qe-e2e | high |  | QE/E2E, subtask cap-072-qe. CAP-072 on grugops/ticket-to-pr-CAP-072, reviewed at 98d30fd (on local main 58227f0). QE head b12c8e9: one test-only commit that adds 3 new files and changes no existing file. Inputs: Tech Lead note 20261129T170745Z-tech-lead-decision-d9a59990, Orchestrator note 20261129T170836Z-orchestrator-decision-1f6ed03f (T6 acknowledged), engineer note 20261129T171939Z-software-engineer-decision-1ccdf9e2, Orchestrator re-check 20261129T172109Z-orchestrator-observation-b1fcd12d. Rules: ADR-0001 "YAML strings" and the ADR-0007 gf-arch15 bullet (gf-arch37, owner-instructed 2026-11-29). |
