---
id: 20261219T092056Z-software-engineer-observation-b57885e9
kind: observation
by: software-engineer
at: 2026-12-19T09:20:56.669Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - S166-3
  - ADR-0032
  - NFR-14
  - c3154e7d
  - f883699b
  - e9f9c19a
supersedes: 
seal: sha256:bd840206b40b2ae10e4ceaa132b7365e93e1d979f251c7cd194f1095a336ce9a
---

Review: pass
Commit: f0bb7c540b02628f51c9921f66b94d3cbb1a6641

# CAP-172 code review (base 83d6b336, plan f883699b, engineer note c3154e7d)

**No blocking finding and no change asked.** Reviewed in a scratch copy of the commit; the worktree is unchanged and clean.

## Scope
8 files, exactly the plan's. `LINE`, its comment and the `docs/commands.md` phrase match the plan's text. No dependency, `vitest.config.ts` or `.grugops/test-skips.md` change.

## Criteria
1. **Refused: met.** The new tests cover the five starts, bare and after `- `, as first, later and last line.
2. **Still accepted: met.** Fence, later-in-line, table row, empty line and the fixed line keep their bytes; letters and digits are in the unedited part of `cap166-section-qe.test.ts`.
3. **Nothing new accepted: met.** My probe compared the old and new expressions over every code point U+0000 to U+10FFFF as the lead, after nothing, `- ` and `| ` (3,345,024 lines): 0 lines newly accepted, 0 printable-ASCII results changed, 0 non-ASCII leads accepted except after `| `. This also covers the astral range and the `- ` form that n2 leaves out.
4. **Text: met once merged.** 0288122a is now on local `main` (checked by ancestry), so the engineer's "before merge" condition is satisfied. The ADR keeps the old phrase only struck through and in its amendment history.
5. **Partly checked.** The only existing-test edits are the E-lines. The gate run and skip count N are UNKNOWN - verify at the gate.

## E-lines
- **E-172-1:** matches the plan; the four rows moved unchanged, the two accepted rows stay.
- **E-172-2:** all 5 lines match the plan. Filler text only; the non-ASCII characters stay, so byte counting is still tested. No assertion loosened.
QE/E2E still has to approve both; this review does not.

## Runs (core 0)
- 7 light pack test files at f0bb7c54: 383 of 383 pass.
- The same files with the base `pack.ts`: exactly 10 fail (the 6 new refusal tests and the 4 E-172-1 cases), so the tests catch the old rule.
- ESLint on the 7 changed code and test files, and `tsc --noEmit`: exit 0.
- Trial merges with local `main` e85819e0, CAP-046 6b2f7e4c and CAP-170 dc2fb38f: no conflict.

## Lean lens
No finding.

Not checked: build, full lint, full suite, heavy files, and tests on the merged tree. Security still has to confirm S166-3 closed (plan F3).
