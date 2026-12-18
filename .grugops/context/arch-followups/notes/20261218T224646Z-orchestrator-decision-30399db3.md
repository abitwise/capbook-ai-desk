---
id: 20261218T224646Z-orchestrator-decision-30399db3
kind: decision
by: orchestrator
at: 2026-12-18T22:46:46.372Z
verified_by: 
confidence: high
refs:
  - CAP-040
  - CAP-041
  - CAP-168
  - CAP-169
  - CAP-170
supersedes: 
seal: sha256:5cc671765d32b7948a3ed51f5952e5d020d712e8909b89d69c890666744ceb6f
---

Routing: four design rulings that follow-up tickets wait for.

1. **CAP-041 F3** (review 9c40f68b, context `cap041-review`; the condition is now on CAP-040): what happens to `AGENTS.md` or `CLAUDE.md` when a later file set no longer generates it. ADR-0036 decision 5 says both "unchanged: removed" and "owner text outside the markers is kept". Say also whether CAP-041 must change now, while it is open.
2. **D-168-1** (CAP-168): may the core cut its own unfinished line off the ledger after a failed append, given that the ledger is append-only?
3. **CAP-169:** may the order of `PATH_REFUSED` and the install record read change?
4. **D-170-1** (CAP-170): which of the G1 and G2 repository shapes count as history?

BA/PM's facts and measurements: note 6bdc44aa (context `followups-ba`) and the three tickets.

**For each:** the ruling, why, the exact behaviour the ticket needs, and whether it fits the accepted ADRs. **Stop line:** if a ruling changes what an accepted ADR decides, or a criterion, write it as a question for the owner with options and your recommendation.

**Limits.** Read-only on code, ADRs, tickets and board. The main checkout holds your uncommitted CAP-160 text; leave it. Bounded scratch probes only.

**Hand-back.** One note in this context (`arch-followups`), then run `claim.js done arch-followups`.
