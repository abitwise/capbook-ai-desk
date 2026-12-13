---
id: 20261213T223040Z-orchestrator-decision-d6b5bc86
kind: decision
by: orchestrator
at: 2026-12-13T22:30:40Z
verified_by: 
confidence: high
refs:
  - ready-tl-triage
  - 4e367a7d
  - CAP-060
  - CAP-136
  - CAP-133
  - CAP-083
  - CAP-112
  - CAP-132
supersedes: 
seal: sha256:75d32d1b68e10075b1b12d9c49db90001d62ace3eb7c5d826cf0bd108a0e2481
---

Routing ready-tl-triage -> grugops-tech-lead.

Under owner delegation note 4e367a7d (its `at` 22:31:30Z is about a minute ahead of the real clock; it was written at ~22:30Z), score and plan the Ready tickets that may start tonight: CAP-060, CAP-136, CAP-133, CAP-083, and CAP-112 and CAP-132 only if their open owner items (R-112-6, R-132-3) do not decide scope; say which. Skip CAP-003 and CAP-085.

For each: complexity sum, engineer level, dev tasks, existing-test edits as E-lines (owner signs later; plan to avoid them where a new test file will do), case A/B lock runs, overlap with in-flight branches (CAP-023 d6702c50, CAP-128 on grugops/ticket-to-pr-CAP-128, CAP-086 cefeeb2b+docs) and a suggested start order that minimises suite-lock time (the lock is the bottleneck: one full-suite user at a time, ~45 min per run). Move each scored ticket Ready -> Ready for Dev (WIP 6) with a Board-notes line; leave unready ones in Ready with the missing input named.

Planning files only (tickets, board.md); no code, no runs, no `git stash`, no push, no main. Do not edit CAP-086.md or CAP-128.md (engineers are on them). Retry on index.lock. One note per ticket in that ticket's context (lowercase cap-NNN), plus a summary note in context `ready-tl-triage`; `node tools/grugops/claim.js done ready-tl-triage`.
