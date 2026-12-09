---
id: 20261209T131150Z-orchestrator-decision-12bd87b5
kind: decision
by: orchestrator
at: 2026-12-09T13:11:50.795Z
verified_by: 
confidence: high
refs:
  - CAP-053
  - ecadf64c
supersedes: 
seal: sha256:424af5a86ac2de5b6aff1812e346ca71e1a4c9fc0f962923158a8f691e3b3a23
---

CAP-053 risk dispositions after Security/NFR 593ec475 (PASS_WITH_RISKS, no required fix):
- S-053-1 (stale or untracked files under dist/ or kit/ get packed), LOW: accepted by the Orchestrator under the owner standing delegation ecadf64c. Deferred to first publish under O-7 with the clean-checkout requirement; risk owner release-manager, as A6.
- S-053-2 (7 s npm kill timer on hosted macOS): QE rated MEDIUM (c513786b), Security/NFR rated LOW (593ec475, severity override). The Orchestrator does not resolve a disputed rating in favour of its own delegation: it goes to the owner as MEDIUM, with options (a) raise to 9_000 or (b) keep 7_000 and size a follow-up from the first hosted macOS run (both reviewers accept (b)).
- G6 (comment says "on the describe"), LOW, cosmetic: accepted, no fix.
