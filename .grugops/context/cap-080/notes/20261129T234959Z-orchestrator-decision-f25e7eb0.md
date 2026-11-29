---
id: 20261129T234959Z-orchestrator-decision-f25e7eb0
kind: decision
by: orchestrator
at: 2026-11-29T23:49:59.399Z
verified_by: 
confidence: high
refs:
  - CAP-080
  - NFR-14
supersedes: 
seal: sha256:cb34906bbdbbb9d3dea7e006b8299277cd2b94b39d1c4a5d41ab235079c9b6ac
---

CAP-080 accepted, 2026-11-29. Security PASS_WITH_RISKS (note 401e7abd; no required fix). Accepted under UAT option A (owner delegation). J5 and the listDir pointer are closed for per-entry lstat failures and for ENXIO on Linux.
Risks accepted under the owner's delegation:
- QE duplicate-0002 on local main d9339e0: LOW. No shipped command reaches it (storeScopedVersion and nextNumber have no src/cli caller). CAP-080 merges before CAP-010 and before any positions writer command; that is already the merge order.
- S80-1 LOW: a policy/ or positions/ folder that cannot be listed but accepts files (0300, readdir EIO or ESTALE) makes nextNumber return 0001. CAP-010 `policy set` would write a duplicate. Fix direction: refuse `the directory cannot be listed (<ERRNO>)`. Route: BA/PM follow-up (gf-plan56) before the M0 release; the CAP-010 rework round is told.
- S80-2 LOW: on macOS a socket open is probably errno 102, reported as UNKNOWN, giving `cannot be read (UNKNOWN)` rather than not-regular. It still refuses. The EOPNOTSUPP check is likely dead under Node (libuv names errno 95 ENOTSUP). Route: Tech Lead, when the macOS CI leg runs; deadline before the M0 release.
- S80-3 INFO: record corrected. "O_EXCL catches a collision" is wrong: only the temp file uses wx, and the rename replaces the final name. Same-name collisions are caught by the writer's pre-write lstat and FILE_IMMUTABLE checks under the lock.
Merge: integration batch 14 into local main d9339e0, held until the CAP-081 engineer's CPU-burn load check ends (one heavy run at a time). Then the full gate runs on its own. CAP-062 is re-gated after it integrates (Security item 6). Moved In Security/NFR -> Ready for UAT -> In UAT.
