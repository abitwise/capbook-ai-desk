---
id: 20261208T132445Z-architect-design-decision-e392878a
kind: decision
by: architect-design
at: 2026-12-08T13:24:45.823Z
verified_by: 
confidence: medium
refs:
  - CAP-134
  - ADR-0016
  - R-123-2
  - 03eb5b80
supersedes: 
seal: sha256:b5527a144e314e931cc6b16c5c59a9f8023b8910e3f53cb24b70ec5b0794056e
---

Architect decision, task cap-134-arch, 2026-12-08. ADR-0016 amended (gf-arch92), pending owner approval. Ruling on the CAP-134 gates job time limit.

Inputs: CAP-134 ticket; BA/PM 03eb5b80 (cap-ci-timeout-ba); Orchestrator 50e7bb10 (batch-40); Security/NFR 441193c1 (cap-123, R-123-2); ADR-0016 gf-arch78; CAP-114 O-4. I re-read runs 47337015073, 48012110110, 48014660116 and 48060265482 with `gh run view <id> --json jobs` (read-only). They match BA/PM's table. I took no new measurements.

Value: 75 minutes. O-1 and O-2 stand exactly as written in CAP-134:
- O-1: ci.yml:23, `    timeout-minutes: 45` becomes `    timeout-minutes: 75`.
- O-2: workflow.test.ts:133, `toBeLessThanOrEqual(45)` becomes `toBeLessThanOrEqual(75)`.

Rule. It replaces gf-arch78's "about 2.5 times the worst job measured". The limit is P x 1.35, rounded up to the next 5 minutes:
- P is the projected worst hosted gates job: the worst job measured on main, or the estimated finish of a killed job, plus the hosted cost of the suite additions no hosted run has measured yet. That cost is the local delta times the upper hosted-to-local factor (2.9 today).
- The 1.35 is +20 % for runner noise and +15 % for about one more batch of growth.
- One limit covers both legs, and the slower leg (macOS) sizes it.

Today: P = 46.5 (c9da2dc1 estimate, UNKNOWN - verify) + 7 (CAP-123) + 1 (CAP-129, UNKNOWN - verify) = 54.5, and 54.5 x 1.35 = 73.6, so 75.
- 75 is 1.61 times the c9da2dc1 estimate and 1.96 times the worst finished job (38m21s, 48014660116).
- It leaves 20.5 minutes for error in P.

Why the ratio goes: it was set when the macOS unit steps varied about 4 times (264 to 1032 s) on a job of about 18 minutes. They now vary about 1.22 times (30m34s to 37m21s). At 2.5x the limit would be 120 to 140 minutes, and a hung job would run for about 2 hours.

Rejected:
- 2.5x (120 to 140 minutes).
- 60 minutes: only 5.5 minutes over P, less than one slow runner's +20 % (about 11 minutes).
- Fitting the suite to 45 by skipping, sharding away, filtering or loosening tests. That is never allowed.

Review trigger: if a hosted gates job on main takes more than 80 % of the limit (60 minutes at 75), the Orchestrator asks BA/PM to cut a suite wall-time ticket before any further raise. A further raise follows the same rule and is an owner item. A slow runner on today's P (about 65 minutes) fires the trigger with 10 minutes still left before the kill.

Never: no skip, shard-away, filter or loosened test, and no raised test timeout, to fit the time. Wall time is recorded, never asserted. The test bound stays finite and moves only with an owner-signed limit.

Owner approval: required. Changing a CI workflow is the owner's (ADR-0016 gf-arch78), and R-123-2 is MEDIUM, so the owner names the limit (441193c1).
- The amendment is marked "pending owner approval". It takes effect when Olger Oeselg signs O-1 and O-2 by name.
- The Orchestrator then records the owner's note id in ADR-0016 Status (gf-arch92).
- If the owner names another value, O-1, O-2 and the ADR entry take it.

Unchanged: the matrix, the platforms, the floor, the totals job's 5 minutes, vitest.config.ts and the heavy-file list. No NFR edit (NFR-13 names no limit). CAP-134 stays in Ready, and the build may proceed in parallel. The UNKNOWN - verify projections (the c9da2dc1 finish, and the CAP-123 and CAP-129 hosted costs) are measured by CAP-134 criterion 6.
