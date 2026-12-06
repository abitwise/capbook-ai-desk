---
id: 20261129T110127Z-orchestrator-decision-19c76528
kind: decision
by: orchestrator
at: 2026-11-29T11:01:27.534Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:13a2c5ed147d54ce870e4c157603c1542653e867bc1759396c4a9d64d23637a7
---

Routing after gf-arch29 (Architect note 20261129T110045Z-architect-design-decision-59bf561b), 2026-11-29. Orchestrator check: ADR-0004 diff strikes (keeps visible) the gf-arch24 item 2 lock clause and the item 6 three-hints clause and adds gf-arch29 lines; the change adds a finding (non-regular .capdesk/lock -> FILE_UNTRACKED, lock hint, blocking) and relaxes nothing. Not Fundamental. CAP-008 criterion 28 wording stands. Next: Tech Lead amends plan gf-tl6 (T1 walkBook, T3, T8, criterion map), subtask cap-008-tl7, dispatched when a slot frees; CAP-015 dev2 goes first (started ticket). CAP-008 stays in Ready for Dev. Pointers left by the Architect, not routed now: CAP-009 read-warning test for this finding; CAP-064 Tech Lead decides whether its BOOK_LOCKED hint points to doctor.
