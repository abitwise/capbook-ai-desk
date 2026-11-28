---
id: 20261128T172823Z-orchestrator-decision-33ae85e0
kind: decision
by: orchestrator
at: 2026-11-28T17:28:23.348Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-004
  - CAP-005
  - CAP-006
  - CAP-016
  - CAP-017
  - EPIC-001
  - ADR-0026
supersedes: 
seal: sha256:0a78729efadedc70a428fec07f1b6e2b3cfd4ad0e8ae6514711d7f585ee22fe2
---

Owner decisions (fifth set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim: "1. yes; 2. let's do epic-based UATs, accept ; 3. refused import list can list first 1000, but we can reduce it to 200 as well, broker exports are probably less than 1 MiB, last was 90 KiB, if i don't put branch protection on are there more risks? But at the same time are we faster?"

1. CAP-006 Workflow 04 step 15 hand-off (Tech Lead move note 20261128T092827Z-tech-lead-decision-017829cd): **yes**. The answer note is filed in cap-006.
2. Acceptance: the owner **accepts** the four tickets in Ready for UAT: CAP-001, CAP-004, CAP-005 and CAP-016 (all EPIC-001). The acceptance covers the accepted risks recorded at review: CAP-001 A1-A7 and X2-X5, CAP-004 AR1-AR6, CAP-016 AR1-AR4. Each still closes to Done only after a human merges its PR (lean Definition of Done). The UAT Planner moves them Ready for UAT -> In UAT and records the sign-off.
3. UAT approach: **epic-based UAT**. Business acceptance scenarios are assembled as one UAT pack per epic, not per ticket. Open point, put back to the owner: EPIC-001 holds 52 of the 53 tickets (the whole M0), so how per-ticket sign-off for Done works between now and the epic pack is UNKNOWN - verify. Until the owner answers, the Orchestrator asks the owner for a short per-ticket accept as each ticket reaches Ready for UAT.
4. Refused-import error list (owner question from gf-arch15 note 20261128T085126Z-architect-design-decision-19221c3c): the owner **allows a cap**, at the first 1000 errors or as low as 200, plus a total count. This changes owner decision 8. Routing: the Architect picks the value inside 200-1000, writes the one amendment, and BA/PM adds the CAP-017 criterion.
5. Input file size cap (ADR-0026, 1 MiB): **keep**. The owner's broker exports are probably under 1 MiB; the last was 90 KiB.
6. Branch protection on main: the owner asked whether going without it adds risk and whether it is faster. The Orchestrator answers in chat; no decision yet.
