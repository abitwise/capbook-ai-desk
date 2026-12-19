---
id: 20261219T095907Z-software-engineer-observation-79dcc522
kind: observation
by: software-engineer
at: 2026-12-19T09:59:07.367Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - ecff5dc7ef069473aa86eab6cc0d1bf4da6e1058
  - 24516e38
  - 069391a7
  - 6efb4057
supersedes: 
seal: sha256:fbb9a27fd81ab54d71dd71f2c4c32cf7616c7954bc9dab282e5a00ac9ef924d5
---

Review: pass
Commit: ecff5dc7ef069473aa86eab6cc0d1bf4da6e1058

Agent code review of the QE commits on CAP-046, `6b2f7e4c..ecff5dc7`. I did not write them. No blocking finding.

- **Scope:** two commits, one added file, `test/cli/cap046-qe.test.ts` (256 lines, 9 tests). No product code, doc, config or existing test changed.
- **Titles and asserts:** I read all nine tests against the code; each asserts what its title says. The `resolveRef` mock calls the real function and replaces only the hash, through its own test option.
- **Mutations:** six, each failing exactly the test aimed at it: the `since` field name, candidates dropped, head read before base, added and removed rows swapped, account threshold fixed at 45, instrument id not escaped in `stale`.
- **Characters:** the file is pure ASCII with no tab or CR; `test/build/invisible-chars.test.ts` passes with the file tracked.
- **Machine-dependent values:** none. No absolute path, clock, time or memory figure. The file also passes under TZ=Pacific/Kiritimati with LC_ALL=tr_TR.UTF-8.

**Earlier passes carry over to ecff5dc7.** The product code is identical to 6b2f7e4c, so code review 24516e38 and Security 069391a7 (PASS_WITH_RISKS, its two LOW risks unchanged) still hold. QE 6efb4057 already names ecff5dc7.

**Runs** (scratch clone at ecff5dc7, core 0, clone deleted): the QE file and `invisible-chars`, 2 files, 17 tests passed; typecheck, and ESLint and Prettier on the file, clean. The worktree was only read and is clean.

**Nit, no change asked:** the rows test compares "in its order" on a book with one row per list, so it proves the order of the lists, not the order of rows within one list.

Not checked: heavy files, T1, T2, full suite, coverage, macOS, a merge with `grugops/planning`.
