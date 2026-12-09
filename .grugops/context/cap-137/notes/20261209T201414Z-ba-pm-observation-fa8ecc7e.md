---
id: 20261209T201414Z-ba-pm-observation-fa8ecc7e
kind: observation
by: ba-pm
at: 2026-12-09T20:14:14.018Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - CAP-137
  - CAP-112
  - CAP-135
supersedes: 20261209T201155Z-ba-pm-observation-9b519465
seal: sha256:76e87e3885dfcc3261e2c16f413fd1889e30ecf3298d2e607697f3401894d521
---

# BA/PM (ci-macos-timeouts3-ba): third ticket by the 50%-of-default rule. Pattern raised for CAP-112's priority (R-137-3, R-138-2). Owner decision needed

BA/PM observation, task ci-macos-timeouts3-ba, 2026-12-09. This supersedes 20261209T201155Z-ba-pm-observation-9b519465: CAP-138 now holds 9 calls, not 6. For the Orchestrator, to take to the owner. CAP-137 R-137-3 says: if a third ticket is needed, BA/PM raises the pattern to the Orchestrator for CAP-112's priority, and the ticket's scope does not grow. CAP-138 (decision 20261209T201405Z-ba-pm-decision-575fcf7f) is that third ticket.

## The pattern, from hosted logs
- CAP-135 (2026-12-08): 30 calls, after run 48105952872 went red on macOS with 2 TestTimeoutErrors.
- CAP-137 (2026-12-09): 3 calls, from attempt 2 of the same run.
- CAP-138 (2026-12-09): 9 calls. 6 come from green run 48383898881, and 3 from green runs 48318658163 and 48290918686, which nobody had surveyed for new calls.

Four of the last five hosted runs on main (48383898881, 48318658163, 48290918686 and 48105952872) brought new light calls at 50% or more of the default. Only 48356315459 brought none. Below the threshold, 11 more calls sat at 40 to 50% in run 48383898881 alone (CAP-138 R-138-1).

Case times vary widely between runs. E-5 rose x1.89 and E-6 x2.11 over their previous maxima, on a run of normal total length (2658 s).

## A process gap (for the Orchestrator)
Since CAP-137's cut, the hosted runs were read only for named lines: CAP-137's at QE and criterion 6, and CAP-053's S-053-2 check. Nobody ran the whole threshold over 48290918686 and 48318658163. CAP-137 criterion 6 asks for that only of the first run after its own push. If the owner keeps the per-run rule, each green run on main needs that survey, or calls get missed as these three were.

## What the owner decides
Whether to keep cutting one ticket per hosted run under the CAP-135 rule, or to raise CAP-112's priority (Backlog, P2) or change its scope. CAP-112, CAP-135, CAP-137 and CAP-138 all keep the global `testTimeout` out of scope. BA/PM proposes no approach and adds no scope. CAP-138 is unchanged by this decision, and stands either way.
