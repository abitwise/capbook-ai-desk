<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-026

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T23:20:21.049Z | decision | ba-pm | high |  | CAP-026: re-checked against main after CAP-024 landed (633230d0). Backlog -> Ready (Ready 4/8). Size M -> L (5), P1. Routing 5a0a3623. |
| 2026-12-13T23:33:17.053Z | decision | architect-design | high |  | Architect/Design ruling for CAP-026 D-26-1 (BA/PM note 4b40eea0; routing 0368ac79). Recorded as ADR-0030 decision 15 "(cap025-026-arch)", with a pointer in ADR-0026 Status. No owner item and no new code. |
| 2026-12-13T23:42:54.633Z | decision | tech-lead | high |  | # Tech Lead plan: CAP-026 Context pack engine (task cap026-tl) |
| 2026-12-13T23:44:30Z | decision | orchestrator | high |  | Routing cap026-arch2 -> grugops-architect-design. CAP-026 is In Design (Tech Lead 54a834bc). Rule on D-26-2 (`capdesk show <record>`: argument form, what it returns for a section a stored pack omitted, read class, refusal codes, the exact `## Omitted` line; ADR-0007 names the command; `kit/roles/portfolio-analyst.md:29` already tells agents to call it), D-26-3 (`## Omitted` past its 1 KiB reserve vs the NFR-07 budget, criterion 5), D-26-4 (second `context --run` for the same role in one run: overwrite vs refuse vs revision; NFR-03), D-26-5 (front-matter `subject` shape when `--subject` repeats; CAP-027 and CAP-034 QE G10). |
| 2026-12-13T23:58:48.750Z | decision | architect-design | high |  | # Architect/Design rulings for CAP-026 D-26-2 to D-26-5 (task cap026-arch2) |
