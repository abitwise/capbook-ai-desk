---
id: 20261219T000143Z-orchestrator-decision-39e35882
kind: decision
by: orchestrator
at: 2026-12-19T00:01:43.727Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - CAP-168
  - 6b6c2aa7
  - ad3a459f
supersedes: 
seal: sha256:f211202d402dd73956c348736723128fb724f42a0678d7feea05a58afa8e0854
---

Routing: two design points.

1. **Which stored status pack is the "previous" one for the Portfolio Analyst's pack (CAP-173).** Your rule in 6b6c2aa7 (context `packs-arch`) does not fit: status packs are not gated, and failed ones stay in `reports/`. Find the rule in the design, the ADRs and FEAT documents, with its source, or propose one with its trade-off. Do this part first: it holds up the plan for CAP-173.
2. **D-168-2 (CAP-168):** how to stop a kill during the creation of `.capdesk/lock` from blocking later writes. See note 95c772ac (context `cap041-qe`), gap 3, and the drafts of criteria 7 and 8 in ad3a459f (context `packs-ba2`), which are with the owner. Give the build spec, how it keeps two live writers apart, and what it does to a lock left by an older version. Say whether criterion 7 can be met as drafted.

**Stop line.** A change to an accepted ADR decision or to a criterion goes to the owner: draft it in your note only.

**Limits.** Read-only on code, ADRs, tickets and the board; probes in your own new scratch folder. No full suite and no heavy file. Do not commit.

**Hand-back.** One note in this context (`arch-prev168`), then run `claim.js done arch-prev168`.
