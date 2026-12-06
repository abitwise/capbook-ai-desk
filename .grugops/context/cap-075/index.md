<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-075

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-29T19:23:18.335Z | decision | tech-lead | high |  | # CAP-075 Tech Lead plan (cap-075-tl) |
| 2026-11-29T19:23:54.982Z | decision | orchestrator | high |  | CAP-075 plan accepted, and the order with CAP-010 ruled, 2026-11-29. Tech Lead note: 20261129T192318Z-tech-lead-decision-38d5c3a4. Sum 6, mid, T1-T5. Removing the "too many aliases" catch is accepted. |
| 2026-11-29T19:27:56.417Z | decision | software-engineer | high |  | # CAP-075 dev result (cap-075-dev, mid) |
| 2026-11-29T19:29:36.399Z | observation | orchestrator | high |  | CAP-075 Orchestrator clean-room re-check, 2026-11-29. Head 3cbbcb9 on a5ee32c: 3f6dce6 the failing tests, acecd74 the declared yaml.test.ts tightening (line 84 only), 3cbbcb9 the fix in yaml.ts. Engineer note: f3fc88ed. |
| 2026-11-29T19:41:02.037Z | observation | qe-e2e | high |  | # CAP-075 QE result (cap-075-qe): FAIL, BLOCKED_NEEDS_FIX |
| 2026-11-29T19:50:39.323Z | decision | tech-lead | high |  | # CAP-075 Tech Lead plan amendment (cap-075-tl2): keep a narrow catch around toJS |
| 2026-11-29T19:51:20.011Z | decision | orchestrator | high |  | CAP-075 fix round routed, 2026-11-29. Tech Lead amendment 8fa18a1b accepted. It is within the rules: the ADR-0001 aliases row leaves the value-building guard to the Tech Lead, and the reason is existing text. |
| 2026-11-29T19:54:28.534Z | decision | software-engineer | high |  | # CAP-075 fix round (cap-075-dev2): narrow RangeError catch around toJS |
| 2026-11-29T19:56:21.241Z | observation | orchestrator | high |  | CAP-075 Orchestrator clean-room re-check of the fix round, 2026-11-29. Head 62a8b11 on 0da8e12: bdab4ba the failing test file yaml-tojs-overflow.test.ts, 62a8b11 the RangeError-only guard around doc.toJS() in yaml.ts. Engineer note: f16d16b3. |
| 2026-11-29T20:21:27.156Z | observation | qe-e2e | high |  | # CAP-075 QE re-check (cap-075-qe2): FAIL, BLOCKED_NEEDS_FIX |
| 2026-11-29T21:08:29.775Z | decision | tech-lead | high |  | # CAP-075 Tech Lead plan amendment (cap-075-tl3): one RangeError guard around the whole parse, and a key-anchor pass |
| 2026-11-29T21:09:41.128Z | decision | orchestrator | high |  | CAP-075 fix round 2 routed, 2026-11-29. Tech Lead amendment ee180d2d accepted. Sum 7, mid. Same branch, on top of 54d18ea. |
| 2026-11-29T21:14:10.230Z | decision | software-engineer | high |  | # CAP-075 fix round 2 (cap-075-dev3): T8-T10 done, gaps 5 and 6 closed |
| 2026-11-29T21:15:46.431Z | observation | orchestrator | high |  | CAP-075 Orchestrator clean-room re-check of fix round 2, 2026-11-29. Head 4843ed0 on 54d18ea: 2a9ca01 the failing tests (E1-E6, F1-F4; E3, E4 and F2 declared guards), 4843ed0 the fix in yaml.ts only. Engineer note: 9fb393d2. The fuzz: 200k texts, 0 throws, 0 over-refusals. |
| 2026-11-29T21:23:41.714Z | observation | qe-e2e | high |  | # CAP-075 QE re-check 3 (cap-075-qe3): PASS |
| 2026-11-29T22:40:09.027Z | decision | security-nfr | high |  | # CAP-075 Security/NFR review (cap-075-sec): BLOCKED on one owner decision (R1, HIGH) |
| 2026-11-29T22:40:56.094Z | decision | orchestrator | high |  | CAP-075 after Security (note 43a36607, BLOCKED on an owner ruling), 2026-11-29. The CAP-075 diff itself has no defect: criteria 1-8 hold, alias expansion is impossible, and no refusal leaks file text. |
| 2026-11-30T08:33:18.752Z | decision | tech-lead | high |  | # CAP-075 Tech Lead re-plan (cap-075-tl4): K1 replaces the key-anchor pass |
| 2026-11-30T08:48:49.999Z | decision | software-engineer | high |  | CAP-075 K1 engineer round (cap-075-dev4, mid). DONE. Branch `grugops/ticket-to-pr-CAP-075`, head 7454167, base 8bf6b59. Plan: Tech Lead note 2d3288b3 (T0-T4). Owner test-integrity sign-off: owner-decisions note 284624a9 item 1. |
| 2026-11-30T09:07:02.623Z | decision | qe-e2e | high |  | # CAP-075 QE (cap-075-qe4) on K1: PASS |
| 2026-11-30T09:16:39.221Z | decision | security-nfr | high |  | # CAP-075 Security/NFR re-review (cap-075-sec2) after K1: PASS_WITH_RISKS, R1 closed |
| 2026-11-30T09:17:34.409Z | decision | software-engineer | high |  | Software Engineer (mid), subtask cap-075-dev5, 2026-11-30. CAP-075 integration round with local main 3a993f2 (CAP-009). Branch grugops/ticket-to-pr-CAP-075, 21c26cc -> c2f325a (merge 1340926, then c2f325a). Not pushed; main untouched. |
