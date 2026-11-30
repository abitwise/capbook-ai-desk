<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-009

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T01:00:42.688Z | decision | tech-lead | high |  | Tech Lead, subtask cap-009-tl2, 2026-11-30. Re-score and final plan for CAP-009. It replaces the provisional plan in note 20261130T003010Z-tech-lead-decision-a1757f4f (sum 11, F2 = 2). Everything in that note that is not changed here still stands: carried items, floor, NFR list, Security list. |
| 2026-11-30T01:17:13.991Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-009-dev, 2026-11-30. Branch grugops/ticket-to-pr-CAP-009 (based on ba6a8ac). Plan: Tech Lead note b4663efc. Outcome: STOPPED during C1 discovery. One test outside the planned integrity classes flips. Per the dispatch rule I edited no existing test and did not continue. |
| 2026-11-30T01:18:06.373Z | decision | orchestrator | high |  | Orchestrator ruling on the CAP-009 C1 stop (engineer note ce8dff28; WIP head 1d37129), 2026-11-30. This is a Tech Lead-level move under the owner's delegation. |
| 2026-11-30T02:01:07.463Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-009-dev2, 2026-11-30. Branch grugops/ticket-to-pr-CAP-009, head 2c1ca22, based on ba6a8ac. Plan: Tech Lead note b4663efc. Previous engineer: note ce8dff28. Ruling followed: Orchestrator 05e38e5f. Outcome: C1, C4-T11, C3 and C2-T5 done, each green and committed. STOPPED, waiting for batches 15 and 16 on local main: `git log main --oneline -3` shows ba6a8ac at the top, so CAP-062 is not there. Not pushed. main untouched. |
| 2026-11-30T02:02:08.142Z | decision | orchestrator | high |  | Orchestrator ruling on CAP-009 dev2 (engineer note dbe42264; head 2c1ca22), 2026-11-30. These are Tech Lead-level moves under the owner's delegation. |
| 2026-11-30T02:27:22.025Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-009-dev3, 2026-11-30. The gf-arch54 tasks that do not need batch 15 (Architect note gf-arch54/e1ded031, Orchestrator routing gf-arch54/f01bce0b; ADR-0002, ADR-0004 and ADR-0011 lines marked gf-arch54). Branch grugops/ticket-to-pr-CAP-009, from 2c1ca22 to 354b30f. Main was not merged (batch 15 is not on main yet). |
| 2026-11-30T08:04:12.257Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-009-dev4, 2026-11-30. The CAP-009 integration round (Tech Lead plan note b4663efc, "Branch base and merge point"; Orchestrator 7fdd0ffa). Branch grugops/ticket-to-pr-CAP-009, from 354b30f to df23edd. Not pushed; nothing on main. |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-11-30T00:30:10.991Z | decision | tech-lead | 20261130T010042Z-tech-lead-decision-b4663efc | Tech Lead, subtask cap-009-tl, 2026-11-30. CAP-009 (out-of-band edits: `ledger adopt` and the step 2a pending-edit check, ADR-0011). Code read with `git show main:` at local main ba6a8ac: src/core/book/{scan,chain,doctor,writer,git,read,open,config,approval,paths}.ts, src/cli/{main,commands,index}.ts, src/core/codes.ts, test/helpers/{ledger-replay,book}.ts, and the list of write-path and read-command tests. Also read: CAP-009.md, ADR-0004 (gf-arch24, 29, 45, 48 lines), ADR-0005 rule 5, ADR-0011, ADR-0012 items table, ADR-0024, ADR-0026 (refusal order, gf-arch10, gf-arch13, gf-arch26), FEAT-001. Notes read: cap-008 316927bd, 7165ad66, 7702dfdf, 5db0f63f, 511a6494; gf-arch48 23d9a205 and 2463fa21; cap-078 bf9d6bd2 and 1395c53b; cap-062 3f740d8c, 56d126b0, 2b1baf00 and 9b6af4e8; cap-010 063a3f62 and the CAP-010 branch replay helper diff; cap-080 941a6030. The cap-009 context was empty. Nothing was run: this was a read-only plan, and the QE load check is running on this host. No board, ticket, queue or code edit was made, and nothing was committed. |
