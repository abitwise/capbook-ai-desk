---
id: 20261212T232000Z-orchestrator-observation-add0aa0c
kind: observation
by: orchestrator
at: 2026-12-12T23:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - CAP-112
  - ci-run:49029758105
  - test/cli/approval-qe.test.ts
  - test/cli/compute.test.ts
  - 20261212T220000Z-orchestrator-decision-bda57507
supersedes: 
seal: sha256:0a6b58719040c1938c2036a162920c2a06d9515923d3eb2cbfa751fcfcb53886
---

# Orchestrator: hosted run 49029758105 on pushed main cd783ec0 is green; CAP-139 criterion 6 met, so Done; light-case survey finds 2 new undeclared cases on macOS

Run 49029758105 (head cd783ec0, which includes integration batch 45 and CAP-139). All three jobs succeeded: macOS 150810680036, ubuntu 150810680319, test totals 150818223218. Both legs ran 323 files, 8804/8804, with 0 TestTimeoutError. Logs were fetched with `gh run view --log`, escapes stripped, and parsed with QE's CAP-139 parser (`parse.mjs`; 114 `(node:` warning lines skipped per leg). Parsed rows plus 323 file lines equal the raw count of lines ending in `ms`: macOS 1334 + 323 = 1657, ubuntu 437 + 323 = 760.

## The four (ms, macOS / ubuntu; `-` means under the reporter's 300 ms threshold)
E-1 `policy.test.ts:1039` 833 / 334; E-2 `:1126` 809 / -; E-3 `:774` 617 / -; E-4 `compute-golden.test.ts:137` 810 / 301.
All four passed on both legs, each under 9% of its T of 10_000. Criterion 6 is met. Ready for UAT → Done.

## Survey: light cases against declared timeouts (QE's `survey.mjs` AST join, source at cd783ec0)
- macOS at 2500 ms or more: 53 light rows, 0 unjoined, 2 UNDECLARED:
  - `test/cli/approval-qe.test.ts:865` "a hostile instruction lands verbatim in the ledger and nowhere on stdout or stderr, in text and JSON, from both flags", 3132 ms (63% of the default);
  - `test/cli/compute.test.ts:908` "criterion 8 book: the breach line and the cash buckets", 2517 ms (50%).
- macOS at 2000 ms or more: 71 rows, 6 undeclared. These are the 2 above plus `compute.test.ts:857` 2288, `:873` 2460, `:917` 2491 and `:953` 2022. These four are below the 2500 ms threshold, so they are recorded for information only.
- ubuntu: 46 rows at 2500 ms or more and 55 at 2000 ms or more, 0 undeclared, 0 unjoined.
Under R-139-2, the 2 cases at or above the threshold are a finding for BA/PM, and CAP-139 does not reopen. Owner Q3 (one ticket per hosted run) applies: BA/PM cuts the next ticket from this run.

## Branch cleanup (first use of owner decision bda57507)
CAP-139 is Done, so worktree `/tmp/capdesk-cap139` was removed and `grugops/ticket-to-pr-CAP-139` (18df47f7, an ancestor of main) was deleted with `git branch -d`. Batch branch `grugops/integration-batch-45` had already been deleted in the one-time cleanup.
