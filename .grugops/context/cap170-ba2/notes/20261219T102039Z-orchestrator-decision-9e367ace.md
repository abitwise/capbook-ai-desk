---
id: 20261219T102039Z-orchestrator-decision-9e367ace
kind: decision
by: orchestrator
at: 2026-12-19T10:20:39.121Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - 06044252
supersedes: 
seal: sha256:d1dfb0781b9f37649242dbe5793c6b3b01aee209fd13f345d379ec078ae72546
---

Routing: BA/PM corrects one bullet of CAP-170.

**Task.** In `memory-bank/plans/tickets/CAP-170.md`, "Out of scope", correct the G4 bullet with the wording suggested in note 06044252 (context `cap170-review2`). ADR-0026 "(OQ-170-1)" decides exit 2 for a repository whose worktree list names a commit. The note also names a second shape (a loose `main` ref and a garbage `packed-refs`): the bullet must be true for both. If another ticket repeats the old sentence, name it in your note.

**Limits.** No acceptance criterion, ADR, code or test changes. If the correction would change a criterion, stop and say so. Another BA/PM task (npm12-ba) edits the board and a new ticket: leave those alone. Do not commit.

**Hand-back.** One short note in this context (`cap170-ba2`), written from the main checkout, with the old and the new text. Then run `claim.js done cap170-ba2` there.
