---
id: 20261218T234908Z-orchestrator-decision-cc182df7
kind: decision
by: orchestrator
at: 2026-12-18T23:49:08.087Z
verified_by: 
confidence: high
refs:
  - CAP-027
  - CAP-028
  - CAP-029
  - d264533f
supersedes: 
seal: sha256:ad515328b68d0d268a8568393ca94e4d23a775b58ae850a65ae3ae0b1271c864
---

Routing: Definition of Ready for the three M0 pack builders.

**Subject.** CAP-027 (Portfolio Analyst and Compliance Checker), CAP-028 (Desk Lead and Strategist), CAP-029 (Bookkeeper), all in Backlog. Their base is on local `main`: CAP-026 and CAP-166 are Done.

**Task.**
1. Re-check each ticket against the Definition of Ready at local `main`, with the pack engine as it was built (CAP-026, CAP-166) and the settled answers (notes d264533f and 923afe36, context `owner-decisions`). Correct stale references and file names. Move a ticket that passes to Ready (5 of 8 now).
2. Say what S166-3 (d264533f) still needs, who does it and in which ticket: it has to be in before the first of the three merges.
3. Say which of the three can be built side by side, which files they share, and the best order for M0.
4. Plan 33e40f32 (context `cap031-tl`), choice 1: the Portfolio Analyst and Compliance Checker kit files need a step that reads the full pack id with `context --run … --json`. Name the ticket that should carry it and add it to that ticket's scope if it fits there without a criterion change.

**Stop line.** Do not add, change or remove an acceptance criterion. Where one needs it, write the exact before and after in your note for the owner.

**Limits.** Edit only these tickets, the one named in 4, and the board. No code, no tests. Do not touch CAP-031 or CAP-171: their questions are open. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`packs-ba`), then run `claim.js done packs-ba`.
