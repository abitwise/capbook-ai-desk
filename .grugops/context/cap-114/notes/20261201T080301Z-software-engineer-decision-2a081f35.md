---
id: 20261201T080301Z-software-engineer-decision-2a081f35
kind: decision
by: software-engineer
at: 2026-12-01T08:03:01.801Z
verified_by: 
confidence: high
refs:
  - CAP-114
  - CAP-108
  - ADR-0016
supersedes: 
seal: sha256:1a2c7ffddc71ffab7f0849e06064a387f6496a7f752ca65d6cef69a6cfb8edf1
---

# cap-114-dev: CAP-114 built, every commit gated; owner items O-1 to O-4 still unsigned

Base: local main b5d2064 (equal to the Tech Lead's base). Every owner-item line was re-read at the base and matched the ticket text with the same line numbers (read.test.ts 178 and 187; read-walk.test.ts 319 and 327 to 329; doctor.test.ts 920 to 943, timeout at 922; ci.yml 23; workflow.test.ts 141). No line shifted. None of O-1 to O-4 is owner-signed: every commit message says "owner sign-off pending". Only signed commits merge.

## Branches and commits (worktree of the Software Engineer; nothing pushed, main untouched)
`grugops/ticket-to-pr-CAP-114` (head b8c0a16), recommended variants, one commit per item:
- O-1 e53b145: test/core/book/read.test.ts lines 178 and 187 (`"B"` to `"C"`).
- O-2 923adbc: test/core/book/read-walk.test.ts line 319 (`sub2/.GIT/x`) and lines 327 to 329 became 327 to 330 (`["sub/.git"]`, `["sub2","dir"]`, `["sub2/.GIT"]`).
- O-3 as C1 d927ae1: test/cli/doctor.test.ts lines 920 to 943, the ticket's C1 text verbatim (lists at describe scope, `it.each(lists)`, title + ` (list %#)`, `{ timeout: 10_000 }`, assertion unchanged).
- O-4 at 45 b8c0a16: .github/workflows/ci.yml line 23 (`timeout-minutes: 45`) and test/ci/workflow.test.ts line 141 (`toBeLessThanOrEqual(45)`), one commit.

`grugops/ticket-to-pr-CAP-114-alt` (head accd24f), from the same base, not for the PR:
- O-3 as C2 b9539cd: test/cli/doctor.test.ts line 922 only (`{ timeout: 30_000 }`).
- O-4 at 30 accd24f: .github/workflows/ci.yml line 23 only (`timeout-minutes: 30`); workflow.test.ts unchanged.

Each commit passes alone (see file-level runs). Every message ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## B1 on Linux (criteria 1 and 2; macOS is only provable on the CI legs)
- listDir names `b, C, a-dir, fifo, link` lower-case to `b, c, a-dir, fifo, link`: 5 distinct, so no collision on a case-insensitive file system. The base pair `b`/`B` does fold equal (the defect).
- Code-unit order is `["C","a-dir","b","fifo","link"]`, which equals the test's expected order. `localeCompare` gives `["a-dir","b","C","fifo","link"]`, which differs, so the test still tells code-unit order from locale order.
- walkBook expected paths (`.capdesk, link, real, real/f.txt, sub, sub/.git, sub2, sub2/.GIT`) lower-case to 8 distinct names, and sorting them by code unit gives exactly the expected list (`/` 0x2F before `2` 0x32). Nested variants kept: `sub/.git` (lower-case) and `sub2/.GIT` (upper-case), each yielded as a dir and not descended (the test still expects no entry beneath either, and `rec.opened` empty). The base pair `sub/.git`/`sub/.GIT` folds equal (the defect).
- Both file runs passed on Linux (below).

## C1 split (criterion 3), vitest 5 JSON reporter on Linux
`%#` gives 7 distinct titles, suffix `(list 0)` to `(list 6)`: the stop rule did not fire. All 7 passed, 200 to 208 ms each (206, 201, 208, 205, 207, 202, 200). The base single test took 1436 ms for the loop. The same 10 s budget now holds per list, against the slow-leg estimate of about 1.8 s per list in note 13e36fb9. This is a baseline for CAP-112.

## File-level runs on each commit (`vitest run <files>`, 0 failed, 0 skipped, 0 todo each)
- base b5d2064: doctor.test.ts 41 tests; test/ci + test/build 521 tests.
- O-1 e53b145: read.test.ts 26/26.
- O-2 923adbc: read-walk.test.ts 19/19.
- O-3 C1 d927ae1: doctor.test.ts 47/47 (base 41, +6).
- O-4 b8c0a16: test/ci + test/build 521/521 (base 521).
- alt C2 b9539cd: doctor.test.ts 41/41 (base count).
- alt 30 accd24f: test/ci + test/build 521/521.
prettier --check is clean on doctor.test.ts and read.test.ts. It warns on read-walk.test.ts, but the unedited base file warns the same, so it is pre-existing, not from this edit. eslint on doctor.test.ts exits 0.

## Gates (Node 26.12.1, Linux, non-root; each vitest run and `npm test` held the shared suite lock, released in an EXIT trap; waited about 18 min for another holder)
Both heads: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` and `node scripts/check-licences.mjs` each exit 0.
- CAP-114 head b8c0a16, the CAP-099 gate run: exit 0, 7715 total, 7715 passed, 0 failed, 0 pending, 0 todo, so N = 0; skip-integrity (`--skip-count 0`) exit 0, "No findings"; no skip-guard line. `npm test` alone: exit 0, 257 files, 7715 tests passed; coverage lines 98.78 %.
- Alt head accd24f, the same gate run: exit 0, 7709 total, N = 0, skip-integrity exit 0. `npm test` alone: exit 0, 257 files, 7709 passed.
- Totals: C1 branch 7715 = alt 7709 + 6. The alt branch changes no test count, so 7709 is the base's total (not measured as a separate base run; it follows from the diffs. UNKNOWN - verify only if a separate base run is wanted).

## Diff checks (criteria 4, 8 and 9)
- `git diff b5d2064 grugops/ticket-to-pr-CAP-114 --stat`: 5 files, 27 insertions and 27 deletions. .github/workflows/ci.yml is 1 line changed (23); workflow.test.ts 1 line (141); read.test.ts 2 lines; read-walk.test.ts 1 line changed and 2 added (net 5 lines); doctor.test.ts is the C1 re-indent.
- No added line holds skip, todo, only, runIf, skipIf, retry, repeats, process.platform, os.platform or node:os. Empty diff on src, vitest.config.ts, package.json, package-lock.json and eslint.config.js, on both branches.
- Alt branch: 2 files, one line each (doctor.test.ts line 922, ci.yml line 23).
- No other assertion, title or timeout changed, so no stop was needed.

## Left for the PR's CI run (criteria 6, 7 and 10)
Cannot run macOS here. The macOS 24.x and 26.x legs, the 5-leg equal total (base plus 6 with C1), and the macOS job durations against 2160 s come from the owner's push and BA/PM. Class A (all legs) and B2 (macOS) failures are still expected there until CAP-113 and CAP-115 land.

Swap: if the owner picks C2 or 30, or leaves an item unsigned, cherry-pick the signed commits onto a fresh branch from b5d2064 (alt commits b9539cd and accd24f replace d927ae1 and b8c0a16) and re-run criteria 3 to 5 and 9.

Not checked: macOS behaviour (the B1 and C fixes are proven only by Linux evidence and by the name-folding check above); a separate base-total run; the other intermittent 5 s timeouts (CAP-112).
