---
id: 20261129T210002Z-ba-pm-decision-bf5e0cdd
kind: decision
by: ba-pm
at: 2026-11-29T21:00:02.988Z
verified_by: 
confidence: high
refs:
  - CAP-064
  - CAP-074
  - CAP-017
  - CAP-020
  - CAP-076
  - NFR-14
  - NFR-15
  - EPIC-001
  - FEAT-001
supersedes: 
seal: sha256:d27cf036370dcffc61115d93e03c71381673bccdb2459189905c42046cf27989
---

BA/PM gf-plan51, 2026-11-29. Routed the follow-ups from the CAP-064 Security/NFR review (note 0860f9e7; Orchestrator acceptance 80f0fa40) and the CAP-074 Security/NFR review (note 800cafb8; Orchestrator routing 23544e43) into tickets. Board not edited, nothing committed.

1. R-064-2 (LOW, owner-accepted) -> new ticket CAP-076 (number checked free: no ticket file, board row, note, branch or commit uses it), not folded into CAP-060.
   - Why not CAP-060: CAP-060 is recovery (failed commit, broken HEAD, write order, planted name). R-064-2 is an open that blocks on a non-regular file: the CAP-064 N1 / CAP-070 fix class. It is in another file (ledger.ts; CAP-060 changes writer.ts, init.ts, versions.ts), and it is XS against CAP-060's M with 9 criteria. Both tickets have the same deadline, so keeping them apart adds no ordering problem.
   - Scope: readLedger opens O_RDONLY|O_NONBLOCK|O_NOFOLLOW plus an fstat isFile check; appendEntry adds O_NONBLOCK plus an fstat isFile check before writing (Security's direction).
   - Refusal: the existing code, a thrown Error that the CLI maps to INTERNAL_ERROR, exit 1, the same as ELOOP in this window today. No new code. This is BA/PM's reading of "the existing code"; Security/NFR may correct it at review.
   - Criteria (5): a FIFO, a socket or a link at the ledger, by direct calls and by a swap through applyChanges after notABook (before the read, and before the append). Each returns within 5 s in a child killed at 10 s, 0 bytes reach the swapped object, the saved ledger is byte-identical, there is no commit and no lock is left. Files that step 4 wrote before a failed append are not asserted (ADR-0004, doctor). Plus a no-regression gate.
   - Deadline and hard prerequisite: the M0 release, or CAP-064 trigger (c) reaching the writer; MEDIUM if (c) comes first. CAP-064's trigger (c) list now points at CAP-076.
   - R-064-2b (no read bound on readLedger) is an open Architect question for the next ADR-0004/ADR-0007 touch. It is not a criterion.
   - Definition of Ready: PASS (all 10 checks). Size XS, P2, EPIC-001/FEAT-001. Recommended column: Ready, because its only dependency, CAP-064, is on local main 2269d62 (the CAP-070 precedent). Analysis can be skipped.
2. CAP-064.md (In UAT; the Definition of Ready was not re-run):
   - R-064-4: a third caller-watch row, the writer-entry watch. Grep: git grep -nE "\b(writeChangeSet|takeLock|releaseLock|readLedger|appendEntry)\(" -- src. It gives 13 known hits at 2269d62: 5 definitions, 3 init.ts calls, and 5 writer.ts calls inside writeChangeSet, onLockedBook and writeBuilt. Any other hit is a new non-test caller: it goes through onLockedBook or calls notABook first, and it gets a Security/NFR review. The row stays in force after Done, and it is in place before Done, as required.
   - R-064-3 condition recorded: the path trigger stays HELD until both macos-latest legs pass on a commit that holds writer-dotgit-i.test.ts, or the owner runs the test on a Mac. Triggers (a) to (d) release on merge. A red .git/config leg makes T3b a required HIGH fix; a failed case probe is BLOCKED back to Security/NFR.
   - Also a pointer to CAP-076 under trigger (c), a Trace line and a Board note.
3. F-074-1 (MEDIUM, forward), added as new criteria: CAP-017 criterion 29 and CAP-020 criterion 22.
   - Each measures the accepted store and the refused store (VERSION_TOO_LARGE) in a child --max-old-space-size=1536. The head is a dense cash-only 16 MiB head built at test time (NFR-15 as amended by gf-arch44). maxRSS and wall time are recorded, not asserted. The test is never skipped, and a heap abort is an NFR-15 failure: the merge waits for Security/NFR and the owner (the CAP-062 T7 pattern).
   - CAP-017 also holds instruments.yaml at its 16777216-byte bound, and the import drops the master reference before storeScopedVersion; the plan names the line.
   - Timeouts allow about 30 to 65 s of child work per run, plus the head build.
   - Open points for the Tech Lead plans (UNKNOWN - verify, not blockers): whether the currencies in Security's dense rows are accepted, the densest master shape, a dry-run child run, and a batch entry limit (CAP-020).
   - Flagged, not added: CAP-020 also reads instruments.yaml (criterion 5), but F-074-1 asks only CAP-017 to hold the master at its bound.
   - Both tickets: an NFR-15 line, a Readiness re-check and a Board note. Size L, P1, DoR still PASS, both stay in Backlog.
Sizes: CAP-017 56433 bytes, CAP-020 44728, CAP-064 39697, CAP-076 14349 (all under 65536).
For the Orchestrator: add the CAP-076 board row (recommended Ready). The gf-arch46 ticket should take the next number after CAP-076.
