<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-082

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T00:17:04.163Z | decision | tech-lead | high |  | Tech Lead, subtask cap-082-tl, CAP-082 (S80-1: a store folder that cannot be listed refuses). Workflow 04 step 2. Inputs: ticket CAP-082, BA/PM 5fa0d0f7 (gf-plan56), Security 401e7abd (S80-1 with the 0300 probe) and Orchestrator f25e7eb0 (context cap-080). No Architect note exists or is needed: Security named the fix direction, the message text exists in scan.ts:136, and the FILE_MODIFIED shape naming a folder already exists (the gf-arch41 count problem uses `file: <kind>`). Code read with git show on local main ba6a8ac and on the main + CAP-062 merge tree 2c978b1. Read-only: no code, board, ticket or queue edit, no commit, no test run. |
