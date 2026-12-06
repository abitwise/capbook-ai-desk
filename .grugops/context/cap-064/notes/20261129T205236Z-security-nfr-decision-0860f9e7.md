---
id: 20261129T205236Z-security-nfr-decision-0860f9e7
kind: decision
by: security-nfr
at: 2026-11-29T20:52:36.793Z
verified_by: 
confidence: high
refs:
  - CAP-064
  - NFR-14
supersedes: 
seal: sha256:e67cdfcf0958c414aea493f01b56dafec19ae308037f0cb40dff5598ae70fc89
---

Security/NFR result, CAP-064, subtask cap-064-sec, 2026-11-29. Branch grugops/ticket-to-pr-CAP-064 at 9972293 (engineer 27d91b6 plus QE 9972293, on 46df4f9). Linux, Node v26.12.1. Inputs: Tech Lead plan e16aa22d (its 6-item review list), engineer note 49b0c6e0, Orchestrator re-check 4a67078e, QE note 3cb4ab67 (G1 to G5). ASVS L1, block_on high, compliance_regime empty. The change handles no portfolio data, so there is no Compliance Officer hand-off.

Result: PASS_WITH_RISKS. No required fix. No finding at HIGH or above. CAP-064 can move In Security/NFR -> Ready for UAT once the owner (or the Orchestrator under the owner's delegation for LOW) accepts the risks below. Criterion 8 on macOS stays an open owner item (R-064-3), with the condition stated there.

## Evidence (read-only review plus a scratch probe)
- Code read with git show / git diff 46df4f9..9972293 -- src: 2 source files. writer.ts adds notABook(root) as the first statement of onLockedBook. lock.ts readLock now goes through readBookFile(root, LOCK_FILE, 4096): missing gives undefined, any other fault gives null (held, never stale, never removed).
- A scratch copy (git archive 9972293, npm ci --ignore-scripts, npm run build) ran the 5 new test files plus lock.test.ts and writer.test.ts: 7 files, 117 of 117 passed.
- Probes on dist, each in a child process with a timeout:
  - P3: .capdesk/lock linked to /dev/zero (heap capped at 64 MB): BOOK_LOCKED in 1 ms, link kept. locate's lstat refuses the link, so nothing is opened. The ticket's /dev/zero UNKNOWN is closed for the lock read. readLedger stays unbounded (see R-064-2).
  - P4: a sparse 1 GiB regular lock: BOOK_LOCKED in 1 ms (too-large, at most 4097 bytes read).
  - P5: a lock that is itself a FIFO: BOOK_LOCKED in 2 ms.
  - P6: readLedger on a FIFO ledger: hung, killed at 4 s. This confirms QE G4.
  - P7 (new): appendEntry on a FIFO ledger: hung, killed at 4 s. The O_WRONLY open of a FIFO with no reader blocks. QE G4 named only readLedger.
- Trigger re-check at 9972293: the trigger (a) grep gives the 4 known hits (init.ts:176 and 189, store.ts:45 and 52), plus init.ts:194 releaseLock, which the pattern does not include. There are 3 opensBook: false hits, and only init mutates. src/index.ts is `export {}`. The path trigger has no hit. appendEntry( gives 2 known hits.

## NFR-14 ruling (review items 1, 2, 3 and 6)
- Refuses a non-book root before any lock, ledger or config access: HOLDS. notABook is the first statement in onLockedBook, ahead of profileDenied, takeLock and loadConfig, and its errors are returned unchanged. applyChanges and applyChangesOrUnchanged both reach it. storeScopedVersion does nothing before calling applyChangesOrUnchanged (store.ts:45-52). Covered by C1 to C3, the order row and QE's extra fixtures.
- The lock read never follows a link and never blocks: HOLDS. locate lstats .capdesk (it must be a real directory) and then lock. A link, FIFO, socket or directory is refused before any open. The open is O_RDONLY|O_NONBLOCK|O_NOFOLLOW, followed by an fstat isFile check, and at most 4097 bytes are read. C4, C5 and C7 return within 5 s, with 0 hangs. P3 to P5 add to this.
- A held lock is never broken or removed through a link: HOLDS when nothing races. A null read is never judged stale, and releaseLock compares against null and so never unlinks. A lock swapped for a link is unlinked as the link itself and never through it. No lock bytes, path or errno text are echoed (C6, plus QE's rows). The one path left is the swap race below (R-064-1).
- Item 4 (G4): see R-064-3. Item 5 (residuals): see R-064-1 and R-064-2.

## QE G3 and G4: acceptable residuals, not fixed here
- G3 stays inside K4. It is not a regression: create() followed the parent link before this change too. Node has no openat, so CAP-064 cannot close the window, and the ticket puts K4 out of scope. After the swap, loadConfig and the ledger can also go through the link, which is the original K4 shape. The same race also covers the path-based unlink of lock and lock.break in takeLock's re-check and in releaseLock.
- G4 is the same race class as the owner-accepted R-066-2 (CAP-070), and I rate it the same way. notABook's lstat now refuses a FIFO ledger that is already in place, which hung on 46df4f9, so CAP-064 narrows G4. Only a FIFO swapped in by a concurrent local process after the check remains. git stores no FIFO, so a pull cannot set this up.

## Risks for the owner (each LOW or INFO; risk owner: the owner)
- R-064-1 (LOW, part of K4, accept): G3. A .capdesk swapped for a link during takeLock's stale-lock break makes create() write the lock JSON through the link. The same race covers the path-based unlink of lock and lock.break, and the ledger and config access that follows. Precondition: a process that can write .capdesk while capdesk runs, which means the owner's account or one already compromised. No new deadline: K4's terms stand as recorded.
- R-064-2 (LOW, accept, with a deadline): G4, extended by P7. readLedger (O_RDONLY|O_NOFOLLOW, then readFileSync to end of file) and appendEntry (O_WRONLY|O_APPEND|O_CREAT|O_NOFOLLOW) have no O_NONBLOCK and no fstat regular-file check. A FIFO swapped in after notABook hangs the write. Measured: both hang, killed at 4 s. Same precondition as R-064-1. Fix direction: readLedger opens with O_RDONLY|O_NONBLOCK|O_NOFOLLOW and checks fstat isFile; appendEntry adds O_NONBLOCK and an fstat isFile check before writing. A FIFO then gives ENXIO or not-regular, never a hang. Deadline, the R-066-2 pattern: before the first of the M0 release or trigger (c), the first unattended, scheduled or monitor-profile run that reaches the writer. It becomes MEDIUM if such a run reaches the writer before the fix, because a hang there goes unseen. Route: the BA/PM places it in CAP-060 or a new ticket shaped like CAP-070. The Orchestrator decides which; this note does not edit tickets.
- R-064-2b (INFO): readLedger has no read bound. A large ledger is legitimate, so choosing a bound is a design question. Pointer to the Architect at the next ADR-0004 or ADR-0007 touch. No deadline.
- R-064-3 (LOW, accept, with a condition): criterion 8 on macOS is UNKNOWN - verify. Merging with it unverified is acceptable at LOW. My reasons:
  - Nothing reaches the path today: the path trigger has no hit, and the U+0130 path is a test constant.
  - On analysis, aliasing is unlikely. Unicode CaseFolding gives U+0130 no C or S fold, only F (i plus U+0307) and T (Turkic, i). NFD gives I plus U+0307. U+0307 is not one of the HFS+ ignorable code points that git's is_hfs_dotgit skips. So no standard fold turns .gİt into .git. This is analysis, not a macOS run: UNKNOWN - verify.
  - The test fails safe (QE G2 confirmed by reading it). Both outcomes first assert that .git/config is byte-identical. A GIT_FAILED result falls into the PATH_REFUSED branch and fails. The darwin case probe throws on a case-sensitive volume. An alias, a git refusal or a case-sensitive runner therefore each turns the leg red, never falsely green.
  - If the analysis is wrong, the impact is HIGH: a write into .git/config can run code through core.fsmonitor or core.hooksPath. That is why there is a condition.
  - Condition: the path trigger stays held on the macOS evidence even after CAP-064 merges or reaches Done. Triggers (a) to (d) can be released by the merge: the writer and lock fixes are platform-independent fs calls and are verified on Linux. The path trigger is released only by a green CI run of both macos-latest legs (Node 24.x and 26.x) on a commit that holds writer-dotgit-i.test.ts, or by an owner run on a case-insensitive APFS Mac. That evidence must exist before any ticket matching the path trigger is pulled into development.
  - If a macOS leg fails the .git/config assertion, T3b (fold U+0130 to i in paths.ts) becomes a required fix at HIGH before the path trigger. If the case probe fails, the result is BLOCKED back to Security/NFR.
  - This changes the ticket's "lands as a whole" rule for the path trigger only. That is the owner's or Orchestrator's call; I recommend it.
- R-064-4 (LOW, accept, process deadline): the unguarded exports. writeChangeSet (caller: init only, on the book it has just made), takeLock, releaseLock, readLedger and appendEntry are exported from their modules without the notABook check. src/index.ts exports nothing, and the grep shows no new non-test caller. That is acceptable today. The gap: trigger (a) only makes tickets wait for CAP-064. Once CAP-064 is Done, a new caller of these functions would bypass the book check without being flagged, because onLockedBook guards only the applyChanges family. takeLock cannot run notABook itself, since init takes the lock before the ledger exists. Required process step: the BA/PM turns trigger (a) for these 5 functions into a standing caller-watch row that stays in force after CAP-064 is Done. Any new non-test caller outside writer.ts, ledger.ts, lock.ts and init.ts must either go through onLockedBook or call notABook first, and Security/NFR reviews it. The grep pattern gains releaseLock. Deadline: in place before CAP-064 moves to Done.
- R-064-5 (INFO, macOS, UNKNOWN - verify): locate matches the root listing byte for byte. On a case-insensitive volume, a book whose directory is spelled .CAPDESK passes notABook's lstat, but readLock reads that lock as missing. releaseLock then never removes it, and the next write gets BOOK_LOCKED. This fails safe: nothing is written outside the root and no data is lost. Only a hand-renamed directory sets it up. Pointer to CAP-008 (doctor). No deadline.
- R-064-6 (INFO, macOS and Node 24 in general, UNKNOWN - verify): the diff uses only lstat, readdir, open with the O_RDONLY, O_NONBLOCK and O_NOFOLLOW flags, fstat and readSync. All exist on darwin and on Node 24. Nothing is Node 26-specific. Still unrun: the 2 macOS legs, and the Node 24.11.0 and 24.x legs. Whether CI has ever run on the host is UNKNOWN - verify. Test-only macOS risks, each of which would show as a red leg and never as a false green:
  - QE's socket row binds a Unix socket at <realpath tmpdir>/capdesk-book-XXXXXX/.capdesk/lock. That is about 90 bytes on a typical /private/var/folders path, against macOS's 104-byte sun_path limit.
  - /dev/stdin on macOS is a link to fd/0. The patched code never opens it.
- QE G1 (LOW, criterion 8 has no macOS evidence) is R-064-3. QE G5 (INFO, root-readable row) is accepted as observed.

## For the Orchestrator
- Accept R-064-1 to R-064-4 under the owner's delegation for LOW, and R-064-2b, R-064-5 and R-064-6 as INFO. Every accepted risk names the owner as risk owner.
- Route R-064-2 and R-064-4 to the BA/PM: R-064-2 for its ticket placement, R-064-4 for the caller-watch row before Done.
- Record R-064-3's condition: the path trigger is held until the macOS evidence exists.
- Then move CAP-064 In Security/NFR -> Ready for UAT. Criterion 8's macOS evidence is the open owner item for UAT.
- The scratch copy has been removed.
