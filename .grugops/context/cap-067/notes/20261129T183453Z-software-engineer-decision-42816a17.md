---
id: 20261129T183453Z-software-engineer-decision-42816a17
kind: decision
by: software-engineer
at: 2026-11-29T18:34:53.781Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - ADR-0006
supersedes: 
seal: sha256:c33b370fba89eac49cc4a16382a68b0c18bbf6d680148b2d071da04ba7a2d962
---

CAP-067 criterion 6 (cap-067-dev3, senior), ADR-0006 gf-arch41, Security R-067-1. Branch grugops/ticket-to-pr-CAP-067, base 9389ded, head f23b191 (one commit). Not pushed.

## Design choice 1: the read seam (how a listed file is opened without listing again)
A new export `readListedFile(root, dir, name, maxBytes = VERSION_FILE_MAX_BYTES)` in src/core/book/read.ts. readBookFile's open, fstat and bounded-read body moved, unchanged, into a private `readPath(path, maxBytes)`. Both readBookFile (after `locate`) and readListedFile call it. readListedFile joins `root/<dir>/<name>` with the name taken byte for byte from the listing, and lists nothing. The flags (O_RDONLY|O_NONBLOCK|O_NOFOLLOW), the fstat isFile check, the 16 MiB bound and the result reasons are the same code. A name that is not exactly one path component throws a TypeError, as readBookFile does for a malformed path.
Why: it is the smallest diff that keeps one copy of the open code. readBookFile's callers (readHeads, the old readVersion path) go through the same code with the same results. `listDir` and its result shape are unchanged.
I did not add the optional lstat of `<kind>/` before each open. ADR-0004 gf-arch24 already accepts a parent swapped for a link between the listing and the open as a residual, and a per-open lstat would only narrow that race, not close it.
Behaviour delta, race-only: before, a candidate re-located as a non-file between the listing and the read gave "not a regular file" from the lstat. Now the open decides. A link gives ELOOP, so "not a regular file". A directory or FIFO gives the fstat answer, so "not a regular file". A socket swapped in gives ENXIO, so "cannot be read (ENXIO)". A candidate listed as a non-file keeps today's message from the listing's lstat kind.

## Design choice 2: the counting seam
A spy, no product seam: the new test file wraps `readdirSync` and `openSync` through `vi.mock("node:fs")`, copying test/core/book/cap067-qe.test.ts. It records each path. Listings count only the `<root>/<kind>` path. Opens count only `<kind>/` names that match the candidate pattern. No wall time is used. Why: no production code exists just for the test.

## The loop (src/core/book/versions.ts)
`named` = candidates(root, kind) filtered to this id16. That is the one listing, sorted by code unit by listDir. Before each candidate, if errors.length === CHECK_ERRORS_MAX, push `fileModified(kind, "the directory holds ${named.length} stored versions named with this id; reading stopped after the first 200 faults")` and stop. So the count problem appears only when a later candidate exists, and `<C>` counts every listed name with this id16, of any lstat kind. Each candidate still gives at most one problem with today's messages. "missing" at the open still `continue`s, with no problem and no count.

## Tests: test/core/book/cap067-version-cap.test.ts (new, 9 tests)
- The sha256 of `x` does not start with the head's id16.
- 10000 and 1000 candidates: 201 problems, the first 200 named 00001 to 00200 with the mismatch message, the 201st exact (`file: positions`, no field, the hint, `holds 10000` / `holds 1000`), 1 listing and 200 opens, two runs equal under JSON.stringify, no candidate byte in the result.
- 200 candidates: 200 problems, no count problem, 200 opens. 201: the last says `holds 201`. 201 in policy/ with the policy head: `file: policy`. 199 bad plus an intact 00200 (H from its own SHA-256): exactly the 199 problems.
- Extra: a candidate listed and gone at the open (ENOENT injected) gives no problem and does not count (201 files give 200 problems, no count problem). readListedFile rejects `a/b` and `..`.
Fixtures are written at test time into makeBook books, and the helper's afterEach removes them.

## Red first, the new file at 9389ded (before the fix)
6 failed, 1 passed (7 tests at that point). 10000 case: `expected { listings: 10001, opens: 10000 } to deeply equal { listings: 1, opens: 200 }` and `expected [ …(10000) ] to have a length of 201 but got 10000` (11.8 s). 1000 case: 1001 listings and 1000 problems. 200: 201 listings. 201 and policy 201: 202 listings, 201 opens. 199+1: 201 listings. After the fix: 7/7 pass, then 9/9 with the two extra tests.

## Integrity
No existing test file changed: `git status` before the commit showed only read.ts, versions.ts and the new test file. No CAP-067 QE test needed an edit, and no CAP-015 test was edited. Skip count is 0.

## Gate at f23b191 (worktree)
npm ci ok. lint 0. typecheck 0. build 0. `npx vitest run --coverage` exit 0: 95 files, 2123 tests passed, 0 skipped. The coverage report printed: All files 98.04 stmts / 94.54 branch / 100 funcs / 98.51 lines; read.ts 96.87/94.23/100/97.4; versions.ts 100/94.52/100/100. check-licences ok (0). prettier --check on the 3 changed files: clean. skip-integrity --skip-count 0: No findings (0). No timeouts.

## Deviations
None from the constraints. The race-only socket message delta above is for the Security delta to confirm.
