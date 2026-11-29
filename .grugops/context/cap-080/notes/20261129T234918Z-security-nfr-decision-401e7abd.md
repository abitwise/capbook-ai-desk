---
id: 20261129T234918Z-security-nfr-decision-401e7abd
kind: decision
by: security-nfr
at: 2026-11-29T23:49:18.820Z
verified_by: 
confidence: high
refs:
  - CAP-080
  - NFR-14
supersedes: 
seal: sha256:93966e9d4e16288ffb9112a7d10fc437b0ddd2f691ee1ff87e24845249ce7dbe
---

Security/NFR, subtask cap-080-sec, CAP-080 (book read hardening). Reviewed branch grugops/ticket-to-pr-CAP-080 at 0e58a22 (engineer 1d96a75 plus QE 0e58a22, on 9614e79). I read the code with git show and git diff 9614e79..0e58a22, read-only. Read: Tech Lead plan 941a6030 (caller table and review list 1-9), engineer ea6ecd22, Orchestrator 0795a169, QE 0a6cbdf2, and my CAP-008 notes 316927bd and 7165ad66. Also read: ADR-0007 (message rules), ADR-0026 gf-arch25 R2 and R3, NFR-04, NFR-10, NFR-14, writer.ts, store.ts, and the consumers on CAP-010 dddab88 and CAP-062 0ab74f3. Probe: git archive 0e58a22 into the scratchpad, built with tsc, Node 26.12.1, Linux, uid 1000, under timeout and --max-old-space-size=4096. The full suite was not re-run (host loaded; QE 0a6cbdf2 and Orchestrator 0795a169 hold the gate). Scratch removed; nothing committed.

## Result: PASS_WITH_RISKS
No required fix. Two LOW risks (S80-1, S80-2) need the owner's acceptance, which the Orchestrator gives under the delegation. Once they are accepted, CAP-080 can move In Security/NFR -> Ready for UAT. No Compliance hand-off: compliance_regime is empty, and the change only classifies read failures. It never echoes book bytes.

## Tech Lead review list (941a6030)
1. PASS. listDir now skips an entry only on ENOENT. Any other lstat failure keeps the entry as `{ name, kind: "other", errno }`, with errno from errnoOf (`^[A-Z][A-Z0-9_]*$`, else UNKNOWN). The key is set only in the catch, so a successful entry has no errno key.
2. PASS. In readVersion the errno branch runs right after `const file`, before the kind check. The message is fixed text plus the errno, and `file` is `<kind>/<name>`, with the name already matched against VERSION_NAME (digits and hex only). The entry is never opened: QE's cap080-qe records every open and asserts the path is absent. The entry counts toward the 200 cap, and the count message names only `<kind>`.
3. PASS. nextNumber counts errno entries, with no code change. Correction to the record (S80-3): the overwrite protection is not O_EXCL.
4. PASS. openRegular maps ENXIO and EOPNOTSUPP to not-regular. The open failed, so no fd exists and no byte is read. The fstat branch is unchanged, and hashBookFile behaves the same (its removed branch is now unreachable). The callers that change are readHeads, readVersion, doctor INSTALL_DRIFT and scan CHAIN_BROKEN, and each keeps its code and exit; only the text changes. lock (any non-missing reason means held), config and hashBookFile give the same output as before. This matches the plan's caller table: git grep at 0e58a22 shows 6 readBookFile calls, 1 readListedFile call and 1 listDir call. read.ts is not exported from src/index.ts.
5. PASS. No result holds err.message, a path or file bytes. Checked by code read and by QE's markers (thrown message plus the absolute path, across 67 seam cases plus real probes).
6. PASS, conditional on CAP-062's re-gate after it integrates. Once merged, checkRef counts an errno candidate (ok) and resolveRef gives FILE_MODIFIED. That is what ADR-0026 gf-arch25 R3 requires: a reference with a candidate that is not intact gets no REF_* error. Orchestrator merge-tree was clean against CAP-062 5dd92e1. CAP-062 is now at 0ab74f3, so merge-tree should be run again at integration.
7. See S80-2. ENXIO is verified on Linux by the real-socket race test (cap067). EOPNOTSUPP is UNKNOWN - verify, and the branch is probably unreachable under Node.
8. PASS. The diff of the 3 declared edits shows expected values changed only, still exact toEqual, with no deletion and no loosening. Only those two existing files plus 2 new files changed under test/. There is no skip, todo, only or chmod in the new files. Skip count 0 (QE, engineer).
9. J5 closed and the listDir pointer closed for per-entry lstat failures (below). The directory-level remainder is S80-1.

## J5 and the listDir pointer (316927bd): closed
- J5: on Linux, readBookFile and readListedFile give not-regular for an open ENXIO, so `cannot be read (ENXIO)` is gone from readHeads, readVersion, doctor install and the ledger. The macOS half is S80-2.
- listDir pointer: a per-entry lstat failure is no longer dropped. readVersion names the file with the errno, and nextNumber counts it. What stays open is the directory-level case, when the listing of `<kind>/` itself fails. That is S80-1, formerly QE R1.

## QE's duplicate-0002 finding
- On local main now (d9339e0; read.ts, versions.ts, store.ts and writer.ts are identical to 9614e79): LOW. A per-entry lstat failure on 0002 (EIO on a damaged inode, ESTALE or EIO on NFS or FUSE, an LSM denial) in a directory where create still works lets the next write take 0002 again under a different id16. No shipped command reaches this: at d9339e0, storeScopedVersion and nextNumber have no caller under src/cli (git grep). Nothing is overwritten, and no data is lost. Reads find files by id16, never by number, and names sort deterministically, so the damage is an ambiguous sequence number that doctor's untracked or modified findings sit next to. It becomes reachable from the CLI when the first CLI writer merges: CAP-010 `policy set` (policy/commands.ts calls nextNumber) or a positions writer command. Condition: merge CAP-080 before CAP-010 and any positions writer command, which is the Tech Lead's order already.
- CAP-010 inherits more than the number: before CAP-080, its plan() treated an unreadable candidate with the same id16 as FILE_MISSING and wrote a second copy. With CAP-080 it refuses with FILE_MODIFIED.
- Does CAP-080 fully close it? Yes, for the per-entry class, including the race you asked about. nextNumber lists `<kind>/` once, under the writer lock. An entry that becomes unreadable after that listing was already counted while it could still be read. The write then touches only the new name, and the lock keeps every other capdesk writer out. An entry that was already unreadable at listing time is now counted.
- Not closed:
  - (a) The directory-level case, S80-1.
  - (b) An out-of-band writer that ignores the lock and creates a file between nextNumber and the rename. That is outside the ADR-0004 threat model ("the core is the only writer"), and doctor reports the file.
  - An out-of-band delete of the highest file lets its number be used again, but that never leaves two files with the same number on disk.

## store.ts head-file change: PASS
- When the head's lstat fails, storeScopedVersion now gives FILE_MODIFIED `cannot be read (<ERRNO>)` with no `data`, instead of FILE_MISSING with data.missing. No write happens either way, and the book is unchanged (QE).
- No caller relies on data.missing:
  - On main, StoreResult.data has no src reader at all; only tests read it. store.test.ts:243 still pins FILE_MISSING with data.missing for a removed head.
  - CAP-010 passes `read.data ?? {}` through, and decides between writing and refusing on `errors[0].code !== "FILE_MISSING"`. The change moves that decision toward refusing, which is safer.
- ADR-0026 gf-arch25 R2 says FILE_MODIFIED comes first for each candidate that is not intact, and FILE_MISSING only when there is none. So the new result is the one the ADR asks for.
- INFO: an unreadable stray file carrying the head's id16 now blocks the read, where before it was skipped. That is consistent with R2 (a symlink stray already blocks the same way), and doctor names it.

## errno text against ADR-0007 and NFR-14: PASS
- `(<ERRNO>)` is fixed text plus a code that matches `^[A-Z][A-Z0-9_]*$`. It comes from libuv's fixed name table and never from book text. Node gives an errno libuv has no name for as "Unknown system error -N" (verified on Node 26.12.1 for -102). That fails the regex and becomes UNKNOWN. So the slot holds only `[A-Z0-9_]` from a bounded table.
- This fits ADR-0007's rule that message holds fixed text plus "codes", and the gf-arch45 class `the installed file cannot be read (<ERRNO>)` in ADR-0004. It is the same pattern CAP-008 passed (316927bd, information leakage).
- NFR-14: no path, no byte, no err.message.

## Risks
- S80-1 LOW (QE R1, raised from INFO; verified by probe). The listing of `<kind>/` fails but creating a file in it still works: mode 0300 (-wx), or a readdir that gives EIO or ESTALE. Then candidates() is [], nextNumber gives 0001, and readVersion gives FILE_MISSING with no errno.
  - Probe at 0e58a22: positions/ held 0001-a and 0002-b and was set to chmod 0300. nextNumber gave "0001", and a `wx` create of 0001-c succeeded, so two files numbered 0001.
  - storeScopedVersion refuses when a head exists, because the head read gives FILE_MISSING. CAP-010 plan() for a new id does not read the head first, so `policy set` on a policy/ in this state would write a second 0001.
  - No overwrite and no data loss. doctor reports `the directory cannot be listed (<ERRNO>)`. The precondition is an odd mode set by the owner, or a failing or network file system.
  - Fix direction: candidates() treats only a "missing" listing as empty. On "unreadable" or "not-dir", nextNumber and readVersion refuse with `the directory cannot be listed (<ERRNO>)`.
  - Owner: the owner, through the delegation. Ticket owner BA/PM, with the CAP-010 Tech Lead told. Deadline: before the M0 release.
- S80-2 LOW (macOS; UNKNOWN - verify). The `errno === "EOPNOTSUPP"` branch is probably never taken under Node.
  - libuv has no EOPNOTSUPP name (libuv include/uv/errno.h defines UV__ENOTSUP only).
  - On Linux, errno 95 is named ENOTSUP (verified on Node 26.12.1, getSystemErrorMap).
  - On macOS, open(2) on a socket gives EOPNOTSUPP (102, not ENOTSUP 45). Node most likely reports that as "Unknown system error -102", which becomes UNKNOWN.
  - Result: a socket swapped in at the open on macOS gives `the stored version cannot be read (UNKNOWN)`, not `is not a regular file`. It still fails closed, only during that race, and only the text differs.
  - The seam tests inject a code that Node does not produce. The same dead comparison was already in config.ts and in the old hashBookFile branch, so it is not new.
  - Fix direction, at the macOS leg: record the real code. If it is UNKNOWN, either accept that text or classify with a post-failure lstat (isSocket). Owner: Tech Lead, at the ADR-0016 macOS CI leg. Deadline: before the M0 release.
- S80-3 INFO, a record correction. "O_EXCL catches a collision" (941a6030 item 3, and my own 316927bd listDir pointer) is wrong. writeFile opens only the temp name with `wx`. renameSync then replaces whatever sits at the final name.
  - A same-name collision is caught by checkChanges under the lock. If kindAt or the FILE_IMMUTABLE readIfExists fails with a non-ENOENT errno, it throws and gives INTERNAL_ERROR, with the path in the message as ADR-0007 already accepts. Different bytes give FILE_IMMUTABLE. Identical bytes are rewritten with no effect.
  - The window between checkChanges and the rename can be reached only by an out-of-band writer. No action.
- INFO: openRegular also turns a genuine file-system EOPNOTSUPP on open into "not a regular file". It fails closed, and S80-2 makes it moot.

## For the Orchestrator
- Result PASS_WITH_RISKS. Required fixes: none.
- Owner acceptance through the delegation: S80-1 LOW and S80-2 LOW, both with deadline before the M0 release. S80-3 and the INFO items need no action.
- Merge conditions:
  - CAP-080 merges before CAP-010 and before any positions writer command (Tech Lead order).
  - Re-gate CAP-062 after it integrates (item 6), and re-run merge-tree against 0ab74f3.
- QE G1 is closed by 0e58a22 (the open recorder).
- Once S80-1 and S80-2 are accepted, CAP-080 can go to Ready for UAT. The Orchestrator may mark the CAP-008 J5 and listDir pointer fixed, with the remainder carried as S80-1 and S80-2.
- No board, ticket, queue, ADR or code edit was made.
