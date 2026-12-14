---
id: 20261214T231600Z-orchestrator-decision-4264ee5e
kind: decision
by: orchestrator
at: 2026-12-14T23:16:00Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - 97cda017
  - 7ea2a147
  - a89733b7
supersedes: 
seal: sha256:bed9c14871597acd463d84c1608ca5d0ed62f7dcc886bd2a289f1e98fb4e6f5a
---

CAP-154 QE FAIL (context cap154-qe, verdict note a89733b7). F1 HIGH: test/build/gate-tier.test.ts c3, c5, c6 fail under GITHUB_ACTIONS=true because t1Exclude(value, githubActions = process.env.GITHUB_ACTIONS) takes the default when the tests pass undefined. Fix option (a) chosen by the Orchestrator: pass "" for githubActions in c3-c6 (that file is new in CAP-154, so no E-line; vitest.config.ts E-1 stays exactly as the owner signed). Also check c4 so it passes for the right reason. Merge the QE branch grugops/qe-CAP-154 (7ea2a147, test/build/gate-tier-qe.test.ts) is NOT the engineer's job; the batch carries it. LOW gaps accepted; no other changes.
