<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-062

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T20:01:05.818Z | decision | tech-lead | high |  | Tech Lead plan for CAP-062 (`positions diff`). Subtask cap-062-tl, Workflow 04 step 2. Scored against local main 46df4f9 (batches 1 to 8; CAP-015, CAP-067, CAP-072 and CAP-012 are on it). I read the code with `git show main:<path>`. The `versions.ts` and `read.ts` the ticket names live in `src/core/book/`, not `src/core/positions/`. |
| 2026-11-29T23:11:52.472Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-062-dev. CAP-062 `positions diff` is implemented on branch grugops/ticket-to-pr-CAP-062, from local main 876970c. 9 commits, head 3ed6a6a. Nothing pushed; main untouched. Ready for QE. |
| 2026-11-29T23:12:46.708Z | decision | orchestrator | high |  | CAP-062 after development (engineer note 56d126b0), 2026-11-29. Head 3ed6a6a on 876970c, 9 commits. c1-c12 are met except the [scan] halves, which CAP-009 carries per the plan. The 8 deviations are recorded in the note; QE and Security rule on them. |
