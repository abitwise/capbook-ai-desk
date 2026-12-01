<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-011

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T21:21:27.357Z | decision | tech-lead | high |  | Tech Lead plan, CAP-011, subtask cap-tl-batch1, 2026-11-30. Planned against origin/main 569920f, local main 102e203 and the CAP-010 branch head 6892f04 (`grugops/ticket-to-pr-CAP-010`), with `git show`/`git grep` only (no worktree, no probe, no suite, no YAML parse). Inputs: ADR-0009; ADR-0006 "instruments.yaml" and "The book's instruments.yaml, the bound" (gf-arch42, gf-arch50 line, gf-arch57 measurement) and "unknowns.yaml"; ADR-0026 VERSION_TOO_LARGE row and section (gf-arch39, gf-arch50), gf-arch25 C5; ADR-0007 Output (gf-arch18, gf-arch42 cut line); ADR-0001 rows "YAML aliases", "YAML parse work (P4)", "Heavy-child test harness" (gf-arch72); ADR-0002 rule 4; gf-plan69 merge order (CAP-103). |
| 2026-12-01T16:18:08.337Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-011-dev, 2026-12-01. CAP-011 built on branch grugops/ticket-to-pr-CAP-011, base 2f28161 (local main, CAP-010 and CAP-103 merged), head 57131e9. Not pushed, not merged. Plan: Tech Lead note bf0353d5 (cap-tl-batch4), T0 to T8. |
| 2026-12-01T17:08:31.660Z | decision | qe-e2e | high |  | QE/E2E, subtask cap-011-qe, 2026-12-01. CAP-011 on grugops/ticket-to-pr-CAP-011, base 2f28161, head 57131e9 (13 commits), reviewed detached at 57131e9. Inputs: the ticket (criteria 1-23, gf-plan79), the Tech Lead plan (note bf0353d5), the engineer note 54d9778a, ADR-0009 and ADR-0026 gf-arch76, NFR-15. The Security/NFR reviewer owns threats and NFR ratings. This note covers the criteria and the tests. |
| 2026-12-01T17:44:40.033Z | decision | software-engineer | high |  | Software Engineer (senior), subtask cap-011-fix, 2026-12-01. CAP-011 back from review: Security F1 and F2 required, R1-R3 accepted (owner, in session); QE R1 (adopt 6a4466a). Branch grugops/ticket-to-pr-CAP-011 rebuilt on base 2f28161, from 104bf51, with the owner commit kept last. Head: 8da22d8. |
