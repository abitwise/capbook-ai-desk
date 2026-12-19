<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap168-mac

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-19T13:57:33.948Z | decision | orchestrator | high |  | Routing: CAP-168 fails on macOS. Diagnose first, then propose the fix. |
| 2026-12-19T14:01:16.724Z | observation | software-engineer | high |  | CAP-168 on macOS: the size limit did not stop the append. The test's set-up is at fault, not the product. The new commit does not turn macOS green; an owner decision is needed (below). |
