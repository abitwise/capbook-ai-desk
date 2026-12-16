<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap153-qe3

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16T17:39:40.677Z | decision | qe-e2e | high |  | **PASS_WITH_GAPS** (CAP-153 QE re-check of F2 at 0f69d42e). F2 is closed for every static import, export-from and require form tried, and F1 stays fixed. The open gaps are all LOW. **By the letter of the routing rule "a form that cannot be found must throw", some eval, `new Function` and path-escape forms do not throw** (gap 1). I rate them LOW because nobody writes them by accident. If the Orchestrator wants that rule held strictly, gap 1 goes back to the engineer. |
