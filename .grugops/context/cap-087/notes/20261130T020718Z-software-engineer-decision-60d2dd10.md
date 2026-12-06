---
id: 20261130T020718Z-software-engineer-decision-60d2dd10
kind: decision
by: software-engineer
at: 2026-11-30T02:07:18.893Z
verified_by: 
confidence: high
refs:
  - CAP-087
supersedes: 
seal: sha256:17fa2be4399135943045e71d2ba39345d051ce21d74a1d0cc341c02b415bc1ce
---

Software Engineer (mid), subtask cap-087-dev, 2026-11-30. CAP-087 done on branch grugops/ticket-to-pr-CAP-087 (from ba6a8ac). Plan: Tech Lead note 521e70c8 (T1-T3). Rule: ADR-0026 gf-arch53 line B.

## Commits (in order)
- cad75fa test(book): red tests for NOT_A_BOOK naming the errno (CAP-087 T1). One new file, test/cli/cap087-book-check.test.ts, committed alone.
- 48d0285 refactor(book): export errnoOf from read.ts (T2). One word, `export`; nothing else in read.ts.
- 4c9be6f feat(book): NOT_A_BOOK names the errno when the book cannot be searched (T3). src/core/book/open.ts only.
Head: 4c9be6f. 3 files changed in total. No existing test edited; no declared integrity edit.

## Red-first evidence (T1 on ba6a8ac's src, before T2/T3)
`npx vitest run test/cli/cap087-book-check.test.ts`: 12 tests, 8 red, 4 green.
- Red (each fails on the message and hint only: got `not a book: <dir>` and the init hint, wanted `cannot check for a book (<E>): <dir>` and HINT_B): C1 (1), C2 (1), B seam with ELOOP, ENAMETOOLONG, EIO and `eacces`->UNKNOWN (4), B real symlink loop (1), B real 256-char component (1).
- Green (characterization): C3 five absence fixtures (1 test), C3 symlinked ledger (1), C3 seam ENOENT and ENOTDIR (2).
After T2+T3: 12 of 12 green.

## Criteria against tests (all in test/cli/cap087-book-check.test.ts; each runs doctor, `test read` and `test write x.txt`, in process, --json)
- C1 root not searchable: seam arms EACCES on `<root>/.capdesk` and `<root>/.capdesk/ledger.jsonl` (what a 0644 or 000 root gives). Exit 2, ok false, errors equal to exactly 1 NOT_A_BOOK `cannot check for a book (EACCES): <root>` + HINT_B, no `capdesk init` in the hint, no `forged` or `lstat '` in stdout, snapshot equal, no .capdesk/lock.
- C2 .capdesk not searchable: seam arms EACCES on the ledger path only; same asserts.
- B other errnos: seam on the ledger path with ELOOP, ENAMETOOLONG, EIO, `eacces` (UNKNOWN); real symlink loop `a -> b`, `b -> a` as --book (ELOOP); real 256-char component (ENAMETOOLONG).
- C3 absence: five real fixtures (missing dir, regular file, empty dir, `.capdesk` a regular file, `.capdesk` with no ledger) give exactly 1 `not a book: <dir>` + init hint and no `cannot check for a book`; symlinked ledger (read and write: absence result; doctor: exit 2, CHAIN_BROKEN at `.capdesk/ledger.jsonl`, no NOT_A_BOOK); seam ENOENT and ENOTDIR on the ledger give the absence result.
- C4: every existing test passes unedited (full run below); the C1, C2 and B cases were seen red first.

## Implementation (open.ts)
One private `refusal(dir, errno?)`: undefined, ENOENT or ENOTDIR gives today's object (key order code, message, hint, text byte-identical); any other errno gives `cannot check for a book (<ERRNO>): <dir>` and the fixed hint. notABook: wrong type of `.capdesk` or ledger returns the absence result; a throw from either lstat returns `refusal(dir, errnoOf(err))`; the `.capdesk` lstat stays first and the ledger lstat runs only when `.capdesk` is a directory; undefined only when both pass. notABookEntry: a throw gives `refusal(dir, errnoOf(err))`. Catch comments now cite ADR-0026 gf-arch53. No Node error text is used (message, path, syscall); errnoOf maps a missing or non-upper-case code to UNKNOWN, a non-absence.

## Deviation (minor)
The builder takes an errno string (callers pass errnoOf(err)) rather than the caught error, so a thrown `undefined` is UNKNOWN (refuses with the errno text) and not read as an absence. Same behaviour as the plan for every real error.

## Gate (worktree, all exit 0)
- npm ci; npm run lint (eslint .); npm run typecheck; npm run build: clean.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: 158 files, 3195 tests passed; coverage report printed (All files 98.2 / 94.62 / 100 / 98.78). read.ts 99.43 line 100 uncovered (unrelated to this change); open.ts not listed (fully covered).
- Plan's single-file run (9 files): 322 passed.
- node scripts/check-licences.mjs: ok. prettier --check on the 3 changed files: clean.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: No findings. (The new test has no skips.)

## Real-kernel check (observation, not a committed test)
Built CLI (`node dist/cli/index.js doctor --book <synthetic book in the scratchpad> --json`), uid 1000, modes set in turn and restored; book removed after. All four gave exit 2 and exactly 1 error, `{"code":"NOT_A_BOOK","hint":"check that the directory and its .capdesk folder can be searched, then run the command again","message":"cannot check for a book (EACCES): <root>"}`:
- root 0644, root 0000, `.capdesk` 0644, `.capdesk` 0000.

## Scope kept
No board, ticket, queue, doc or other src change. Nothing pushed; main untouched. This note is not committed.
