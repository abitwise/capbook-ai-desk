<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: batch-41

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-08T15:41:42.101Z | observation | orchestrator | high |  | Batch 41 integration gate, Orchestrator, 2026-12-08. |
| 2026-12-08T20:29:33.689Z | observation | orchestrator | high |  | Hosted CI run 48105952872 on f95fa7d2 (batch 41: CAP-130, CAP-123, CAP-129, CAP-134): ubuntu-latest PASS, macos-latest FAIL, totals skipped. |
| 2026-12-08T20:38:14.628Z | decision | orchestrator | high |  | CAP-135 cut by BA/PM in Ready (S, P0): declared timeouts on the 31 light cases (30 calls, E-1..E-30, 21 files) at >=2500 ms on hosted macOS with no timeout, sized by the CAP-112 rule. It answers observation 0ff6a3a2. BA/PM decision 20261208T203714Z-ba-pm-decision-c9488a3d (context ci-macos-timeouts-ba), commit ae458de0. Each E-n needs the owner by name before merge. |
| 2026-12-08T22:13:43.378Z | observation | orchestrator | high |  | Hosted CI run 48105952872 on pushed main f95fa7d2 (batch 41: CAP-130, CAP-123, CAP-129, CAP-134) is green on attempt 2. The owner chose a rerun of the failed macOS job only (attempt 1 failed on 2 TestTimeoutErrors at the 5000 ms default, observation 0ff6a3a2; routed to CAP-135). |
