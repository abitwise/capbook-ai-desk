---
id: 20261216T171204Z-software-engineer-decision-43360456
kind: decision
by: software-engineer
at: 2026-12-16T17:12:04.178Z
verified_by: 
confidence: high
refs:
  - CAP-151
  - d32c3710
supersedes: 
seal: sha256:c9059bf786124fb73be622cecda90c78823382d585aa9ab1ee70aa0b4db99701
---

Review: pass
Commit: d32c371081bcc54ab02cda4c50219ac98326a78f

Agent code review of CAP-151, in a context that did not write it. Diff `main...d32c3710`, merge base aadbce40, 4 test files.

## Changes asked for
None.

## What I checked
- **Assertions.** In all 4 files every old expect is still there with the same comparison, pinned result and test title, and each counting child adds a signal and a status expect. The boundary operands now come from the child, as the signed A-E1 to A-E4 say. They are still compared in the parent with the src PARSE_WORK_MAX.
- **Missing values fail closed.** A null `work` or (in the `toBeGreaterThan` files) a null `nextWork` makes the matcher throw. In p4b and p4b-2, `nextWork ?? 0` is red unless the bytes of n + 1 are over the bound.
- **Boundary, run by me.** Scratch script on core 5, no vitest. I ran the real COUNT_CHILD source of the 3 calibration files for all 65 shapes, then recounted n and n + 1 in another process with an infinite budget, no memo and no search. 65 of 65 are exact boundaries (8 decided by the byte bound). All 65 n and bytes values are in the gate-cap151 log. This used the worktree's existing dist.
- **Child bounds.** Each counting child has a 4096 MiB heap, a 50 s SIGKILL timer and a 1 MiB output limit; signal and status are checked before its output is parsed. 50 s + 120 s fits the unedited 180 s test timeout. QE's worst counting wall is 3.0 s, max RSS 217 MiB.
- **Writer-cash memo.** Same values in `count` and `next`; 258835 and the 240 s timer are unedited.
- **CAP-161.** No effect. The 4 files are in `heavy`, which has `extends: false` and no testTimeout, so it does not inherit 15 000 ms. Every test that spawns a child declares 180 000 ms or its own formula. `git merge-tree` of main and the branch has no conflict.
- **Other.** `tsc --noEmit` and eslint on the 4 files print nothing. `git diff --check` is clean, no test-skips.md row changes, no secrets.

## LOW remarks (no change asked)
1. The unedited comment "60 s for the parent's work" in p4b and p4b-2 now describes the counting child's slot. Reword it at the next edit of these files.
2. "Each n is built and counted once" (p4b, p4b-2) holds for the search probes only. The two sample points are counted outside the memo, and n = 1 and 2 are built for bytes.
3. The at-budget child's byte-length check now compares two children that both build from the same source text. Before, the parent's own function gave the expected length. This follows from the signed E-lines, and the gate's n/bytes diff covers a drift.

## Not covered
- No heavy file and no full suite run by me: the suite lock is held. Run results are the gate's and QE's.
- The 12 shapes of parse-work-p4b-qe were reviewed by reading, not recounted by me.
- The branch is not tested on top of current main (e27aea8c); this pass names d32c3710 only.
- The first hosted CI run (criterion 7) comes after the owner's push.
- G1 to G3 and the E-line signatures were settled before and not reopened.
