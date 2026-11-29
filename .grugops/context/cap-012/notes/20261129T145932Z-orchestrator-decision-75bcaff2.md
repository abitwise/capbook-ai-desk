---
id: 20261129T145932Z-orchestrator-decision-75bcaff2
kind: decision
by: orchestrator
at: 2026-11-29T14:59:32.493Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:ac3549c7b09552d6d88433a64f0bcb6e103da3d4140cdfeac626202196bea97b
---

QE PASS accepted, 2026-11-29 (QE note 20261129T145613Z-qe-e2e-observation-aab2e091; cap-012-qe closed). Head 68531b6 (+1 QE test-only commit, 51 tests). Orchestrator clean-room re-check at 68531b6: npm ci, lint, typecheck, build 0; check-licences ok; only the 2 declared existing test files modified. vitest results:
- two runs made while other agents ran full suites (load average 16-19) each gave 1861/1862. The one failure was test/cli/contract-qe-r2.test.ts "a valid result passes through rebuilt..." timing out at its 5 s limit (7.1 s, 5.1 s);
- the same file alone passed (942 ms);
- the full suite on the idle machine gave 1862/1862, with that test at 3.8 s.
This is the known flake that the CAP-065 engineer, QE and Security each flagged: about 1 s headroom on main under coverage load. CAP-012 does not touch that file. Follow-up: BA/PM gf-plan35 cuts a small ticket that gives that fast-check test an explicit budget as a declared change to an existing test. Until then, the Orchestrator runs gates with no parallel suite.
QE gaps:
- 1 LOW: the replay helper does not check item kind or duplicates;
- 2 LOW: help says `<f>`, docs say `<path>`;
- 3 INFO: the artifact pattern. Architect gf-arch37 has now ruled reports/<kind>/ for digest and profile and gives the narrowed pattern `/^(strategy\.md|reports\/(strategy-digest|profile)\/[^/]+)$/`. The current pattern matches every real path, so it is not blocking; the stale "UNKNOWN - verify" comment goes in any fix round, or a cleanup;
- 4-6 INFO (R-a carries to CAP-010).
Moved In Review -> In Security/NFR; subtask cap-012-sec.
