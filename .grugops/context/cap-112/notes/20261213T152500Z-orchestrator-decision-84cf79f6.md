---
id: 20261213T152500Z-orchestrator-decision-84cf79f6
kind: decision
by: orchestrator
at: 2026-12-13T15:25:00Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - CAP-135
  - CAP-137
  - CAP-138
  - CAP-139
  - CAP-140
  - 20261213T101511Z-ba-pm-decision-d819f9ac
  - 20261212T232000Z-orchestrator-observation-add0aa0c
supersedes: 
seal: sha256:ff2139e736d719fd07b29e03223a4bd69bc5a9118e4e682bf9e1959a42a08122
---

# Orchestrator: route CAP-112 to BA/PM for a Definition of Ready re-check (task cap-112-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy. CAP-112 (P2, the CAP-108 survey: explicit timeouts for default-timeout child and I/O tests, sized from load runs) was cut on 2026-12-01. Since then CAP-135, CAP-137, CAP-138 and CAP-139 (Done) and CAP-140 (Ready for Dev) have applied its rule to light calls one hosted run at a time, and CAP-103 (the light and heavy projects) has merged.

## Ask
Re-check CAP-112 against the Definition of Ready at current local main. Decide whether its remaining scope still stands after those tickets, and drop what they already did. Fold in these process findings:
- R-140-2: `survey.mjs` matches by title only, so `.each` titles shared across lines can mislabel or hide a case; match on the describe path too (BA/PM d819f9ac, context ci-macos-timeouts5-ba);
- R-139-1 and R-140-1: the 2000 to 2499 ms band of undeclared light cases (38 calls across 17 macOS runs);
- whether the survey scripts (parse.mjs, survey.mjs, now only in a /tmp scratch folder) should be committed to the repository as a tool, so the survey stops depending on /tmp.
If it passes, move it Backlog → Ready. Ready for Dev is full, so the plan waits. Otherwise record what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-112-ba`.

## Stop conditions
No local test runs. No code changes.
