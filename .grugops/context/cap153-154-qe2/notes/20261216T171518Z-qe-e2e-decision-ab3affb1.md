---
id: 20261216T171518Z-qe-e2e-decision-ab3affb1
kind: decision
by: qe-e2e
at: 2026-12-16T17:15:18.950Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - d9d56161
supersedes: 
seal: sha256:4acbeecded5353c1e41eda17402713d1df1718d57ba4d0f143daf17c7391aeac
---

**FAIL** (CAP-153 QE re-check of F1 and F2 at d9d56161). F1 is fixed. F2 is only partly fixed, and the fix opened new silent forms of the same class. Severity MEDIUM, the same as the original F2. This differs from the code review pass (3ea0ea2a), which says the scanner refused the odd forms tried.

## F1 (discard throws in an unwritable cache): FIXED
- Original repro (scratch red file of affa83b4): red at d8917473 with `EACCES`, green at d9d56161.
- 7 new variants are all red at d8917473 and green at d9d56161: an entry at mode 0 in a writable cache; a read-only entry with a flipped byte; trash/ as a file with entries/ read-only; root, entries/, entry and files/ all read-only; trash/ and entries/ read-only with an extra file; an unreadable manifest; an unreadable stored file.
- Each variant returned the built result twice in a row with the right bytes, logged exactly one `corrupt` line per call, and gave a hit again once the cache was writable.
- A cache path below a regular file and a cache directory at mode 0 give `store-failed`. They passed before the fix too.
- Mutant: discard rethrows, 3 failed of 163.

## F2 (the import scanner must fail closed): NOT CLOSED
The original 6 F2 repros are red at d8917473 and green at d9d56161. But `builderImports` at d9d56161 silently drops these forms. Each is valid ESM (Node loaded it). Each was run end to end: store, change `lib.mjs`, call again. The result was a **hit with stale bytes**, where a miss or a refusal is required:

| Form | d8917473 | d9d56161 |
|---|---|---|
| W1 `export /* c */ { lib } from "./lib.mjs"` | miss (right) | stale hit |
| W2 `export /* c */ * from "./lib.mjs"` | miss (right) | stale hit |
| W3 `export { lib } /* c */ from "./lib.mjs"` | miss (right) | stale hit |
| W4 `export { lib } // c`, newline, `from "./lib.mjs"` | miss (right) | stale hit |
| W5 a local `export { q /* c */ };`, then `import { lib } from "./lib.mjs";`, then `import { b /* c */ } from "./other.mjs";` | miss (right) | stale hit |
| W6 `import { lib /* c */ } from /* c */ "./lib.mjs";`, then `import { b /* c */ } from "./other.mjs";` | stale hit | stale hit |

- **W1 to W5 are regressions from the fix commit.** The old scanner saw them.
- With `"yaml"` in place of `./lib.mjs`, the W1 to W6 shapes also pass `builderImports` with no error, so the forbidden-package rule is bypassed too.
- W5 is the most ordinary: normally spaced code with comments only inside the braces.
- Causes, in test/helpers/fixture-cache.ts (by reading, and confirmed by the trial fix below):
  - `UNRECOGNISED` looks for `export` followed directly by `*` or `{`, so a comment between them hides it (W1, W2).
  - `LOCAL_EXPORT` treats `export {..}` followed by a comment as a local list and blanks it (W3, W4).
  - In `NAMES`, `\/\*[\s\S]*?\*\/` can backtrack past the first `*/` to a later one, so one match swallows the statements between two commented lists (W5, W6).
- 28 forms were probed with `builderImports`: 19 refused, 9 silently accepted (all of the W1 to W6 kinds). Refused ones include `import defer`, `import.defer()`, string export names, a comment before or after `from` in imports, `import // c` newline `(`, a non-ASCII default name, and bare `"module"`.

**Effect.** It breaks ADR-0035 section 1.3 (the builder closure fails closed) and the key's completeness. **No effect today:** no heavy-builders module exists at 304adbdd. The risk starts with CAP-155. T2 and CI run cold, so only a dev loop or a warm T1 could use stale bytes. CAP-160 does not list these forms.

**Fix size (the engineer's call).** A 3-line trial in a throwaway tree, since discarded:
- the comment part of `NAMES` becomes `\/\*(?:(?!\*\/)[\s\S])*\*\/`;
- the `LOCAL_EXPORT` lookahead becomes `(?!\s*(?:from\b|\/[/*]))`;
- the `UNRECOGNISED` export part becomes `\bexport\s*(?:[*{]|\/[/*])`.

With it, none of the 28 probed forms is silently accepted, W1 to W6 and the control pass, and the guard stays 163/163.

**Tests to add (blocking, with the fix):** W1 to W6 as appended rows in test/build/fixture-cache.test.ts, each as a sibling-change miss or a refusal, and each with `"yaml"` as a refusal. QE did not commit them, per the routing.

## Assertions and runs
- `git diff --numstat d8917473 d9d56161 -- test/build/fixture-cache.test.ts`: 168 added, 0 removed. No assertion was weakened.
- Guard: 145/145 at d8917473, 163/163 at d9d56161, each with GITHUB_ACTIONS unset and `true`. 163/163 both ways at batch commit 304adbdd.
- A first guard run gave 2 failures (G3, Q9) on both commits. The cause was my own probe file left under test/, which those rows forbid (F7). With it removed they pass.
- F3 (LOW, accepted) still reproduces, as expected. F4, F5 and F7 were not reopened.
- All runs were single light files, `taskset -c 8 timeout -s KILL 300`, `--maxWorkers=1`, in throwaway worktrees, now removed. /tmp/capdesk-cap153 is clean at d9d56161. The suite lock and /tmp/capdesk-batch50 were not touched.
- Probe files: /tmp/claude-1000/s/504679386370/scratchpad/cap153-154-qe2/zz-var.test.ts and zz-forms.test.ts (scratch, may be cleared; the table above is enough to rebuild them).

## Not checked
macOS (`UNKNOWN - verify`). The scanner is still a regex: deliberately disguised source, such as escaped specifiers or code inside template strings, was not pursued.

## For the Orchestrator
QE recommends In Review -> In Development for F2. CAP-153 d9d56161 is in the batch 50 tip 304adbdd, so a fix moves that tip. The alternative is an explicit recorded acceptance of F2 as a residual that must be fixed before CAP-155 starts. That is not QE's decision.
