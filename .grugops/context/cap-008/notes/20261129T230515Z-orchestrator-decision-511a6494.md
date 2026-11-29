---
id: 20261129T230515Z-orchestrator-decision-511a6494
kind: decision
by: orchestrator
at: 2026-11-29T23:05:15.549Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - NFR-14
supersedes: 
seal: sha256:56e4db181e2a35eb68cabdb407ea9680894c60f0bf772cb43ec1cc0cd436f778
---

CAP-008 accepted, 2026-11-29. Security re-check PASS_WITH_RISKS (note 7165ad66): S-1 and S-2 closed, and the merge 8d4c791 adds no risk. Accepted under UAT option A (owner delegation).
Risks accepted under the owner's delegation:
- R-a MEDIUM: already accepted in 2463fa21 (git below 2.45 without the backport). Deadline before the M0 release, with the git-floor question. Ubuntu 24.04's 2.43.0-1ubuntu7.1 carries the CVE-2024-32004 fix; whether it honours GIT_NO_LAZY_FETCH is UNKNOWN - verify.
- R-b LOW: grandchildren outliving SIGKILL. Folded into R-a.
- R-c LOW: init's and the commit step's FIFO hang. Already accepted and carried to CAP-009's plan.
- QE G2 INFO: the guard test's name claims more than it proves. Rename it at the next touch.
- New INFO: hasHistory treats a failed for-each-ref as "no repository", so init does not refuse a repository whose ref names a missing object (loud, writes nothing). Pointer for the next CAP-007/ADR-0026 touch.
Earlier accepted items stand: J1-J7, QE gaps 3, 4, A and B. The J7 deadline is before CAP-009 merges.
Merge: integration batch 12 into local main 876970c (merge-tree clean). Full gate run on its own. Unblocks CAP-080 (moves to Ready when on main) and CAP-010's order (CAP-008 before CAP-010).
