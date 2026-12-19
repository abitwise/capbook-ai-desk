<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap040-arch

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-18T23:57:25.615Z | decision | orchestrator | high |  | Routing: rule on finding F3 of the CAP-041 code review, before CAP-040 is planned. |
| 2026-12-19T00:01:14.039Z | decision | architect-design | high |  | **F3 is a real fault, and CAP-040 already holds the fix.** Ruling 650d0a12 (context `arch-followups`) stands and needs no change. I checked it again at 182aa503. CAP-041 does not change. The rest of CAP-040 fits the code, with one gap for the owner (OQ-040-1) and one open behaviour that I rule on below (a second harness). |
