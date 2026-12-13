---
id: 20261213T104500Z-orchestrator-decision-3c2627b1
kind: decision
by: orchestrator
at: 2026-12-13T10:45:00Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - CAP-139
  - CAP-112
  - 20261213T101511Z-ba-pm-decision-d819f9ac
  - 20261212T232000Z-orchestrator-observation-add0aa0c
supersedes: 
seal: sha256:0ce68337f975a9a37f1c6ad49a9a68f50b408bd199443bba940fda666a6ab8ca
---

# Orchestrator: route CAP-140 (Ready, XS) to the Tech Lead for scoring and the dev plan (task cap140-tl)

Request type: ticket-to-pr, step one. BA/PM cut CAP-140 into Ready (decision d819f9ac, context `ci-macos-timeouts5-ba`; commit 7e3a7bbf). It adds a declared timeout to E-1 `test/cli/approval-qe.test.ts:865` and E-2 `test/cli/compute.test.ts:908`, both with T 10_000 on hosted times. The owner asked on 2026-12-13 to keep agents busy for 5 hours.

## Ask
Score CAP-140, name the engineer level and plan the dev tasks the same way cap139-tl did for CAP-139 (context `cap-139`, note 9c8b2b97). Move it Ready → Ready for Dev if it passes. Publish notes per Workflow 16, then run `claim.js done cap140-tl`.

## Constraints
- Local test runs: the AGENTS.md "Local full-suite runs" limits hold (taskset -c 0, --maxWorkers=1, one run at a time under the suite lock). Whether the owner allows local runs for this ticket at all is `UNKNOWN - verify`. Plan for both cases, and do not run a full suite in this planning step.
- The owner signs E-1 and E-2 by name before merge.
