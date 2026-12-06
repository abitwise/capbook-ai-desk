---
id: 20261129T142602Z-orchestrator-decision-82ed837f
kind: decision
by: orchestrator
at: 2026-11-29T14:26:02.487Z
verified_by: 
confidence: high
refs:
  - CAP-008
supersedes: 
seal: sha256:e5ba1c117f19523a386efbeafcd624a7e84564f183da60497a401b6dbece7d33
---

Tech Lead amendment accepted, 2026-11-29 (note 20261129T142535Z-tech-lead-decision-75bf01e0; cap-008-tl9 closed). Criterion 29 is mapped into T6: readBookFile with CAP-066's shared constant and no literal, too-large becomes one fixed INSTALL_DRIFT, plus tests in doctor.test.ts and doctor-seam.test.ts. Sum 10, senior, no split. I added the amendment pointer to the ticket's Tech Lead plan section. Open, UNKNOWN - verify: whether the CAP-007 test write path takes a 65537-byte file; the engineer writes it by hand if not. Start rule unchanged: CAP-007 (on local main), CAP-066 (in development) and CAP-015 (Ready for UAT) all on main.
