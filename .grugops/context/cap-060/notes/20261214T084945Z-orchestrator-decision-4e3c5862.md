---
id: 20261214T084945Z-orchestrator-decision-4e3c5862
kind: decision
by: orchestrator
at: 2026-12-14T08:49:45Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-sec
  - cap060-ba
  - ec146d33
supersedes: 
seal: sha256:6f4dbe3af67ac9e9347b598d8f50a1ac5fa1b82c20e40b329a632e621bba63a0
---

cap060-qe PASS with gaps (ec146d33, 75a6b486, 61ff2315), QE head c9031a02 (11 tests; must merge with the ticket; expected 347 files / 9118 tests). Decisions: G1 (init leaves a half-made book when HEAD names a branch whose ref points at a missing object; `hasHistory` reads for-each-ref exit 128 as "not a repository"; not a regression) is NOT folded into CAP-060 - folding would change a gated candidate while the lock is booked for hours; it becomes a follow-up ticket on the M0 exit path (deadline before the M0 release). G2 (owner folder at a deleted path blocks the delete commit; fails safe) goes to BA/PM to rule known-limit vs criterion. Routing (1) cap060-ba -> grugops-ba-pm: cut the G1 follow-up ticket (Backlog or Ready, size, M0 exit link in CAP-043) and rule on G2 (record in CAP-060 or a follow-up); no change to CAP-060's criteria. (2) cap060-sec -> grugops-security-nfr: review product d6952244 + QE c9031a02 for NFR-10 data integrity and the writer/init recovery paths; weigh G1, G2, G4 and surviving mutant M20 (symlink at a deleted path, fails safe); single-file vitest under taskset -c 0 only; no lock; outcome PASS / PASS_WITH_RISKS / FAIL with ratings; move to Ready for UAT or back. Both: never `git stash`, push, or touch main; stage only own paths; leave board.md (except your own row) and queue files to the Orchestrator.
