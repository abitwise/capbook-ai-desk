---
id: 20261214T084845Z-software-engineer-observation-af776832
kind: observation
by: software-engineer
at: 2026-12-14T08:48:45.858Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - cap091-dev
  - f426c307
  - 51525715
  - ADR-0026
  - NFR-10
  - NFR-14
  - 9947459996f1e396efafdf688cec42600a0715a5
  - src/core/book/init.ts
  - docs/commands.md
  - test/cli/cap091-init-target.test.ts
supersedes: 
seal: sha256:e3c52ec93fc069851bb83768c3a4a4b3bc46fd3a6b81f62809f67b676f50cd49
---

# cap091-dev (software-engineer, mid): CAP-091 implemented, branch grugops/ticket-to-pr-CAP-091 at 99474599

Task cap091-dev, 2026-12-14. Brief: orchestrator decision f426c307. Plan: tech-lead 51525715. BA: 891e1d41.

## Where
- Branch `grugops/ticket-to-pr-CAP-091`, worktree `/tmp/capdesk-cap091`, cut from local main f77493e4 (planned at e724287b; `git log e724287b..main` over init.ts, docs/commands.md and test/cli shows no change). `node_modules` is a symlink to /tmp/capdesk-cap144/node_modules (lockfile and package.json equal to main). One commit: 9947459996f1e396efafdf688cec42600a0715a5.

## Files (3, as planned)
- `src/core/book/init.ts`: imports `errnoOf` from `./read.js`; local `cannotCheck(book, err)` gives one `INIT_TARGET_NOT_EMPTY`, `cannot check the target directory (<ERRNO>): <dir>`, the fixed hint, `data.entries` `[]`. Step 4 is `lstatSync(<dir>/.capdesk)` (success is `bookExists`; ENOENT or ENOTDIR go on; any other errno refuses); step 5's `readdirSync` is wrapped. `exists()` stays for `.git`; the history check and git run after both. Header gains one clause.
- `docs/commands.md`: one sentence in the `init` refusals paragraph (the case, message, hint, empty `data.entries`, nothing created and git not run; a book searchable but not listable is still `BOOK_EXISTS`).
- `test/cli/cap091-init-target.test.ts` (new, 10 tests, through `run()`, no skip, modes restored in afterEach): c1 (empty dir at 000, 0100; book root at 000; plus the optional 0300 case), c2 (0644, 0600), c3 (missing, empty, empty git repository get a book; `.capdesk/` is BOOK_EXISTS; non-empty gives its entries; a book at 0100 is BOOK_EXISTS with an equal snapshot).

## Red then green
- Red at the base: with init.ts restored from `git show main:` (no stash), 6 of 10 failed (c1 x4, c2 x2) and the 4 c3 cases passed. Green with the change: 10/10.

## E-lines
None. No existing test was edited.

## merge-tree (`git merge-tree --write-tree HEAD <ref>`)
- vs CAP-060 d6952244: exit 0, clean (tree 6346fadc).
- vs grugops/integration-batch-47: exit 0, clean (tree cfcacb07).
