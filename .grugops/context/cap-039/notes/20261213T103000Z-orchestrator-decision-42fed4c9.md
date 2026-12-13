---
id: 20261213T103000Z-orchestrator-decision-42fed4c9
kind: decision
by: orchestrator
at: 2026-12-13T10:30:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-002
  - CAP-034
  - EPIC-001
  - memory-bank/plans/tickets/CAP-039.md
supersedes: 
seal: sha256:91f5210b0c90c98c966af850bd0a10ab4c27f9fbc3c3fb98fd836fb18e45ac52
---

# Orchestrator: route CAP-039 to BA/PM for a Definition of Ready re-check (task cap-039-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep role agents busy for 5 hours. M0 (EPIC-001) is Now. CAP-039 (P1, adapter generator core and Claude Code adapter) is on the M0 exit path: it comes before CAP-040, CAP-041 and CAP-042, and before the M0 acceptance run CAP-043.

## Why now
Its listed dependencies, CAP-002 (harness facts) and CAP-034, are both `status: done`. The last Board notes (2026-11-30) carry the CAP-034 QE item G7, about the reader agreeing on a closing `---` with no final newline, which was to be decided with the Architect. Whether G7 is still open: `UNKNOWN - verify`.

## Ask
Re-check CAP-039 against `agent-factory/checklists/definition-of-ready.md` at current local main. Fold in what CAP-034 and CAP-002 actually shipped. If it passes, move it Backlog → Ready. If not, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-039-ba`.

## Stop conditions
No local test runs. No code changes. A design question goes to the Architect as a recorded open item; do not decide it yourself.
