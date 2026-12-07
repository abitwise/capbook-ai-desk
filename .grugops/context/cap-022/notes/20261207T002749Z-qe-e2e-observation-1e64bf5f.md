---
id: 20261207T002749Z-qe-e2e-observation-1e64bf5f
kind: observation
by: qe-e2e
at: 2026-12-07T00:27:49.202Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T235547Z-software-engineer-claim-d1826085
  - 20261206T235621Z-orchestrator-decision-b8318763
  - ADR-0017
  - R-022-2
  - 20261206T222703Z-ba-pm-decision-19e020d9
  - test/core/compute/prices-listing-once.test.ts
supersedes: 
seal: sha256:8bba75d743b755bff3c0883530af92c9228f0c13f43c0982fa15aef1680e9a7f
---

QE/E2E, subtask cap-022-qe3. Criterion 33 and the re-check of criteria 1-32 at 5636c17e. Scratch probes, not committed: /tmp/claude-1000/s/303344377090/scratchpad/qe3/probes/qe3-diff.test.ts (23 cases), qe3-strace.test.ts, qe3-time.test.ts, run with their own vitest config so the gate never saw them. OLD = 5636c17e with src/core/prices/file.ts taken from c0900a97 and rebuilt (detached scratch worktree, removed after); NEW = 5636c17e as built. Synthetic data only.

Criterion 33 (test/core/compute/prices-listing-once.test.ts, T2): MET as written and as BA/PM bound it to T2 (19e020d9).
- The test's book matches the Given: one EUR instrument X, one sleeve "core", 64 files on the 64 days ending 2026-11-27, day i holding "<i>.00". It asserts ok, prices/ listed exactly 1 time, total readdirSync equal to the 1-file book's, and close "64.00". No wall-time assertion; the 60 s is a kill bound.
- In the gate it passed in 4642 ms (under coverage and load).
- Mutation checks (each run of the file alone): the c0900a97 reader -> red "expected 65 to be 1"; an extra listDir per date in readLatestPrices -> red "expected 137 to be 11" (the total check catches a non-prices re-listing); dates read newest-first -> red on the "64.00" check. So all three assertions bite.
- Through the built bin: the 64-file book exits 0 with X close "64.00" dated 2026-11-27, stdout byte-identical to OLD.
- Under strace (openat with O_DIRECTORY, the whole `capdesk compute --json` process tree), compute's own read now opens prices/ once and then each file by name, with no root or prices/ re-listing between files. OLD showed the root, prices/ and file triple per date. The CLI-level totals are in the gap note.

R-022-2 fix byte-identity (T1): NEW and OLD built bins give the same exit code, stdout and stderr, in both --json and text mode, on all 23 cases, and the book is unchanged after both runs (sha256 and mode of every file, HEAD, commit count, git status). Cases: the 3-file book; the example book (criterion 2); the criterion 33 book; a date-named link to a valid file, a dangling link, a directory, a FIFO (no hang) and a unix socket (each: exit 2, one FILE_MODIFIED `the prices file is not a regular file`); 16 MiB + 1 (`larger than 16777216 bytes`); invalid UTF-8; criterion 17 (a) invalid YAML, (b) parse work over the limit, and the superseded damaged earlier file (exit 2, that file named); schema misfit; two faults (the earlier date's not-regular wins); a hand-edited valid file (R-022-1, used with OUT_OF_BAND_PENDING); criterion 30 (a later bad file, notes.txt, 2026-02-30.yaml, a .YAML name: exit 0, data unchanged, one warning each; prices/ removed: exit 0, no closes; prices/ mode 0311: exit 2, `the directory cannot be listed (EACCES)`); prices/ as a link (no prices); a date file mode 000 (`cannot be read (EACCES)`); prices/ mode 0644, listable but not searchable (`cannot be read (EACCES)` on the first date, as before); --as-of 2000-01-01.
Not probed: an entry removed between the listing and the open (a race; by code it maps to "missing", as locate did), and macOS socket errnos (UNKNOWN - verify, CI).

Criteria 1-32 after the merge with CAP-017: still met.
- The gate passes 8770/8770 (8619 at c0900a9 + CAP-017's tests + the T2 case), including compute.test.ts (criteria 6, 7, 14-17, 20-24, 26, 27, 30-32), compute-golden.test.ts (1, 2, 12, 13 on the 24-run matrix), figures.test.ts (3-5, 8-11, 19, 25, 29), codes.test.ts (21) and compute-heap.test.ts (18: exit 0, maxRSS 1612 MiB, wall 24419 ms).
- The merge kept every CAP-022 src and docs line (see the edit note). src/core/codes.ts holds CAP-017's block then WEIGHTS_UNAVAILABLE, so the warning list ends CASH_NEGATIVE, WEIGHTS_UNAVAILABLE; compute never emits CASH_NEGATIVE (only src/core/positions/import.ts does), so compute's warning order (criterion 26) is unchanged. DEFAULT_COMMANDS ends positionsImportCommand, computeCommand (E-4).
- Golden files: test/fixtures/compute/* are unchanged since c0900a9 and pass in the gate; the example book's stdout is byte-identical OLD vs NEW.
- My 641a23b and c0900a9 observations stand (ca46c105, 6b48e52a): criteria 19 and 29 pinned below the CLI; weights near 1e8 just above V = 0; R-022-1 (accepted by the owner, d21d5905).
