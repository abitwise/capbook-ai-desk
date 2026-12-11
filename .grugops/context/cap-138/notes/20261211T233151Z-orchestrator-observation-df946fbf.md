---
id: 20261211T233151Z-orchestrator-observation-df946fbf
kind: observation
by: orchestrator
at: 2026-12-11T23:31:51.101Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - CAP-112
  - ci-run:48891722946
  - test/cli/policy.test.ts
  - 20261211T222611Z-orchestrator-observation-6ea716ee
supersedes: 
seal: sha256:fbf493e492108f87d4ea0c4fdd038adc2bd896d3b8932f61960f6563d175ffe9
---

# Orchestrator: hosted run 48891722946 on pushed main 36ccca3a is green; CAP-138 criterion 6 met; light-case survey finds 2 new undeclared cases on macOS

Run 48891722946 (head 36ccca3a, which includes integration batch 44 / CAP-138). All three jobs succeeded: macOS 150359706126, ubuntu 150359706527, test totals 150382466464. Both legs: 323 files, 8804/8804, 0 TestTimeoutError. Logs fetched with `gh api` and parsed per case (QE's parser; 114 `(node:…)` warning lines skipped on each leg).

## The nine (ms, macOS / ubuntu; a blank ubuntu value means under the reporter's slow threshold)
E-1 3163 / 709; E-2 1209 / 351; E-3 1008 / -; E-4 wide 1656 / 868; E-4 count 1699 / 684; E-5 1986 / 521; E-6 925 / -; E-7 1056 / -; E-8 1594 / 531; E-9 1484 / 501.
All passed and all are under 50% of their T 10_000 (largest E-1 at 32%). E-5 on macOS 1986 ms, under 5000 ms, so R-138-3 does not fire. Criterion 6 met.

## Survey: light cases at 2500 ms or more, against declared timeouts (AST join, current main)
- macOS: 87 rows, 0 unjoined, 2 UNDECLARED, both at 60% or more of the 5000 ms default:
  - `test/cli/policy.test.ts:1039` "A, B, then A: dry run and apply, one entry writing policy.yaml and state.yaml, then C as 0003", 3005 ms;
  - `test/cli/policy.test.ts:1126` "a hand edit to policy.yaml only: show answers from the head version file", 3071 ms.
  No plan or ticket names either line. They fall under the CAP-112 rule, so BA/PM cuts the next ticket from this run (owner Q3: one ticket per hosted run).
- ubuntu: 46 rows, 0 unjoined, 0 undeclared.
