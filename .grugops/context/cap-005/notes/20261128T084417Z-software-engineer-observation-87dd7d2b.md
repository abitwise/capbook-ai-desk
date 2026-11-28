---
id: 20261128T084417Z-software-engineer-observation-87dd7d2b
kind: observation
by: software-engineer
at: 2026-11-28T08:44:17.405Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - CAP-001
  - ADR-0002
  - NFR-01
  - src/core/model/canonical.ts
  - test/core/model/canonical.test.ts
  - src/core/model/num.ts
  - test/core/model/num.test.ts
  - eslint.config.js
supersedes: 
seal: sha256:21e710575b226b364a3a1415136bd96e9fb51c21eb7ddc12c172eb20ad4e6e63
---

CAP-005 escalation implementation (subtask cap-005-r4, senior). Plan: Tech Lead note 20261127T233540Z-tech-lead-decision-44d484e2 (R0', R5, R6), confirmed in 20261128T081453Z-tech-lead-decision-fa09584a. Not pushed, no PR, no merge. Recorded as an observation because this host refuses artifact-ref without a gate stamp.

Branch grugops/ticket-to-pr-CAP-005. Old head 0224a22, new head 9bef2b1. Base grugops/ticket-to-pr-CAP-001 at 8b99e6a (not modified).

R0' rebase: `git rebase --onto 8b99e6a 73c3bc8 grugops/ticket-to-pr-CAP-005`. No conflicts. `git range-diff 73c3bc8..0224a22 8b99e6a..HEAD` shows every patch identical (=). All 9 commits kept, QE's included.
Commit map, old -> new, oldest first:
- ecd0814 -> 888865c feat(model): CAP-005 determinism primitives for canonical output and hashing
- b537637 -> 7ac0d5e test(determinism): CAP-005 correct the spawn count comment
- 734a4c6 -> 5586556 feat(model): CAP-005 align num.ts and model lint tier with ADR-0002 gf-arch7
- 87caf5b -> bb074fc test(model): CAP-005 QE edge cases for canonical JSON, hash, YAML, num and the helper
- b843049 -> 1632479 fix(model): CAP-005 canonicalJson refuses dropped properties ... (R1)
- 6fd89de -> 8377cdb fix(model): CAP-005 formatters refuse non-numbers before scaling (R2)
- b952a22 -> b9b6f53 fix(model): CAP-005 sha256 refuses strings with a lone surrogate (R3)
- 685848f -> a9ec165 fix(model): CAP-005 stringifyBook throws instead of returning undefined (R4)
- 0224a22 -> 1a1016e test(model): CAP-005 QE re-review cases for R1-R4 and the rebase lint must-keeps (QE)
New commits on top:
- 5ec645c fix(model): CAP-005 canonicalJson refuses integer-like array keys that are not indices (R5)
- 9bef2b1 fix(model): CAP-005 formatters name a refused non-number with the right word (R6)

R0' checks:
- `git diff 8b99e6a HEAD -- package.json package-lock.json src/index.ts`: empty.
- `git diff 8b99e6a HEAD --numstat -- test`: 0 deleted lines in every file (CAP-001's files are untouched).
- `git diff 8b99e6a HEAD -- eslint.config.js tsconfig.build.json`: only CAP-005's modelSyntax array, the `syntax = coreSyntax` tier() parameter and `syntax: modelSyntax` on the model tier. tsconfig.build.json is unchanged from CAP-001.
- Must-keeps grep in eslint.config.js at 9bef2b1: `coreGlobals` line 13, used unchanged in tier() line 144; `modelSyntax = [...coreSyntax, ...]` line 124; `syntax = coreSyntax` line 140; `tools/grugops/` ignore line 154; `{ts,mts,cts}` globs lines 157, 183, 187, 191; model tier `syntax: modelSyntax` line 194; CAP-001's `src/core/**/*.{js,mjs,cjs}` Program-selector block lines 171-180, exactly as CAP-001 landed it and not folded into tier().
- CAP-001 did not land `**`/`**=` selectors, so CAP-005's modelSyntax stays.
- `npx vitest run test/lint`: 7 files, 196 passed: core-typescript-only-qe 19, core-typescript-only 5, determinism-breadth 92, determinism 12, global-and-extensions-qe 51, model-syntax-qe 15, scope 2.

R5 (src/core/model/canonical.ts, test/core/model/canonical.test.ts): checkOwnKeys allows an array key only when it is "length" or `ARRAY_INDEX.test(key) && Number(key) < value.length`. Any other string key throws CanonicalJsonError "array has a non-index property" at keyPath. Deviation (small): checkOwnKeys now derives `isArray` from `Array.isArray(value)` instead of taking a boolean parameter, so TypeScript narrows `value.length` with no cast. The two callers drop the argument. The object branch, symbol check and hole check are unchanged. Tests written first and seen red (4 failed): QE repros `a["4294967295"]="secret"` -> `$["4294967295"]` and sha256Canonical throws; `a["10000000000"]` -> `$["10000000000"]`; nested `$.x["4294967296"]`; largest real index `a[4294967294]=1` -> length 4294967295, hole at `$[0]`, under 1000 ms (ms in practice); fast-check property (default seed) over keys 2^32-1..MAX_SAFE_INTEGER on generated integer arrays, path `$["<k>"]` and length unchanged; non-enumerable real index still serialises. No existing canonical, edges or replan-qe test was edited.

R6 (src/core/model/num.ts, test/core/model/num.test.ts): new nameOf() names null, undefined, "an array", "an object", else "a <typeof>"; a non-finite number keeps String(x). RangeError and check order unchanged; String() is called only on numbers, null and undefined. Test-text change, not a weakening: the one pinned `toThrow("a object")` for formatWeight(null) became `toThrow("cannot format null")`, as the plan says. This is the only removed test line on the branch (`git diff 0224a22 HEAD --numstat -- test`: num.test.ts 19 added, 1 removed). New cases cover undefined, {}, [], "0.5", true, 1n, a symbol and a function on all three formatters. The existing `toThrow("a string")` stays unedited.

Not checked: Node 24.11.0 floor and macOS (UNKNOWN - verify until CAP-004's CI matrix runs). There are still 0 callers in src/. QE should re-review at 9bef2b1. Afterwards CAP-016 and CAP-006 rebase onto it.
