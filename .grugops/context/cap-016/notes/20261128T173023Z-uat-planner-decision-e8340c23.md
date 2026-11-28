---
id: 20261128T173023Z-uat-planner-decision-e8340c23
kind: decision
by: uat-planner
at: 2026-11-28T17:30:23.485Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - EPIC-001
supersedes: 
seal: sha256:bd3af791672662c840b160cce63b9db2a02962cfb497522e58aacbeed0d6ea2a
---

CAP-016 acceptance sign-off by the named human (UAT Planner, subtask uat-e001-1, 2026-11-28).

## Sign-off
- Who: Olger Oeselg, the owner. Date: 2026-11-28.
- What: he accepts CAP-016 (RFC 4180 CSV reader and generic row validation), one of the four EPIC-001 tickets in Ready for UAT.
- Source: owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0 (owner-decisions), item 2. His words there, verbatim: "1. yes; 2. let's do epic-based UATs, accept ; 3. refused import list can list first 1000, but we can reduce it to 200 as well, broker exports are probably less than 1 MiB, last was 90 KiB, if i don't put branch protection on are there more risks? But at the same time are we faster?"
- Item 2 of his answer ("accept") is the acceptance. The Orchestrator's note records it as covering the accepted risks recorded at review.

## Accepted risks the sign-off covers
- AR1-AR4, defined in Security/NFR decision 20261128T083802Z-security-nfr-decision-f8b15e75 (cap-016). Not restated here.
- Security later items L1, L3 and L4 stay required in or before CAP-017 (CAP-016 board notes). The sign-off does not retire them.

## UAT scenarios: deferred to the EPIC-001 pack
- The owner chose epic-based UAT: one UAT pack per epic, not one per ticket (owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0, item 3).
- So this ticket has no per-ticket business scenarios. Its scenarios go into the EPIC-001 UAT pack.
- That pack is not built yet. An open owner question decides how it works: EPIC-001 holds 52 of the 53 tickets (all of M0), and how per-ticket sign-off for Done works before the epic pack exists is UNKNOWN - verify (owner decision note 20261128T172823Z-orchestrator-decision-33ae85e0, item 3).
- This note records only the owner's acceptance above. It does not claim any UAT scenario passed. No scenario was run.

## Board move and what comes next
- Moved Ready for UAT -> In UAT on memory-bank/plans/board.md (owner: Human owner, since: 2026-11-28). Subtask uat-e001-1.
- Lean mode: the ticket stays In UAT. It closes to Done only after a human merges its PR and the lean Definition of Done holds. The Orchestrator makes that close. The UAT Planner does not move it to Ready to Release or Done.
- No agent signed anything here. The sign-off is the named human's own, as quoted.
