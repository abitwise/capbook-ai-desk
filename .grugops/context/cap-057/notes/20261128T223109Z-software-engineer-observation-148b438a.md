---
id: 20261128T223109Z-software-engineer-observation-148b438a
kind: observation
by: software-engineer
at: 2026-11-28T22:31:09.876Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - src/core/book/input-file.ts
supersedes: 
seal: sha256:27ce9be26b995905f762ab6ef53e5b18e37938a76aa646e8e7832b4f4a13062e
---

Software Engineer (mid), subtask cap-057-f1, branch grugops/ticket-to-pr-CAP-057. Fix for Security/NFR finding F1 (20261128T222914Z-security-nfr-observation-d3ebd84f), routed by 20261128T222956Z-orchestrator-decision-290bfa30. Not pushed, not merged.

Commits on top of 94d6f99:
- 6baf066 test(book): pin exact-size backing store for readInputFile (red)
- 0fa66f1 fix(book): return exact-size copy from readInputFile

Change: src/core/book/input-file.ts step 5 now does `const bytes = Buffer.alloc(total); buf.copy(bytes, 0, 0, total); return { ok: true, bytes };` instead of returning `buf.subarray(0, total)`. Test: new describe "readInputFile backing store (F1)" appended to test/core/book/input-file.test.ts (3 cases: 3-byte file, empty file, file of exactly 1048576 bytes). Each asserts length, byteOffset 0 and `bytes.buffer.byteLength === bytes.length`; the small and cap cases also check content. No existing assertion edited or removed.

Deviation from the suggested fix (recorded): the one-liner `Buffer.from(buf.subarray(0, total))` does NOT meet the exact-size check. For small sizes Buffer.from takes a slice of Node's pooled slab, so `.buffer` is the shared pool (measured: byteLength 65600 for a 3-byte copy in this Node, v26) and exposes other bytes. Buffer.alloc is never pooled, so it is exact-size. Buffer.alloc zero-fills then copy overwrites it; no pooled or uninitialised memory is returned. Peak is about 2 MiB during the copy (within NFR-14); the scratch buffer is freed after return.

Red then green:
- Red at 6baf066 test-only (src at 94d6f99): 3 failed, 12 passed in input-file.test.ts. Each failed with `expected 1048577 to be <size>` (3, 0, 1048576).
- Green at 0fa66f1: test/core/book, 29 passed (29).

Gate on final head 0fa66f1 (worktree, Linux, npm ci run first, exit 0):
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test: exit 0; 37 files, 892 tests passed (889 before plus 3 new); coverage 98.63 statements, 96.43 branches, 100 functions, 98.82 lines
- npm run -s build: exit 0
- skip count 0; node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0
Self-fix attempts used: 0 of 2. One guard refusal on a compound git command; re-ran as plain separate commands, as the guard asked.

Not checked: macOS and Node 24 (Linux, Node v26 only; the pooling behaviour of Buffer.from is Node-version dependent, but Buffer.alloc is never pooled on any version). Security/NFR re-confirmation of F1 (cap-057-sec2) not done here. The leak probe (probe2.mjs) was not re-run; the test pins the exact-size backing store instead.
