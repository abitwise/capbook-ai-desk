<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap030-dev

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:22:10Z | decision | orchestrator | high |  | Dispatch CAP-030 (render computed blocks for the M0 kinds) to grugops-software-engineer-senior per Tech Lead plan effb19b4 (context cap-030). Blockers cleared: D-030-1 ruled option A by the owner (ADR-0002 rule 4 and ADR-0034 decision 1b, Architect commit c0cf52d9, note 9a123a1c in cap030-arch2); D-030-2 accepted; CAP-023 merged into main at 39210dba (batch 48). Cut the branch grugops/ticket-to-pr-CAP-030 from current local main. E-1 (book.test.ts registry +7 rows) and E-2 (out-of-band-read.test.ts timeouts, CAP-112 rule) are planned E-lines awaiting the owner's signature; no other existing test edits without listing them. Full-suite and heavy runs need the suite lock (held by the gate queue until ~00:10Z); report lock-blocked runs instead of waiting. |
| 2026-12-14T22:51:12.344Z | observation | software-engineer | high |  | # Software engineer (cap030-dev): branch, files and tests for CAP-030 (artifact pointer recorded as an observation: a scripted host refuses artifact-ref without a gate run, workflow 16) |
| 2026-12-14T22:51:12.393Z | decision | software-engineer | high |  | # Software engineer (cap030-dev): CAP-030 choices and deviations from the Tech Lead plan |
| 2026-12-14T22:51:12.426Z | observation | software-engineer | high |  | # Software engineer (cap030-dev): CAP-030 commands run, lock-blocked runs, Not checked |
