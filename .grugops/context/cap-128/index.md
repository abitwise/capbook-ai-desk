<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-128

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T10:57:16.117Z | observation | architect-design | high |  | # Architect: CAP-128 code read at local main c40002d3 (the evidence behind the ruling; answers the ticket's two UNKNOWN - verify items) (task cap-128-arch) |
| 2026-12-13T10:57:21.626Z | decision | architect-design | high |  | # Architect: CAP-128 ruled R1. `readMaster` refuses a master that repeats an `id` with one FILE_MODIFIED, and every reader inherits that. ADR-0006/0026/0014/0007 amended, pointers in ADR-0009/0011 (task cap-128-arch) |
| 2026-12-13T11:02:01.570Z | decision | ba-pm | high |  | # BA/PM: CAP-128 R1 folded; DoR re-check PASS; Backlog to Ready; re-sized M to S, P2 kept (task cap-128-ba2) |
| 2026-12-13T12:46:30Z | decision | orchestrator | high |  | # Orchestrator: R-128-1 closed — the owner keeps R1 |
| 2026-12-13T13:18:07.252Z | decision | ba-pm | high |  | # BA/PM: CAP-128 records the owner's R-128-1 answer (keep R1); stays in Ready |
| 2026-12-13T13:29:22.777Z | observation | tech-lead | high |  | # Tech Lead: CAP-128 base facts at local main 26de5513 (task cap-128-tl) |
| 2026-12-13T13:30:26.529Z | decision | tech-lead | high |  | # Tech Lead: CAP-128 scored senior (sum 8), size S kept, one PR; Ready to Ready for Dev; dispatch base local main (planned at 26de5513); merge order free with CAP-023, CAP-086 and CAP-024 (task cap-128-tl) |
| 2026-12-13T13:33:26.137Z | decision | ba-pm | high |  | # BA/PM: CAP-128 F-128-TL-1 folded (one carve-out line); NFR-15 under its byte budget (task cap128-ba-follow) |
| 2026-12-13T13:45:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-128's DoR blocker (the R1 or R2 ruling) to the Architect (task cap-128-arch) |
| 2026-12-13T13:46:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-128 scoring and plan to the Tech Lead (task cap-128-tl) |
| 2026-12-13T13:48:00Z | decision | orchestrator | high |  | # Orchestrator: route two small BA/PM fixes (task cap128-ba-follow) |
| 2026-12-13T14:45:00Z | decision | orchestrator | high |  | # Orchestrator: route the R1 fold for CAP-128 to BA/PM (task cap-128-ba2) |
