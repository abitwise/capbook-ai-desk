<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch56

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T02:49:57.899Z | decision | architect-design | high |  | Architect/Design, subtask gf-arch56, 2026-11-30. CAP-092: init into a target directory that cannot be written. Sources: CAP-092 (open design point), BA/PM note 20261130T024523Z-ba-pm-decision-7ea85845 (context gf-plan60), my gf-arch55 ruling 20261130T024035Z-architect-design-decision-e8d11f37. Code read on local main ba6a8ac (init.ts, git.ts, docs/commands.md) and on grugops/ticket-to-pr-CAP-087 b822b09 (read.ts errnoOf, cap087-qe.test.ts). Only ADR-0026 edited (lines marked "(gf-arch56)"). No ticket, board, queue or code touched; nothing committed. |
| 2026-11-30T02:50:34.442Z | decision | orchestrator | high |  | Routing after gf-arch56 (Architect note 76727483), 2026-11-30. The ADR-0026 lines marked gf-arch56 are accepted, within the rules. A target that cannot be written gives INIT_TARGET_NOT_EMPTY, exit 2: an accessSync W_OK check as the last check of step 5, before mkdir and gitInit, with the message `cannot write to the target directory (<ERRNO>): <dir>` and a fixed hint. |
