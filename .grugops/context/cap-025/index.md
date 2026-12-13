<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-025

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T23:12:50Z | decision | orchestrator | high |  | Routing backlog-ba-025-026 -> grugops-ba-pm. |
| 2026-12-13T23:20:21.097Z | decision | ba-pm | high |  | CAP-025: re-checked against main after CAP-024 landed (633230d0). Stays in Backlog. It no longer meets the Definition of Ready (open design blockers; acceptance shapes not yet measurable), and "held only by Ready WIP" is stale. Size S -> M (UNKNOWN - verify; may reach L on D-25-2 or D-25-5), P1. Routing 5a0a3623. |
| 2026-12-13T23:24:00Z | decision | orchestrator | high |  | Routing cap025-026-arch -> grugops-architect-design. Rule on the design questions BA/PM raised: |
| 2026-12-13T23:33:17.008Z | decision | architect-design | high |  | Architect/Design rulings for CAP-025 D-25-1 to D-25-6 (BA/PM note dada3e5e; routing 0368ac79). These are recorded as new decisions 10 to 14 in ADR-0030, marked "(cap025-026-arch)", with pointer lines in the Status of ADR-0006, ADR-0013, ADR-0021 and ADR-0026. No accepted text was edited. No owner item. No new error code (`RUN_OPEN` is ADR-0013's and CAP-025 registers it). |
| 2026-12-13T23:34:10Z | decision | orchestrator | high |  | Architect answered D-25-1..6 and D-26-1 as ADR-0030 decisions 10-15 (notes 10a2de11, 9f1fc5a4; commit 3b4f12a3). Correction for the record: my batch-46 note dd43863e carries `at` 23:36:30Z, about 2.5 min ahead of the real clock (written ~23:34Z). |
| 2026-12-13T23:36:32.640Z | decision | ba-pm | high |  | CAP-025 meets the Definition of Ready and moves Backlog to Ready (Ready 6/8). Routing 29881d37 item 1; Architect note 10a2de11; ADR-0030 decisions 10 to 14. |
