---
id: 20261214T193600Z-orchestrator-observation-6956c5bb
kind: observation
by: orchestrator
at: 2026-12-14T19:36:00Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - 17112889
  - a6c19bf4
  - 60d80f2b
supersedes: 
seal: sha256:7e1321e797822f9f282bc0b4381087af54562b5cfe8725fa545407c7cb1f7c0c
---

cap091-qe closed. The QE agent filed its notes under context cap-091 instead of cap091-qe:
- decision 17112889: PASS_WITH_GAPS;
- observations a6c19bf4 and 60d80f2b.

The QE branch is grugops/qe-CAP-091 at 58d2da61, with 13 tests (10 red at base) and 12 of 13 mutants killed. M4 survives, but it is equivalent: it only matters in a race.

Dispositions under delegation ecadf64c:
- G2 (ENOTDIR race branch) and G4 (ENAMETOOLONG hint wording): accepted LOW;
- G1: closes at the batch gate;
- G3 (macOS errno): closes at hosted CI.

Routed to Security/NFR as cap091-sec.
