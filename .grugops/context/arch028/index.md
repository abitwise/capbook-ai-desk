<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: arch028

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-19T13:19:48.315Z | decision | orchestrator | high |  | Routing: Architect looks at the Desk Lead pack's budget and order. |
| 2026-12-19T13:42:34.925Z | decision | orchestrator | high |  | Addition from QE (note 7881bebb, context `cap028-qe`): with a digest and a profile of 2500 bytes each, the whole inbox is already omitted with only 2 open unknowns, not 10. The table is in that note. |
| 2026-12-19T13:42:46.439Z | decision | orchestrator | high |  | Addition from Security (note b17350c0, context `cap028-sec`, S28-3): one very long unknown also pushes the whole inbox, with both counts, out of the pack. An answer that keeps the counts in every pack closes that risk too. |
| 2026-12-19T13:45:28.312Z | decision | architect-design | high |  | arch028: the Desk Lead's inbox counts. Recommendation plus a draft for the owner. No ADR, ticket, code or test was changed. |
