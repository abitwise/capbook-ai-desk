# CAP-022 ticket history

Superseded history moved verbatim out of memory-bank/plans/tickets/CAP-022.md to keep it under its byte budget. Live notes continue in the ticket.

## Archived 2026-12-06 by BA/PM (cap-022-ba4; ticket byte budget)

Archived verbatim from memory-bank/plans/tickets/CAP-022.md on 2026-12-06 by BA/PM (context `cap-022`, subtask cap-022-ba4), while CAP-022 was In Security/NFR at candidate c0900a9. The ticket was 65068 bytes against the 65536-byte budget. Each line is as it stood in the ticket. Every line here is superseded by a later line that stays in the ticket.

### Dependencies (the df8f6f1 and 2026-12-01 status lines; superseded by the cap-022 BA/PM status line of 2026-12-06 at main 43bc461)

- (gf-plan91) Status at local main df8f6f1. Met: CAP-010, CAP-015 (and CAP-011, In UAT, merged there: the master reader). **Not met:** CAP-021 (Ready for Dev; it also brings the prices reader and `currency` on `Instrument`) and CAP-014 (Ready). **Design:** A-022-1 (Scope).
- (gf-plan93) Status 2026-12-01: CAP-021 and CAP-014 are In Development; this ticket starts when both have merged. A-022-1 is ruled (gf-arch85); no design item is open.

### Readiness (gf-plan3 to gf-plan93, 2026-11-27 to 2026-12-01; superseded by the cap-022 BA/PM DoR re-check of 2026-12-06)

Meets every Definition of Ready check (BA/PM, context `gf-plan4`). The rounding question was open when this pass began and the owner answered it during the pass (third decision set, item 1A, note 20261127T230124Z-orchestrator-decision-c9fc4373); the Architect recorded the rule in ADR-0002 rule 5 (context `gf-arch9`), and it is folded in as scope and criteria 10 and 11. Criteria 1 and 2 need the example book (CAP-014); the owner approved the preset (ADR-0027 accepted), so that is now a build dependency, not a decision. Pull after CAP-014. Revised 2026-11-27 by BA/PM (context `gf-plan3`) for ADR-0017: excess default `false` with no breach, the `PRICE_NEVER`/`FX_NEVER` rows, V over valued rows, the coverage count, ages by civil-day count and the strictly-greater stale rule. Revised again (context `gf-plan4`): the owner confirmed the stale reading (second decision set, item 5A), so criterion 3 is final; the cash-sleeve rule (ADR-0017 decision 8, criteria 8 and 9), the missing-head codes (ADR-0026, criterion 7) and the breach comparison rule (ADR-0002 rule 5, criteria 10 and 11) were added. Size raised from M to L: eleven criteria, the `toBasisPoints` helper and two new golden-file families. Not XL; if the Tech Lead sizes it XL, split the cash buckets and the cap at market into their own ticket. Re-checked 2026-11-27 by BA/PM (context `gf-plan5`) after ADR-0027 was accepted: CAP-014 now meets the Definition of Ready and fixes the example's designed state (one deliberate breach, `equity-em` on the relative band), checked here by criterion 12. Criterion 8 now names its drift band and held the one expectation that depended on owner question SA-Q45 (whether the `cash` sleeve is flagged on drift), then open; the default followed ADR-0017 decision 8 and the Orchestrator's recommendation (answered A on 2026-11-28, see below). Every Definition of Ready check still holds; size stays L; pull after CAP-014. Re-checked 2026-11-27 by BA/PM (context `gf-plan6`): when both head codes are listed, `errors[]` holds `POLICY_HEAD_NONE` before `POSITIONS_HEAD_NONE` (ADR-0026 as amended in context `gf-arch12`), scope and criterion 7. Every Definition of Ready check still holds; size stays L. Re-checked 2026-11-28 by BA/PM (context `gf-plan8`): the owner answered SA-Q45 with A (note 20261128T081349Z-orchestrator-decision-4cacb766, item 3): the `cash` sleeve is flagged on drift under its normal bands, as ADR-0017 decision 8 already says. Criterion 8 loses its open-question marker and keeps its expectation word for word; criterion 12 and the test notes say the same. No open owner question touches this ticket any more. Front matter `size` corrected from M to L, the size this ticket has recorded since context `gf-plan4`. Every Definition of Ready check holds; size L, priority P1; stays in Backlog (pull after CAP-014).

DoR re-check (gf-plan91), 2026-12-01, against local main df8f6f1. **Verdict: not ready; stays in Backlog.** Blocked by: (1) Architect design item A-022-1, binary64 range and precision (Scope): a book the writers accept can end `compute` in `INTERNAL_ERROR`, and no criterion can be written until the rule exists; (2) dependencies CAP-021 and CAP-014, both planned and in flight. Added: the rate used (gf-arch81), the CAP-021 prices reader, the P4 and NFR-15 lines, the built state; criteria 14 to 18. 18 criteria. Size stays L, at the top; if the Tech Lead sizes it XL, split the cash buckets and the cap at market out (as before). P1.

DoR re-check (gf-plan93), 2026-12-01, after the Architect's gf-arch85 ruling. **Verdict: PASS; Backlog -> Ready.** A-022-1 is ruled and folded in: the domain scope bullet, the stored-string lines in scope and criterion 4, and criteria 19 to 24. Every criterion names a number, a code, a message or a byte compare. The remaining dependencies, CAP-021 and CAP-014, are In Development; it starts only after both merge (as CAP-017 waits in Ready on CAP-021). No owner item: X1 (the conditional item in gf-arch85) is covered by owner decision 11 (gf-plan93 note). 24 criteria. Size stays L, at its top: the domain adds pure checks around figures this ticket already computes. If the Tech Lead sizes it XL, take the existing split (cash buckets and the cap at market out). P1.

### Board notes (2026-12-01; each is reflected in the BA/PM notes in contexts `gf-plan91` and `gf-plan93`)

- 2026-12-01: BA/PM gf-plan93: A-022-1 ruled (gf-arch85) and folded in; criteria 19-24 (domain, FIGURE_OUT_OF_RANGE, WEIGHTS_UNAVAILABLE, M = 0, stored strings); codes.test.ts +1 a declared owner test edit. DoR PASS, Backlog -> Ready; starts after CAP-021 and CAP-014 merge. 24 criteria, L, P1.
- 2026-12-01: BA/PM gf-plan91 DoR re-check at main df8f6f1: not ready, stays in Backlog. Blocked by Architect A-022-1 (binary64 range and precision; `formatAmount` throws at 1e21) and CAP-021, CAP-014. Criteria 14 to 18 added (direct pair, selection, read, P4, NFR-15). 18 criteria, L, P1.

## Archived 2026-12-06 by BA/PM (cap-022-ba5; R-022-2 fix round; ticket byte budget)

Archived verbatim from memory-bank/plans/tickets/CAP-022.md on 2026-12-06 by BA/PM (context `cap-022`, subtask cap-022-ba5), while CAP-022 was In Development for the R-022-2 fix round (owner decision d21d5905, Tech Lead plan e9f9a22b). The ticket was 65034 bytes during the edit, against the 65536-byte budget. Each line or fragment is as it stood in the ticket.

### Scope, registration: the E-1 line set at main 43bc461 (superseded by the post-CAP-017 lines in the cap-022-ba5 Scope bullet; signed in fde74343, re-declared for a new sign-off)

    - (cap-022 BA/PM, correction) At main 43bc461 the same file pins more than the count: the registry case (:153 title, :164 count 68, and the code-list spread at :165-178, which gains the new code's list) and the exact warning list in the "uses upper snake case" case (:368-375, which gains `WEIGHTS_UNAVAILABLE`). Each is part of the same declared edit and the same owner sign-off. The engineer note declares the lines as they stand at the build base, since another ticket may move them first.

### Test notes: the open timing question (answered by the Tech Lead in e9f9a22b; the cap-022-ba5 sentence in the ticket replaces it)

The last sentence of the (gf-plan91) test-notes paragraph:
Open for the Tech Lead plan, `UNKNOWN - verify`, not a blocker: how many prices files compute reads for one as-of (one per date on or before it, or fewer) and the wall time on a book with years of dates; no NFR sets a time target (`perf_p95_ms` is `n/a`).

### Test notes: the E-4 fragment at main 43bc461 (superseded by the post-CAP-017 line :188 in the cap-022-ba5 sentence)

`test/cli/book.test.ts` :171-181, one row for `compute` (E-4, Tech Lead addendum 791cabbe).

### Tech Lead plan, existing-test edits: the 43bc461 "Owner's name needed" list (E-1 to E-4 were signed in fde74343; E-1 and E-4 are re-declared in the R-022-2 fix round)

- **Owner's name needed before merge:**
  - E-1, `codes.test.ts`: :153 title, :164 68 to 69, the :165-178 spread plus a `CAP022` const, and the :368-375 warning list. Confirmed by a spike.
  - E-2 (new), `helper.test.ts`: :170 title, :172 and :188 (12 to 24). Measured failing; outside the 2026-11-30 sign-off. Criterion 13's "only" sentence then needs a BA/PM amendment.
  - E-3 (new, comments only): `helper.test.ts:26` and `contract.test.ts:53` spawn counts.
  - E-4 (new, addendum note 20261206T102147Z-tech-lead-decision-791cabbe), `test/cli/book.test.ts` :171-181: the pinned `DEFAULT_COMMANDS` list gains `["compute", true, false]` after :180. A registration spike found this the only such failure.

### Board notes (2026-12-06, Ready -> In Analysis to the owner's route (a) on criterion 26; each is reflected in its role's note in context `cap-022`)

- 2026-12-06 — Orchestrator: Ready -> In Analysis, routed to the System Analyst (task cap-022-sa), on the owner's approval in resume note 7cac7c66. Main 43bc461 (= origin/main) contains the build dependencies. DoR holds.
- 2026-12-06 — System Analyst (notes cea16935, e626cf85, 9c06eeba): In Analysis -> In Design. Architect: SA-Q70 cash buckets below floor, SA-Q71 unlabelled-excess breach and rounding, SA-Q72 `compute --json` data layout and prices= selection JSON, SA-Q73 prices files read. BA/PM after the rulings: SA-Q69 position = row or instrument, SA-Q74, SA-Q78, SA-Q79. Tech Lead: SA-Q75-77, SA-Q80.
- 2026-12-06 — BA/PM (context `cap-022`): SA-Q69 (position = one instrument across accounts; Needs-human confirm), SA-Q74 (proceed, no new code), SA-Q78 (criterion 9 band named: exactly 1 `drift_abs` breach), SA-Q79 (text line at 0.00; no exclusion line in `compute`) answered; ADR-0017 decisions 11 to 14 folded in. Criteria 6, 8, 9, 15, 17, 21, 22, 23 amended; 25 to 32 added. 32 criteria, L, P1. DoR PASS. Needs-human: SA-Q69 confirm; `check.test.ts` message edit sign-off.
- 2026-12-06 — Orchestrator: In Design -> Ready for Dev. Architect rulings fb7e9d14 and e7b1991a are folded by BA/PM 968f27e4 and de87b74c; 32 criteria, L (top), P1, DoR PASS at main 43bc461. Next: the Tech Lead plan (with SA-Q75-77 and SA-Q80). Owner: SA-Q69 confirmation (default: one instrument across accounts) and the check.test.ts :401 message sign-off.
- 2026-12-06 — Owner Olger accepted SA-Q69 (a position is one instrument summed across accounts) and signed the check.test.ts :401 message edit by name. Tech Lead plan dispatched.
- 2026-12-06 — BA/PM (cap-022-ba3): owner signed E-1 to E-4 (note fde74343). Criterion 13 now names E-2 (helper.test.ts :170, :172, :188) and E-3 (comments at helper.test.ts:26, contract.test.ts:53); the scope line and test notes list them. No other criterion changed; column unchanged.
- 2026-12-06 — Orchestrator: Ready for Dev -> In Development, grugops-software-engineer-senior (task cap-022-dev), branch grugops/ticket-to-pr-CAP-022 from local main 43bc461. Plan 4b30db7f + 791cabbe; test edits signed fde74343.
- 2026-12-06 — Candidate 641a23b on grugops/ticket-to-pr-CAP-022 (from main 43bc461); engineer gates green, 8617/8617, N=0 (notes 376cba6c, 1b335046, 5afa0384, e21f655a). Engineer flags criterion 26 partly met (policy set never emits EXCESS_LABELS_UNAVAILABLE at 43bc461). In Development -> In Review, QE task cap-022-qe.
- 2026-12-06 — QE BLOCKED_NEEDS_FIX at 641a23b (verdict 31bad0dc; gap 7f0096c9): 31/32 criteria met, gate green 8617/8617, N=0; test edits inside the signed lists (cfd24ca2). Criterion 26 not met for `policy set`: `plan()` in src/core/policy/commands.ts drops checkPolicyFile warnings at 43bc461. docs/commands.md, the excessWarnings docstring and the "all three commands" test title claim otherwise. Owner route pending: (a) fix in this ticket, or (b) BA/PM narrows criterion 26 and a follow-up ticket is opened. Either way, the false docs, docstring and title are corrected. Stays In Review until the route is chosen. Criterion 18 heap peak 1152-1280 MiB of 1536 (ec801afb), noted for CAP-023.
- 2026-12-06 — Owner chose route (a): fix criterion 26 in this ticket. In Review -> In Development, senior engineer task cap-022-r2 from 641a23b.

## Archived 2026-12-07 by BA/PM (cap-022-ba6; criterion 33 wording; ticket byte budget)

Moved verbatim from memory-bank/plans/tickets/CAP-022.md. Each item is superseded by the ticket text named in its heading.

### Acceptance criteria: criterion 33 as written in cap-022-ba5 (superseded by the cap-022-ba6 core-level wording; QE d13d5f69, Security/NFR 00327148)

33. (cap-022-ba5; ADR-0017 decision 14, R-022-2, Tech Lead e9f9a22b) **Given** a book with one held EUR instrument X in a one-sleeve policy and 64 `prices/<date>.yaml` files dated on the 64 consecutive days ending at the as-of, the file of day i (1 to 64) holding X's close "<i>.00", **when** `compute` runs, **then** it exits 0, `prices/` is listed exactly once, the run lists directories exactly as many times in total as the same book with 1 dated file, and X's selected close is "64.00" (the latest). The listing count is asserted; wall time is never asserted.

### Board notes (2026-12-04 to 2026-12-06, build base met to the owner's d21d5905 decision; each is reflected in its role's note in context `cap-022`)

- 2026-12-04 — Local main `18da678` contains the gated CAP-014 fixture and CAP-021 prices reader. The build-base dependencies are met.
- 2026-12-06 — Fix round cap-022-r2: candidate c0900a9 (one commit on 641a23b), policy set carries EXCESS_LABELS_UNAVAILABLE on dry run and apply; gates green 8619/8619, N=0 (notes 9a346ea7, 2234c4e0, 53cb484c). In Development -> In Review, QE task cap-022-qe2.
- 2026-12-06 — QE pass at c0900a9 (verdict e1c8758f): 32/32, gate green 8619/8619, N=0; test edits inside signed lists. policy set warning order is a criterion gap for the Architect (3579a368), not a defect; keeping the warning on a no-op meets criterion 26. In Review -> In Security/NFR (task cap-022-sec); Architect task cap-022-arch2 confirms the order.
- 2026-12-06 — Architect (cap-022-arch2, note 7e07b8a2) confirmed the policy set warning order as built at c0900a9 and recorded it in ADR-0026 gf-arch22 item 4. Apply: LOCK_BROKEN, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE. Dry run: OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE. The warning stays on a NO_CHANGE set. Criterion 26 needs no change. The repeated-id silent pick in compute (note 89d841d0) goes to follow-up CAP-128 (BA/PM cap-022-ba4).
- 2026-12-06 — Security/NFR PASS_WITH_RISKS at c0900a9 (be801775, 696dd516): no required fix. Owner items: LOW R-022-1 (unadopted hand-edited prices or instruments file used with only OUT_OF_BAND_PENDING), LOW R-022-2 (time grows with the square of the number of prices files; prices/ listed again per file, against ADR-0017 d14 "once"); compliance route (short check, or C5/CAP-068 covers it). Stays In Security/NFR.
- 2026-12-06 — Owner Olger (note d21d5905): R-022-1 accepted; R-022-2 fixed in this ticket (Tech Lead plan, then a Software Engineer); compliance covered by CAP-068 (C5). In Security/NFR -> In Development, task cap-022-tl3. Fix builds on local main after CAP-017 merges; codes.test.ts and book.test.ts lines re-declared for owner sign-off.
