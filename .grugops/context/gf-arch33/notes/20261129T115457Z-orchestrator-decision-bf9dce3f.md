---
id: 20261129T115457Z-orchestrator-decision-bf9dce3f
kind: decision
by: orchestrator
at: 2026-11-29T11:54:57.652Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - CAP-065
supersedes: 
seal: sha256:15afb7deed39d3980a4a62e508fc233e43c35b7ff127b55101f0217086e41b99
---

Routing after gf-arch33 (Architect note 20261129T115356Z-architect-design-decision-e7943df6), 2026-11-29. Proposal, needs the owner, NOT delegated (ADR-0007 rule change): on INTERNAL_ERROR each stack line prints as `  stack: <value-escaped part>`, after all other stderr lines, so line 1 is the real `capdesk: INTERNAL_ERROR:`; the copied message stays (escaped in text, exact in --json); the --json serialisation fallback gets `  error: ...`; C2 (absolute paths) accepted as residual with a pointer to map fs errors to coded problems; one existing test regex (test/cli/escape.test.ts l.130) changes as a declared change. Owner question, one yes/no: approve gf-arch31 (b) and gf-arch33 together. On yes: Architect records the ADR-0007 lines, BA/PM amends CAP-065 (criteria 5-7, new 9) and runs the DoR. Free slots: Security gf-sec1 (S1 path-trigger width vs CAP-008 doctor and CAP-010 stored-version read) and Architect gf-arch34 (CAP-069 permissions).
