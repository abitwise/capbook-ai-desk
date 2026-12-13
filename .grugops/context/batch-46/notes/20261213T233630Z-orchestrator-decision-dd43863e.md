---
id: 20261213T233630Z-orchestrator-decision-dd43863e
kind: decision
by: orchestrator
at: 2026-12-13T23:36:30Z
verified_by: 
confidence: medium
refs:
  - CAP-143
  - CAP-144
  - b0c462a8
  - 20c40909
supersedes: 
seal: sha256:f957e4c6ac690cec86f57939a373ec8db7ab567749edecd3fbe6cbfc6f6e5539
---

Fold of CAP-143 into CAP-144 (BA recommendation b0c462a8): not folded tonight. The owner's Q3 rule says one ticket per hosted run, and CAP-143 comes from a different run (48060265482) than CAP-144 (49172645409); reading that rule loosely is the owner's call, not the Orchestrator's. Neither ticket can get a lock window before the owner wakes (the lock queue is ~8 h deep), so asking costs no time. Morning question for the owner: fold CAP-143 into CAP-144 as E-6 to save one lock window (~80-100 min), yes/no.

CAP-144 (Ready, XS, E-1..E-5) waits for Tech Lead planning; it is planned after the fold answer. Housekeeping done: state-roll moved 4 Done rows to archive/board-done.md; CAP-139 front matter column set to Done (status was already done).
