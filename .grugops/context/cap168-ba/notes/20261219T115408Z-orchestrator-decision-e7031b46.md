---
id: 20261219T115408Z-orchestrator-decision-e7031b46
kind: decision
by: orchestrator
at: 2026-12-19T11:54:08.222Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - e6350f41
  - 664b624e
  - e10c6864
supersedes: 
seal: sha256:688c7230b7568db6ca5fcdfd4310eb324ade3a1c1cdad6fc2bfa304c3efc0b38
---

Routing: BA/PM places the follow-ups of CAP-168.

**Findings.**
- A1 (note e10c6864, context `cap168-review`) and the hint conflict (note 664b624e, `cap168-sec`): a fault during `init` leaves a directory; `doctor` says to run `init`, and `init` says `BOOK_EXISTS`.
- G1 (note e6350f41, `cap168-qe`): if the append's write and its close both fail, the close error is reported; D-168-1 says the first error.
- G2 (same note): the ledger file is replaced during the append, and the command exits 0 without an entry on disk (NFR-03). Not new.

**Task.**
1. Check each one against the open tickets (CAP-171 and CAP-174 above all). Add it to a ticket that already covers it, or write a new ticket with the next free CAP number. Join them only if one change fixes them together.
2. Give each ticket criteria, size, priority, its board row (160 characters at most) and column Backlog. Say whether M0 needs it and why.
3. If a finding needs an ADR answer or an owner decision, put the question with a recommended answer in the note; do not decide it.

**Limits.** No code, test or ADR change. No criterion of an existing ticket changes without saying so in the note. The scratchpad is shared: make your own folder in it (`ba168/`), write only there and delete only that. A gate runs on core 0: keep probes off it. Do not commit.

**Hand-back.** One note in this context (`cap168-ba`), written from the main checkout. Then run `claim.js done cap168-ba` there.
