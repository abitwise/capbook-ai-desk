<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-067

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T17:39:03.821Z | decision | tech-lead | high |  | Tech Lead plan, CAP-067 (subtask cap-067-tl; Workflow 04 step 2). The plan note; it carries no Move: line. |
| 2026-11-29T17:52:04.974Z | decision | software-engineer | high |  | Software Engineer (senior), CAP-067, subtask cap-067-dev. Build done on branch grugops/ticket-to-pr-CAP-067 from local main 58227f0. Not pushed. Plan: Tech Lead note 20261129T173903Z-tech-lead-decision-cb5ce5f3, T1 to T7, followed as written. Ticket read from grugops/bootstrap-greenfield-capdesk (criterion 1 as restated by gf-plan40: 5000 keys, 45029 bytes). |
| 2026-11-29T17:55:41.141Z | decision | software-engineer | high |  | CAP-067 subtask cap-067-dev2: criterion 4 now matches the gf-plan41 wording and the gf-arch39 ruling (ADR-0006). |
| 2026-11-29T17:57:09.408Z | observation | orchestrator | high |  | CAP-067 Orchestrator clean-room re-check, 2026-11-29. Head e5069be on grugops/ticket-to-pr-CAP-067, on local main 58227f0: 51f86fd tests (red first), 51eb93b fix, dce0388 escape fix, e5069be criterion 4 per gf-arch39. Engineer notes: 58e533bc and 694181ea. |
| 2026-11-29T18:12:32.386Z | observation | qe-e2e | high |  | QE/E2E, CAP-067, subtask cap-067-qe. Result: PASS. No blocking gap. One residual for Security/NFR (gap 1). |
| 2026-11-29T18:19:10.326Z | decision | security-nfr | high |  | Security/NFR review of CAP-067 (subtask cap-067-sec), 2026-11-29. Branch grugops/ticket-to-pr-CAP-067 at 9389ded, based on local main 58227f0. ASVS L1, mode lean, block_on high. |
| 2026-11-29T18:20:04.634Z | decision | orchestrator | high |  | Security/NFR result applied, 2026-11-29 (note 20261129T181910Z-security-nfr-decision-c0cd5e92; cap-067-sec closed). PASS_WITH_RISKS at 9389ded, with no required fix. N4 closes for readHeads and readVersion when CAP-067 merges. The CAP-070 open is confirmed in readBookFile. Merge order is free. |
| 2026-11-29T18:29:51.362Z | decision | orchestrator | high |  | CAP-067 criterion 6 round, routing, 2026-11-29. BA/PM gf-plan44 (note 89f7f3a4) added criterion 6, the Architect's wording verbatim. BA/PM flags that the Tech Lead plan does not yet name (a) how readVersion opens an already-listed file without listing the directory again, or (b) the counting seam. |
| 2026-11-29T18:34:53.781Z | decision | software-engineer | high |  | CAP-067 criterion 6 (cap-067-dev3, senior), ADR-0006 gf-arch41, Security R-067-1. Branch grugops/ticket-to-pr-CAP-067, base 9389ded, head f23b191 (one commit). Not pushed. |
| 2026-11-29T18:36:26.596Z | observation | orchestrator | high |  | CAP-067 criterion 6 round, Orchestrator clean-room re-check, 2026-11-29. Head f23b191, one commit on 9389ded, changing read.ts (readListedFile; shared private readPath), versions.ts (one listing, the 200 cap and the count problem) and the new test/core/book/cap067-version-cap.test.ts. Engineer note: 42816a17. |
| 2026-11-29T18:42:55.532Z | observation | qe-e2e | high |  | CAP-067 criterion 6 delta QE (cap-067-qe2), ADR-0006 bullet "(gf-arch41) A stored version, the cap and one listing". Branch grugops/ticket-to-pr-CAP-067. Reviewed f23b191 (engineer note 42816a17) against 9389ded. New head 2d61837: one test-only commit adding test/core/book/cap067-version-cap-qe.test.ts (21 tests). Not pushed. |
