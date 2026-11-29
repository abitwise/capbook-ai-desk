---
id: 20261128T221603Z-orchestrator-decision-1df94803
kind: decision
by: orchestrator
at: 2026-11-28T22:16:03.536Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - CAP-012
  - CAP-006
  - CAP-056
supersedes: 
seal: sha256:359f27307f30710076f851bcf016e3e0d6ccc93e8fc910e4e9c0ec8cdaa87c4c
---

Board move (Orchestrator records the Security/NFR exit), 2026-11-28: CAP-055 In Security/NFR -> Ready for UAT. Security/NFR PASS_WITH_RISKS at head 91bfaad (20261128T221517Z-security-nfr-observation-fb070ef8); no blocking fix; accepted risks R1-R7 in 20261128T221523Z-security-nfr-decision-d9a5fd7f for the owner to confirm at accept. CAP-006 accepted risk A1 is closed by this change (evidence in the observation). Non-blocking fix F1 (the "result could not be serialised" stderr line lacks the value escape; one escapeValue call plus one test) is routed, as Security allows, to the next ticket that edits src/cli/main.ts (CAP-012's approval part), recorded here for its Tech Lead re-plan. R6 (dynamic import() not caught by the src/core bans) is noted for CAP-056/CAP-052. Branch grugops/ticket-to-pr-CAP-055 at 91bfaad on main 7b2a5d2.
