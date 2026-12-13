<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-023

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T00:20:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-023 to BA/PM for a Definition of Ready re-check (task cap-023-ba) |
| 2026-12-13T10:14:26.546Z | observation | ba-pm | high |  | # BA/PM: what CAP-022 shipped, read at local main 723a7d89, against CAP-023 |
| 2026-12-13T10:14:26.598Z | decision | ba-pm | high |  | # BA/PM: CAP-023 DoR re-check at local main 723a7d89 — not ready, stays in Backlog (blocked by Architect A-023-2) |
| 2026-12-13T10:33:54.888Z | decision | architect-design | high |  | # Architect: A-023-2 ruled in ADR-0017 decision 15 (amendment cap-023-arch); CAP-023 back to BA/PM |
| 2026-12-13T10:33:54.935Z | observation | architect-design | high |  | # Architect: artifact pointer, ADR-0017 amended (cap-023-arch), and the existing tests it moves |
| 2026-12-13T11:50:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-023 design item A-023-2 to the Architect (task cap-023-arch) |
