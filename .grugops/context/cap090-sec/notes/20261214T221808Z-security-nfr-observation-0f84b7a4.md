---
id: 20261214T221808Z-security-nfr-observation-0f84b7a4
kind: observation
by: security-nfr
at: 2026-12-14T22:18:08.766Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - NFR-14
  - NFR-10
  - ADR-0004
  - a0e81a0a
  - fac2c8d9
  - R-064-1
supersedes: 
seal: sha256:2555ebb82a8c9d855a0f516c1fefa0a617c2852ee1876d8716cd3329564e7776
---

CAP-090 Security/NFR evidence and trace (task cap090-sec). NFRs reviewed: NFR-14, NFR-10. ADR: ADR-0004 step 6 (gf-arch55). Result: PASS_WITH_RISKS (decision note of this context). Code read: `git diff a0e81a0a~1 a0e81a0a -- src/` (read.ts readUnlistedFile, lock.ts releaseText); QE files at fac2c8d9 read. Linux, Node v26.14.0. Suite lock not touched; no full or heavy run.

Runs (throwaway detached worktree of fac2c8d9 under the session scratchpad, removed afterwards; each file alone, `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1 --coverage.enabled=false`): cap090-release 7/7, cap090-qe 38/38, cap090-race-qe 2/2, cap064-lock-race-qe 9/9, lock.test 13/13.

Probe file (not committed; sha256 9ae37d1c87f5e2e5c1e7a6c236484b9eecf5d9c77574ea7860b1c13ea21fd71b, wraps node:fs as cap064-lock-race-qe does), 6/6 ran, each case run on the fallback (root 0300 or 0100) and on the listing read (normal modes) for comparison:
- P1 `.capdesk` renamed aside and replaced by a link to an outside dir holding `lock` with our exact bytes, right after the lstat of `.capdesk`: the outside `lock` is removed on BOTH paths. This is the ADR-0004 gf-arch55 residual (QE G3); identical before and after the change.
- P2 the same swap right after the lock fd is closed (after the compare, before the unlink), outside `lock` holding foreign bytes: the outside file is removed on BOTH paths. This is the pre-existing R-064-1 race (path-based unlink after a compare), owner-accepted LOW under K4; not widened.
- P3 `.capdesk` set to 0500 after takeLock (and root 0100 for the fallback): releaseLock throws EACCES whose message holds the absolute book path, lock kept, on BOTH paths. New only in reach: before CAP-090 the fallback mode combination returned silently.

Checks by code reading:
- Only exactly our bytes are removed: releaseText returns text only on ok; compare is strict equality with lock.content (QE M1-M4, M14 killed).
- No link followed beyond the shared residual: lstat kind per component (dir, then file), then readPath's O_RDONLY|O_NONBLOCK|O_NOFOLLOW open, fstat isFile, 4097-byte bound (QE M7, M9, M12, M16 killed).
- No data leak: releaseText emits nothing; readUnlistedFile returns fixed reasons and an errno through errnoOf's ^[A-Z][A-Z0-9_]*$ filter, never err.message or a path. Only the pre-existing unlinkIfThere throw (P3) carries Node text.
- BOOK_LOCKED / LOCK_BROKEN unchanged: readLock, stale, takeLock and the break are diff-free; QE M13 killed (stale lock at root 0300 stays BOOK_LOCKED).
- Callers: releaseLock at writer.ts:392 and init.ts:194 (unchanged signature); readUnlistedFile has one non-test caller (lock.ts:154).
- ASVS L1: V5.3.2 PASS (fixed internal path LOCK_FILE, no user path); V5.2.1 PASS (4096+1 byte bound); V2.3.1 PASS (release still runs only in the finally after takeLock). Others (HTTP, auth, sessions, uploads) n/a.
- NFR-10 (0 lock files after a refused write at root 0100 / .capdesk 0300): HOLDS (cap090-release c1/c2). NFR-14 (only our bytes, no link followed): HOLDS within the ADR-0004 residual.
- Perf: the fallback runs only after an unreadable read (2 lstat + 1 bounded open); NFR perf targets n/a.
- macOS: not run (UNKNOWN - verify until the CI macos-latest leg after the owner's push); analysis in the decision note.
