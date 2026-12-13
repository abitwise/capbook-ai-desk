<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-128

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T10:57:16.117Z | observation | architect-design | high |  | # Architect: CAP-128 code read at local main c40002d3 (the evidence behind the ruling; answers the ticket's two UNKNOWN - verify items) (task cap-128-arch) |
| 2026-12-13T10:57:21.626Z | decision | architect-design | high |  | # Architect: CAP-128 ruled R1. `readMaster` refuses a master that repeats an `id` with one FILE_MODIFIED, and every reader inherits that. ADR-0006/0026/0014/0007 amended, pointers in ADR-0009/0011 (task cap-128-arch) |
| 2026-12-13T13:45:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-128's DoR blocker (the R1 or R2 ruling) to the Architect (task cap-128-arch) |
