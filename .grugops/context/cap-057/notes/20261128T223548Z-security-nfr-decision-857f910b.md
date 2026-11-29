---
id: 20261128T223548Z-security-nfr-decision-857f910b
kind: decision
by: security-nfr
at: 2026-11-28T22:35:48.471Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - src/core/book/input-file.ts
  - ADR-0026
  - NFR-14
  - 0fa66f1
  - 20261128T223544Z-security-nfr-observation-30f09b2c
supersedes: 20261128T222919Z-security-nfr-decision-43608123
seal: sha256:d7ecab99efb321ac0be0f360e402e5fa3f2e4455c39538f303828cd81119a088
---

Security/NFR, cap-057-sec2. Updated accepted risks for CAP-057 at head 0fa66f1 (base main 7b2a5d2). This supersedes 20261128T222919Z-security-nfr-decision-43608123, which listed R1-R4 at 94d6f99. It goes with the cap-057-sec2 observation, which closes F1.

Each risk names a role owner. The human owner confirms them at the merge decision, and this note does not claim that confirmation. None of them blocks CAP-057 under block_on high. Numbering is kept from the earlier note so that references stay stable.

R1: DROPPED. Fix F1 was taken in this PR, in commits 6baf066 and 0fa66f1. readInputFile now returns an exact-size Buffer.alloc copy.
- Measured on the built dist: 0 of 50 tries left earlier-file bytes, both with and without forced gc. The pre-fix control gave 49 of 50.
- Backing equals length for every size from 0 to 1048576 bytes.
- A unit test pins it. That test was red before the fix and is green after.
- The condition R1 put on the caller tickets (CAP-017, CAP-033: never touch `bytes.buffer`) no longer applies.

R2. A closeSync error after a successful open is swallowed and leaves no log or metric.
- Severity: low. Unchanged by the F1 fix.
- The descriptor is read-only, and close is attempted once on every path. On Linux the descriptor is released even on EINTR or EIO. The core has no logger.
- Accepted as built: QE accepted it, and security-nfr upholds that.
- Owner: tech-lead. Revisit if a caller must know about close failures.

R3. Pseudo-files that stat reports as regular are read: /proc/self/environ, /proc/self/cmdline, and /dev/stdin when stdin is redirected from a regular file.
- Severity: low (information only). Unchanged.
- Consistent with ADR-0026 "Paths". It grants nothing beyond the caller's own privilege.
- Condition for caller tickets: store bytes only after a successful parse, and never echo bytes in a message (ADR-0026, ADR-0007).
- Owner: architect-design, if /proc or /dev/stdin should be refused as paths.

R4. The open has no O_NOCTTY flag.
- A terminal device swapped in between stat and open is opened before fstat refuses it.
- Severity: low (information only). Unchanged. It needs a race, write access to the folder of the named path, and a session-leader process with no controlling terminal.
- Owner: architect-design (ADR-0026 step 2 flag list).

Not covered, UNKNOWN - verify: the macOS and Node 24 behaviour of the FIFO, socket and ENAMETOOLONG cases, and of the F1 backing-store test. Owner: release-manager, through the ADR-0016 CI matrix.
