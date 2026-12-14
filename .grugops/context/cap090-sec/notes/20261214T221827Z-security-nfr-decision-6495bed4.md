---
id: 20261214T221827Z-security-nfr-decision-6495bed4
kind: decision
by: security-nfr
at: 2026-12-14T22:18:27.994Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - NFR-14
  - NFR-10
  - ADR-0004
  - a0e81a0a
  - fac2c8d9
  - 0f84b7a4
  - e9f43af7
  - cc370443
  - R-064-1
supersedes: 
seal: sha256:7912ac3d1031cb5889d86c69ab9005bde3cb2c60a810d097cb079bf1e93d3856
---

CAP-090 Security/NFR result: PASS_WITH_RISKS. Dev a0e81a0a plus QE fac2c8d9 (grugops/qe-CAP-090). Config: lean, ASVS L1, block_on high, compliance_regime empty; the lock holds only host and pid, so no Compliance hand-off. Evidence and probes: observation 0f84b7a4 (this context). Inputs: dev f1a2d1d3, 467d10ec; QE af668538, 412ac1d4, cc370443; routing e9f43af7; ADR-0004 step 6 gf-arch55; NFR-14; CAP-064 R-064-1; CAP-087 R1 (2313b288).

Required fixes: none. No finding at MEDIUM or above.

Answers to the review questions:
- A lock that is not ours removed? No, outside a race. Unlink only on strict equality with our bytes; near-miss, foreign, oversized, unreadable, directory and link locks kept (QE rows, mutants M1-M4, M14 killed).
- A link followed out of the book? Only through the ADR-0004 accepted residual (parent swapped between lstat and open, probe P1). The fallback adds the same lstat-per-component, O_NOFOLLOW, fstat and bound as the book read.
- TOCTOU into someone else's file? Only through the pre-existing R-064-1 race (parent swapped between compare and path unlink, probe P2): removes a file named `lock` in the link's target regardless of bytes. Measured identical on the listing path at normal modes.
- Data leak via errors? No new one. releaseText reports nothing; errno is pattern-filtered. P3 is a new reach of an existing throw (R-090-S2).
- BOOK_LOCKED / LOCK_BROKEN semantics? Unchanged: readLock, stale, takeLock and the break are untouched; the fallback stays out of takeLock (QE M13 killed).
- ADR-0004 residual widened? No. Same window shape as the listing read, and P1/P2 give the same outcome on both paths. The fallback only runs when the owner's own bits lack read on root or .capdesk (0100/0300 give group and other nothing), so at those modes the swapper must be the owner's uid or root, which is the K4 precondition anyway.

Risks (risk owner for each: the owner; the Orchestrator applies the owner's LOW delegation):
- R-090-S1 LOW, accept, no new ticket: the parent-swap residuals (P1, ADR-0004 gf-arch55; P2, R-064-1) also reach the new fallback. Pre-existing and not widened; same precondition (a process that can rename in the book root during a write). Recommendation: carry under K4 / R-064-1 as recorded. Revisit if Node gains dirfd-relative open/unlink, or at the MEDIUM re-rate when a long-running or unattended in-process writer lands (CAP-090 Deadline).
- R-090-S2 INFO, accept: with root at 0100 and .capdesk made non-writable (0500) between takeLock and the release, releaseLock now reaches the unlink and throws Node's EACCES with the absolute book path. In writer.ts's finally this replaces the refusal with INTERNAL_ERROR. Before CAP-090 it returned silently and left the lock. The listing path at normal root modes does the same (P3). It requires an owner mode change mid-run. Recommendation: BA/PM adds it to CAP-079's test notes as an evidence case (Node message + absolute path class); no CAP-090 change.
- R-090-S3 LOW, accept: readUnlistedFile is exported and skips the listing's byte-exact name match. Today its one non-test caller is lock.ts:154. A future caller that uses it instead of readBookFile would weaken the book read on case-insensitive volumes. Recommendation: BA/PM adds `readUnlistedFile(` as a caller-watch row next to the CAP-064 rows (gf-plan46/gf-plan51 pattern). 1 known hit at a0e81a0a. Any new non-test caller goes to Security/NFR.
- R-090-S4 INFO, accept: the surviving mutants. By analysis they are harmless to security on Linux and macOS. macOS was not run: UNKNOWN - verify until the CI macos-latest leg after the owner's push (QE G4).
  - M5 and M6 differ only on a case-insensitive volume (e.g. `.CAPDESK` / `LOCK`, R-064-5) or in a race that turns a non-regular lock back into our exact bytes. In those cases they remove only a regular file at the lock path holding our exact bytes, so NFR-14 holds.
  - M15: the open fails with the same errno on both OSes.
  - M8 gives the same outcome on both OSes. On darwin, O_NOFOLLOW gives ELOOP, a socket gives EOPNOTSUPP/UNKNOWN (handled), and a FIFO or directory fails fstat. It does not have the same side effects: without the lstat kind check, a device node at the lock path would be opened (O_RDONLY|O_NONBLOCK) before fstat refuses it. Making a device node needs root. Keep the check. It is real defence in depth that no test pins; no seam test is required.
- Observability: when the fallback also fails, nothing is reported, as ADR-0004 rules. A lock left that way surfaces as BOOK_LOCKED on the next write, naming .capdesk/lock with a hint. No action.

Board: In Security/NFR -> Ready for UAT once the Orchestrator accepts the risks above. Not moved here; board, ticket and planning branch untouched.
