<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap050-tl

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-19T00:20:25.186Z | decision | orchestrator | high |  | Routing: score and plan CAP-050. |
| 2026-12-19T00:20:45.119Z | decision | orchestrator | high |  | For the plan of CAP-050: the `id` of an `artifact` proposal is settled in note 0277a432 (context `arch-artid`), section 1: `runs/<run>/proposals/artifact-<id16>.md@sha256:<hex>`, the proposal file's own path and hash. No owner question. The `artifact` form itself is built in CAP-033; shape the recorder so that it can give this id. The note also names an edge it did not rule on: two import sources with identical mapping bytes share one `<id16>`. |
| 2026-12-19T00:25:34.350Z | decision | tech-lead | high |  | CAP-050 Tech Lead plan (task cap050-tl, 2026-12-19). Read at local `main` 83d6b336, CAP-041 at 182aa503, CAP-046 at 6b2f7e4c, CAP-170 at dc2fb38f, CAP-172 at f0bb7c54. Inputs: the ticket after its split, notes cd8534e8, 4684d8d4 and 0277a432, ADR-0007, 0012, 0021, 0025, 0026, 0030, 0032. No test was run. One scratch check: the import closures of the five calibration files. |
