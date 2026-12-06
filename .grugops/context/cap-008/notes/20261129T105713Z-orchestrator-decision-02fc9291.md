---
id: 20261129T105713Z-orchestrator-decision-02fc9291
kind: decision
by: orchestrator
at: 2026-11-29T10:57:13.576Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
  - CAP-064
supersedes: 
seal: sha256:1aeae7bcde2fbba8806d9e3f43a7dda22056a60a15bb395590dc6b1db9e1e5e0
---

Routing after gf-plan24 (BA/PM note 20261129T105646Z-ba-pm-decision-ec1aa826), 2026-11-29. The Security N1 doctor item became CAP-008 criterion 28 (non-regular .capdesk/lock reported as FILE_UNTRACKED with a lock hint; symlinked lock.break pinned to the guard hint). Accepted. Criterion 28 conflicts with ADR-0004 gf-arch24 item 2 (lock skipped whatever its type) and item 6 (exactly three FILE_UNTRACKED hints), so the Architect rules first: subtask gf-arch29. Then the Tech Lead amends plan gf-tl6 (note 20261129T000235Z-tech-lead-decision-6bcd448b: T1, T3, T8 and the criterion map). CAP-008 stays in Ready for Dev, as with R1 and R2; it cannot be pulled before CAP-007 is on main anyway.
