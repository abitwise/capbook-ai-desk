---
id: 20261129T184255Z-qe-e2e-observation-f711e9ba
kind: observation
by: qe-e2e
at: 2026-11-29T18:42:55.532Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - ADR-0006
supersedes: 
seal: sha256:0539c486798d1851f8d6d5fb013e2884b1113be7ba6830a766adac432086db40
---

CAP-067 criterion 6 delta QE (cap-067-qe2), ADR-0006 bullet "(gf-arch41) A stored version, the cap and one listing". Branch grugops/ticket-to-pr-CAP-067. Reviewed f23b191 (engineer note 42816a17) against 9389ded. New head 2d61837: one test-only commit adding test/core/book/cap067-version-cap-qe.test.ts (21 tests). Not pushed.

## Result: PASS
No product gap. Two LOW items and three INFO items are listed below. None blocks the Security delta (cap-067-sec2).

## Red first on 9389ded
I ran the engineer's file against a 9389ded export in the scratchpad (no src/ edit in the worktree): 7 failed, 2 passed. 10000 case: `{ listings: 10001, opens: 10000 }` and 10000 problems (12.2 s). 1000: 1001 listings. 200: 201 listings. 201 and policy 201: 202 listings, 201 opens, wrong last problem. 199+intact: 201 listings. Gone-at-open: 202 listings. My new file at 9389ded: 16 failed, 5 passed. The 5 that pass hold for both versions: the small gone-at-open cases, the race messages and the missing kind dir.

## Checked (all pass at 2d61837)
- `<C>` = every listed name with this id16, of any lstat kind. With 200 bad files followed by a directory, a symlink, a FIFO and two intact copies, plus non-matching names (other id16, `.yml`, a 3-digit number, uppercase hex, `.yaml~`), the read gives 201 problems and `holds 205`. 1 listing, 200 opens: nothing after the cap is opened.
- Non-file kinds before the cap get the listing-kind message `not a regular file` with no open, and they count toward the cap. 100 dirs + 99 symlinks + 2 bad: 201 problems, `holds 201`, 1 open.
- Boundary: when the 200th problem comes from the last candidate, there is no count problem. Tested with a directory as the last candidate, and with other-id names after it.
- Intact copies: an intact candidate after the 200th problem is not opened and adds the count problem (`holds 201`, 200 opens), as the rule says. 2 intact copies before 200 bad: 200 problems, 202 opens, no count. 300 intact copies and no bad one: ok:true, file 00001, 300 opens, bytes read = 300 x file size (one bounded read each, no cap).
- Gone at the open (a real unlink in an openSync hook, not an injected errno): no problem, and it does not count toward the cap. 201 listed with one gone: 200 problems, no count. 200 listed with one gone: 199. The only candidate gone: FILE_MISSING.
- readListedFile: `a/b`, `..`, `.`, empty, NUL, `/abs`, `a/` and `../x` throw TypeError `book read: malformed book-relative path` before any open, and so do malformed dirs. Symlinks to a file, to a dir and dangling, a FIFO and a directory give not-regular. A socket gives unreadable ENXIO. Every fd that opened was closed, including when readSync or fstatSync throw (EIO). The bound: 10 bytes ok at maxBytes 10, 11 bytes too-large, a 1 MiB sparse file reads exactly 11 bytes. The default bound VERSION_FILE_MAX_BYTES reads exactly 16777217 bytes and then gives too-large. The sparse fixture was removed.
- Race at the open (engineer-flagged): a socket renamed over a listed candidate before the open gives `the stored version cannot be read (ENXIO)` with the relative file only. A symlink, dir or FIFO swapped in gives `not a regular file`. All fds closed. The same test passes on 9389ded, because a swap between locate's lstat and the open already gave ENXIO there. The message is not new; only the race window is wider (listing to open instead of lstat to open). See gap 2.
- One listing: for both positions and policy, across ok (intact), FILE_MISSING (empty) and capped (250 bad) reads, readdirSync is called exactly twice per readVersion: `[<root>, <root>/<kind>]`. The root call is locate's walk to `<kind>`, unchanged from 9389ded. `<kind>/` is listed exactly once. A missing `<kind>/` lists only the root.
- Under 200 problems, byte for byte: a scratch differential (deleted) ran 12 fixture books x 2 kinds at 9389ded and at f23b191. The books were: empty, missing dir, one intact, two intact, bad-then-intact, mixed kinds, 16 MiB+1 oversized beside an intact copy, same id16 with a different full id, 199 bad, 197 bad + dir + symlink + intact, mixed 4/5/6-digit widths, and the kind dir as a symlink. The JSON was identical (214400 bytes each).
- readBookFile callers unchanged: cap067-qe.test.ts and test/cli/heads-bounds-qe.test.ts pass unedited (26/26). Neither file changed since 9389ded.
- Test integrity: `git diff --name-status 9389ded HEAD` shows M src/core/book/read.ts, M src/core/book/versions.ts, and only added test files (cap067-version-cap.test.ts, cap067-version-cap-qe.test.ts). No existing test file was edited.

## Gaps
1. LOW (test quality, engineer file): "readListedFile refuses a name that is not one path component" passes vacuously at 9389ded. readListedFile is undefined there, and calling undefined also throws a TypeError. My file covers this with the exact message, more names and a no-open assert.
2. LOW (race-only, for the Security delta): a socket swapped in between the listing and the open now gives `cannot be read (ENXIO)` instead of `not a regular file`. The message already existed at 9389ded for a narrower window. It holds no path or file byte, and the read still fails with FILE_MODIFIED. The engineer skipped the optional per-open lstat of `<kind>/`, citing the ADR-0004 residual. That choice is allowed by gf-arch41.
3. INFO: a name listed and then gone is still in `<C>`, and a candidate after the cap that would be gone at the open still triggers the count problem. Both follow the rule ("names in the one listing ... read or not"). Stated here so the wording is not misread.
4. INFO: "exactly one readdirSync per readVersion" literally holds for `<kind>/` only. The root is also listed once, by locate. Criterion 6 counts only `<kind>/` listings, so it passes.
5. INFO: the uncovered lines are pre-existing: read.ts 97 and 108 (locate unreadable and lstat-gone), versions.ts 116, 193-194 and the `?? "UNKNOWN"` branch at 251.

## Gate at 2d61837 (worktree, Node 26, Linux)
npm ci ok. `npx vitest run --coverage` exit 0: 96 files, 2144 tests passed, 0 failed, 0 skipped, 30.5 s, no timeouts. The coverage report printed: All files 98.1 stmts / 94.64 branch / 100 funcs / 98.51 lines; read.ts 97.91/96.15/100/97.4; versions.ts 100/94.52/100/100. Lint (`npx eslint . --ignore-pattern '.claude/'`) 0. Typecheck 0. Build 0. check-licences 0. Skip count (JSON reporter numPendingTests+numTodoTests) 0, and skip-integrity --skip-count 0 gave No findings. No guard blocked a command; two compound git commands were refused by the worktree guard and re-run as plain commands.

Board move: not made (the caller holds it). Next: the Security delta cap-067-sec2.
