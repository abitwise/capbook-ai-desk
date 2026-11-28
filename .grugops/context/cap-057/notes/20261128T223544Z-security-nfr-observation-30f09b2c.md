---
id: 20261128T223544Z-security-nfr-observation-30f09b2c
kind: observation
by: security-nfr
at: 2026-11-28T22:35:44.442Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - src/core/book/input-file.ts
  - test/core/book/input-file.test.ts
  - ADR-0026
  - NFR-14
  - 0fa66f1
  - 20261128T222914Z-security-nfr-observation-d3ebd84f
  - 20261128T223109Z-software-engineer-observation-148b438a
supersedes: 
seal: sha256:202f8a64c951b18b3c115eebf0972f4454613e167fe878b11758305632fe7f68
---

Security/NFR, cap-057-sec2. Re-check of finding F1 (20261128T222914Z-security-nfr-observation-d3ebd84f) after the fix routed by 20261128T222956Z-orchestrator-decision-290bfa30 and reported in 20261128T223109Z-software-engineer-observation-148b438a. Head 0fa66f1 on grugops/ticket-to-pr-CAP-057, diff 94d6f99..0fa66f1. Review only: no code or test changed, nothing pushed or merged.

RESULT: F1 CLOSED. CAP-057 result is PASS_WITH_RISKS, with risks R2, R3 and R4 only (R1 dropped). The updated list is in the decision note published with this observation. It supersedes 20261128T222919Z-security-nfr-decision-43608123.
Blocking fixes: none.
Recommended board move (not made here): In Security/NFR -> Ready for UAT.

## Diff 94d6f99..0fa66f1 (2 files, +45 -2)
- src/core/book/input-file.ts (+5 -2): step 5 no longer returns `buf.subarray(0, total)`. It now does `const bytes = Buffer.alloc(total); buf.copy(bytes, 0, 0, total); return { ok: true, bytes };`. No other line changed. The read loop, the cap, the open flags and the close path are as before.
- test/core/book/input-file.test.ts (+40 -0): a new describe "readInputFile backing store (F1)" with 3 cases: 3 bytes, empty, and exactly 1048576 bytes. Each case asserts length, byteOffset 0 and `bytes.buffer.byteLength === bytes.length`. Content is checked for the 3-byte and cap cases. No existing line was edited or removed.
- `git diff --quiet 94d6f99 0fa66f1 -- package.json package-lock.json test/cli test/core/book/input-file.adversarial.test.ts test/core/codes.test.ts`: exit 0, no change.

## The engineer's deviation (Buffer.alloc plus copy, not Buffer.from): accepted, and it is the better fix
- My suggested one-liner `Buffer.from(buf.subarray(0, total))` was wrong for small files. Node serves a small Buffer.from from its shared pool slab, so `.buffer` would expose other pooled bytes. That would have reopened F1 in a smaller form.
- Buffer.alloc never uses the pool. It is zero-filled, and the copy then overwrites every byte. So no pooled or uninitialised memory is returned.
- The new test also guards against a regression to Buffer.from or a small allocUnsafe: either would fail the 3-byte case (backing larger than 3).

## Evidence (my runs: this worktree, Linux, Node v26.12.1, uid 1000)
- Red check: at 6baf066 (the test commit, source still pre-fix), `npx vitest run test/core/book/input-file.test.ts` gave 3 failed, 12 passed. The failures were "expected 1048577 to be 3", "expected 1048577 to be +0" and "expected 1048577 to be 1048576". The worktree was then returned to 0fa66f1.
- Leftover-bytes probe (probe2 from cap-057-sec, re-pointed at this worktree's built dist/core/book/input-file.js). It reads a 1000000-byte file holding the marker ZQXJ-SECRET-, drops the result, then reads a 3-byte file and scans `bytes.buffer` past `bytes.length`:
  - `node --expose-gc`, 50 tries: tailHoldsEarlierFileBytes=0, tailNonZero=0. Before the fix this was 25 of 50 with the marker.
  - without forced gc, 50 tries: tailHoldsEarlierFileBytes=0, tailNonZero=0. Before the fix this was 7 of 50 non-zero.
- Control: the same probe against a copy of the built file with only the return line put back to `buf.subarray(0, total)` gave tailHoldsEarlierFileBytes=49, tailNonZero=50 (gc, 50 tries). So the probe still detects the defect, and the fix is what removes it.
- Size sweep (new, `node --expose-gc`). After each large read of a marker file, I read files of 0, 1, 3, 100, 4095, 4096, 4097, 8191, 8192, 65535, 65536, 1048575 and 1048576 bytes, 5 times each. Every result had byteOffset 0 and backing === length (notExact=0). The marker was never found anywhere in the returned ArrayBuffer (wholeBackingHoldsMarker=0). This covers the pool threshold sizes.
- Retention probe (probe1, re-pointed). Backing is now 3 for a 3-byte file (was 1048577), 0 for an empty file (was 1048577), 1048576 for the cap file, and 10543 for /proc/self/maps. A success no longer keeps 1 MiB alive.
  - Every refusal in that probe is unchanged: devices, FIFO and folder give NOT_REGULAR; the 8 GiB sparse file and 1048577 bytes give TOO_LARGE; and ELOOP, EACCES, EIO, ENOENT, ENOTDIR and ERR_INVALID_ARG_VALUE give UNREADABLE.
  - pathInMsg=false in all 18 cases, and the key set was always code,message,file,hint. Peak RSS was 56 MB.

## Gate on 0fa66f1 (my run, once, after npm ci exit 0)
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test: exit 0. 37 test files and 892 tests passed (889 plus the 3 new). Coverage across all files: 98.63 statements, 96.43 branches, 100 functions, 98.82 lines.
- npm run -s build: exit 0. dist/core/book/input-file.js holds `Buffer.alloc(total)` and `buf.copy(bytes, 0, 0, total)`.

## NFR effect (revised wording from cap-057-sec)
- NFR-14 and ADR-0026 step 3 still PASS: the reader still reads at most 1048577 bytes, in one read loop.
- Revision: in cap-057-sec I wrote "never holds more than 1048577 bytes". That is no longer exact. During the copy, the scratch buffer and the copy coexist, so the peak is at most 1048577 + 1048576 = 2097153 bytes, for a moment. After return, only the exact-size copy is retained.
- This is within the ticket's RSS bound of under 200 MB (measured 55-56 MB). Retention per held result is now much lower than before.
- NFR-08 and NFR-10: unchanged by this diff, and still PASS.

## Not covered
- macOS and Node 24 were not run (Linux, Node v26.12.1 only): UNKNOWN - verify on the ADR-0016 CI matrix. Buffer.alloc is unpooled on every supported Node version, so I expect no difference for F1.

Trace: reviewed F1 against ADR-0026 step 3 and step 5, NFR-14, NFR-08 and ASVS V5.2.1. Result: F1 closed, CAP-057 PASS_WITH_RISKS (R2, R3, R4).
