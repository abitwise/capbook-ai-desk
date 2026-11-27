---
id: 20261127T225637Z-orchestrator-failed-attempt-aa3cf248
kind: failed-attempt
by: orchestrator
at: 2026-11-27T22:56:37.525Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - src/core/model/canonical.ts
supersedes: 
seal: sha256:4475d9daa54bd3ac12c66c113e1c30e475da8df3d094a6b20fdcf0063264d676
---

Cause: gate

CAP-005 QE/E2E review (subtask cap-005-qe) ended BLOCKED_NEEDS_FIX on branch grugops/ticket-to-pr-CAP-005 at 0a5715c (aa5998f plus the QE test commit). All acceptance criteria pass, every gate command exits 0, and the tests match the ADR-0002 vector table row for row. One agent-fixable gap blocks: `canonicalJson` silently drops symbol keys, non-enumerable own properties and non-index array keys, so two different values can share one `sha256Canonical`. Gaps 2–6 are non-blocking. Details are in QE note 20261127T225554Z-qe-e2e-observation-d865b501 (read it there; not restated). QE says do not trigger Security/NFR.
The engineer's self-fix budget was not used on this, because QE raised it after the engineer's gate run.
Branch dependency: this branch is built on CAP-001 (73fc22e), which is Blocked too (failed-attempt 20261127T225557Z-orchestrator-failed-attempt-799d3842). The CAP-001 fix will need this branch rebased onto the new CAP-001 head. The plan should cover that order.
Human-only gate item (skip-integrity registry missing) does not take this path; the Orchestrator raises it with the owner.
Board: CAP-005 In Review → Blocked; the Tech Lead clears it (Workflow 04 step 15).
