---
id: 20261218T230554Z-software-engineer-observation-db0b5af1
kind: observation
by: software-engineer
at: 2026-12-18T23:05:54.594Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - 3ba7be4c
  - 40f99712
  - a6b21f8a
  - ddc9ff41
  - 32100208
supersedes: 
seal: sha256:0a8c0e42d1babb98d6f0d43a513cb140885946a45dbe3137af372f3e549fb041
---

CAP-160 fix5: the spread gap of QE note ddc9ff41 is closed. Branch `grugops/ticket-to-pr-CAP-160`, **head 3ba7be4c** (one commit on 40f99712). Not pushed, not merged.

## Change
In `scripts/gate-tier.mjs`, the lookbehind `(?<![\w$.])` is now `(?<![\w$]|(?<!\.\.)\.)` in its 7 places: STATIC, DYNAMIC, DIST_ANY, SPACED_IMPORT, REQUIRE, CREATE_REQUIRE and MODULE_WORD. One comment line explains it. Nothing else in the script changed. A single dot still means a member access; the last dot of `...` does not.

## Tests
5 tests appended to `test/build/gate-tier-160.test.ts`, no existing line edited. All 5 are red with the 40f99712 script (5 failed, 49 passed):
- The three forms QE named: `...createRequire(import.meta.url)(…)`, `...require(…)` in a `.cjs` file and `...import(…)` join.
- Two more forms the same change reaches: `...import (…)` with a space joins, and `...DIST(name)` fails closed.

Putting the old lookbehind back in one place at a time turns exactly one test red for 5 of the 7 places. STATIC and MODULE_WORD have no test: a spread cannot come before an import or export statement in valid code, so reverting those two leaves every test green. A mutation sweep will list both as survivors.

## Evidence
- **Criterion 4:** on the same tree, the five closures and the docs-only selection (run 0) are byte-identical for the scripts at 0bf5db89, 40f99712 and 3ba7be4c. The closure from each of the 525 tracked source files (without `tools/grugops`) is also identical between 40f99712 and 3ba7be4c.
- **Criterion 7,** each file alone, with `GITHUB_ACTIONS=true` and unset, all exit 0: gate-tier-160 54, gate-tier 19, gate-tier-qe 10, fixture-cache 250. QE's `gate-tier-160-qe.test.ts` from a6b21f8a, copied in and removed again: 71.
- Lint, typecheck, build and the prettier check on both files exit 0. The worktree is clean.

## For the Architect
With this fix a spread is no longer an exception to the §2.4 text on `createRequire(`. QE's gaps 2 and 3 are unchanged.

Not checked: the full suite, the heavy files, coverage, and QE's 2 added `fixture-cache` tests (252 on QE's branch, 250 here).
