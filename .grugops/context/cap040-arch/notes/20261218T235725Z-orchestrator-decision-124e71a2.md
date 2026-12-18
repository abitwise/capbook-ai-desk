---
id: 20261218T235725Z-orchestrator-decision-124e71a2
kind: decision
by: orchestrator
at: 2026-12-18T23:57:25.615Z
verified_by: 
confidence: high
refs:
  - CAP-040
  - CAP-041
  - 9c40f68b
supersedes: 
seal: sha256:19b2d9fad87edf0b48af45d2748b630bcfb038b0266ede7b5ab4009c363874a5
---

Routing: rule on finding F3 of the CAP-041 code review, before CAP-040 is planned.

**Inputs.** F3 in note 9c40f68b (context `cap041-review`) and what dc3fe9b6 (context `cap041-review2`) says of it; the code at 182aa503 (worktree /tmp/capdesk-cap041-qe); ADR-0036; ticket `memory-bank/plans/tickets/CAP-040.md`.

**Task.** Say whether F3 is a fault, a limit to write down, or nothing. If it needs a change, say in which ticket and give the exact text or the build spec. Then check that the rest of CAP-040's scope still fits the adapter code as CAP-041 built it, and name anything the ticket gets wrong.

**Stop line.** A change to an accepted ADR decision or to a criterion goes to the owner: draft it in your note only.

**Limits.** Read-only on the code, the ADRs, tickets and the board. No full suite and no heavy file. Do not commit.

**Hand-back.** One note in this context (`cap040-arch`), then run `claim.js done cap040-arch`.
