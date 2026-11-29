---
id: 20261128T221402Z-software-engineer-observation-001aa56a
kind: observation
by: software-engineer
at: 2026-11-28T22:14:02.250Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - src/core/book/input-file.ts
  - test/core/book/input-file.test.ts
  - src/core/codes.ts
  - test/core/codes.test.ts
  - docs/commands.md
  - ADR-0026
supersedes: 
seal: sha256:b931c9867c2c7f07fb54c29388c2614acc5dde2a94fe27418b82f2691a9814a2
---

Software Engineer (mid), cap-057-dev. CAP-057 built T1 to T3 on branch grugops/ticket-to-pr-CAP-057 from main 7b2a5d2. Not pushed, not merged.

Commits (7b2a5d2..HEAD):
- 45c7c1e feat(codes): register three INPUT_FILE codes, extend codes test openly (T1; test first, red then green in the same commit)
- 8c89f43 test(book): red input-file reader tests (T2; red: module absent)
- 8879641 feat(book): bounded readInputFile (T2, green)

git diff 7b2a5d2 --stat (5 files, 339 insertions, 3 deletions):
- docs/commands.md 11 +
- src/core/book/input-file.ts 120 + (new)
- src/core/codes.ts 4 +
- test/core/book/input-file.test.ts 170 + (new)
- test/core/codes.test.ts 37 (34 added, 3 changed)
package.json, package-lock.json and every file under test/cli/ are unchanged (criterion 7).

Gate on final head 8879641, worktree, node_modules installed by npm ci:
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test (coverage): exit 0; 36 files, 875 tests passed, 0 failed; coverage lines 98.64 percent (threshold 80); src/core/book/input-file.ts 96.42 percent lines, only the ignored-close-error catch (line 112) uncovered
- npm run -s build: exit 0
- node scripts/check-licences.mjs: ok
- skip count: 0 (numPendingTests 0 + numTodoTests 0, from vitest JSON); node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0. Process ran as uid 1000, so the mode-000 EACCES case ran (not skipped).
Self-fix attempts used: 0.

TEST-INTEGRITY ITEM (checkpoint test_integrity: block), test/core/codes.test.ts, extended openly, nothing deleted or loosened:
- added const INPUT_FILE (3 codes) and const INPUT_FILE_HINTS
- the exact-list case renamed "holds exactly the 33 seeded codes and the 3 input-file codes"; `expect(SEED).toHaveLength(33)` kept untouched; added `expect(INPUT_FILE).toHaveLength(3)`; keys length 33 -> 36; sorted comparison [...SEED].sort() -> [...SEED, ...INPUT_FILE].sort()
- one new case: each INPUT_FILE code is { error, 2 } in the registry, is a docs table row (error, 2), and docs/commands.md holds the exact line "- `<CODE>`: <ADR-0026 hint>"
- the warnings list ["DISPATCH_FORCED"] and exit-1 list ["INTERNAL_ERROR"] are unchanged and still pass.

Design as built (follows the plan; deviations below):
- readInputFile(absolutePath, given) returns { ok: true, bytes } or { ok: false, error: Problem }. INPUT_FILE_MAX_BYTES = 1048576 is the one cap. Steps: statSync (throw -> UNREADABLE, non-file -> NOT_REGULAR, no open); openSync O_RDONLY|O_NONBLOCK; fstatSync recheck; one MAX+1 buffer, readSync loop until 0 or MAX+1; closeSync in finally; returns subarray of that single read. No readFileSync, no second read.
- Problem is { code, message, file: given, hint }; no line or field. Messages are fixed ASCII; UNREADABLE embeds only err.code when it matches /^[A-Z][A-Z0-9_]*$/ else UNKNOWN; never err.message or the path.
- Docs: 3 rows between INIT_TARGET_NOT_EMPTY and INTERNAL_ERROR (Commands cell and Source cell within the existing widths, so prettier re-padded no other row; the diff is 11 added lines) and a "### Input files" bulleted hints list after the table.
- Deviation (recorded): a closeSync error after a successful read is ignored (marked `shortcut:` in code), not mapped to UNREADABLE. Reason: the bytes are good, the descriptor is read-only, and a close failure on a read-only fd is not actionable; upgrade if a caller must know. It never throws out of the function. QE/Security may overrule.
- UNKNOWN-verify item from the plan (worker RSS baseline): no separate print. The FIFO and /dev/zero tests assert rss < 200 MB after the call and pass, so the baseline is under the bound.

Review items for QE/E2E and Security/NFR (not portable tests): descriptor closed on every path after a successful open (finally); the fstat branch for a FIFO swapped in after stat (O_NONBLOCK keeps the open from blocking; not testable portably); no readFileSync in the file; at most MAX+1 bytes allocated; no open-descriptor-count test (UNKNOWN - verify across Linux and macOS).

CAP-056 constraints met by construction: node:fs import with the node: prefix; relative imports only "../codes.js" and "../result.js" (type imports); nothing from src/cli or src/index.ts; no inline lint directive. (CAP-056 itself is not on this branch, so its tree walk was not run here.)

Rebase notes: CAP-007 conflicts expected in src/core/codes.ts, test/core/codes.test.ts and the docs/commands.md table (see the Tech Lead plan); the later lander keeps the union and extends the exact-list test, never loosening it.

Not checked: macOS and Node 24 (ran Linux, Node as installed here, uid 1000); the FIFO-swapped-after-stat branch and descriptor closure are review items only; CAP-056's tree walk and CAP-007/CAP-055 merges not run.
