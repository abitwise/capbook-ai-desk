---
id: 20261213T164738Z-software-engineer-decision-74c770b0
kind: decision
by: software-engineer
at: 2026-12-13T16:47:38.203Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - branch:grugops/ticket-to-pr-CAP-024
  - 20261213T141000Z-orchestrator-decision-b5839104
  - 20261213T132333Z-software-engineer-observation-7cf3db71
  - 20261213T130155Z-tech-lead-decision-984a3f62
  - NFR-15
  - test/helpers/book.ts
supersedes: 
seal: sha256:ca4f5622d6f87b0ba0b12a0e1dbe1c22ccf52d99c6160cd0a527bd9f668d059e
---

# Engineer: CAP-024 cap024-dev2 choices: c20 in one test; c19 timeouts left at the 60_000 cap and not split

- **c20 as one test, not three.** The plan (984a3f62) has three `it`s in order on one book. The shared helper `test/helpers/book.ts` removes every temp book in a global `afterEach`, so no book can outlive one test. Changing that helper would touch every test file that uses it. Criterion 20 itself reads "an addition refused at the reserve, then `run finish` succeeds on the same run", so (a), (b) and (c) now run in that order in one test. Each child still records its own maxRSS and wall line. The `beforeAll` stays.
- **c19 timeouts at 60_000, not split.** The plan says: over 60000, split the step and report. The c19 test is one `run start` child (about 22 s alone under one core); it cannot be split, so the Tech Lead must rule on c19 in any case (compute-heap's whole test has 600_000). Splitting only the c19 builder (about 16.7 s) would rewrite the fixture script, whose positions, policy and ledger steps share ids, and it would need a heap run the plan did not budget, without closing the finding. Both stay at 60_000, the cap, and are reported to the Tech Lead. Measured margin to 60_000: 2.7x for the test, 3.6x for the hook.
- **Invisible characters.** The full run's `invisible-chars.test.ts` caught raw U+202E and U+200B in the new `run.test.ts`. They are escapes now. The strings the test builds are byte-identical.
- One extra pair of full runs was used after the red pair, as allowed. No further runs.
