---
id: 20261218T223447Z-orchestrator-decision-090f1bc4
kind: decision
by: orchestrator
at: 2026-12-18T22:34:47.963Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ab4285be
  - 20e4e3d3
supersedes: 
seal: sha256:75bb2778772aae6392ab653022075efc848393ae188f05f34885d0ae1c3cdac4
---

Routing: agent code review of CAP-041, before QE and Security/NFR.

**Subject.** `git diff e644e595..ab4285be`, branch `grugops/ticket-to-pr-CAP-041`, worktree /tmp/capdesk-cap041. Ticket `memory-bank/plans/tickets/CAP-041.md`; plan 6e742316 (`cap041-tl`); engineer notes 98705310 (`cap041-dev`) and ed86f8b6 (`cap041-fix`); Architect rulings 20e4e3d3 (`cap041-arch`); ADR-0036.

**Task.** Review against `agent-factory/checklists/pr-review-checklist.md`. You did not write this change. Give most time to what can lose or corrupt a user's files:
- the clear, record, write, commit order in `src/core/book/adapter.ts`, and every point where it can stop. The engineer's fault tests throw; they do not kill the process, so reason about a temp file or a lock left behind;
- what may be removed or overwritten, and on whose word: the record, the ledger, the marker rule, symlinks, case-folding disks;
- the shared changes in `install.ts`, `doctor.ts` and `writer.ts`, which other commands now depend on;
- the gap in ed86f8b6 about a later change to the one-line `CLAUDE.md`: say whether it needs a fix now or a follow-up.

**Limits.** Read-only on the branch: report, do not fix. The Architect's rulings are settled unless the code contradicts them or an ADR. QE/E2E rules on the four E-lines. A bounded scratch probe or a single light test file is fine; no full suite and no heavy file.

**Hand-back.** One note in this context (`cap041-review`), written from the main checkout. It opens `Review: pass` or `Review: changes`, carries a `Commit:` line, and gives each finding with file, line, severity and a concrete failure. Then run `claim.js done cap041-review` there. Do not move the board.
