---
id: 20261213T125000Z-orchestrator-decision-4a6f0f44
kind: decision
by: orchestrator
at: 2026-12-13T12:50:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T103705Z-tech-lead-decision-6c97434e
  - 20261213T102609Z-ba-pm-observation-330c65fe
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:8fd5710c0d277dcd77321fe5797f6ae8cca92628c3a3aa52ca18393a853885da
---

# Orchestrator: route CAP-024 Q1 and Q2 and the ADR-0030 step 2a pointer to the Architect (task cap-024-arch2)

The Tech Lead's plan (decision 6c97434e; commit fde6b592) moved CAP-024 to Ready for Dev (senior, sum 10, L) and asked two questions to be answered before dispatch:
- Q1: where the manifest's `kit_version` value comes from: (a) the package version, (b) `null` until CAP-041 writes `install.json`, or (c) read `install.json`.
- Q2: the ledger `run` value on a run's own writes: (a) `null` with no type change, or (b) the run id, widening `WriteContext.run` to `string | null`.

Also: BA/PM observation 330c65fe found that the step 2a scan refuses a real unlistable `prices/` or `runs/` (and a hand-damaged prices file or manifest) with OUT_OF_BAND_PENDING before group 5 is reached. So ADR-0030's line that "a fresh book whose `prices/` cannot be listed still exits 0" holds only for a fault injected at the seam. Add a pointer or clarifying line to ADR-0030.

## Ask
Answer Q1 and Q2 with their tradeoffs, as an amendment to ADR-0030 (or ADR-0006 for Q1), and add the step 2a clarification. Mark any answer that needs the owner as an owner question. Publish notes per Workflow 16 with CAP-024 in refs, then run `claim.js done cap-024-arch2`. Edit only the CAP-024 ticket's Tech Lead plan if the answer changes a task; otherwise leave the ticket to BA/PM.

## Coordination
Another Architect (cap-086-arch) is working on ADR-0011 at the same time. Do not edit ADR-0011. Do not create a new ADR unless you must; if you do, list `memory-bank/50-decisions/` right before you create it and right before you commit.

## Stop conditions
No local test runs. No code changes.
