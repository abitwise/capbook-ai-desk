---
id: 20261128T173023Z-uat-planner-decision-97c99b68
kind: decision
by: uat-planner
at: 2026-11-28T17:30:23.436Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - EPIC-001
supersedes: 
seal: sha256:d3eb4cb4b4e230fb01358507fa1110a2e89d72a8a0fc845dad6a677f04d5f09b
---

CAP-005 acceptance sign-off by the named human (UAT Planner, subtask uat-e001-1, 2026-11-28).

## Sign-off
- Who: Olger Oeselg, the owner. Date: 2026-11-28.
- What: he accepts CAP-005 (Determinism primitives for canonical output and hashing), one of the four EPIC-001 tickets in Ready for UAT.
- Source: owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0 (owner-decisions), item 2. His words there, verbatim: "1. yes; 2. let's do epic-based UATs, accept ; 3. refused import list can list first 1000, but we can reduce it to 200 as well, broker exports are probably less than 1 MiB, last was 90 KiB, if i don't put branch protection on are there more risks? But at the same time are we faster?"
- Item 2 of his answer ("accept") is the acceptance.

## Accepted risks the sign-off covers
- None named. The owner decision note lists accepted risks for CAP-001, CAP-004 and CAP-016 only. CAP-005 had no Security/NFR trigger.
- The QE gaps 1-3 were ruled non-blocking by Tech Lead decision 20261128T085659Z-tech-lead-decision-c67c7f67 (cap-005) and routed to other tickets. They stay owned there.

## UAT scenarios: deferred to the EPIC-001 pack
- The owner chose epic-based UAT: one UAT pack per epic, not one per ticket (owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0, item 3).
- So this ticket has no per-ticket business scenarios. Its scenarios go into the EPIC-001 UAT pack.
- That pack is not built yet. An open owner question decides how it works: EPIC-001 holds 52 of the 53 tickets (all of M0), and how per-ticket sign-off for Done works before the epic pack exists is UNKNOWN - verify (owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0, item 3).
- This note records only the owner's acceptance above. It does not claim any UAT scenario passed. No scenario was run.

## Board move and what comes next
- Moved Ready for UAT -> In UAT on memory-bank/plans/board.md (owner: Human owner, since: 2026-11-28). Subtask uat-e001-1.
- Lean mode: the ticket stays In UAT. It closes to Done only after a human merges its PR and the lean Definition of Done holds. The Orchestrator makes that close. The UAT Planner does not move it to Ready to Release or Done.
- No agent signed anything here. The sign-off is the named human's own, as quoted.
