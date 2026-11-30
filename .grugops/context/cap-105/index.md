<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-105

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T18:38:57.705Z | decision | tech-lead | high |  | Tech Lead plan, CAP-105, subtask cap-105-tl, 2026-11-30. Base: local main 898d3c3 (CAP-097 merged at d82815c). Plan branch `grugops/ticket-to-pr-CAP-105` from 898d3c3; the engineer creates it in its own worktree. The plan builds on ADR-0011 "Remedy hints" gf-arch67 (H1, G2), Alternatives, Consequences and Rollback (gf-arch67), the gf-arch58/gf-arch64 rule and the count of four; Architect note e35e945b (context gf-arch67); CAP-097 Security/NFR note a406d14a (H1) and QE note d000e758 (G2); owner-decisions note f620ae8d item 5 (E-1 to E-6 signed by name). |
| 2026-11-30T18:54:25.352Z | decision | software-engineer | high |  | Software Engineer (mid) hand-off, CAP-105, subtask cap-105-dev, 2026-11-30. Branch `grugops/ticket-to-pr-CAP-105` from local main 898d3c3, head 7b0e5fc, two commits, built per Tech Lead note 010f393f (T1 red, T2 one fix commit, T3 gates). Texts from ADR-0011 gf-arch67 H1 and G2, byte for byte. |
| 2026-11-30T19:13:14.748Z | decision | qe-e2e | high |  | QE/E2E verdict, CAP-105, subtask cap-105-qe, 2026-11-30. **PASS_WITH_GAPS** (no gap above LOW). Branch `grugops/ticket-to-pr-CAP-105`, QE head b3a4e49 (engineer head 7b0e5fc plus one QE commit, a new test file only; never on main, not pushed). Base local main 898d3c3. Reviewed against ADR-0011 "Remedy hints" gf-arch67 H1 and G2, the ticket's criteria 1 to 9, Tech Lead note 010f393f and engineer note f948ae41. uid 1000, Node v26.12.1, Linux. |
| 2026-11-30T19:17:26.035Z | decision | software-engineer | high |  | QE gap Q105-1 closed on grugops/ticket-to-pr-CAP-105, new head 462e5d9045c827b6517154e250dedbcfe60ddebd (one commit on b3a4e49). Comment and title text only, in test/helpers/cap097.ts and test/cli/cap097-hints.test.ts: |
