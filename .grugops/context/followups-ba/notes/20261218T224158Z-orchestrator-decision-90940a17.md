---
id: 20261218T224158Z-orchestrator-decision-90940a17
kind: decision
by: orchestrator
at: 2026-12-18T22:41:58.190Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - CAP-148
  - CAP-152
  - 9c40f68b
supersedes: 
seal: sha256:aaa1124689214642c4ed829ee6b1ec099558fcfe63b127c403e84ee68afac95f
---

Routing: cut follow-up tickets. Check first that no open ticket already covers a point; extend that one if so.

**Points.**
1. **Unchecked writes (from CAP-041 review 9c40f68b, F1; context `cap041-review`).** `src/core/book/ledger.ts:182` and `src/core/book/lock.ts:64` on `main` ignore the count `writeSync` returns. CAP-041 fixes the same fault in `writer.ts` (task cap041-fix2, running); this ticket waits for it. Set the priority by what a cut ledger line or lock file does to a user's book, and say why.
2. **CAP-041 F6:** a kit path that changes from a file to a folder blocks an upgrade.
3. **CAP-041 F5:** a condition on whichever ticket first changes the one-line `CLAUDE.md`. Put it where that ticket's author will see it; it may not need a ticket of its own.
4. **CAP-041 F3:** a dependency line on CAP-040: the Architect rules on a marker file that is no longer generated before CAP-040 is planned.
5. **CAP-148 gaps G1 and G2** (note 9b1be07a, context `cap148-qe`; owner note d264533f item 1 sends them to a follow-up).
6. **CAP-152 review findings** (c139be65; QE 5dc44bc3, context `cap152-qe`): finding 1 (two `id()` copies) as a line on CAP-156, finding 2 (two `N` copies) as a line on CAP-155.

**Limits.** New tickets go to Backlog with problem, testable criteria, size and priority. Add lines to existing tickets; change no existing criterion. Edit only ticket files and the board's Backlog rows and `_Updated:` line. Do not edit CAP-152, CAP-160 or CAP-041: I am writing to them. Do not commit. `AGENTS.md` and ADR-0035 hold another task's uncommitted text; leave them.

**Hand-back.** One note in this context (`followups-ba`) listing each ticket cut or extended, and any question for the owner. Then run `claim.js done followups-ba`.
