---
id: 20261206T101933Z-tech-lead-observation-fb7e5b60
kind: observation
by: tech-lead
at: 2026-12-06T10:19:33.136Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - ADR-0002
  - ADR-0017
  - NFR-01
  - NFR-15
  - 20261206T075314Z-system-analyst-observation-9c06eeba
  - 20261206T080253Z-architect-design-decision-e7b1991a
  - 20261206T081027Z-ba-pm-decision-de87b74c
supersedes: 
seal: sha256:364656ca230f4c9eeb96f097546ce7f1161e618f4ef7f480e3b586dd2d60b570
---

Tech Lead, subtask cap-022-tl, 2026-12-06. CAP-022 measurements behind the plan (note 2 of 2; the plan is note 1). All runs used a detached scratch worktree of main 43bc461 (removed after), Node v26.12.1, Linux with 24 cores, vitest project "light", no coverage. Nothing was committed, and no file in the repository was changed.

SA-Q80, THE 24-RUN MATRIX AGAINST THE EXISTING TIMEOUTS
- Method: test/helpers/determinism.ts LOCALES set to ["en_US.UTF-8", "de_DE.UTF-8", "sv_SE.UTF-8", "tr_TR.UTF-8"], nothing else changed. The whole light suite (289 files, 8339 tests) ran at 12 runs and again at 24.
- Result at 24 runs: 5 failures, all in test/determinism/helper.test.ts and all length pins. None is a timeout.
  - In the signed set: :29, :38, :51.
  - Outside it: :172 (toHaveLength(12), the "each of the 12 runs" case at :170) and :188 (Array.from({ length: 12 })).
  - Every other assertDeterministic caller passed unchanged.
- Under the full light suite, per test, from 12 runs to 24, against the timeout:
  - contract.test.ts "NFR-01: the same bytes": 9.3 s to 20.7 s, of 60 s;
  - positions-diff.test.ts "the built bin ...": 8.3 to 17.5 s, of 120 s;
  - cap062-qe.test.ts "the built bin ...": 8.6 to 15.6 s, of 120 s;
  - contract-qe-r2.test.ts "repeated --as-of ...": 6.3 to 13.9 s, of 60 s;
  - contract-qe.test.ts "--help text ...": 6.3 to 11.6 s, of 60 s;
  - helper.test.ts "fails on a timeout": 2.5 to 5.0 s, of 60 s.
  - The ratio is 2.0 to 2.2.
- The six files alone: worst 3.6 s to 7.3 s. Suite wall time: 51.9 s at 24 runs.
- macOS CI, from the green run 47569299649 at 43bc461 (job 145828190104, node 26.x / macos-latest, 12 runs):
  - cap062-qe 8.34 s and positions-diff 7.13 s (120 s timeouts);
  - contract.test 5.19 s, contract-qe-r2 3.59 s, contract-qe 3.44 s and helper timeout 2.44 s (60 s timeouts).
  - At the measured 2.2 ratio the projections are 18.3, 15.7, 11.4, 7.9, 7.6 and 5.4 s, each at or below 19% of its timeout.
  - The Ubuntu leg of the same run is close: 4.7 to 7.5 s.
- The per-child spawn timeout (30 s, runAcrossEnvs) is per run, so the run count does not change it.
- Conclusion: no timeout edit is needed. Confidence medium-high. The macOS proof is UNKNOWN - verify until the CAP-022 branch runs on CI.
- Locale axes, with LANG/LC_ALL set and only en_US installed in glibc here:
  - sv-SE is live: 1234.5 prints "1 234,5", and collation sorts å/ä/ö after z.
  - tr-TR resolves as the default locale, but in these probes its number format equals de-DE's. On Node 26.12.1, "i".toLocaleUpperCase() with no argument gave "I" under tr_TR.
  - So tr_TR adds a resolved-locale axis but no differing output in these probes. FYI for the Architect (ADR-0002 gf-arch68); not a CAP-022 change.

CRITERIA 21 AND 26 EDIT SETS, BY SPIKE
- Spike: WEIGHTS_UNAVAILABLE added to src/core/codes.ts with a docs Codes row, and the check.ts message changed to the d11 text. Then codes.test.ts, contract-qe.test.ts, test/core/policy/* and test/cli/policy.test.ts were run.
- Failures, exactly these:
  - codes.test.ts :164 (count 68 against 69);
  - codes.test.ts :370 (the warning list, :368-375);
  - check.test.ts :397 (the :401 message).
- The :165-178 spread fails next once the count passes, and the :153 title names the code groups. That matches BA/PM's corrected set.
- Nothing else pins the old message: grep finds only src/core/policy/check.ts:214 and check.test.ts:401. test/cli/policy.test.ts:262 checks the code only.
- The docs table tests (codes.test.ts:386, contract-qe.test.ts:201) pass with a well-formed row in code-unit order. That row is last, after VERSION_TOO_LARGE.

ADR-0017 d14 WALL TIME (measured, never asserted; perf_p95_ms is n/a)
- Method: a scratch script on main's built dist reads as d14 does: listDir prices/ once; filter real dates at or before the as-of; readPricesFile per file, ascending; keep the latest close per instrument and the latest rate per X/EUR pair. Files were written with buildPricesFile, one per day from 2016-01-01.
- Results:
  - 365 files, 20 closes and 3 rates each: 0.51 s;
  - 1825 files (5 years): 1.68 s;
  - 3650 files (10 years): 4.08 s, about 1.1 ms per file;
  - 3650 files with 100 closes and 10 rates each: 14.6 s, about 4.0 ms per file.
- Kept state: 23 and 110 entries. Heap used: 45-86 MiB. maxRSS: 160-207 MiB.
- So the time grows with the number of dated files and their size, while memory stays flat (NFR-15 holds).
- A book with years of daily manual prices costs seconds per compute. A prices index or cache stays out of scope (d14 "Cost"); this is recorded for the owner and a later ticket.

PRECEDENT FOR ONE PR
- Integration merges at main: CAP-010 merged 32 files and 5063 insertions in one PR (2f28161). CAP-011 merged 21 files (df8f6f1) and CAP-021 14 (1455df4).
- The CAP-022 plan is about 30 files, so it fits one PR.

OVERLAP (for merge order)
- The CAP-017 ticket lists changes to src/core/codes.ts, test/core/codes.test.ts (its O-1 to O-10), docs/commands.md and vitest.config.ts (its O-11).
- CAP-127 (In UAT) changes only .github/workflows/ci.yml and test/build/test-totals-ci.test.ts. CAP-126 changes no test.
