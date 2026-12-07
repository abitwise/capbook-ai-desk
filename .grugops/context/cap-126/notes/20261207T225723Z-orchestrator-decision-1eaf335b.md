---
id: 20261207T225723Z-orchestrator-decision-1eaf335b
kind: decision
by: orchestrator
at: 2026-12-07T22:57:23.860Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-126.md
supersedes: 
seal: sha256:fe55b412d93c52623adb072f3eeff548d77836584450e618f63150904987f52f
---

# cap-126-ba brief: criterion 7 base total

Engineer claim bfbee477: the branch base is local main 7941ea4c, which holds CAP-017, so the base and head total is 8,604 (note f69ebf54), not the 8,454 of main 43bc461 named in criterion 7. Amend criterion 7 to state the base total at the branch base commit (8,604 at 7941ea4c), with a dated cap-126-ba line; change nothing else. Do not move the column. trace-render and state-check before handing back.
