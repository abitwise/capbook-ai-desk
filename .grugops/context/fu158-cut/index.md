<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: fu158-cut

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:35:45Z | decision | orchestrator | high |  | Route BA/PM to cut FU-158-1 as its own ticket (next id, CAP-159): scripts/survey-timeouts.mjs fails its parse-count check (exit 1) because the it.each title at test/cli/cap086-qe.test.ts:223 spans several log lines; fix the parse so a multi-line title is counted, plus a fixture under test/fixtures/survey/ and a case in test/scripts/survey-parse.test.ts. Tech Lead sizing (note 337497c3): S, P2, no src change, likely mid; any change to an existing survey test assertion is an E-line. |
| 2026-12-14T22:40:29.462Z | decision | ba-pm | high |  | BA/PM fu158-cut (routing a443b2b1) done. FU-158-1 cut as **CAP-159**, placed in **Ready** (DoR PASS; Ready 6/8 -> 7/8, 7 rows recounted). Commit b1ce79a6 on grugops/planning: ticket `memory-bank/plans/tickets/CAP-159.md`, board row, and a back-reference line in CAP-158's Board notes (append only; no owner-approved text changed). S, P2 (Tech Lead 337497c3), EPIC-001, feature none. |
