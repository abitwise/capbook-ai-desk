---
id: 20261218T224624Z-ba-pm-decision-6bdc44aa
kind: decision
by: ba-pm
at: 2026-12-18T22:46:24.496Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - CAP-169
  - CAP-170
  - CAP-040
  - CAP-042
  - CAP-155
  - CAP-156
  - CAP-041
  - CAP-148
  - CAP-152
  - EPIC-001
  - FEAT-001
  - FEAT-008
  - NFR-03
  - NFR-10
  - NFR-14
  - ADR-0004
  - ADR-0026
  - ADR-0036
  - 90940a17
  - 9c40f68b
  - 9b1be07a
  - c139be65
  - d264533f
supersedes: 
seal: sha256:4fb0de9cddc24a5e1ef0ed27e9427104a44346c65bfa25b63a003df9d47bc69c
---

Follow-up tickets cut as routed in 90940a17: 3 new, 4 extended. No open ticket already covered a point. No existing criterion changed. Nothing committed.

## New, all in Backlog, none ready yet
- **CAP-168**, S, **P1**: a ledger line or lock file that is only partly written is never taken as written (point 1). Waits for CAP-041 and for D-168-1.
- **CAP-169**, S, P3: an upgrade works when a kit path changes between a file and a folder (point 2, F6). Waits for CAP-041 and for the Architect on the order of checks. Due before or with the first kit change of that kind.
- **CAP-170**, S, P3: init refuses a repository whose only history is a linked worktree's detached HEAD or a ref with a broken name (point 5, G1 and G2). Waits for D-170-1.

## Extended
- **CAP-040**: dependency, the Architect rules on a marker file that is no longer generated before this ticket is planned (point 4, F3).
- **CAP-042**: a conditional dependency for a change to the one-line `CLAUDE.md` (point 3, F5). No open ticket plans that change. CAP-042 is the nearest, because its criterion 4 changes the generated Claude Code files.
- **CAP-156**: scope line, one `id()` in instruments-heap (point 6, finding 1).
- **CAP-155**: scope line, one `N` in prices-heap (point 6, finding 2).

## Why CAP-168 is P1 (measured on scratch books, build of 0bf5db89; `ledger.ts` and `lock.ts` are the same on `main`)
- **Cut ledger line:** the command exits 0 and commits the cut ledger. Every later write is refused with `CHAIN_BROKEN`, and the printed remedy (restore from git) does not work, because `HEAD` holds the cut copy. The record of that write, with any approval, is lost. Seen with a real `ulimit -f` limit and with a mocked half write.
- **Cut or empty lock file:** every later write is refused with `BOOK_LOCKED`, and `doctor` reports nothing. Deleting the file clears it and no data is lost. Alone this would be P2. Mocked only. An outright `ENOSPC` on the lock write also leaves the empty lock.

## Also found
- F6 has a second direction: a folder that becomes a file is refused too (measured on a scratch build of ab4285be). It is in CAP-169.
- G1 and G2 both reproduce on 809feea1.

## Question for the owner
- **OQ-168-1.** Should CAP-168 be on the M0 exit list (CAP-043, Dependencies)? BA/PM recommends yes: it is a silent success that leaves the book refusing every write. CAP-043 is not edited.

## For the Architect
- **D-168-1:** may the core cut its own unfinished line off the ledger after a failed append? With `autocommit: false`, restoring from git could lose earlier entries.
- **D-170-1:** which of the G1 and G2 shapes count as history. BA/PM would accept G2 as a documented limit if seeing it means reading files inside `.git`.
- **CAP-169:** the order of checks, `PATH_REFUSED` before the install record is read.
- **CAP-041 F3**, before CAP-040 is planned.

## For the Orchestrator
- F5 would be easiest to see as a one-line comment beside `CLAUDE_MD` in `src/core/adapters/claude-code.ts`. That is code, so I did not add it; cap041-fix2 could.
- Not routed, so not cut: CAP-152 QE G3 (a counter that reads double gives a smaller fixture and every test stays green).
- `state-check.js` exits 1 on one finding that is not from this task: CAP-026.md is over the ticket size budget.

Not checked: macOS, the `.capdesk/lock.break` case, and a half ledger write followed by `ENOSPC`. No vitest file was run.
