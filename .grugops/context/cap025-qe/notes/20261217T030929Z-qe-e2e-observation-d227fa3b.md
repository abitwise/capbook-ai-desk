---
id: 20261217T030929Z-qe-e2e-observation-d227fa3b
kind: observation
by: qe-e2e
at: 2026-12-17T03:09:29.045Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - S24-2
  - S25-1
  - NFR-10
  - NFR-14
  - 67099f97
  - 02ca4702
  - cf5e3492
  - edfa5572
supersedes: 
seal: sha256:ee2ee310ee7645cfa31727e22b283e129290053ffb16958741c9164847f37fec
---

QE/E2E on CAP-025 at 67099f97: PASS_WITH_GAPS. Criteria 1 and 3 to 23 are met; 2 moved to CAP-026. No open product defect of blocking severity.
- S25-1 is closed. QE saw the same fault at d939ee78 on its own. At 67099f97 the cases of note cf9c8234 section 1 behave as ruled, and each refusal leaves every book file and HEAD unchanged.
- Runs (taskset -c 0, one worker): final light run at edfa5572, 51 files, 1140/1140, 0 skipped: the run, book, codes, build and QE tests. Criteria 19 and 20 of run-heap passed under the suite lock at d939ee78; the author ran the file 3/3 at 67099f97. Lint and typecheck clean.
- Real processes: 8 rounds of 3 starts at once give 1 run; 8 rounds of finish and abandon at once give 1 close and 1 ledger entry.
- Planted faults: 42, not counting one with no effect on the fixtures. The existing and author tests catch 26 and miss 16. The QE tests catch all 16. One of them, a failed run treated as open, was planted at both heads and counts twice.
- The 16: start after a failed run; started_at in RUN_OPEN and finished_at of an abandon taken from the wrong time (2); the hash match in a verdict item (2); a trimmed reason; verified_artifact with one PASS of two; the hash form (2); an empty artifact in outcome_reasons; the order of the two reason checks; a second positional on abandon; in findOpenRun, text order, failed as open, 5-digit numbers and the other workflows (4).
- QE tests: 02ca4702 (cap025-qe, cap025-race-qe), edfa5572 (cap025-open-run-qe). E-9: cf5e3492. Merge of the ticket branch: 328d6ad6.
Gaps:
- LOW, text mode: `run start` without --json prints RUN_OPEN but not which run is open; the id and started_at are only in `data`. ADR-0013 says it names the run.
- LOW, accepted residual of decision 12: an open run under a closed newer one is not seen by run start.
- LOW, from before this ticket: the beforeAll of run-heap criterion 20 declares 10_000. Log timestamps put its hosted maximum at up to 5.9 s (inferred, hooks are not printed), so the CAP-112 rule would give 15_000.
- No T1 at 67099f97 or later. A T1 is needed before landing.
- The merge with CAP-026 conflicts in 5 files at d939ee78 (docs/commands.md, codes.ts, run/commands.ts, book.test.ts, codes.test.ts).
Not checked: hosted macOS; the merged behaviour with CAP-026; the cost of walking thousands of empty folders; a real submit, verdict and gated store end to end.
