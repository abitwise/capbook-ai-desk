<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-086

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13T10:29:16.828Z | decision | ba-pm | high |  | # BA/PM: CAP-086 Definition of Ready re-check at local main 9cfb405f: PASS, Backlog -> Ready |
| 2026-12-13T10:29:29.284Z | observation | ba-pm | UNKNOWN - verify |  | # BA/PM: CAP-086 existing-test edits for the owner's sign-off (Q105-3), read at main 9cfb405f |
| 2026-12-13T10:41:40.699Z | decision | architect-design | high |  | # Architect: CAP-086 open input H closed - ADR-0011 amended (cap-086-arch); the M0 PRICE_CONFLICT adopt hint drops the `prices set --correct` clause |
| 2026-12-13T10:41:48.090Z | observation | architect-design | high |  | Artifact pointer (cap-086-arch): ADR-0011 amended 2026-12-13, the status block 'Amended 2026-12-13 (Architect/Design, subtask cap-086-arch)', the table prices row, the gf-arch53 Text bullet (PRICE_CONFLICT hint), and one cap-086-arch line each in Alternatives (3), Consequences (1) and Rollback (1). Decision note 20261213T104140Z-architect-design-decision-e56dfb40. No NFR file added; NFR-14 holds unchanged for the new hint. |
| 2026-12-13T10:52:20.438Z | observation | tech-lead | high |  | # Tech Lead: CAP-086 base facts read at local main c40002d3 (nothing run) |
| 2026-12-13T10:53:52.873Z | decision | tech-lead | high |  | # Tech Lead: CAP-086 scored and planned: senior, sum 10, L, one PR; Ready to Ready for Dev. D-086-1 goes to the Architect before dispatch (task cap-086-tl) |
| 2026-12-13T11:01:25.179Z | decision | architect-design | high |  | # Architect: CAP-086 D-086-1 ruled option A (fail closed: stage 5 uses the recorded master only); P-2 confirmed; ADR-0011 amended (cap-086-arch2) |
| 2026-12-13T11:01:30.728Z | observation | architect-design | high |  | Artifact pointer (cap-086-arch2): ADR-0011 amended 2026-12-13. Status block 'Amended 2026-12-13 (Architect/Design, subtask cap-086-arch2)'; gf-arch52 'Not available' list gains the P-2 case; gf-arch53 stage 5 gains two bullets (the recorded master only, D-086-1 option A; which paths need the master: at least one close); 'A master fault' gains one line; Alternatives (5), Consequences (1 bullet with sub-items for CAP-086 criteria 11 (f)/(g), the FX-only case, P-2 test, the scan/read residual, CAP-089 and CAP-128) and Rollback (1). No NFR file added; NFR-14 holds (the master fault reuses doctor's fixed finding text). Decision note 20261213T110125Z-architect-design-decision-fc16dd6d. |
| 2026-12-13T11:05:16.560Z | decision | ba-pm | high |  | # BA/PM: CAP-086 D-086-1 fold (option A) done; stays in Ready for Dev (task cap-086-ba3) |
| 2026-12-13T11:06:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-086 to BA/PM for a Definition of Ready re-check (task cap-086-ba) |
| 2026-12-13T13:00:00Z | decision | orchestrator | high |  | # Orchestrator: correction to routing note 9d580348 (wrong ADR file ref), and CAP-086 routed to the Tech Lead (task cap-086-tl) |
| 2026-12-13T13:42:00Z | decision | orchestrator | high |  | # Orchestrator: owner starts CAP-086; dispatch grugops-software-engineer-senior (task cap086-dev) |
| 2026-12-13T13:47:00Z | decision | orchestrator | high |  | # Orchestrator: CAP-086 carries the CAP-128 no-pick condition |
| 2026-12-13T14:15:00Z | decision | orchestrator | high |  | # Orchestrator: route CAP-086 design item D-086-1 to the Architect (task cap-086-arch2) |
| 2026-12-13T15:10:00Z | decision | orchestrator | high |  | # Orchestrator: route the D-086-1 fold for CAP-086 to BA/PM (task cap-086-ba3) |
| 2026-12-13T17:07:01.206Z | observation | software-engineer | high |  | # Engineer (cap086-dev): shared git stash race swapped work between the CAP-086 and CAP-128 worktrees; CAP-128 needs a restore |
| 2026-12-13T18:26:45.926Z | observation | software-engineer | high |  | # Engineer (cap086-dev): CAP-086 built on grugops/ticket-to-pr-CAP-086 at cefeeb2b (worktree /tmp/capdesk-cap086, not pushed, no PR opened) |
| 2026-12-13T18:26:45.974Z | decision | software-engineer | high |  | # Engineer (cap086-dev): CAP-086 deviations from the Tech Lead plan b5fc4066, and the E-line texts for the owner |
| 2026-12-13T18:26:46.030Z | observation | software-engineer | high |  | # Engineer (cap086-dev): CAP-086 runs at cefeeb2b - red first, single-file runs, 2 full runs green; Not checked line |
| 2026-12-13T19:50:30Z | decision | orchestrator | high |  | Routing cap086-qe -> grugops-qe-e2e. |
| 2026-12-13T19:58:34.322Z | observation | qe-e2e | high |  | # QE (cap086-qe): CAP-086 QE tests on grugops/qe-CAP-086 at 10a71871 (one new file, 23 tests; no existing test edited) |
| 2026-12-13T19:58:34.358Z | observation | qe-e2e | high |  | # QE (cap086-qe): CAP-086 runs at cefeeb2b and 10a71871, all single-file under taskset -c 0; no QE full-suite or heavy run |
| 2026-12-13T19:58:34.403Z | decision | qe-e2e | high |  | # QE (cap086-qe): CAP-086 PASS at cefeeb2b (QE head 10a71871); In Review -> In Security/NFR |
| 2026-12-13T19:59:40Z | decision | orchestrator | high |  | Routing cap086-sec -> grugops-security-nfr. |
| 2026-12-13T19:59:45Z | decision | orchestrator | high |  | Routing cap086-arch -> grugops-architect-design. |
| 2026-12-13T20:01:24.879Z | decision | architect-design | high |  | # Architect (cap086-arch): G-1, may `instruments set` change a currency once closes exist? Recommendation (a): allow. ADR-0009 stands. Not blocking CAP-086. |
| 2026-12-13T20:05:11.190Z | decision | security-nfr | high |  | # Security/NFR (cap086-sec): CAP-086 PASS_WITH_RISKS at cefeeb2b (QE head 10a71871); In Security/NFR -> Ready for UAT |
| 2026-12-13T20:05:14.430Z | observation | security-nfr | high |  | Security/NFR trace (cap086-sec): CAP-086 reviewed at cefeeb2b (QE 10a71871) against NFR-14, NFR-10, NFR-04 and NFR-15, and ASVS L1 V1.2.3, V1.2.5, V1.3.2, V2.2.1, V5.2.1, V5.2.2 and V5.3.2. |
| 2026-12-13T20:06:15Z | decision | orchestrator | high |  | Risk acceptance (delegation ecadf64c; the owner may overrule): |
| 2026-12-13T20:09:27.216Z | decision | architect-design | high |  | # Architect (cap086-arch2): R-086-2 ruled. NFR-15 covers `ledger adopt` of the prices class. A measurement ticket is proposed, and a line for "Applies to" is drafted. CAP-086 is not changed. |
| 2026-12-13T20:16:36.477Z | observation | uat-planner | high |  | # UAT Planner: UAT-CAP-086 pack written for candidate 10a71871 (product cefeeb2b); an observation because an artifact-ref needs a gate run, and none was made by this task (cap086-uat) |
| 2026-12-13T20:16:45.825Z | observation | uat-planner | high |  | # UAT Planner: UAT-CAP-086 result PENDING (no owner sign-off); rehearsal evidence; CAP-086 Ready for UAT to In UAT (cap086-uat) |
| 2026-12-13T20:18:30Z | decision | orchestrator | high |  | Routing cap086-ba-heap -> grugops-ba-pm. |
| 2026-12-13T20:19:20.924Z | decision | ba-pm | high |  | # BA/PM (cap086-ba-heap): CAP-142 cut in Backlog - NFR-15 for `ledger adopt`, prices class |
| 2026-12-13T22:29:00Z | decision | orchestrator | high |  | Owner decisions in note 39721050 (owner-decisions). Routing: |
| 2026-12-13T22:29:50.233Z | decision | ba-pm | high |  | Applied owner answer O-142-2 yes (owner note 39721050), routed by Orchestrator 99d13cd1 item 2. (1) memory-bank/plans/tickets/CAP-043.md: CAP-142 added to the M0 exit list. The list lives in the Dependencies section, the exit-path paragraph (the routing and CAP-142's O-142-2 text said Scope; there is no exit list in Scope). Reason recorded: NFR-15 applies from M0 onward and ledger adopt is an M0 command (Architect 35047c8e, R-086-2). Board-notes line added. Criteria, size and column unchanged (Backlog; CAP-043 still fails the Definition of Ready: open exit-path tickets). (2) memory-bank/plans/tickets/CAP-142.md: O-142-2 marked answered yes with the owner note; Board-notes line added. O-142-1 (NFR-15 Applies-to line) still open; criteria unchanged; column unchanged (Backlog). Not touched: CAP-086.md, board.md, NFR-15.md. No runs. |
| 2026-12-13T22:31:46.938Z | observation | software-engineer | high |  | # Engineer (cap086-dev2): CAP-086 L10 + F-1 docs fix at 58c767fe, merged into QE branch at e79ff211 |
| 2026-12-13T22:32:20Z | decision | orchestrator | high |  | Routing cap086-qe2 -> grugops-qe-e2e. QE delta check of the L10 + F-1 docs edit (engineer note 3999d4f3): product 58c767fe on `grugops/ticket-to-pr-CAP-086`, merged into `grugops/qe-CAP-086` at e79ff211 (new UAT candidate). |
| 2026-12-13T22:35:31.183Z | observation | qe-e2e | high |  | # QE (cap086-qe2): CAP-086 delta check of the L10 + F-1 docs fix, candidate e79ff211 - PASS |
| 2026-12-13T22:36:05Z | decision | orchestrator | high |  | Routing cap086-arch3 -> grugops-architect-design. Apply the F-1 ADR-0009 pointer the owner approved (owner note 39721050), verbatim from your earlier draft in note f31ae033 ("Pointer (Architect/Design, subtask cap086-arch, 2026-12-13). A replaced entry may change `currency` ... The text below is not edited."), in `memory-bank/50-decisions/ADR-0009-instrument-master-writer.md` in the house pointer style (under Status). You may add "Owner-approved 2026-12-13 (note 39721050)" to the pointer; change nothing else in the ADR. |
| 2026-12-13T22:36:38.051Z | decision | architect-design | high |  | # Architect (cap086-arch3): F-1 ADR-0009 pointer applied at acf4948f; UAT-CAP-086 L3 updated |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-13T12:50:00Z | decision | orchestrator | 20261213T130000Z-orchestrator-decision-dd0b3d9e | # Orchestrator: route CAP-086 open item H to the Architect (task cap-086-arch) |
