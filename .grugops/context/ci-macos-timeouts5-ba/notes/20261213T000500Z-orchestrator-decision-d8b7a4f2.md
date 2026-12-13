---
id: 20261213T000500Z-orchestrator-decision-d8b7a4f2
kind: decision
by: orchestrator
at: 2026-12-13T00:05:00Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - CAP-112
  - ci-run:49029758105
  - 20261212T232000Z-orchestrator-observation-add0aa0c
  - test/cli/approval-qe.test.ts
  - test/cli/compute.test.ts
supersedes: 
seal: sha256:db8e44ba90dcc652b450367facc5ac86748faabccc375f3873ab4be3f54811f3
---

# Orchestrator: route the run 49029758105 survey finding to BA/PM, who cuts the next CAP-112-rule ticket (CAP-140)

Request type: epic-to-tickets (one ticket). The owner approved the dispatch on 2026-12-13 ("yes" to sending BA/PM to cut CAP-140).

## Input
- The finding is in context `cap-139`, note 20261212T232000Z-orchestrator-observation-add0aa0c. On hosted run 49029758105 (pushed main cd783ec0), two light cases declare no timeout and reached at least 50% of the 5000 ms default on macOS:
  - `test/cli/approval-qe.test.ts:865`, 3132 ms;
  - `test/cli/compute.test.ts:908`, 2517 ms.
  The same note lists four more `compute.test.ts` cases between 2000 and 2500 ms. They are below the threshold and for information only.
- Template: CAP-139 (`memory-bank/plans/tickets/CAP-139.md`) and CAP-138, under the CAP-112 rule, with CAP-135's threshold and the owner's Q3 ruling of one ticket per hosted run (disposition 6716f64b, context `cap-138`).
- Raw logs for this run can be fetched again with `gh run view 49029758105 --job <id> --log`. The job ids are macOS 150810680036 and ubuntu 150810680319. QE's parser and survey scripts (parse.mjs, survey.mjs) were used.

## Ask
Cut CAP-140 into Backlog or Ready, per the Definition of Ready, the same way CAP-139 was cut. Re-read the hosted maxima for each call from the recent hosted runs. Put the line facts at current local main. Owner sign-off by name is a merge item. Publish notes per Workflow 16 and run `claim.js done`.

## Stop conditions
No local test runs unless the owner allows them (heat; see the CAP-139 start item). No code changes. If an earlier ticket already names either line, report it and do not duplicate it.
