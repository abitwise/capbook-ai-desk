---
id: 20261130T151250Z-orchestrator-decision-f620ae8d
kind: decision
by: orchestrator
at: 2026-11-30T15:12:50.010Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-097
  - CAP-094
  - CAP-103
  - CAP-105
  - CAP-104
  - CAP-106
  - CAP-022
  - CAP-107
  - CAP-099
  - CAP-102
supersedes: 
seal: sha256:14d33dfd0cc500763da9c9c28412aba7d61d8172b63a95fce53208b30a00f5c3
---

Owner decisions, 2026-11-30 (verbatim: "all recommended sign-offs: yes"). It covers exactly the sign-offs listed in the Orchestrator's last report. Every one was recommended yes, and R-4 option (a). Each covers the named lines only. Any other existing-assertion change still needs the owner's sign-off by name.

Not covered: the push. origin/main is still 3c2a883 and local main is 3b1fe93, so In UAT stays 4/4 and batch 27 waits for the push. The Mac run (18:00) is not covered either.

1. CAP-010 rework, A1-A4: yes (Tech Lead note 9f44fe04).
   - A1 book.test.ts:153-161
   - A2 book.test.ts:202-206
   - A3 codes.test.ts:137/147/148-160/266-271
   - A4 test/helpers/ledger-replay.ts:12-58
   CAP-010's start condition is met: CAP-094 is past QE, A1-A4 are signed, and a senior slot is free.
2. CAP-097, the three further lines: yes. They are adopt.test.ts:102, the adopt.test.ts:141 title, and ledger-adopt.test.ts:89. ab23d00 and 56bcada stay, and CAP-097 merges at 56bcada.
3. CAP-094 C4: yes. G1 stays MEDIUM until CAP-103 Part A is on local main.
4. CAP-103:
   - Part B (weights b-e, gf-arch65): yes. Part B ships with Part A.
   - A-1 to A-3: yes.
   - B-1 and B-2: yes. They come with Part B, as recommended.
5. CAP-105 E-1 to E-6, the six value-only expected-hint lines: yes.
6. CAP-104 E-1 to E-3: yes. They are step2a.test.ts:97, step2a.test.ts:131, and the cap080-qe.test.ts fixture step after :425. T4 21debd2 stays.
7. CAP-106: the CAP-101 control `"i".toLocaleUpperCase()` leaves `controls` and becomes a refused case. Yes.
8. CAP-022: test/determinism/helper.test.ts run counts go from 12 to 24 at :28-30 and :36-38, and from 6 to 12 at :51. Yes.
9. CAP-107 Part B E-1 to E-5, the CHAIN_HINT value: yes.
   - E-1 test/cli/doctor.test.ts:221
   - E-2 test/cli/doctor.test.ts:369
   - E-3 test/cli/out-of-band-read.test.ts:164
   - E-4 test/core/book/rule-f.test.ts:47-48
   - E-5 test/core/book/scan.test.ts:357
   Part B ships with Part A.
10. R-1, the AGENTS.md:85 gate command (CAP-099 Security fe3a2acf): yes, a rule change. It applies once CAP-099 is on local main. The scribe writes the CAP-099 gate form (`--reporter=./test/helpers/skip-guard.ts` plus the JSON-derived `--skip-count`).
11. R-4, doctor criterion 23's order claim (QE G5, CAP-099): option (a), rename the title, with no assertion change. It is folded into CAP-102.
