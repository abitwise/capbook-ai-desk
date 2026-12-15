---
id: 20261214T222730Z-orchestrator-decision-7cf11442
kind: decision
by: orchestrator
at: 2026-12-14T22:27:30Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - CAP-112
  - CAP-144
  - FU-158-1
supersedes: 
seal: sha256:a1f6bb41b6a76156a6024062ff964fe41de3dd1f1845431876aa93bc921d6fe4
---

Route the Tech Lead to score and plan CAP-158 (six CAP-112-rule timeouts, XS, P2; BA/PM note c763e2c3 in bapm-ci47-follow, commit 4946cefa). Also give a one-line sizing for FU-158-1 (survey-timeouts.mjs parse-count check fails on the multi-line it.each title in test/cli/cap086-qe.test.ts:223) so it can be cut as its own ticket. Note the overlaps BA/PM found: CAP-144 (run.test.ts line 41, different test), CAP-026 (out-of-band-write.test.ts, different line), and the CI47 fix branch 56964ba6/c06023dc.
