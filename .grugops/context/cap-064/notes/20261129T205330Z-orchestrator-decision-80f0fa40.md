---
id: 20261129T205330Z-orchestrator-decision-80f0fa40
kind: decision
by: orchestrator
at: 2026-11-29T20:53:30.870Z
verified_by: 
confidence: high
refs:
  - CAP-064
  - NFR-14
supersedes: 
seal: sha256:3e4afa8c04412adc9b0e0597fc6176737100aa07546e142bf206a4fc6cccd80d
---

CAP-064 accepted, 2026-11-29. Security PASS_WITH_RISKS (note 0860f9e7; no required fix; nothing HIGH). Accepted under UAT option A (owner delegation).
Risks accepted under the owner's delegation (all LOW):
- R-064-1: the stale-lock break swap race (part of K4; K4's recorded terms stand).
- R-064-2: readLedger and appendEntry open without O_NONBLOCK or a regular-file check, so a FIFO swapped in after the book check hangs a write. Deadline, the same as R-066-2: before the M0 release or the first unattended run that reaches the writer; it becomes MEDIUM if such a run comes first. Routed to BA/PM (gf-plan51): fold into CAP-060 or cut a CAP-070-shaped ticket.
- R-064-3: criterion 8 on macOS is unverified. Condition, set by the Orchestrator: the CAP-064 path trigger stays HELD (no path-trigger ticket enters development) until both macos-latest legs pass on a commit that holds the test, or the owner runs it on a Mac. Triggers (a)-(d) release on merge. This splits the "lands as a whole" rule for the path trigger only. A red macOS leg on the .git/config check makes T3b a required HIGH fix.
- R-064-4: unguarded exports. BA/PM adds a standing caller-watch row before CAP-064 goes to Done: new non-test callers of writeChangeSet, takeLock, releaseLock, readLedger or appendEntry go through onLockedBook or call notABook first, and get a Security review.
INFO: R-064-2b (readLedger has no read bound; a design question for a later Architect touch), R-064-5 (.CAPDESK on macOS jams as BOOK_LOCKED; pointer to doctor), R-064-6 (macOS/Node 24 legs not yet run).
Merge: CAP-064 merges now as integration batch 10 into local main 8b499be. The Tech Lead found no ordering dependency, and QE checked clean merge-trees against CAP-008 and CAP-010. Full gate run on its own. Moved In Security/NFR -> Ready for UAT -> In UAT.
