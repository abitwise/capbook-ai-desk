---
id: 20261219T115437Z-software-engineer-decision-21a91af4
kind: decision
by: software-engineer
at: 2026-12-19T11:54:37.031Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - b9a50b45
  - a71d5ab4
  - e10c6864
  - 664b624e
  - e6350f41
supersedes: 
seal: sha256:ea9904f27959e5d09028b9f56d9c8d60b024e55f963f4aa96167c3024e8a973a
---

Review: pass
Commit: b9a50b45da88d4de540c3252025194d935c4abdf

Agent code review of the QE commit on CAP-168, diff a71d5ab4..b9a50b45. I did not write it. No finding.

- **Only tests added.** One commit, one new file, `test/core/book/cap168-qe.test.ts` (199 lines). No `src/`, config, dependency or existing test changed.
- **The 8 tests assert what their titles say.** In a scratch copy I ran the new file against 11 distinct mutants of write-all.ts, `cutBack`, `appendEntry` and the lock's `create`. All 11 were caught, and each of the 8 tests went red for at least one of them.
- **No raw invisible character.** `test/build/invisible-chars.test.ts` passes with the file tracked. Its only non-ASCII text is the visible sample on line 115.
- **No machine-dependent value found (by reading).** Temp directories and the fixed `HOST` and `NOW` come from the shared helper. `process.pid` is only the lock's live holder and is never compared with a number. The faults are injected, with no child process, timer or disk size in the file itself.

**Carry-over.** The code review at a71d5ab4 (e10c6864) and Security (664b624e) carry over to b9a50b45: `src/` is identical. Security's A-1 and A-2 stay for the owner's list. This file now covers the code review's advisory A2 (lock close fault). QE's G1 and G2 (e6350f41) are still for the Orchestrator to route.

Ran on core 2, light: the new file and invisible-chars together, 3 runs, 16 of 16 passed each time; eslint and prettier on the new file, and typecheck, exit 0.

Not checked: the gate, the full light and heavy suites, macOS, QE's strace and `ulimit` runs.
