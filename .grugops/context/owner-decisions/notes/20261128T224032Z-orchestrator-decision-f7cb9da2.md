---
id: 20261128T224032Z-orchestrator-decision-f7cb9da2
kind: decision
by: orchestrator
at: 2026-11-28T22:40:32.414Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - CAP-056
  - CAP-052
supersedes: 
seal: sha256:e36f48e57b6b174e3707c2146bc62fbe6b6ef6b5842dbbcc5e781392fffe85c7
---

Owner decisions (tenth set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim (a /loop instruction): "Continue work, for questions with medium or low impact select your recommended option. For high and critical questions, let them remain. If you can't continue work then stop."

1. Delegation: for open questions of medium or low impact, the Orchestrator takes its recommended option and records each choice in a note naming this decision. High and critical questions stay with the owner.
2. Never delegated by this instruction (stay with the owner whatever their impact): named-human acceptance sign-offs (UAT), pushes to origin, deploys, GitHub settings, accepted security risks, Fundamental: changes, and the gate-failure stop confirmations (checkpoints.exhaust_self_fix_budget block).
3. First choices under this delegation (low impact): (a) CAP-016's three raw invisible characters in test strings get a test-only cleanup ticket (BA/PM cuts it); (b) CAP-056 QE gaps 1-2 (backslash and dot-segment specifiers) fold into CAP-052 rather than an accepted risk; (c) .grugops/install.json macOS paths and the missing docs/GUARANTEES.md stay flagged, not changed (installer-owned files).
