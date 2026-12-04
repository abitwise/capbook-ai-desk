---
id: 20261204T134635Z-tech-lead-decision-b930b4a0
kind: decision
by: tech-lead
at: 2026-12-04T13:46:35.550Z
verified_by: 
confidence: high
refs:
  - CAP-035
  - FEAT-007
  - FR-25
  - NFR-02
  - CAP-043
supersedes: 
seal: sha256:d1864ca1e5bf8b44c1eae372f4a3784da5f428eec4c2f34ce557eed24b5f89e0
---

Dev tasks. Edit only Procedure 1 in kit/roles/desk-lead.md. Given a configured book and a request that identifies one workflow, select that workflow and proceed to run start. Given a status request on an incomplete book or an adopt-only strategy, go to setup. Given a configured book with a setup request, a request identifying two workflows with different consequences, or an unsupported workflow, give the ticket-defined response and stop before run start. Preserve all charter and approval gates. Run both existing kit role suites and the ordinary gate; CAP-043 executes the five business cases on the live harnesses. F1=0 one file; F2=0 exact prose and examples; F3=2 write-gate routing and owner approval; F4=0 existing kit procedure; F5=2 live harness acceptance; F6=0 one role with no changed CLI signatures. Sum 4, level mid, adapter grugops-software-engineer-mid.
