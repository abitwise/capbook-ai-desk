---
id: 20261219T113837Z-security-nfr-decision-664b624e
kind: decision
by: security-nfr
at: 2026-12-19T11:38:37.008Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - a71d5ab4e510971e0d02e815105f6999d26a0512
  - 08020434
  - e10c6864
  - 89ecb5c0
  - 650d0a12
  - CAP-171
  - ADR-0004
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
supersedes: 20261219T113827Z-security-nfr-decision-93ddde72
seal: sha256:4f360f6f83fb226c9f6d094d45adc2d40c5fb8b23ce873e0cec564d748ecd7ef
---

Security/NFR review result: PASS_WITH_RISKS. No required fix.
Replaces 93ddde72: one count and two coverage statements corrected, same verdict.
Commit: a71d5ab4e510971e0d02e815105f6999d26a0512 (diff from c8f50b0f), CAP-168. ASVS L1, `block_on: high`. T4 and criterion 8 are left out as routed.

"Probed" means: the built CLI of this commit (checked: the build equals a fresh one), on throwaway synthetic books, with faults injected into `node:fs` by a preload. Node 26.15.1, Linux, normal user. The branch is unchanged.

## Can the ledger lose a valid entry? Not through capdesk's own writers
- **Earlier lines.** In all 18 append scenarios the earlier ledger bytes stayed byte for byte: short writes, ENOSPC at once, after half, and with only the line feed missing; a fault in the truncate, its fsync or the close; and SIGKILL after the half, before the truncate, after the truncate and at the fsync.
- **A whole line is never cut.** With an fsync or close fault, or a kill at the fsync, the new line stays.
- **A file swapped in.** The cut works on the open descriptor. When the ledger was replaced by rename after the half write, or between the size check and the cut, the new file was untouched. With a hard-linked ledger only this call's own bytes went.
- **Another writer.** Bytes added before the size check stop the cut. In the gap between the size check and the truncate they are lost (A-1).
- **Concurrency.** 4 processes, 32 writes, random short writes on ledger and lock and random lock ENOSPC: 32 exits 0, 32 new whole lines, `doctor` clean, HEAD equal to disk, no lock left.

## Can it end in a state `doctor` calls clean but is not? Not found
- **Failed append, by command:** `policy set`, `instruments set`, `positions import`, `ledger adopt` (strategy and config), `prices set` (new and changed file), `adapter generate` (first run, and with one file missing). Each gives exit 1 and an unchanged ledger, and `doctor` lists what is left. HEAD was also unchanged; I did not compare it for `positions import` and `adapter generate`. With autocommit off I ran all but those two and the new prices file, with the same result.
- **Cut not possible:** a truncate fault or a kill before it gives `CHAIN_BROKEN`.
- **Clean after exit 1, and correct:** autocommit off and only the fsync fails. The entry is whole and the files match it, so the book is right, but the command reported a failure. A rerun gives `NO_CHANGE`. Not new, and D-168-1 rules that the line stays.

## Lock unlink
- A lock or guard that existed before was never removed or changed: live, other host, empty, and a guard already present.
- After a fault on our own lock or guard, the book is byte-identical, nothing of ours is left and the next write exits 0 (`LOCK_BROKEN` only where a stale lock was there).
- The second `closeSync` after a failed close cannot hit another file: `src/` has no asynchronous file call that could reuse the number.

## Accepted-risk items for the owner's list (both LOW; risk owner architect-design)
- **A-1. Gap between the size check and the truncate.** A writer that ignores the lock and adds bytes exactly there loses them. Probed: the bytes go and nothing names them.
  - Why LOW: it needs a full disk and an unlocked writer in the same moment. Those bytes also follow our unfinished half, so the first line is no valid entry anyway.
  - A second capdesk started in the gap with the lock deleted refused with `CHAIN_BROKEN` and wrote nothing. When I simulated one past its scan, which had already committed the ledger, `doctor` gave `CHAIN_BROKEN`.
  - D-168-1 rules the size check sufficient. Node has no call that does both steps at once.
- **A-2. The lock is unlinked by path, without a content check.** If our lock file is replaced by another holder's between our open and our failed write or close, we remove theirs. Probed, both cases.
  - Why LOW: it needs a write or close fault, and a lock removed by hand or broken from another pid namespace with the same host name (the existing ADR-0004 limit).
  - CAP-174 rewrites `create` and can weigh a content check there.

## O-1 and CAP-171: not affected
The comparison with HEAD is not touched. With HEAD's ledger object missing and a failed append: exit 1, no commit, ledger unchanged, `doctor` gives `GIT_FAILED` and the new file. CAP-171 stays open as it is, no better and no worse.

## NFRs and checklist
- **NFR-04: PASS** for this change. `readonly` with a fault armed on lock, guard or ledger: `PROFILE_DENIED`, book byte-identical. Every file left by a failed append is reported. The CAP-171 gap remains.
- **NFR-10: PASS.** A failed lock write leaves the book byte-identical. A failed append is an I/O fault, not a validation failure; the files stay and `doctor` lists them, as NFR-10 allows.
- **NFR-03: PASS.** No exit 0 without a whole entry in any probe.
- **NFR-14: no change.** The new error text is fixed and holds no path or ledger content.
- **ASVS L1:** I read the list by title; I found no L1 item whose control this diff changes (no new input, path, parser, secret, network call or dependency). This is not a full L1 audit.
- Compliance hand-off: not needed, `compliance_regime` is empty.

## For BA/PM, with the code review's A1 (not security, not blocking)
A failed first write of `init` gives hints that contradict each other. After a lock fault `.capdesk` is empty: `doctor` says `NOT_A_BOOK`, run `capdesk init` there, and `init` says `BOOK_EXISTS`. After an append fault it is `CHAIN_BROKEN` with a restore-from-git hint and no commit to restore from. Nothing of value is lost; deleting the new directory clears it.

## Not checked
- A really full disk (ENOSPC was injected; I could not mount a small disk), power loss, network file systems, macOS, running as root.
- `run start`, `run finish` and `run abandon` with a failed append. They use the same writer.
- The branch's own tests, lint, heavy files and the gate: not rerun here.

## Next
Orchestrator: A-1 and A-2 to the owner's acceptance list. cap168-qe still has to run. Board not moved; Security has nothing left open.
