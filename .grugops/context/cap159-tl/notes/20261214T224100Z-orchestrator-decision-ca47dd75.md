---
id: 20261214T224100Z-orchestrator-decision-ca47dd75
kind: decision
by: orchestrator
at: 2026-12-14T22:41:00Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - FU-158-1
  - CAP-112
  - de5d10b1
supersedes: 
seal: sha256:c23c33f733a0a8ebfaa43127642144bd4c24f6633d5a7b7ed6c866b29bd5b841
---

Route the Tech Lead to score and plan CAP-159 (survey-timeouts.mjs counts a multi-line it.each title; S, P2, Ready; BA/PM note de5d10b1, commit b1ce79a6). Note BA/PM's correction: the it.each call opens at test/cli/cap086-qe.test.ts:206, title on 224, timeout 30_000 on 242. Plan against current local main; name the level, the hosted logs needed for criterion 4 (runs 49354768609 and 49391720817), and what needs the suite lock.
