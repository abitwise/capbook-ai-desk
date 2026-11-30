---
id: 20261130T024035Z-architect-design-decision-e8d11f37
kind: decision
by: architect-design
at: 2026-11-30T02:40:35.493Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - CAP-091
  - ADR-0004
  - ADR-0026
supersedes: 
seal: sha256:601b8e27d4efe97102f8e3658ef178a050d8a180daea0b34b6346d14a2554f56
---

Architect/Design, subtask gf-arch55, 2026-11-30. Three rulings in one pass. Sources: CAP-090 and CAP-091 (open design points), BA/PM gf-plan59 note 20261130T022855Z-ba-pm-decision-8ca941de, and Security/NFR cap-087 note 20261130T022544Z-security-nfr-decision-2313b288 (R1, R3, R4). I read the code on local main ba6a8ac (lock.ts, read.ts, open.ts, writer.ts, init.ts, config.ts, cli/main.ts), on CAP-009 at 354b30f (writer.ts, read.ts, doctor.ts), and on CAP-087 at b822b09 (open.ts, cap087-qe.test.ts). Only ADR files were edited. No ticket, board, queue or code was touched, and nothing was committed.

All three rulings stay within the existing rules. **No owner proposal.**

## 1. CAP-090 (R1): option (b), the release reads its own lock without a listing
ADR-0004 step 6 gains a (gf-arch55) sentence, with Alternatives, Consequences and Rollback lines.

**Rule.** releaseLock reads the lock through the book read (readBookFile) as today. Only when that read returns `unreadable` does it read once more by the same rules, with no directory listing:
1. `lstat` finds `.capdesk` a real directory, then `lstat` finds the lock a regular file.
2. It opens with `O_RDONLY|O_NONBLOCK|O_NOFOLLOW`.
3. `fstat` finds a regular file.
4. It reads at most LOCK_MAX_BYTES (4096) + 1 bytes.

It unlinks only when the bytes are exactly lock.content. Anything else keeps the lock, and nothing is reported. takeLock (create, the stale judgment, the break) is not changed. The Tech Lead picks the function shape. Suggestion: a small no-listing variant in read.ts that reuses openRegular/readPath, so the single book-file opener and the CAP-009 bounded read stay the only ones.
- The `lstat` of the lock before the open is required. The CAP-064 race test (cap064-lock-race-qe "our lock swapped for a link ... between the lstat and the open: kept") arms on the lock's `lstat`. The fallback keeps that order.

**Code, exit, message, hint and place: none of them change.** The write refuses at the first check that fails today:
- On ba6a8ac this is `CONFIG_INVALID`, exit 2, "the config file cannot be read (EACCES)", file .capdesk/config.yaml, at the head of step 3.
- With CAP-009, step 2a gives `CHAIN_BROKEN`, exit 2, "the ledger cannot be read (EACCES)", file .capdesk/ledger.jsonl, hint "restore .capdesk/ledger.jsonl from git, then run capdesk doctor again", plus the `OUT_OF_BAND_PENDING` warning. I measured this at 354b30f, bounded probe (applyChanges in process, root at 0100 and .capdesk at 0300). Both left `.capdesk/lock` behind, which confirms R1 on CAP-009 too.

The ADR-0026 order is unchanged.

**Why not (a).** No code fits it within the rules:
- `NOT_A_BOOK` is wrong because the book check passed. CAP-087's QE test ("%s at mode 0100 ...: the book check passes, so no command gives NOT_A_BOOK", which covers doctor, a read and a write) would also break, and CAP-090 criterion 4 says existing tests pass unedited.
- `CONFIG_INVALID` before the lock would put one code at two places, naming a file that is not the fault.
- A new code would cover writes only, while reads and doctor give their own results at the same modes.

Naming a permission fault is a cross-command question that is already open with CAP-079. Both (a) and (b) together would be gold-plating.

**.capdesk at 0100: not covered.** The lock create fails EACCES, so the write ends in INTERNAL_ERROR with no lock left (measured at 354b30f). It stays with CAP-079.

**Lock rules unchanged:**
- Live lock (other pid, same host): BOOK_LOCKED. takeLock is untouched.
- Stale lock: LOCK_BROKEN, then success. takeLock is untouched.
- A lock that is a symlink: BOOK_LOCKED, target untouched. At release, `lstat` sees a link, or O_NOFOLLOW gives ELOOP, so the lock is kept.
- A lock with other bytes, over the bound, or a directory: kept.
- `.capdesk` swapped for a link: `lstat` is not a directory, so the lock is kept.

NFR-14 holds: no link is followed, and only our bytes are removed. The residual is the book read's own (a parent swapped between the `lstat` and the open).

**NFR-10.** No file's bytes change. The lock is created and removed, so the mtime of `.capdesk` changes, as for every refusal after step 2. This affects criterion 1's "full snapshot" (it includes mtime).

**Observation (LOW, for the Orchestrator and Security/NFR, with CAP-079).** With CAP-009, a write at these modes tells the owner to restore the ledger from git, which is the wrong remedy for a permission fault. It is doctor's existing CHAIN_BROKEN hint (doctor at 0311 already prints it). This is not a CAP-090 defect.

### Final wording for BA/PM, CAP-090
1. **Given** a book with the root at 0100, and separately with `.capdesk` at 0300, **when** a write runs through `applyChanges` in process, **then**:
   - it refuses (ok false) with today's first failing check, unchanged by this ticket: `CONFIG_INVALID` before CAP-009, or step 2a's `CHAIN_BROKEN` with the `OUT_OF_BAND_PENDING` warning after it;
   - at least one error message names `EACCES`;
   - no error is `BOOK_LOCKED`, `LOCK_BROKEN` or `INTERNAL_ERROR`;
   - `.capdesk/lock` does not exist afterwards;
   - after the modes are restored, a full snapshot equals the one before, except the mtime of `.capdesk`.

   The test does not pin the error code (see the merge-order note).
2. **Given** the criterion 1 refusal, **when** the modes are restored and the same process (same pid and host) runs a second write, **then** it succeeds with no `LOCK_BROKEN` warning and no `BOOK_LOCKED`.

Suggested addition to criterion 3 (BA/PM's call): with the root at 0300 (write and search, no read), a lock whose bytes are not ours at release, a lock swapped for a symlink, and `.capdesk` swapped for a symlink are each kept, and the link target is unchanged.

## 2. CAP-091 (R3): INIT_TARGET_NOT_EMPTY, exit 2, at steps 4 and 5 of init's order
ADR-0026 gains a gf-arch21 section bullet "(gf-arch55) A target that cannot be searched or read", with Alternatives, Consequences and Rollback lines.

**Place.** No new step.
- Step 4 is decided by `lstat` of `<dir>/.capdesk`:
  - success: BOOK_EXISTS, as today, so a book at 0100 keeps BOOK_EXISTS;
  - ENOENT or ENOTDIR: go on;
  - any other errno: refuse, because BOOK_EXISTS cannot be decided. This covers 000, 0600, 0644, and a book at 000.
- Step 5's listing failing: refuse. This covers 0100 and 0300.
- History check: runs after both.
- Git: never reached, so no GIT_FAILED appears.

**Refusal.**
- Exactly one error: `INIT_TARGET_NOT_EMPTY`, exit 2.
- `data.entries` is `[]`, as for a non-directory target, so there are no `  entry:` lines.
- Message: `cannot check the target directory (<ERRNO>): <dir>`.
  - `<ERRNO>` comes from errnoOf (`^[A-Z][A-Z0-9_]*$`, else UNKNOWN). No Node message, path or syscall is used, so no scandir text and no stack.
  - `<dir>` is the resolved `--book` path, as init's other messages print it, and comes last.
- Hint: `check that the directory can be read and searched, then run the command again`. It names neither .git nor init.

**Why this code.** It is init's target-check code, and the remedy lies in the target directory. That matches the Q5 non-directory case, which already uses `[]`. The rejected options are recorded in the ADR:
- a new code (INIT_TARGET_UNREADABLE);
- BOOK_EXISTS, NOT_A_BOOK, GIT_FAILED, INPUT_FILE_UNREADABLE;
- a separate first check (a book at 0100 would lose BOOK_EXISTS);
- INTERNAL_ERROR with clean text.

**Visible change, same code.** A non-empty target at 0644 or 0600 now gets this message with `[]`, where today it lists the entries.

**Not covered:**
- a target whose stat fails other than by absence (a parent that cannot be searched), which still ends in INTERNAL_ERROR at the create;
- an empty target at 0500, which can be read and searched but not written. It still gets GIT_FAILED with the .git hint. A possible follow-up for BA/PM; not ruled here.

macOS errno: UNKNOWN - verify.

CAP-087's QE init tests keep passing: the codes are nonzero, the text holds no "cannot check for a book" and no NOT_A_BOOK, and nothing is created.

### Final wording for BA/PM, CAP-091
1. **Given** a target directory at 000 and at 0100, each empty, and an existing book whose root is at 000, **when** `capdesk init` runs on it in text mode and with `--json`, **then**:
   - it exits 2 with exactly one error, code `INIT_TARGET_NOT_EMPTY`;
   - the message is `cannot check the target directory (EACCES): <dir>`, with `<dir>` the resolved target path, last;
   - the hint is `check that the directory can be read and searched, then run the command again`;
   - `data.entries` is `[]`, and text mode has no `  entry:` line;
   - no `  stack:` line and no `scandir` text appear;
   - the snapshot is equal before and after.
2. **Given** an empty target directory at 0644 and at 0600, **when** `init` runs, **then** the result is as in criterion 1, the code is not `GIT_FAILED`, and the text `make .git a git repository` appears 0 times.

Suggested addition to criterion 3: an existing book whose root is at 0100 still gives `BOOK_EXISTS`.

## 3. R4 wording (ADR-0026 gf-arch53)
The sub-bullet "`<dir>` is the same argv text as today" is struck through and replaced, marked (gf-arch55), with: the resolved `--book` path, as today. That is the argument, or `.`, joined to the cwd with path.resolve, which normalizes `..` and drops a trailing slash. It is the same text the absence message `not a book: <dir>` prints. This was the only "argv text" occurrence in memory-bank/50-decisions. No rule or output changes.

Two more places use the old wording, and I did not edit them:
- the CAP-087 criteria (BA/PM corrects them, recorded in the gf-arch53 Consequences);
- open.ts's comment "the caller's own argv" (code; left to whoever next touches it).

## Merge-order note for the Tech Lead
- **CAP-090 against CAP-009.** CAP-090 touches lock.ts (releaseLock) and perhaps a no-listing helper in read.ts. CAP-009 does not touch lock.ts. It changes read.ts's readPath body (the J7 bounded read) and writer.ts (step 2a in onLocked; `finally releaseLock` is kept).
  - Recommended order: CAP-009 first, then CAP-090 on top. The helper should call readPath/openRegular rather than copy them, so it inherits CAP-009's read.
  - Either order works if CAP-090's criterion 1 test pins `EACCES` in a message, `ok:false`, no BOOK_LOCKED, LOCK_BROKEN or INTERNAL_ERROR, and the lock absent, but not the code. If CAP-090 lands first with `CONFIG_INVALID` pinned, CAP-009 would turn it into CHAIN_BROKEN, and the test would need an edit that CAP-009's own criteria forbid.
- **CAP-091.** It needs errnoOf exported from read.ts, which CAP-087 (Ready for UAT, b822b09, commit 48d0285) adds. Pull CAP-091 after CAP-087 merges, or it must not add a second errnoOf. It does not overlap CAP-009 (init.ts is not in CAP-009's diff).
- **CAP-090 and CAP-087.** No overlap: CAP-087 changes open.ts and the read.ts export.

## Measurements (gf-arch55)
At 354b30f (git archive in the session scratchpad, node_modules symlinked, own vitest config, `timeout 300`, `node --max-old-space-size=4096`; modes restored in `finally`; tree removed; nothing left running), applyChanges in process gave:

| Mode | Result | `.capdesk/lock` afterwards |
|---|---|---|
| root 0100 | CHAIN_BROKEN (EACCES) + OUT_OF_BAND_PENDING | present |
| .capdesk 0300 | the same | present |
| .capdesk 0100 | throws EACCES, so INTERNAL_ERROR in the CLI | absent |

The ba6a8ac results are Security/NFR's (probed).

## Open items
- macOS errno for the CAP-091 modes: UNKNOWN - verify.
- Init at an empty 0500 target: GIT_FAILED with the .git hint. Not ruled; BA/PM may ticket it.
- The step 2a and doctor CHAIN_BROKEN hint for EACCES (above): for Security/NFR with CAP-079.

ADRs: ADR-0004 (gf-arch55), ADR-0026 (gf-arch55). NFRs: NFR-10, NFR-14. No NFR file added.
