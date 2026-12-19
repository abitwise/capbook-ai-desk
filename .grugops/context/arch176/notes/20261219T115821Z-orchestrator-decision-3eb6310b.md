---
id: 20261219T115821Z-orchestrator-decision-3eb6310b
kind: decision
by: orchestrator
at: 2026-12-19T11:58:21.978Z
verified_by: 
confidence: high
refs:
  - CAP-176
  - CAP-178
  - 5032b82e
supersedes: 
seal: sha256:7ee71fa523af3cc80d57ae530ce834a5aef642249441434eed9e84cd8f806a51
---

Routing: Architect answers D-176-1 and D-178-1.

**Read.** BA/PM note 5032b82e (context `cap168-ba`), tickets CAP-176 and CAP-178, ADR-0004, ADR-0026, and the notes they name (e10c6864, 664b624e, e6350f41).

**Questions.**
- D-176-1: how does the owner get out of a half-made `init`? BA/PM recommends that the hints name the remedy and capdesk deletes nothing.
- D-178-1: does a write check that its entry is on disk before it reports success, or is the limit accepted and written into ADR-0004? BA/PM recommends the second. Weigh it against NFR-03, and say what the check would cost.

**Task.** Answer each with a decision, the reason and the rejected option. Write the ADR text each one needs as a **draft in your note**, with its exact place: an accepted ADR changes only after the owner's yes. Say which criteria of CAP-176 and CAP-178 can now be fixed.

**Limits.** Do not edit any ADR, ticket, code or test. ADR-0035 has an uncommitted edit that waits for the owner: leave it. A gate runs on core 0: keep probes off it. The scratchpad is shared: make your own folder in it (`arch176/`), write only there and delete only that. Do not commit.

**Hand-back.** One note in this context (`arch176`), written from the main checkout, with a one-sentence plain question for the owner per draft. Then run `claim.js done arch176` there.
