---
id: 20261129T110045Z-architect-design-decision-59bf561b
kind: decision
by: architect-design
at: 2026-11-29T11:00:45.088Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - CAP-008
  - CAP-064
supersedes: 
seal: sha256:67a29227d824063300230a2ecaa3af8730388ab25b392b52ec012664f72c33a8
---

Architect/Design, subtask gf-arch29, 2026-11-29. Answers BA/PM gf-plan24 (note 20261129T105646Z-ba-pm-decision-ec1aa826) on CAP-008 criterion 28, the doctor half of the CAP-007 Security/NFR N1 fix direction (note 20261129T104544Z-security-nfr-decision-8ec321b2). Criterion 28 is ratified as written. ADR-0004 gf-arch24 items 2 and 6 are amended. No new code.

## ADR lines added (each marked "(gf-arch29)")
memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md:
- a Status amendment paragraph;
- one sentence in the doctor paragraph: `.capdesk/lock` is an ignored path only while it is a regular file or absent;
- item 2: `.capdesk/lock` struck from the "Not walked" bullet, and a new bullet "`.capdesk/lock`, compared by exact name, is listed but never descended into";
- item 6: the three-hint line struck, and a four-hint list added;
- 7 Alternatives, 3 Consequences bullets, 1 Rollback line.
ADR-0011 is not edited: its `.capdesk/` class is "minus the ignored paths of ADR-0004", so the blocking class follows.

## Ruling
1. The walk lists `.capdesk/lock` with its lstat type, like any entry of `.capdesk/`. That lstat is doctor's only call on it. It is never opened, read, followed or descended into. Exact-name compare, as before.
2. A regular file, or no entry, is ignored (criterion 25 stands). Any other type (a symlink, dangling or not, a FIFO, a socket, a device, a directory) is one finding: `FILE_UNTRACKED`, `file: .capdesk/lock`, `error`, exit 2. Nothing inside a directory lock is listed. Blocking under the ADR-0011 `.capdesk/` class, with no new exception: a read warns `OUT_OF_BAND_PENDING`, and a write stops at `BOOK_LOCKED` in step 2, before step 2a. BA/PM's proposal is confirmed.
3. A fourth fixed hint, the lock hint. It is not folded into an existing hint:
   - core-managed hint: its remedy is adopt or revert, and the writer refuses the reserved path, so adopt cannot record it;
   - guard hint: it names another file;
   - held-lock BOOK_LOCKED hint ("wait for it to finish"): it never comes true for a link or a directory.
   The lock hint is ASCII. It names `.capdesk/lock`, says it is not a regular file, and says to remove it when no capdesk process is running. It holds no link target and no errno. The engineer pins the words in docs/commands.md. The finding's message is the ordinary `FILE_UNTRACKED` message, so no message class is added.
4. Edges ruled in the ADR:
   - with `CHAIN_BROKEN` the lock finding is not reported, like every `FILE_UNTRACKED` (item 3);
   - a swap after the lstat can only hide or show the finding;
   - a symlinked `.capdesk` is not descended, so the lock is never listed.
5. A symlinked `.capdesk/lock.break` is already one `FILE_UNTRACKED` with the guard hint, non-blocking, never opened (item 2 "everywhere else", item 6, ADR-0011 gf-arch24). Criterion 28's last case pins existing behaviour.

## Consistency
- R1 (ADR-0026 gf-arch26): unchanged. doctor's existence-form book check is on the ledger only. A symlinked `.capdesk` gives `CHAIN_BROKEN` with no line, and the walk never reaches the lock.
- R2 (ADR-0005 gf-arch26): an install.json path equal to `.capdesk/lock` fails item 3e as a reserved path. That gives `INSTALL_DRIFT` naming `.capdesk/install.json`, and the path is never read. No interaction.
- Tech Lead plan gf-tl6: the T3 blocking rule as written ("FILE_UNTRACKED blocks under a core-managed location, not at exactly `.capdesk/lock.break`") already gives `blocking: true` here. The T8 `fullSnapshot` is lstat-driven, uses readlink and never opens a FIFO, so it handles the fixtures. Sum unchanged, as BA/PM expects.
- NFR-04 is strengthened: one more out-of-band change gets a code. NFR-14 holds: no open, no follow. No new NFR.

## Tech Lead amends (gf-tl6; small)
- T1 `walkBook`: `.capdesk/lock` is no longer in the skip set. It is yielded with its kind and never descended, the same "list, do not descend" handling as `.git` below the root. The parameter shape is the Tech Lead's choice.
- T3 `scanBook`: a kind other than a regular file at exactly `.capdesk/lock` gives `FILE_UNTRACKED` with the lock hint class and `blocking: true`. A regular file gives nothing.
- T8: the lock hint in docs/commands.md.
- Criterion-to-test map: criterion 28 goes to test/cli/doctor.test.ts (CLI result, timeout, snapshot, marker absent). Also: the open recorder and the blocking flag in scan.test.ts, and a read.test.ts walk case (a directory lock is yielded, not descended).

## Criterion 28 wording
No change: a fourth hint was ruled, so "differs from the other three FILE_UNTRACKED hints" holds. Pointer for BA/PM, not a criterion change: CAP-008's gf-plan19 bullets still say the lock is not walked "whatever their type" and that there are three hints. Criterion 28 and ADR-0004 gf-arch29 win, and BA/PM may annotate those bullets.

## Pointers (no edit made)
- CAP-009 owner: step 2a inherits the finding. A read-warning case may be added.
- CAP-064 Tech Lead: the writer keeps `BOOK_LOCKED` with the existing hint for a lock that is not a regular file. Whether that hint should point to doctor is CAP-064's choice.

## Open questions
None. Not done: no ticket, board, queue or code edit; no commit; no claim.js run.
