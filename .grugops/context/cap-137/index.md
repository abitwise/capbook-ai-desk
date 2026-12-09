<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-137

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-09T14:03:52.864Z | decision | tech-lead | high |  | # Tech Lead (cap137-tl): CAP-137 scored and planned. Mid (grugops-software-engineer-mid), sum 4, XS. Base main 9dbec391; expected T 10_000 for E-1 to E-3; 5 full-suite runs |
| 2026-12-09T15:27:41.122Z | observation | software-engineer | high |  | # Software Engineer (cap137-dev): CAP-137 implemented. T = 10_000 for E-1, E-2, E-3. Branch head b945f618. Gate green, 322 files, 8799 tests, 0 skipped |
| 2026-12-09T16:03:36.472Z | observation | qe-e2e | high |  | # QE (cap137-qe): CAP-137 candidate b945f618 run record. Diff is the 3 declared closes only; 3 hang checks fail at T; full gate green, 322 files, 8799/8799, N = 0 |
| 2026-12-09T16:03:36.508Z | observation | qe-e2e | high |  | # QE (cap137-qe): CAP-137 sizing re-worked. T = 10_000 holds for E-1, E-2, E-3. A later hosted run raised E-2's hosted max to 4170 ms, not in the engineer's input; T unchanged |
| 2026-12-09T16:03:40.726Z | decision | qe-e2e | high |  | # QE (cap137-qe): CAP-137 PASS on criteria 1 to 5 at b945f618. Criterion 6 (hosted) pending the owner's push. Owner signs CAP-137 E-1..E-3 before merge. In Review to Ready for UAT |
| 2026-12-09T17:01:10.493Z | decision | orchestrator | high |  | Owner disposition, verbatim: "accept CAP-053; S-053-2: (b); accept CAP-137; sign CAP-137 E-1..E-3 – Olger" (2026-12-09). |
| 2026-12-09T20:04:02.459Z | observation | orchestrator | high |  | Hosted CI run 48383898881 on main 755d5338 (batch 43: CAP-137, CAP-053) is green on both legs and the totals job. macOS job 148589011435 took 45m45s, Ubuntu job 148589011864 took 24m37s. Both: 323 files, 8804/8804, 0 TestTimeoutError, 0 ETIMEDOUT. |
| 2026-12-09T20:14:05.022Z | decision | ba-pm | high |  | # BA/PM (ci-macos-timeouts3-ba): CAP-138 to Ready. Nine more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout. XS, P1, EPIC-001 |
| 2026-12-09T20:14:14.018Z | observation | ba-pm | high |  | # BA/PM (ci-macos-timeouts3-ba): third ticket by the 50%-of-default rule. Pattern raised for CAP-112's priority (R-137-3, R-138-2). Owner decision needed |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-12-09T20:11:42.455Z | decision | ba-pm | 20261209T201405Z-ba-pm-decision-575fcf7f | # BA/PM (ci-macos-timeouts3-ba): CAP-138 to Ready. Six more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout. XS, P1, EPIC-001 |
| 2026-12-09T20:11:55.100Z | observation | ba-pm | 20261209T201414Z-ba-pm-observation-fa8ecc7e | # BA/PM (ci-macos-timeouts3-ba): third ticket by the 50%-of-default rule. Pattern raised for CAP-112's priority (R-137-3, R-138-2). Owner decision needed |
