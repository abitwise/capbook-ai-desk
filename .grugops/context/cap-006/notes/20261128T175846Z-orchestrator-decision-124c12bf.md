---
id: 20261128T175846Z-orchestrator-decision-124c12bf
kind: decision
by: orchestrator
at: 2026-11-28T17:58:46.634Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-055
supersedes: 
seal: sha256:38cf508bd1c0b7f839b32d3821f16de465a49f4ca221a306eb057acfd9fefcef
---

Board move (Orchestrator records the Security/NFR exit, 2026-11-28): CAP-006 In Security/NFR -> Ready for UAT. Security/NFR PASS_WITH_RISKS at head 970eb0f (20261128T175809Z-security-nfr-observation-e2df6952); no required fixes; accepted risks A1-A4 in 20261128T175814Z-security-nfr-decision-beeb88c4 for the owner to confirm at merge (A1 fix routed to CAP-055 before CAP-017). Branch grugops/ticket-to-pr-CAP-006 at 970eb0f, stacked on CAP-005 16a2b42, not pushed. Advisory for BA/PM at a later pass: the run start ticket must not redeclare `profile` in its own options.
