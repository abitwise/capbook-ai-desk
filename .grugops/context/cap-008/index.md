<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-008

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-28T22:56:19.987Z | observation | system-analyst | medium |  | System Analyst, CAP-008 analysis (subtask cap-008-sa), 2026-11-28. Input: the BA/PM gf-plan14 gaps for CAP-008 (note 20261128T224318Z-ba-pm-decision-61307837, section CAP-008, items a to f); CAP-007 QE gap 9 (note 20261128T221424Z-qe-e2e-observation-1490b1b5) as routed by the Tech Lead re-plan (note 20261128T222004Z-tech-lead-decision-82060276). Read against the design (sections 9, 10.4, 10.5), ADR-0004 ("doctor", steps 2 and 5, gf-arch21 items 1 to 4), ADR-0006 (gf-arch21 "What init writes", "Not layout files"), ADR-0007 (Output, gf-arch15 data-slot rule, gf-arch17/18 cap, exit codes), ADR-0011, ADR-0020 (rule 1, gf-arch21 interim) and ADR-0026 (gf-arch10 order, gf-arch15 "Reading an input file"). For behaviour as built I read the CAP-007 branch (grugops/ticket-to-pr-CAP-007, head 790cf24): src/core/book/ledger.ts (parseLedger throws on a torn line, returns [] for an empty file), open.ts (notABook: statSync follows a link, isFile), git.ts (commit scope by HEAD ledger line count), lock.ts (the guard exists only during a break and is removed in finally). No ADR, code, ticket or board row was edited. |
| 2026-11-28T22:57:03.225Z | observation | orchestrator | high |  | CAP-008 System Analyst pass done (note 20261128T225619Z-system-analyst-observation-6d029a38): FEAT-001 doctor rows mapped; SA-C08-1..10 need Architect rulings. In Design is at its WIP limit (2/2: CAP-010, CAP-015 under gf-arch22), so CAP-008 stays In Analysis and goes to the Architect when a design slot frees. No board move. |
| 2026-11-29T00:02:35.076Z | decision | tech-lead | high |  | Tech Lead plan, CAP-008 `doctor` (Workflow 04 step 2), subtask gf-tl6, 2026-11-29. |
| 2026-11-29T00:03:31.196Z | decision | orchestrator | high |  | Sequencing decision (Orchestrator, owner delegation tenth set: low impact), 2026-11-29, on the CAP-008 plan (note 20261129T000235Z-tech-lead-decision-6bcd448b). |
