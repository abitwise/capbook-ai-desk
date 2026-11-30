<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-082

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T00:17:04.163Z | decision | tech-lead | high |  | Tech Lead, subtask cap-082-tl, CAP-082 (S80-1: a store folder that cannot be listed refuses). Workflow 04 step 2. Inputs: ticket CAP-082, BA/PM 5fa0d0f7 (gf-plan56), Security 401e7abd (S80-1 with the 0300 probe) and Orchestrator f25e7eb0 (context cap-080). No Architect note exists or is needed: Security named the fix direction, the message text exists in scan.ts:136, and the FILE_MODIFIED shape naming a folder already exists (the gf-arch41 count problem uses `file: <kind>`). Code read with git show on local main ba6a8ac and on the main + CAP-062 merge tree 2c978b1. Read-only: no code, board, ticket or queue edit, no commit, no test run. |
| 2026-11-30T07:59:03.756Z | decision | software-engineer | high |  | Software Engineer (mid), subtask cap-082-dev, CAP-082 (S80-1). Branch grugops/ticket-to-pr-CAP-082 from aba623a. Head d6fe986 (3 commits: 5224759 red tests, be42efe fix, d6fe986 test-helper narrowing). |
| 2026-11-30T08:08:08.340Z | decision | qe-e2e | high |  | QE/E2E, subtask cap-082-qe, CAP-082 (S80-1). Branch grugops/ticket-to-pr-CAP-082, reviewed at d6fe986, QE head 7b1f876 (1 commit added: test/core/book/cap082-qe.test.ts, test only, no production code touched). Inputs: ticket CAP-082, Tech Lead d987c83c, Software Engineer a9fdc7b6. |
