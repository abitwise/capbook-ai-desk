---
id: 20261214T222100Z-orchestrator-decision-26c7ef7a
kind: decision
by: orchestrator
at: 2026-12-14T22:21:00Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - CAP-079
  - CAP-090
  - CAP-064
  - CAP-151
  - R-090-S2
  - R-090-S3
supersedes: 
seal: sha256:b67acda7546986850429de83d29ad619c0fc2dd71ac806e1199eed1794ba508e
---

Route BA/PM for three follow-ups. (1) New ticket: declare CAP-112-rule timeouts on the untimed slow calls found by the ci47-fix survey (context ci47-fix note ffd71ccf): run.test.ts:399 (3176 ms), out-of-band-write.test.ts:356 (2856), cap060-gap2.test.ts:123 (3220), compute.test.ts:793 (2687), cap008-doctor-qe2.test.ts:423 (2555), run-faults.test.ts:96 (2506); also the survey's parse-count check failing on the multi-line "doctor is clean" title. Edits to existing tests are E-lines for the owner. (2) R-090-S2 (context cap090-sec note 6495bed4): add the mid-run mode-change case (releaseLock throws EACCES with the absolute book path, writer finally turns it into INTERNAL_ERROR) to CAP-079's test notes. (3) R-090-S3: add a caller-watch row for `readUnlistedFile(` in the same place and form as the CAP-064 caller-watch rows. Also record on CAP-151 nothing - the Orchestrator already accepted CAP-151 G1 LOW with option (a).
