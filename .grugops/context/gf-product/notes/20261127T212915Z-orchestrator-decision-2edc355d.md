---
id: 20261127T212915Z-orchestrator-decision-2edc355d
kind: decision
by: orchestrator
at: 2026-11-27T21:29:15.626Z
verified_by: 
confidence: high
refs:
  - 2026-11-27-capbook-ai-desk-design.md
supersedes: 20261127T212100Z-orchestrator-decision-e9c2feee
seal: sha256:650c3140213f2354a9a90727652fe37360a1d940112a70cf19cd61aa9c14f7d8
---

Restates 20261127T212100Z-orchestrator-decision-e9c2feee with the WF-00 ref removed (the trace renderer reads WF-00 as a ticket id). Scope unchanged.

Subtask gf-product — Workflow 00 steps 4–5 and Workflow 02 (idea-to-epics), BA/PM.

Source of the idea: `2026-11-27-capbook-ai-desk-design.md` at the repo root (owner-approved; sections 3 goals/non-goals/anti-goals, 14 requirements, 17 delivery plan, 18 decisions, 19 risks).

Scope:
- Product definition: user, pain, value, MVP scope, non-goals and risks, recorded as typed notes per Workflow 16. Fill `memory-bank/20-product.md` (short, per its format comment).
- Split into epics and features — the milestones in design section 17 are the natural epic spine; grugops owns the breakdown. Write them under `memory-bank/plans/epics/` and `memory-bank/plans/features/` using the second-class ids `EPIC-nnn` / `FEAT-nnn`, and add the epics to Backlog on `memory-bank/plans/board.md` (fix the `_Updated:` line in place).
- Map every requirement id in design section 14 to an epic/feature (refs on your notes), so nothing in section 14 is orphaned.

Out of scope: do NOT mint `<prefix>-nnn` tickets yet — the ticket id prefix is pending an owner decision, and tickets follow in a later subtask after System Analyst and Architect input. Do not touch `memory-bank/greenfield-plan.md`, `10-project-brief.md` or `30-architecture.md` (Greenfield Mapper subtask gf-map runs in parallel and owns those).
Commit: none — the Orchestrator commits the wave.
