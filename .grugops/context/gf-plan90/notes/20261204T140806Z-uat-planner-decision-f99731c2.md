---
id: 20261204T140806Z-uat-planner-decision-f99731c2
kind: decision
by: uat-planner
at: 2026-12-04T14:08:06.059Z
verified_by: 
confidence: high
refs:
  - CAP-121
  - UAT-CAP-121
  - ADR-0029
supersedes: 
seal: sha256:d6c18b0786d19e8269d85ccd912a6d55956c3a35c2c1a008845be8cdd963d267
---

Owner Olger replied "Accept once npm test passes" for CAP-121 candidate 43ff62a and the same integration batch. Condition met: standalone npm test exited 0 with 8358/8358 across 296 files in 724.34 s (engineer observation 636b62c5). QE verified criteria 1–8 (34274fbe). Acceptance evidence is the seven-day hold, one-package urgent exception, successful locked installs and approved warning on the pinned floor only. Owner acceptance authorizes local integration after the combined gate. UAT remains open until the owner pushes and the post-push matrix and test-total job pass, with npm versions and warning lines recorded (criterion 9).
