---
id: 20261213T125000Z-orchestrator-decision-9d580348
kind: decision
by: orchestrator
at: 2026-12-13T12:50:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-045
  - 20261213T102916Z-ba-pm-decision-920cbac1
  - memory-bank/50-decisions/ADR-0011-step-2a-scan-and-ledger-adopt.md
supersedes: 
seal: sha256:e4aeb02e0cecff6ed679b9f2edd5d10d249431820c017b14e4701d1198afbea6
---

# Orchestrator: route CAP-086 open item H to the Architect (task cap-086-arch)

BA/PM's DoR pass (decision 920cbac1; commit 1d3d6951) put CAP-086 in Ready, with one non-blocking item H for the Architect, to settle before the Tech Lead plan. ADR-0011 line 142 (the table row) and line 266 (the gf-arch53 Text bullet) still carry the `prices set --correct` clause in the PRICE_CONFLICT hint. CAP-045 (`prices set --correct`) is still in Backlog, so the M0 hint cannot offer it. BA/PM already aligned FEAT-001 line 103 to the M0 hint.

## Ask
Amend ADR-0011 so that the M0 PRICE_CONFLICT hint text matches what CAP-086 criterion 12 and FEAT-001 now say. Record where the `--correct` clause comes back (CAP-045). Check whether any other ADR line or criterion depends on the old text. Publish notes per Workflow 16 with CAP-086 in refs, then run `claim.js done cap-086-arch`. (The ADR file name above is from memory; find ADR-0011 in `memory-bank/50-decisions/`.)

## Coordination
Another Architect (cap-024-arch2) is working on ADR-0030 and ADR-0006 at the same time. Do not edit those. Do not create a new ADR.

## Stop conditions
No local test runs. No code changes.
