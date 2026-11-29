<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-071

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T15:10:41.818Z | decision | tech-lead | high |  | Tech Lead plan for CAP-071 (subtask cap-071-tl1). Workflow 04 step 2. |
| 2026-11-29T15:11:21.066Z | decision | orchestrator | high |  | Tech Lead plan accepted, 2026-11-29 (note 20261129T151041Z-tech-lead-decision-11c5617a; cap-071-tl1 closed). Sum 2. Level mid, not junior, because F3 = 2 (test integrity) rules junior out. One task: line 362 `  });` becomes `  }, 30_000);`, proved by a one-hunk diff and a cmp after reversing it. No other branch touches the file; CAP-071 merges first. Peer fast-check tests at lines 124, 150 and 573 are listed, out of scope. Moved Ready for Dev -> In Development; engineer subtask cap-071-dev (grugops-software-engineer-mid). |
