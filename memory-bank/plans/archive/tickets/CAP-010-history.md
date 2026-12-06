# CAP-010 board notes history

Archived verbatim from memory-bank/plans/tickets/CAP-010.md on 2026-11-30 (ticket byte budget). Live notes continue in the ticket.

- 2026-11-28: Moved Ready -> In Analysis by the Orchestrator on BA/PM's gf-plan14 finding (note 20261128T224318Z-ba-pm-decision-61307837); System Analyst subtask cap-010-sa.
- 2026-11-28: System Analyst rows added to FEAT-002 (note 20261128T224848Z-system-analyst-observation-2557a825); four open codes/storage rules SA-C10-1..4 go to the Architect. Moved In Analysis -> In Design.
- 2026-11-28: Architect gf-arch22 ruled every open question (note 20261128T230138Z-architect-design-decision-73e13a53). Stays In Design, owner BA/PM, while BA/PM words the criteria (subtask gf-plan16); then the Ready for Dev check.
- 2026-11-28: BA/PM gf-plan16 criteria 16-20 added, re-sized L, Ready for Dev check PASS (note 20261128T230955Z-ba-pm-decision-3702b9fe). Moved In Design -> Ready for Dev; Tech Lead plans it together with CAP-015 (shared stored-version read function), CAP-015 first.
- 2026-11-28: Tech Lead plan gf-tl5 (note 20261128T234720Z-tech-lead-decision-7b741391): senior, sum 10, one PR. Waits in Ready for Dev for CAP-007, CAP-012 and CAP-015 to merge. Architect ratification of the default policy-check codes queued (gf-arch25).
- 2026-11-28: Architect gf-arch25 ratified the policy-check codes and stage order with corrections C1-C5 (note 20261128T235756Z-architect-design-decision-f190890a); the Tech Lead plan stands, its T3 tests gain the gf-arch25 case table.
- 2026-11-29: Pending fix for the Tech Lead at the next plan touch: plan lines naming field `instruments[i].sleeve` must read `[i].sleeve` (gf-arch25 C4; System Analyst note 20261129T000025Z-system-analyst-observation-f7613a7a).
- 2026-11-29: BA/PM gf-plan32: CAP-065 trigger 4 (S1) closed as no match (gf-sec1 section 5). Detail in context gf-plan32 (condensed by the Orchestrator for the ticket byte budget).
- 2026-11-29: BA/PM gf-plan35: criterion 21 added for Security/NFR R-a (note fa682477): `policy set` with an approval writes that instruction verbatim, the `{kind: policy, id}` item and `mode: chat` into its ledger entry, and CAP-012's replay helper returns 0 entries. Size, priority and the Ready for Dev check unchanged; the Tech Lead adds it to the test map at the next plan touch.
- 2026-11-29: BA/PM gf-plan36: criterion 22 added for Security G1 (note 431fd29b). Detail in context gf-plan36 (condensed by the Orchestrator for the ticket byte budget).
- 2026-11-29: Tech Lead plan refreshed (note f5c64622, supersedes 7b741391): sum 10, senior. Start rule: CAP-012 then CAP-072 and CAP-067 on main, the owner rules P1, and the Architect rules A1 (policy aliases, the 6 MiB policy shapes) and A2 (defaults). Replacement plan section pasted by the Orchestrator. BA/PM refreshes stale Dependencies lines (gf-plan43); Architect gf-arch42 queued after gf-arch41.
- 2026-11-29: BA/PM gf-plan43:
  - Stale scope and Dependencies lines struck with reasons (CAP-015 and CAP-066 on local main 58227f0; the G1 adopt-id route is now CAP-009).
  - The 7-item start rule added: CAP-012, then CAP-072, and CAP-067 on main; P1; A1 and A2; plus the R-067-2 peak-heap NFR target (gf-arch41), which the Tech Lead rule omits, for the Orchestrator to confirm.
  - Criterion 5 pinned to R-a's criterion-1 form.
  - Criterion 23 (`VERSION_TOO_LARGE`) added, "only if the owner approves P1".
  - Criteria 21 and 22 match R-a and G1.
  - The policy-half criterion waits for A1 (ii).
  - Ready for Dev check: PASS. Stays Ready for Dev, not dispatchable. It moves to In Design only if start items 1 to 4 hold while A1 is still not ruled.
- 2026-11-29: Orchestrator confirms BA/PM gf-plan43 start item 7 (the peak-heap NFR target, R-067-2, gf-arch41) as part of the start rule (cap-067 decision db8f3fc0).
- 2026-11-29: BA/PM gf-plan45 (gf-arch42): criteria 24 (policy half, shapes a/b/c at most 6291456 bytes) and 25 (aliases refused) added; start item 6 met; watch item shape (b) (1016-byte margin); P1, P2 owner-pending. Ready for Dev PASS.

## Archived 2026-12-01 by the Orchestrator (ticket byte budget)

- 2026-11-29: Start rule met (batch 7 a5ee32c; P1 approved; A1/A2; NFR-15). In Development, cap-010-dev (senior).
- 2026-11-29: Criterion 23 made unconditional (P1 owner-approved), wording per BA/PM gf-plan47 note 7d78e6c6.
- 2026-11-29: Blocked: waiting for CAP-075 to merge (now in its third round); then a rework round drops the parseBookNoAliases seam, resolves conflicts with CAP-074 and CAP-008, and adds criterion 26 if the owner approves P3. Moved In Development -> Blocked to free the slot.
- 2026-11-29: P3 owner-approved (note 0449f919); BA/PM gf-plan54 added criterion 26. The rework round after CAP-075 merges also drops the parseBookNoAliases seam and resolves conflicts with CAP-074 and CAP-008.
- 2026-11-29: Rework round: CAP-080 S80-1 (cap-080 note 401e7abd): policy set must not write when policy/ cannot be listed.
- 2026-11-29: CAP-082 (S80-1 fix in versions.ts) must merge before CAP-010.
