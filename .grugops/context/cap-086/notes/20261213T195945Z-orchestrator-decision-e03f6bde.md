---
id: 20261213T195945Z-orchestrator-decision-e03f6bde
kind: decision
by: orchestrator
at: 2026-12-13T19:59:45Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-arch
  - ADR-0009
supersedes: 
seal: sha256:d980cd7f3621a9531c2c012597ec5571caa3561d549095afd37885db4eb8988d
---

Routing cap086-arch -> grugops-architect-design.

Question from QE gap G-1 (note bc537db6): `instruments set` can change an instrument's currency with no guard. After that, adopting a hand-added close in an older date file is refused with `CURRENCY_MISMATCH` on the close already recorded, while `prices set` still adds to that date. Fail-closed today. Under ADR-0009 (and ADR-0026 for adopt if relevant): may `instruments set` change a currency once closes exist? Options at least: (a) allow, current behaviour stands, document it; (b) refuse a currency change when recorded closes exist; (c) other. Recommend one with the reason, and say whether it blocks CAP-086 (expected: no; it is an instruments-set behaviour) or is a follow-up for a new or existing ticket (name it; do not create tickets, propose them in your note).

Read-only design work: no code, no test runs needing the suite lock (batch 46 holds it), no `git stash`, no push. If an ADR needs editing, draft the change in your note for the owner; do not change an accepted ADR's decision without the owner. Publish a decision or claim note in context `cap-086`, then `node tools/grugops/claim.js done cap086-arch`.
