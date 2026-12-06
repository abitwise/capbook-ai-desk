---
id: 20261129T223348Z-orchestrator-decision-2463fa21
kind: decision
by: orchestrator
at: 2026-11-29T22:33:48.326Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:18d221be0687bda3a763d8994575bde15c0c5056873a0100c60911d1dc45189e
---

Routing after gf-arch48 (Architect note 23d9a205), 2026-11-29. The ADR-0004 gf-arch48 lines are accepted: the inherited edit was verified by re-measurement and corrected. The ruling is within the rules: no git floor, no new error code, src/core reads no process.env, and nothing new is refused.
- S-1: option (c). src/cli/index.ts sets process.env.GIT_NO_LAZY_FETCH = "1" before run.
- S-2: gitRead gets timeout 10000 and SIGKILL. A timed-out HEAD read is failed, not unborn.
Residual, accepted under the owner's delegation (MEDIUM, the same rating as S-1): on git below 2.45 without the security backport, git ignores the variable, so S-1 stays open there exactly as today. Whether Ubuntu 24.04's 2.43.0 and Apple's git carry the backport is UNKNOWN - verify. Deadline: before the M0 release, with the owner's git-floor decision.
Owner proposal (queued, low priority): a git floor of 2.45.0 in ADR-0016, so --no-lazy-fetch can be added too. The Architect recommends NOT adopting it for M0, and the Orchestrator agrees.
Consequences noted for later tickets: init's and the commit step's git calls still hang on a FIFO (Security's exposure for the commit, not ruled here). It is carried to CAP-009's plan. SIGKILL does not stop processes git started.
CAP-008 integration round (cap-008-dev3, senior):
- merge local main 2269d62 into the branch (codes count 50 + 5 = 55; conflicts with CAP-074's codes and docs);
- T1-T4 and R1-R5 from the Architect note;
- shrink the 36 MiB guard test (QE e3ef6544: 4-8 lines of 1 MiB in a child).
Then the Orchestrator re-checks, QE and Security re-check, and it merges.
