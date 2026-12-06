---
id: 20261130T021844Z-orchestrator-decision-f01bce0b
kind: decision
by: orchestrator
at: 2026-11-30T02:18:44.117Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0004
supersedes: 
seal: sha256:951805a31f75d6cc95318682c3cd6fd1b001399308c334012f61edde296ab37e
---

Routing after gf-arch54 (Architect note e1ded031), 2026-11-30. The ADR-0002, ADR-0004 and ADR-0011 lines marked gf-arch54 are accepted, within the rules.
- The step 2a cost was replaceEscapeSet's per-code-point loop. A module-load regex built from ESCAPE_SET gives identical output (all 1,114,112 code points and 200,000 random strings). A 20,000-entry write goes from 4.7 s to 0.5 s; a 1 MiB entry from 0.84 s to 0.06 s; doctor speeds up the same way. Every line is still checked and doctor keeps its full check.
- The adopt choices are confirmed. One change: adopt text path lines become `  path: <escaped path>`.
- These are tasks for CAP-009's integration round after batch 15: escape.ts, the adopt renderer, docs C4-T12, the timing tests, the comparison test, escape-path tamper pairs and the no-skip guards.
Owner proposals, queued:
- P1, the HEAD-prefix skip in step 2a. The Architect and the Orchestrator recommend DECLINING it. Proven unsafe: a committed hash edit and a committed non-canonical line get through with the skip. It saves only about 0.2 s after the fix. Not adopted unless the owner asks.
- P2, a new NFR-16 write-latency target: one write under 2 s on a 20,000-entry ledger and under 1 s with a 1 MiB entry, doctor under 2 s, on the CI Linux runner. An NFR target is the owner's rule. The Orchestrator recommends yes; the measured times after the fix leave large headroom.
