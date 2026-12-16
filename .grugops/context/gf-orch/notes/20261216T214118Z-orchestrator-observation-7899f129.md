---
id: 20261216T214118Z-orchestrator-observation-7899f129
kind: observation
by: orchestrator
at: 2026-12-16T21:41:18.355Z
verified_by: 
confidence: medium
refs:
  - CAP-153
  - CAP-030
  - CAP-163
  - 07df7b8a
supersedes: 
seal: sha256:b1a220ef9824f323d6b82261bd9dd34a4c0f7720ca2193d1359c6bc3208bbbc3
---

Hosted run 49901709439 (push of 07df7b8a, batch 51: CAP-030 and CAP-153) is RED on macOS; Linux passed.

- **macOS:** 2 failed, 10023 passed of 10025, 398 files, 0 timeouts. Both failures are CAP-153's, test/build/fixture-cache.test.ts:1900, "fix F1: a deleted manifest with entries/ read-only" and the same with the cache root read-only too: the second call after the damage returned a hit where a rebuild is expected.
- **Likely cause, by reading; UNKNOWN - verify on macOS:** `discard` cannot move or remove the entry's directory under a read-only parent, but empties it. `store` then renames the new entry onto that empty directory. Linux refuses (EACCES); macOS seems to allow it. The hit would then be the newly built entry: a restore needs a manifest and checks every hash, and the damaged entry had no manifest.
- **Effect today:** none. Nothing uses the cache.
- **Fix direction:** skip the store when the damaged entry could not be cleared, so both platforms rebuild. The assertion stays; loosening it would need the owner.
- **CAP-030 on this run:** every test passed on both legs, and all 7 heap children exit 0 (macOS at most 1572 MiB maxRSS, Linux 1569).
- **Survey at 7500 ms:** 0 UNDECLARED on both legs. On macOS `parse` exits 1 with one unplaced line (a 3 ms case whose title holds a line break, log line 428). Input for CAP-163.
- **Rule:** nothing else lands before this is fixed (AGENTS.md "Hosted CI").
