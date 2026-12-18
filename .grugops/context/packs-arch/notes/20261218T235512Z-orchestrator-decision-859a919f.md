---
id: 20261218T235512Z-orchestrator-decision-859a919f
kind: decision
by: orchestrator
at: 2026-12-18T23:55:12.736Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - ADR-0032
  - 50d4e73f
  - d264533f
supersedes: 
seal: sha256:ed8b7521fb2f60a21fc0db8812dd2bb00e261a725489f9505112068dd336956b
---

Routing: two Architect jobs for the M0 pack builders.

1. **Which stored digest and profile count as current (CAP-028).** BA/PM found no rule for a book that holds several (note 50d4e73f, context `packs-ba`, point 1). Look for one in the ADRs, the product design and the code on local `main`. If a rule follows from them, state it with its source. If not, propose one with its trade-off, and say whether it changes an accepted ADR decision. If it does, or if it picks product behaviour the design leaves open, it is an owner question: draft the text in your note only.
2. **S166-3 in ADR-0032 decision 6.** The owner approved it (note d264533f, context `owner-decisions`). Write the approved rule into the ADR, nothing wider, and name the exact character class and the sentence in `docs/commands.md` that the engineer must match. BA/PM is cutting the ticket now (context `packs-ba2`).

**Limits.** Edit ADR-0032 only. Read-only on the code. No full suite and no heavy file. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035, and do not touch tickets or the board.

**Hand-back.** One note in this context (`packs-arch`), then run `claim.js done packs-arch`.
