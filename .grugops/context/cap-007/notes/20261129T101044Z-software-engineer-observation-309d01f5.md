---
id: 20261129T101044Z-software-engineer-observation-309d01f5
kind: observation
by: software-engineer
at: 2026-11-29T10:10:44.810Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - test/cli/book.test.ts
  - test/core/book/paths.test.ts
  - test/core/book/writer.test.ts
supersedes: 
seal: sha256:fe2ba7b7dc06a980c37ac7c01257e93b32897ec1af9823a4e0ec8eaf8cfc4a30
---

CAP-007 fix round cap-007-r3 (Software Engineer, senior), 2026-11-29. Linux, Node as installed on this host. Results recorded here because this host has no gate stamp.

Branch grugops/ticket-to-pr-CAP-007, head a6b8fff (from ff1d081):
- 71f7a75 fix(core): refuse a book whose .capdesk, ledger or config is a symlink (H1, H2, H3)
- a6b8fff fix(core): fold path segments for .git and reserved aliases (H4)
Diff ff1d081..a6b8fff: 9 files, 343 insertions, 21 deletions. src: open.ts, config.ts, ledger.ts, paths.ts. tests: test/cli/book.test.ts, test/core/book/config.test.ts, ledger.test.ts, paths.test.ts, writer.test.ts.

Gate (Workflow 05), at a6b8fff's tree, after npm ci (exit 0):
- npm run -s lint: exit 0. npm run -s typecheck: exit 0. npm run -s build: exit 0.
- npx prettier --check on all 9 changed files: clean.
- npm test (vitest run --coverage): exit 0. 47 files, 1102 tests passed, 0 failed. Coverage all files: statements 97.43, branches 93.4, functions 99.41, lines 98.03.
- vitest JSON reporter: total 1102, passed 1102, failed 0, pending 0, todo 0. Skip count N = 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings."
- node scripts/check-licences.mjs: ok (package-lock.json).
- test/cli/book-sec.test.ts: both R1 tests pass (were red at ff1d081: 1050 passed, 2 failed).
- Not run: macOS and Node 24.11 (CAP-004 CI matrix): UNKNOWN - verify. Security asked for the R2 tests on macOS CI too.

Test lines removed or changed: none. Only additions. book-sec.test.ts, writer-qe.test.ts, writer-qe-gaps.test.ts and writer-qe2.test.ts are byte-unchanged (git diff ff1d081 -- those files is empty). The only edited existing lines are import lists in test/cli/book.test.ts, config.test.ts and ledger.test.ts (names added).

Tests added:
- test/cli/book.test.ts "book gate: symlinked fixed paths (NFR-14)": .capdesk symlink inside the book refuses a write NOT_A_BOOK, book unchanged; --book symlink to a real book writes ok, 1 new entry, status clean; .capdesk symlink to an outside copy with an extra config key refuses a read NOT_A_BOOK and the key is not in stdout/stderr; ledger a directory or missing gives NOT_A_BOOK for read and write; config.yaml symlink to an outside file gives CONFIG_INVALID file .capdesk/config.yaml, no field, key not in output.
- test/core/book/config.test.ts: symlinked config (outside and inside target) refused with the fixed message and no key; config path that is a directory refused.
- test/core/book/ledger.test.ts: readLedger and appendEntry throw ELOOP on a symlinked ledger, outside file unchanged.
- test/core/book/paths.test.ts: Security's R2 refused list (plus `.git.../x`, U+202E and U+206F cases, `.CAPDESK/SCRATCH`, `.capdesk./ledger.jsonl`, `.capdesk/ledger.jsonl.`, U+200D in the ledger name) with the fixed reason; allowed list `.gitkeep`, `a/.git-x/y`, `a/x.git`, `git~2/x`, `git~10/x`, `.capdesk/lock.breaker`, `.capdesk/scratchpad/x`, `notes/10:30.md`.
- test/core/book/writer.test.ts: each of Security's 16 R2 paths through applyChanges with the scratch dir removed: PATH_REFUSED naming the path, snapshot unchanged, next clean write ok and git status --porcelain empty.
Every non-ASCII test character is built with String.fromCodePoint; the diff carries no raw non-ASCII and no backslash-u escape (paths.ts's old NUL literal was replaced by String.fromCodePoint(0)). writer-qe2 look-alike and KELVIN SIGN tests stay green.

H3 choice: BUILT (O_NOFOLLOW on the ledger in readLedger and appendEntry; ELOOP stays a thrown error, INTERNAL_ERROR at the CLI).
Optional writer re-check before takeLock: NOT built (the CLI gate is the refusal point; residual: a core caller that skips the gate could still make lock files through a symlinked .capdesk).
Behaviour change to note for review: a config path that is a directory now gives CONFIG_INVALID "the config file is not a regular file" instead of a thrown EISDIR (INTERNAL_ERROR).
Self-fix rounds used: 0 of 2.
