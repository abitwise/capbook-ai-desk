---
id: 20261129T142127Z-orchestrator-decision-132b2574
kind: decision
by: orchestrator
at: 2026-11-29T14:21:27.540Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:728154c742ac40f00dbe67adf23ef57ef00d15d132a34bfe48c055fedf605e45
---

Routing after gf-arch35 (Architect note 20261129T142059Z-architect-design-decision-21e330aa), 2026-11-29. Accepted; additive only (one ADR-0004 sub-bullet under gf-arch24 item 2; I checked the diff: 1 insertion, no line changed), so no owner question. `.capdesk/install.json` gets the 65536-byte bound; a larger file is one INSTALL_DRIFT with a fixed message and is handled as a misshapen list. Carried by CAP-008 task T6 (readBookFile with the shared CAP-066 constant), not CAP-067. CAP-008 criteria unchanged. Open, UNKNOWN - verify: CAP-041 measures a real install.json per harness; over 16384 bytes means an Architect amendment before CAP-041 merges. Follow-ups queued, not dispatched, both small: Tech Lead cap-008-tl9 replaces the interim "T6 passes no limit" line in the CAP-008 plan; BA/PM adds the recommended 65537-byte install.json case to CAP-008. CAP-008 stays waiting for CAP-066 and CAP-015 on main, so neither blocks. gf-arch35 closed.
