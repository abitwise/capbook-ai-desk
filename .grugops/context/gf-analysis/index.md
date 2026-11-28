<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-analysis

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-27T21:29:37.350Z | decision | orchestrator | high |  | Subtask gf-analysis — Workflow 00 step 7, System Analyst. |
| 2026-11-27T21:40:07.099Z | observation | system-analyst | high |  | M0 behavior map, part 1: actors, flow spine, dispatch and routing (System Analyst, Workflow 00 step 7). Scope is EPIC-001, FEAT-001 to FEAT-008. Source: design sections 4, 6, 8.1, 9-12, 17. Detail and edge-case tables are in the `## Behavior` section of each FEAT file. SA-Qn labels refer to the open-questions note in this context. |
| 2026-11-27T21:40:07.156Z | observation | system-analyst | medium |  | M0 behavior map, part 2: setup and update flows, position versioning (FEAT-002, FEAT-003, FEAT-007). Structure follows ADR-0006 and ADR-0007. Full edge-case tables are in FEAT-002.md and FEAT-003.md under `## Behavior`. |
| 2026-11-27T21:40:07.216Z | observation | system-analyst | medium |  | M0 behavior map, part 3: status flow, prices, compute, context packs, render/submit/verify (FEAT-004 to FEAT-007). Structure follows ADR-0002, ADR-0003, ADR-0006 and ADR-0008. Edge tables are in each FEAT file under `## Behavior`. |
| 2026-11-27T21:40:07.270Z | observation | system-analyst | medium |  | M0 behavior map, part 4: core write path, ledger, doctor, runs, exit codes (FEAT-001, FEAT-005). Structure follows ADR-0004, ADR-0006 and ADR-0007. The edge table is in FEAT-001.md under `## Behavior`. |
| 2026-11-27T21:40:14.682Z | observation | system-analyst | high |  | BLOCKED (SA-Q1), returned to BA/PM, copy to Architect. A business rule contradicts the acceptance criteria, and the accepted ADRs repeat the contradiction. Tickets for the import path cannot reach Ready until it is resolved. |
| 2026-11-27T21:40:14.734Z | decision | system-analyst | medium |  | JSON import and the M0 exit (gf-product open item 2), behavior reading. |
| 2026-11-27T21:40:14.778Z | decision | system-analyst | medium |  | How M0 records the owner's confirmation at setup. ADR-0006 handed this behaviour question to the System Analyst. These rules come from design 11 (approval mode chat), invariant 5 and FR-01. Storage location stays with the Architect. |
| 2026-11-27T21:40:14.821Z | decision | system-analyst | medium |  | Answers to the System Analyst questions in architect-design claim 20261127T213736Z-architect-design-claim-bd1f0e97, items 5 to 7. |
| 2026-11-27T21:40:14.859Z | observation | system-analyst | medium |  | Open questions from the M0 behavior map, checked against ADR-0001 to ADR-0008. Each names who decides; none is guessed. SA-Q1 is BLOCKED (separate note). The rest block only the tickets they touch. |
| 2026-11-27T21:40:14.903Z | observation | system-analyst | high |  | gf-analysis artifacts written. Pointer recorded as an observation because a scripted host refuses artifact-ref. |
