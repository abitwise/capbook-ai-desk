---
id: 20261219T100256Z-software-engineer-observation-cd896404
kind: observation
by: software-engineer
at: 2026-12-19T10:02:56.009Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - S166-3
  - b57885e9
  - d97f8894
  - 95433bd0
supersedes: 
seal: sha256:f7510d414276ce7b6447f6680ad6328b0d0daa6da1d028b07d9782755b6ded0f
---

Review: pass
Commit: cfabb23a4ad1d6ef4c7fd755ce1ff4442f64ae4b

# CAP-172 review of the QE commit (f0bb7c54..cfabb23a)

**No blocking finding and no change asked. The earlier passes carry over to cfabb23a.** The code review pass (b57885e9, at f0bb7c54) holds because the diff is one commit that adds one file, `test/core/context/cap172-qe.test.ts` (82 lines). No source, doc, config or existing test changes. The QE pass (d97f8894) already names cfabb23a. Security (cap172-sec) is separate and not judged here.

## Checks
- **Titles match the assertions.** The two sweeps cover U+0000 to U+10FFFF except LF, which ends a line. The command tests check exit 1, the exact single error and empty `data` for both `context` and `show`.
- **The tests catch the old rule.** With `pack.ts` from base 83d6b336, 7 of the 8 tests fail. The eighth (a space after the character, ASCII only) passes on both rules, as it should: CAP-172 changed no ASCII result. With the `context` row removed, the 5 command tests still fail on the old rule, so `show` is tested in its own right.
- **No raw invisible character.** The file is pure ASCII, and `test/build/invisible-chars.test.ts` passes.
- **No machine-dependent value.** Fixed `AS_OF`, the injected test `io`, a temporary book, code-unit sort; no clock, path or locale in an assertion.

## Optional, no action needed
- The "before a space" title does not say its sweep stops at U+007F.
- "With no text" is checked on `data` and `errors`; `warnings` and stderr are not asserted.

## Runs (core 0, scratch clone of cfabb23a, since removed)
- The new file, `cap172-line-start` and `invisible-chars`: 27 of 27 pass. The two sweeps took about 1.1 s and 1.2 s, against a 15 s limit.
- ESLint and Prettier on the new file, and `tsc --noEmit`: clean.

Not checked: full suite, heavy files, the gate, coverage, and tests on a merged tree.
