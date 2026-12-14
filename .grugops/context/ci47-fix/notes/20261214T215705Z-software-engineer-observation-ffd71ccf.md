---
id: 20261214T215705Z-software-engineer-observation-ffd71ccf
kind: observation
by: software-engineer
at: 2026-12-14T21:57:05.243Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - ci run 49391720817
supersedes: 
seal: sha256:a96db2f6410131dc22f194f9c7df250bad1fcc92217c88bbf9b8b6de69864ba0
---

**Run 49391720817 (main 4df0d28f, before the fix): FAILURE.** Ubuntu passed. macOS failed: 2 of 378 files, Duration 3125.50 s.
- `cap133-qe-entry-lifetime` dry run: `[1200]`. This is the same V8 compile-job root as in decision 5c452563, and CI47 E-2 fixes it. The master-lifetime file passed on this run, which confirms the result depends on timing.
- `cap128-qe`: 4 TestTimeoutErrors at 5000 ms. Three are E-3 rows: compute 5814, policy validate (head) 6543 and policy validate <file> 6592. The fourth is E-5, at 6836. T was resized from this run: E-5 is now 15_000, and E-9 was added (commit 56964ba6).
- The CAP-112 join of this run's macOS log against the fixed tree (56964ba6 minus E-9 at the time) found these UNDECLARED calls outside this fix's scope. Each needs its own CAP-112 ticket or a fold:
  - run.test.ts:399 (3176 ms);
  - out-of-band-write.test.ts:356 (2856);
  - cap060-gap2.test.ts:123 (2842, also 3220 in run 1);
  - compute.test.ts:793 (2687);
  - cap008-doctor-qe2.test.ts:423 (2555);
  - run-faults.test.ts:96 (2506 in run 1).

  policy.test.ts:912 is CAP-144 E-1, and doctor.test.ts:164 is CAP-144 E-5. The parse count check MISMATCHES again, on the multi-line "doctor is clean" title.
