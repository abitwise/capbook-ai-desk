---
id: 20261127T212828Z-ba-pm-observation-d6d4ebe9
kind: observation
by: ba-pm
at: 2026-11-27T21:28:28.820Z
verified_by: 
confidence: medium
refs:
  - 2026-11-27-capbook-ai-desk-design.md
  - req:FR-02
  - req:NFR-11
  - FEAT-003
  - FEAT-013
  - FEAT-024
  - FEAT-035
  - FEAT-036
supersedes: 
seal: sha256:73ddafff43ea6acda936b5580bf082bcac1a4ce44c5cd563be3f102d648d460e
---

Open items for the Orchestrator and owner from gf-product. None blocks the epics. Each blocks the tickets named.

1. OWNER-TIME CONFLICT (owner). G6/NFR-11 says a normal month costs under 30 minutes. The rhythm table in design section 7.3 already adds up to more:
   - weekly brief, 3 min x about 4.3 weeks: about 13 min
   - monthly position update: 5 min
   - contribution: 10 min
   - deep scan: 10 min
   That is about 38 min/month, before daily digests (0-2 min), light scans (0-2 min/week) and the amortised quarterly 30 min. Without exploration (no single stocks) it is about 28 min.
   Question for the owner: which activities count toward "a normal month"? UNKNOWN - verify. This affects acceptance for FEAT-013 and FEAT-036.
2. JSON IMPORT PLACEMENT (owner). FR-02 requires generic CSV and JSON. Design section 17 names CSV only for M0, and no milestone names JSON. JSON is scoped in FEAT-003 (EPIC-001). Whether it is part of the M0 exit is UNKNOWN - verify.
3. CHALLENGER HAS NO REQUIREMENT ID. FEAT-024 traces to design sections 6.3 and 18 (decision 9) only. The owner may want an FR added; no action taken.
4. AGENT EVALUATIONS NOT PLACED. Design section 15 defines them, but section 17 gives them no milestone. They are scoped in FEAT-035 (EPIC-007). Starting early cases in EPIC-001 would test the "numbers from the core" anti-goal sooner. UNKNOWN - verify (Orchestrator/owner).
5. TRACE REF SHAPE (Orchestrator). trace-render treats any unreserved ID-shaped ref as a ticket. The orchestrator note ref WF-00 already produced memory-bank/plans/traceability/WF-00.md, and state-check reports the trace as stale. BA/PM used req:FR-nn / req:NFR-nn and avoided WF-nn refs. Suggest dropping WF-nn refs, or rendering and accepting the WF-00 trace, before the wave commit.
6. TICKET PREFIX (owner). factory.config.json id_prefix is still ABC. Tickets wait on this, per the task scope.
7. CONFIG NFR DEFAULTS. These are web-oriented; see the NFR note.
8. METRICS. memory-bank/plans/metrics.md was not updated: Workflow 00 says no metrics beyond seeding, and Workflow 02's throughput/lead time counts tickets, of which there are none yet.

Next (Workflow 00 steps 6-9): System Analyst and Architect/Design. Architect ADRs are needed for the builder-owned unknowns listed in the risk note before EPIC-001 tickets can reach Ready.
