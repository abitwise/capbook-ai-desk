---
id: 20261219T003144Z-orchestrator-decision-781b443c
kind: decision
by: orchestrator
at: 2026-12-19T00:31:44.869Z
verified_by: 
confidence: high
refs:
  - CAP-027
  - CAP-018
  - a0765b04
supersedes: 
seal: sha256:aaeb85c947c0dbb48bf5ceb0db4b3c5cd43dece8ede1ab0da9f52e0bf1f20e49
---

Routing: CAP-027 after its design pass.

**Inputs.** Architect note a0765b04 (context `cap027-arch`).

1. **Move CAP-027 criteria 9 and 10** (mapping proposals) to CAP-018, word for word (agreed by the Orchestrator). Correct the dependencies and the test notes in both.
2. **Close the two open points of criterion 17** with the path form and codes of the note. Do not edit the criterion: its text says the design pass names them, so record them beside it.
3. **Evidence checklist.** Setup gate 1 and `status` have almost no agreed text. Draft it in your note from the design, the kit files and the accepted ADRs, and mark each line as taken from a source or new. New lines are for the owner.
4. **Export rows.** The kit asks the Checker to confirm every export row, and the pack does not hold the export. Put the Architect's one fixed line into CAP-027's scope, or say which criterion it would need.
5. **Other tickets:** CAP-048 (match a mapping `FAIL` by the whole id), CAP-029 criterion 8 (the code is `FLAG_NOT_APPLICABLE`; record it beside the criterion), CAP-031 (the planned `checkArtifact` must let its caller tell problems in the artifact from faults in the book's own files; a scope line, not a criterion).
6. **OQ-027-1** goes into CAP-018 as an open owner question, not urgent.

**Stop line.** No criterion added, loosened or removed, apart from the move in 1. Open owner questions stay open.

**Limits.** Tickets only, and the board row if a title changes. No code, no tests. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap027-ba`), with what CAP-027 still waits for, then run `claim.js done cap027-ba`.
