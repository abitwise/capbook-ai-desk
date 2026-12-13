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
| 2026-12-13T14:16:00Z | decision | orchestrator | high |  | # Orchestrator: dispatch CAP-128 dev to grugops-software-engineer-senior (task cap128-dev) |
| 2026-12-13T14:45:00Z | decision | orchestrator | high |  | # Orchestrator: route the R1 fold for CAP-128 to BA/PM (task cap-128-ba2) |
| 2026-12-13T17:07:01.239Z | observation | software-engineer | high |  | # Engineer (cap086-dev): shared git stash race swapped work between the CAP-086 and CAP-128 worktrees; CAP-128 needs a restore |
| 2026-12-13T17:10:08.278Z | decision | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 build choices, deviations from plan 668803ba, and the E-1 to E-3 edits for the owner's signature |
| 2026-12-13T17:10:21.801Z | observation | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 code-complete on grugops/ticket-to-pr-CAP-128 at 8d595636 (lock-blocked: full runs outstanding) |
| 2026-12-13T17:10:21.846Z | observation | software-engineer | high |  | # Engineer (cap128-dev): CAP-128 runs as they ran; full runs lock-blocked (case B); criterion 4 and NFR-15 unsigned |
| 2026-12-13T17:10:21.883Z | observation | software-engineer | high |  | # Engineer (cap128-dev), risk (finding, unverified): `git stash` crosses worktrees; a CAP-128/CAP-086 stash race swapped uncommitted work (repaired, verified) |
| 2026-12-13T22:27:50Z | decision | orchestrator | high |  | Routing cap128-dev2 -> grugops-software-engineer-senior. |
| 2026-12-13T22:28:37.577Z | observation | software-engineer | high |  | # Engineer (cap128-dev2): stopped before the full runs; docs/commands.md changed on main (routing a8269ea8 report condition) |
| 2026-12-13T22:29:10Z | decision | orchestrator | high |  | Routing cap128-dev3 -> grugops-software-engineer-senior. Answer to d722432f: option 2, run on the merged tree. |
| 2026-12-13T23:54:42.344Z | observation | software-engineer | high |  | # Engineer (cap128-dev3): CAP-128 merged with main (batch 46) at 3f113aeb; both full runs green; criterion 4 and NFR-15 signed by run |
