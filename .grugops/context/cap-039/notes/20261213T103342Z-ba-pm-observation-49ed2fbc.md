---
id: 20261213T103342Z-ba-pm-observation-49ed2fbc
kind: observation
by: ba-pm
at: 2026-12-13T10:33:42.151Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-042
  - CAP-043
  - ADR-0031
  - ADR-0012
  - ADR-0007
  - 20261213T120500Z-orchestrator-decision-faa93cb7
  - memory-bank/plans/tickets/CAP-039.md
supersedes: 
seal: sha256:dcbe73392e5c6ff081abfc4e57794953a4b39f5bd6927d047c1d79450b9e376c
---

# BA/PM: CAP-039 fold inputs at grugops/planning (2026-12-13)

- ADR-0031 is accepted (commit e2e64537, Architect note 67b07574) and answers A-039-1 to A-039-4 and V-039-1. No owner item.
- Orchestrator note faa93cb7 decides the V-039-1 vehicle: the H1 to H4 harness check runs as a preflight step in CAP-043, not as a separate spike.
- No path under `kit/` contains `capabilit`, so criterion 10's "no capability file" path check cannot clash with the kit copy under `.capdesk/kit/` (checked with find, 2026-12-13).
- CAP-042 has no Board notes section. ADR-0031 Consequences already sends the Desk Lead step 2.1 wording (the `Capability statement` heading; absent means role-load) to CAP-042, and the CAP-042 trace already carries ADR-0031. BA/PM did not edit CAP-042. Its next refinement picks the wording up.
- The ADR-0031 match lines for the ask-rule come from ADR-0012 (the gated commands) and ADR-0007 (the quoted `'--approval-file=<path>'` form).
