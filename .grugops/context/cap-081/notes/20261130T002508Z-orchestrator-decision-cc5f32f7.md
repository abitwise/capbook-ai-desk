---
id: 20261130T002508Z-orchestrator-decision-cc5f32f7
kind: decision
by: orchestrator
at: 2026-11-30T00:25:08.133Z
verified_by: 
confidence: high
refs:
  - CAP-081
supersedes: 
seal: sha256:95653efefbb5bb6b5635201a10ff9e5c5ed86966b2d62c040d2c6f9e017984b9
---

CAP-081 accepted, 2026-11-30. QE PASS (note 31aa7b32): the five declared integrity edits are verified, and nothing is skipped, retried or loosened. Every planted leak kind fails the new check, including a reused fd number the old count missed. Dropping a close in ledger.ts fails 12 and 4 tests. The 30 s timeouts still catch a hang. The load check passed: 232 s under a 24-worker burn, and the three files 3 times at about 10.5 s. Security/NFR is not triggered (test-only, per the Tech Lead plan). Accepted under UAT option A.
Gaps accepted under the owner's delegation:
- G1 LOW: the committed guard plants only three kinds; the other kinds were proven in QE's probe only.
- G2 LOW: fds on other filesystems (pipes, sockets) are no longer checked; the code under test cannot get one through openSync.
- G3 LOW: device-id matching on an overlayfs temp dir is UNKNOWN - verify; GitHub runners are not affected.
- G4 INFO: a synchronous infinite loop is not cut at 30 s (same as before).
- G5 LOW, watch: the full suite under burn takes 232 s against the 300 s check bound.
- G6 INFO: the original extra fd's cause is UNKNOWN - verify; not seen again in 4 runs under burn.
Board: In UAT is at 4/4 (waiting for the owner's push), so CAP-081 waits in Ready for UAT. Merge order once slots free: batch 15 CAP-062, then batch 16 CAP-081 (independent files; merge-tree against ba6a8ac clean).
