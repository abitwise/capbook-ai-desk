---
id: 20261213T225859Z-software-engineer-decision-c74fb176
kind: decision
by: software-engineer
at: 2026-12-13T22:58:59.380Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-dev
  - a9c95d2d
  - c5d67f18
  - 4e367a7d
supersedes: 
seal: sha256:cc19272a5a1c16bb373de77068be28c23064ba1c1c1d7d9ce7e70b0f4e4077d2
---

# CAP-083 candidate: positions diff keeps the second reference's count problem

Candidate sha `78e02bd80562c4c6b4c4304d8c0d4dbacbeba89c` on `grugops/ticket-to-pr-CAP-083` (worktree `/tmp/capdesk-cap083`, base local main f71365a0, product tree = batch 46's 633230d0). One commit, 3 files, plan a9c95d2d followed, level mid, routing c5d67f18, owner delegation 4e367a7d.

## What changed
- `src/core/book/versions.ts`: `COUNT_PREFIX = "the directory holds "`, the count message built from it (bytes unchanged), and an exported `isCountProblem(p)`: `FILE_MODIFIED`, `file` has no `/` (it is the kind), message starts with `COUNT_PREFIX`. The parameter is a structural `{code, message, file?}` because `resolveRef` errors also carry `RefProblem`. The listing problem (`the directory cannot be listed`) does not match.
- `src/core/positions/commands.ts` `diffRefs`: in the read loop, `if (isCountProblem(e)) { read.push(e); continue; }` before the once-per-file dedupe, so a count problem never checks or enters `reported`. A later listing problem on `<b>` after `<a>` stopped is still reported once. Comments updated. The check loop is unchanged.
- `test/cli/cap083-diff-count.test.ts` (new, 3 tests): criterion 1 (X and Y, 201 each: 402 errors in order, both count messages `201`), criterion 2 (201 and 205: Y's says `205`), criterion 3 (X and `sha256:<X+48 hex>`: 202 errors, X's 200 once then two count problems). Asserts counts, order (code and file) and the count messages; no snapshot. Files hand-placed with `writeFileSync` in a `bookV1V2` book.

## Red first
In a throwaway worktree at main f71365a0 (removed after), the new test file alone gave 3 failures: 401, 401 and 201 errors, as the plan predicted. No `git stash`.

## Overlap
`git merge-tree --write-tree grugops/ticket-to-pr-CAP-060 grugops/ticket-to-pr-CAP-083`: exit 0, clean, tree c9ce616a. CAP-060 (d6952244) edits `nextNumber` in `versions.ts`; this branch adds lines before `readCandidates`.
