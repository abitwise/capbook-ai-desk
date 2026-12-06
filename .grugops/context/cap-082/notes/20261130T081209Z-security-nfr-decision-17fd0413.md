---
id: 20261130T081209Z-security-nfr-decision-17fd0413
kind: decision
by: security-nfr
at: 2026-11-30T08:12:09.678Z
verified_by: 
confidence: high
refs:
  - CAP-082
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:6a9f41fa580214dec300057fa0fd3430a79cd7c0888f9c2f5a6a9acd3e03cf44
---

Security/NFR, subtask cap-082-sec, CAP-082 (S80-1: a store folder that cannot be listed refuses). I reviewed branch grugops/ticket-to-pr-CAP-082 at 7b1f876 (engineer d6fe986 plus 1 QE test commit) on local main aba623a, read-only, with git diff aba623a..7b1f876 and git show. I read the ticket, Tech Lead d987c83c (review list 1-9), engineer a9fdc7b6, QE cf96b37d, and my CAP-080 note 401e7abd (S80-1, S80-2). Probes: git archive of 7b1f876 and of aba623a into the scratchpad, Node 26.12.1, Linux, uid 1000, vitest under timeout 300 and --max-old-space-size=4096, real chmod with the mode restored in finally. I did not re-run the full suite: QE cf96b37d holds the gate at 7b1f876 (3364/3364, 0 skipped). The scratch trees are removed, and nothing was committed.

## Result: PASS_WITH_RISKS
The S80-1 fix itself passes. There is no required fix in CAP-082's code. The risks below are LOW or INFO, and each has an owner. No Compliance hand-off: compliance_regime is empty, and the change only classifies a listing failure. It never echoes book bytes.

Required fixes: none for Security. The post-Security round carries only QE G1 (LOW, docs wording in docs/commands.md: limit the sentence to "when the folder is listed", and note that REF_MALFORMED needs no listing). I agree with QE's fix text. It is not a security fix, and it does not need Security again.

## Tech Lead review list (d987c83c)
1. PASS. candidates() refuses only on listDir reason `unreadable`. `missing` and `not-dir` still give []. not-dir on the write side: a swap of positions/ to a symlink gives PATH_REFUSED "path refused: symbolic link on the path" at the writer (probe P4 below). The regular-file case is covered by the existing tests the plan names.
2. PASS (NFR-14). The message is `the directory cannot be listed (<ERRNO>)`. The errno comes only from errnoOf (`^[A-Z][A-Z0-9_]*$`, else UNKNOWN). `file` is the literal kind, the hint is the fixed HINT_MODIFIED, and there is no err.message. The real kernel error is "EACCES: permission denied, scandir '<abs path>'". The probe results at modes 0300, 0100 and 0000 hold no root path (asserted). The seam markers and malformed codes ("eio", "", "E-IO", "EACCES /etc/passwd", no code) in both test files become UNKNOWN.
3. PASS. Exactly 1 error per call. diffRefs dedupes the check loop by `file`. In that loop checkRef opens no file, so its only FILE_MODIFIED is the listing error, and the dedupe cannot hide a different fault. No REF_* and no POSITIONS_HEAD_NONE once the folder was listed and failed. QE pins the ordering edge cases (G1 a/b).
4. PASS (NFR-10). storeScopedVersion calls nextNumber inside the build, under the writer lock (onLockedBook). The refusal returns `{errors}`, and writeBuilt returns before writeChangeSet. The lock is released in finally. Probe P2 used a real 0300 positions/ with `positions: null` and a hand-placed 0001, so the store reaches nextNumber. Result: 1 FILE_MODIFIED. positions/ still holds only the one 0001, .capdesk holds no lock, and the snapshot (file hashes, HEAD, commit count) is equal.
5. PASS. readVersion's refusal carries no data. In store.ts `missing = read.data` stays undefined, and probe P1 shows no `data` key.
6. PASS. nextNumber's refusal cannot become a file name: store.ts narrows with `typeof next !== "string"` before the template. The helper storeLedgered throws on the refusal arm. git grep at 7b1f876: nextNumber has no other src caller. CAP-010 policy/commands.ts:180 must narrow it; lint restrict-template-expressions catches a miss (engineer confirmed on the helper).
7. QE G2 CONFIRMED, INFO, acceptable. A failure one level up maps to `unreadable` and gives the same text naming the folder. On the real kernel (probe P3), a book root at 0300 makes nextNumber refuse with `file: positions`, "the directory cannot be listed (EACCES)". On aba623a the same probe gives "0001", so this also closes a locate-level variant of S80-1. The text names the store folder, not the root, so it is imprecise about where the fault is. It still fails closed, has no path, and never gives a number. In every real caller the root fault surfaces first anyway: readHeads gives "the heads file cannot be read (EACCES)", and the writer gives CONFIG_INVALID "the config file cannot be read (EACCES)". No change needed. A locate-level ENOENT or ENOTDIR on the root still gives "missing", which is correct: the root is gone or is not a directory, and the writer refuses at the book check or the lock.
8. PASS. No existing test expectation was edited. Only test/helpers/positions-book.ts changed outside the 2 new files, and that is a narrowing that throws only on the refusal arm. In the new files "skip", "only" and "chmod" appear only in comments. The commit order shows red first (5224759 before be42efe). The skip count is 0 (QE, engineer).
9. PASS. The refusal comes before any version read, so the NFR-15 diff memory path is unchanged.

## QE G3 (ENOENT at listing): CONFIRMED, PASS
A folder that is present at locate's readdir and lstat but gone by listDir's scandir is reason `unreadable` (ENOENT) and refuses. It fails closed and follows the scope (only reason `missing` counts as empty).

## Race window between lstat and readdir: INFO, no action
locate lstats `<kind>`, and then listDir calls readdirSync(path), which is path-based and follows a symlink. Every case needs an actor outside capdesk: under the writer lock no capdesk writer can act in the window, and an out-of-band writer is outside ADR-0004 (ticket Out of scope). The outcomes:
- Folder deleted in the window: ENOENT refusal (G3).
- Folder swapped for a symlink to an empty directory (probe P4, swap injected at the positions/ scandir): nextNumber listed the empty target and gave 0001. The writer then refused with PATH_REFUSED "symbolic link on the path". Nothing was written to either directory, and the real folder still held only its 0001.
- Folder swapped for a fresh real directory: the next 0001 lands in the new folder. The old folder has been moved away, so there is no duplicate within one positions/. doctor reports the change.

## Other book readers that treat an unlistable folder as empty: none in scope
git grep at 7b1f876: listDir has one caller (versions.ts candidates). candidates() has 3 (nextNumber, readCandidates, checkRef), and all 3 handle Unlisted. readVersion and resolveRef go through readCandidates. walkBook (doctor and scan) returns the errno and reports the folder. init.ts readdirSync(book) throws on failure and is not a store read. readHeads lists nothing. No reader still turns `unreadable` into [].

## Risks
- S82-1 LOW, pre-existing, not introduced by CAP-082 (verified on both aba623a and 7b1f876; writer.ts, lock.ts, config.ts and read.ts are unchanged by this branch). A refused write on a book whose ROOT directory is mode 0300 (-wx) leaves `.capdesk/lock` behind. takeLock creates the lock by path. loadConfig then fails (CONFIG_INVALID EACCES, because locate cannot list the root). releaseLock calls readLock, which uses readBookFile and so also cannot list the root, so the content compare fails and the lock is not unlinked. The book is therefore not byte-identical after a refusal (NFR-10 letter). There is no data change, and the lock is gitignored runtime state. From the code (not probed): once the mode is restored, the next writer judges the lock stale (same host, dead pid) and breaks it under the O_EXCL break guard with a LOCK_BROKEN warning, so it fails closed and recovers itself. Precondition: an owner-set odd mode on the book root. Fix direction: releaseLock unlinks when it cannot read the lock it just took, or the lock read does not depend on listing the root. Owner: the owner through the delegation for acceptance. Route a follow-up to BA/PM, with the Tech Lead for the writer/lock design. Deadline: before the M0 release. It does not block CAP-082.
- S80-2 LOW (macOS EOPNOTSUPP), out of scope here. It is still tracked: CAP-080 board notes (accepted LOW), CAP-082 Out of scope, my note 401e7abd (owner: Tech Lead, ADR-0016 macOS CI leg, before M0). CAP-082 does not change openRegular, and it does not affect S80-2.
- INFO, UNKNOWN - verify: EIO and ESTALE are seam-only. The real kernel shape is verified for EACCES (modes 0300, 0100, 0000). Real EIO/ESTALE on a network file system are not reproduced. errnoOf bounds whatever code Node gives, so the message hygiene holds either way. Owner: Tech Lead, if a network file system test leg is ever added.
- INFO (QE G4): HINT_MODIFIED ("restore the file from git ...") does not help with a mode or I/O fault on a folder. This was the plan's choice (no new hint). No security impact. Owner: BA/PM, if it is UX-relevant.
- Merge condition (unchanged): CAP-010 must not merge before CAP-082, and it must narrow `string | Unlisted` at src/core/policy/commands.ts:180 in its rework round. Lint is the guard.

## Checklist (L1, filtered to what the change touches)
- Error handling / information leakage: PASS. Fixed text plus a code from a bounded table (items 2 and 7). No path, no bytes, no err.message (probes and seam markers).
- File handling / fail-closed on untrusted file system state: PASS. An unlistable folder never counts as empty, and no number is given (items 1, 4 and 6, G2, G3).
- Write integrity (NFR-10): PASS for the store folder. S82-1 is a pre-existing root-mode gap in the lock release.
- Authentication, sessions, secrets, network: not touched.

## For the Orchestrator
- Result: PASS_WITH_RISKS. Security required fixes: none. The post-Security round fixes only QE G1 (docs), with no Security re-review needed for a docs-only change.
- For owner acceptance through the delegation: S82-1 LOW (new record of a pre-existing gap; follow-up to BA/PM and the Tech Lead, before M0). S80-2 stays as already accepted.
- After the G1 docs round, CAP-082 can move In Security/NFR -> Ready for UAT. CAP-010 still waits for CAP-082.
- I made no board, ticket, queue, ADR or code edit.
