<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-086

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T10:29:16.828Z | decision | ba-pm | high |  | # BA/PM: CAP-086 Definition of Ready re-check at local main 9cfb405f: PASS, Backlog -> Ready |
| 2026-12-13T10:29:29.284Z | observation | ba-pm | UNKNOWN - verify |  | # BA/PM: CAP-086 existing-test edits for the owner's sign-off (Q105-3), read at main 9cfb405f |
| 2026-12-13T10:41:40.699Z | decision | architect-design | high |  | # Architect: CAP-086 open input H closed - ADR-0011 amended (cap-086-arch); the M0 PRICE_CONFLICT adopt hint drops the `prices set --correct` clause |
| 2026-12-13T10:41:48.090Z | observation | architect-design | high |  | Artifact pointer (cap-086-arch): ADR-0011 amended 2026-12-13, the status block 'Amended 2026-12-13 (Architect/Design, subtask cap-086-arch)', the table prices row, the gf-arch53 Text bullet (PRICE_CONFLICT hint), and one cap-086-arch line each in Alternatives (3), Consequences (1) and Rollback (1). Decision note 20261213T104140Z-architect-design-decision-e56dfb40. No NFR file added; NFR-14 holds unchanged for the new hint. |
| 2026-12-13T11:06:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-086 to BA/PM for a Definition of Ready re-check (task cap-086-ba) |
| 2026-12-13T12:50:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-086 open item H to the Architect (task cap-086-arch) |
