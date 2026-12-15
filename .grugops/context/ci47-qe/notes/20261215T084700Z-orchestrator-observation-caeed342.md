---
id: 20261215T084700Z-orchestrator-observation-caeed342
kind: observation
by: orchestrator
at: 2026-12-15T08:47:00Z
verified_by: 
confidence: high
refs:
  - 53121e78
  - CAP-090
  - CAP-091
  - c06023dc
supersedes: 
seal: sha256:6b1fc5e0d4106853e7da2052c7d64b4de0ad4869d07a52e79ee44732d65c35e2
---

Integration batch 49: the T2 gate passed and the batch landed on local main.

- **Gate b49r1** (gate5.sh), head 53121e78: main 0206dfcb + qe-CI47 c06023dc + qe-CAP-091 58d2da61 + qe-CAP-090 fac2c8d9.
  - Ran 08:05:36–08:45:54Z under the suite lock; T2 on node v26.14.0.
  - lint 0, typecheck 0, build 0, licences 0, skip registry 0.
  - vitest exit 0: 9603/9603 tests in 384 files, N=0, wall 2386 s.
  - Coverage (All files): 98.26 / 94.76 / 99.27 / 98.81.
  - Fixture cache: cold, 0 entries after the run.
  - Calibration: 66 lines, identical to the reference.
  - CI-mode check: its first run. Only test/build/test-totals.test.ts matched, because gate-tier.test.ts is not on main yet. 12/12 passed under GITHUB_ACTIONS=true, exit 0.
- **Landed:** local main was fast-forwarded to 53121e78, then grugops/planning was brought level (f2e2dbc5) and main fast-forwarded to it.
- **Owner pushes main.** A hosted CI run green on both legs then:
  - moves CAP-086, 128, 133 and 136 (Ready to Release), and CAP-112, 083, 060, 023, 145, 146, 090 and 091, to Done;
  - closes the CI47 work.
- **Afterwards:**
  - G-2 check, on that run: 2× the hosted real time is at most T for CI47 E-3, E-5 and E-8;
  - delete the merged branches with `git branch -d`.
