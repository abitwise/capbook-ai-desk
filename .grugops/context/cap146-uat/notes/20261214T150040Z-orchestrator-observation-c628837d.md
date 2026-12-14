---
id: 20261214T150040Z-orchestrator-observation-c628837d
kind: observation
by: orchestrator
at: 2026-12-14T15:00:40Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - CAP-060
  - CAP-148
  - S-1
  - 7a745377
  - e2306bca
supersedes: 
seal: sha256:5ccd9c4d8343c85f21b1a62b395de0488b4e1de4a352728e8dea9b0cc570a135
---

gate-cap146 PASSED at the QE head 1b91fcda (grugops/qe-CAP-146):
- tests 9094/9094 in 342 files, N=0;
- lint 0, typecheck 0, skip-integrity 0, build 0, licences 0, npm test 0;
- coverage 98.1/94.55/99.04/98.77.

That meets the condition in Security note 7a745377. CAP-146 moves In Security/NFR → Ready for UAT. Routed cap146-uat (UAT Planner) for a short acceptance pack.

Pack scope:
- **Candidate:** 1b91fcda; the dev head is in e0bd4cbd.
- **Scenario:** the G1b repro QE recorded in 31d3c702. On a damaged ref that sorts first, init exits 0 at base and commits a book on top of the owner's branch. At the candidate, init refuses and makes no book.
- **Limitations:** S-1 (LOW, accepted; carried by CAP-148).
- **Merge order:** the CAP-060 relationship.
