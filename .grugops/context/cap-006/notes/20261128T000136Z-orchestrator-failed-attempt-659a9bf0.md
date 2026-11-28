---
id: 20261128T000136Z-orchestrator-failed-attempt-659a9bf0
kind: failed-attempt
by: orchestrator
at: 2026-11-28T00:01:36.773Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - src/cli/main.ts
supersedes: 
seal: sha256:0d701faa2281457a2770f4e5d0bb98eb1be5329eefaaccd641cb9baed2c68f06
---

Cause: gate

CAP-006 QE/E2E review (subtask cap-006-qe) ended BLOCKED_NEEDS_FIX at head a3308a4 (QE test commit a412cf8 on top). All acceptance criteria and T1–T8 pass and the gate is green. One low-severity gap blocks: G1. A given inline `--as-of=-1` is not echoed in `as_of` on refusal, so the refusal depends on the clock, which contradicts docs/commands.md `## Output` and NFR-01. Repro, cause in src/cli/main.ts and fix options are in QE verdict 20261128T000043Z-qe-e2e-observation-7027811d (read it there; not restated). Non-blocking N1–N5 there too. QE accepts all 8 engineer deviations (2 is incomplete, which is G1) and says trigger Security/NFR.
The engineer's self-fix budget was not used, because QE raised this after the engineer's gate run. First block on CAP-006; no Move: yet.
Branch context: CAP-006 is built on CAP-005 0224a22. CAP-005 (canonical.ts fix) and CAP-001 (Security R1) are both Blocked awaiting the owner, so the plan should fold G1 into the planned rebase.
Board: CAP-006 In Review → Blocked; the Tech Lead clears it (Workflow 04 step 15).
