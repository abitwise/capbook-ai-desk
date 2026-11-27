---
id: 20261127T233205Z-orchestrator-failed-attempt-9f329f3c
kind: failed-attempt
by: orchestrator
at: 2026-11-27T23:32:05.797Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - src/core/model/canonical.ts
supersedes: 
seal: sha256:739df939c6780598fbd087e9b4d91b5cdc2f9ba0b8ba75f954a886269750da02
---

Cause: gate

CAP-005 QE/E2E re-review (subtask cap-005-qe2) ended BLOCKED_NEEDS_FIX at head 685848f (QE test commit 0224a22 on top). One gap blocks: `canonicalJson` still silently drops array keys that match the index pattern but are 2^32-1 or larger, which are not real indices. That breaks R1's "never silently drops". QE's repro and the suggested one-line fix are in verdict note 20261127T233114Z-qe-e2e-observation-56c17410 (read it there; not restated). Gaps 2–6 are non-blocking. Rebase must-keeps and test integrity are confirmed. QE confirms no Security/NFR.
This is the second block on CAP-005. The re-plan (20261127T230047Z-tech-lead-decision-73d5457d) used the other move; the escalation (mid -> senior) is unspent. The engineer's self-fix budget was not used, because QE raised this after the engineer's gate run.
Note: CAP-001 is also Blocked (Security/NFR R1, failed-attempt 20261127T232824Z-orchestrator-failed-attempt-bbae2b4d). A CAP-001 commit means another CAP-005 rebase, so the plan should cover the order.
Board: CAP-005 In Review → Blocked; the Tech Lead clears it (Workflow 04 step 15).
