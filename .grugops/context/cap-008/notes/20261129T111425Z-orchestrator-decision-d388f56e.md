---
id: 20261129T111425Z-orchestrator-decision-d388f56e
kind: decision
by: orchestrator
at: 2026-11-29T11:14:25.074Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-015
  - CAP-007
supersedes: 
seal: sha256:77b0b0457f43d7720e7fe629fe9e5e4f92ca544e245c1ee6cd92d572bda29ec2
---

Tech Lead amendment accepted, 2026-11-29 (note 20261129T111336Z-tech-lead-decision-a57b64bb, subtask cap-008-tl7 closed): criterion 28 folded into T1, T3, T8 and the test map; R1 and R2 confirmed; sum 10, senior, unchanged. Start rule changed: default pull when CAP-007 and CAP-015 are both on main; optional early start stacked on the CAP-015 head after cap-007-r5 commits; never stacked on CAP-007 alone. Branch name answer: grugops/ticket-to-pr-CAP-015 already points at 3bf0359 (Orchestrator note 20261129T111317Z-orchestrator-observation-0cd8f375); the -r3 name is a leftover held by the round-3 worktree and goes when that worktree is removed. Clarification for the CAP-008 engineer: the floor rule is no new code-point range table under src outside escape.ts; src/core/book/paths.ts is the one gf-arch28 exception. CAP-008 stays in Ready for Dev.
