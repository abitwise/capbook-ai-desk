---
id: 20261215T081000Z-orchestrator-decision-37b9ef1f
kind: decision
by: orchestrator
at: 2026-12-15T08:10:00Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - CAP-030
  - 5335f2b4
  - ff4d977c
supersedes: 
seal: sha256:2cc1f338411588ba383324c68621abe316105f3d96439af75299f2e5fd138daa
---

Owner signatures recorded, verbatim: "CAP-158 E-1..E-6 signed – Olger; CAP-030 E-1..E-3 signed – Olger" (2026-12-15).

- CAP-158: the edits to existing tests E-1..E-6 (declared timeouts, Dev 5335f2b4, QE PASS_WITH_GAPS INFO only) are signed. Nothing else holds its merge except UAT acceptance; pack memory-bank/plans/uat/UAT-CAP-158.md is at b8cbbaa0. It waits in In Review for a Ready for UAT slot.
- CAP-030: E-1 (8c67ae9d), E-2 (130b89cd) and E-3 (ff4d977c, codes.test.ts:438 docs cell) are signed. Its gate passed at ff4d977c (9651/9651). It waits in Ready for Dev for an In Review slot (QE).
