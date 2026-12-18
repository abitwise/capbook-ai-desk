---
id: 20261218T214240Z-software-engineer-decision-c139be65
kind: decision
by: software-engineer
at: 2026-12-18T21:42:40.839Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - ea8050cf
  - 60144f04
  - d264533f
  - f0513da8
supersedes: 
seal: sha256:d565298add23a37ac831222943f3ebb03e4734fa3f0cdcd17fd5fedda6581a33
---

Review: pass

Commit: ea8050cfe49a93a433ba8bb764d89f9d2b03a0ed (base 0bf5db89, branch `grugops/ticket-to-pr-CAP-152`). 0 blocking findings, 2 low, 2 info. Ready for QE. I did not write this change.

## E-lines
- **The signed diff is the committed diff.** The diff text in note 60144f04 equals `git diff 0bf5db89..ea8050cf` line by line (921 lines each, trailing whitespace ignored). The owner signed it in d264533f item 9.
- **Scope:** only the 4 test files change. Every hunk belongs to one of B-E1 to B-E4.
- **No assertion dropped or loosened.** `expect(` counts at base and head are 49/49, 15/15, 10/10 and 43/43 (instruments, prices, positions-diff, positions-import); `it(` counts are 4, 2, 1, 2. I read every changed expect: same comparison, same bound, and the operand is the same quantity from the child's JSON. Literal pins, `timeout()` arguments and the 1536 MiB children are unchanged. The one form change, `unknownsMatch` (old line 402), is declared and signed.
- **Builder logic is a 1:1 move**, compared branch by branch (criteria 15, 16, 18, 23; prices cases 1 and 2), including the `mostEntriesWithin` copy against `test/helpers/policy.ts`.
- **B-E3 memo is sound.** The key `accounts[0] | parent | n` separates the only two account lists used (lower and upper case). The loop ends with count(n) at most PARSE_WORK_MAX, where the default-budget count and the full count are equal.

## Findings
1. **Low (not blocking), `test/cli/instruments-heap.test.ts:48` and `:72`, used at `:372` and `:439`.** `id()` now exists twice, in the parent and in the builder. The parent copy feeds only two negative checks, `not.toContain(id("B", 0))` and `not.toContain(id("M", 0))`. At base one function fed both the fixture and the check. If the copies ever differ, these checks pass without testing anything. They agree today, and the exact `toEqual` on the refusal still covers its data and errors. Fix: the child returns its first id and the parent uses that. `reuse`
2. **Low (not blocking), `test/cli/prices-heap.test.ts:76` and `:218`, `:85` and `:246`.** `N` is written twice. The parent copy now only fills the logged `fixture:` text, so that evidence line could state a wrong row count. The fixture size itself stays guarded by the byte pins and the sha check. Fix: the child returns `N`. `reuse`
3. **Info, both S2 files.** The expected values, including prices' `shaAfter`, now come from `dist` instead of `src`. globalSetup builds `dist` from the same `src` on each run, and plan 92542267 section 3 rule 5 accepts this. These files also stop covering `src/core/prices/file.ts` and `src/core/book/unknowns.ts` in the worker, so read the lines threshold at T1 (criterion 7).
4. **Info, note 60144f04.** Its new-side line ranges for the builders are off. Actual: instruments-heap `BUILDER` 60-203, `build()` 206-236; prices-heap `BUILDER` 43-96, `build()` 119-146. The diff in the note is right, so the signature is not affected.

Fixing 1 or 2 changes text the owner signed, so it would need a new signature. I suggest folding both into CAP-156 (instruments-heap) and CAP-155 (prices-heap), which rework these builders. No change is asked for here.

## Checked
- I ran on the head: eslint and prettier on the 4 files, and the full typecheck. All clean. Worktree clean before and after.
- I read from the engineer's saved logs and JSON (not re-run): all tests pass, 0 skipped or todo, at base and head; walls sum to 87.12 s saved; fixture lines identical apart from the builder time; 11 and 2 command children for instruments and prices on both sides; worst builder 10.25 s against its 100 s timer.
- gf-arch75 grep: 76 lines, as the note says. `.grugops/test-skips.md` untouched. No secrets, no migration, no dependency.

Order: this review ran before the gate, as f0513da8 routes it. Workflow 05 step 6 puts it after; if the commit changes, the review runs again.

Not checked: I ran no heavy file, no fault probe and no build (no finding needed one). Criterion 5's product mutant is QE's; the T1 gate, coverage and hosted CI (criterion 7) are open.
