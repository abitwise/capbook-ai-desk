---
id: 20261128T090739Z-software-engineer-observation-8224b1f7
kind: observation
by: software-engineer
at: 2026-11-28T09:07:39.047Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - ADR-0007
  - ADR-0026
  - NFR-01
  - NFR-04
  - src/cli/main.ts
  - test/cli/main.test.ts
  - test/cli/contract.test.ts
  - docs/commands.md
supersedes: 
seal: sha256:e7d86658f99d41bbe0c506a9ecb60b264e85d70c688e889582429c9c8520a309
---

CAP-006 fix round (subtask cap-006-r2, Software Engineer senior), per the confirmed re-plan 20261128T001624Z-tech-lead-decision-007f0bcf (confirmed 20261128T081507Z-tech-lead-decision-5d95867f). R0, R1, R2, R3 done in order. Branch grugops/ticket-to-pr-CAP-006, new head 3bbff40. Not pushed, no PR, no other branch touched.

## R0: rebase
`git rebase --onto 16a2b42 0224a22 grugops/ticket-to-pr-CAP-006`: 0 conflicts. Overlap check before it: the 19 CAP-006 files and the 11 files changed in 0224a22..16a2b42 share 0 paths. `git range-diff 0224a22..a412cf8 16a2b42..e5673be` shows all 5 patches identical (`=`). Every commit is kept, QE's included.

Old to new commit map:
- 5da2365 -> 387b42d feat(core): code registry, result object, calendar date check and docs/commands.md
- 670d452 -> b4dc411 feat(cli): command registry, usage checks, required flags and JSON envelope
- 260fed0 -> ad21649 test(cli): child-process contract tests against the built dist
- a3308a4 -> 67e412a test(determinism): fake clock covers the constructor, Intl and Temporal routes
- a412cf8 -> e5673be test(cli): QE break tests for the CLI contract (QE)

New commits on top:
- b9dff26 fix(cli): echo an inline --as-of value on refusal (R1, QE G1)
- 475f968 fix(cli): snapshot, validate and rebuild every handler result (R2, QE N3 + Security S1)
- d02ad28 fix(cli): a repeated --profile resolves to its most restrictive value (R3, Security S2)
- 3bbff40 test(cli): guard case for a warning entry that is not a plain object (R2 coverage)

## R1 (G1)
src/cli/main.ts stage 2: the loose parse now has `tokens: true`; as_of echoes the value of the LAST `as-of` option token when `inlineValue` is true or the value does not start with "-", else the local date of io.now. Stage 4 unchanged. docs/commands.md `## Output` as_of bullet records the rule. Tests: contract.test.ts (QE repro under both fake clocks, byte-identical stdouts, plus assertDeterministic 12 runs, expectStatus 2); main.test.ts, all 7 planned cases, each at two io.now values with different local dates. Red before: 7 of the new tests fail on the pre-fix main.ts (the `--as-of=` "" case and the no-regression cases already held).

## R2 (S1 guard)
checkResult() in src/cli/main.ts runs after `await spec.run(...)` inside the existing try: reads each of the six fields once into locals, refuses extra own keys (Reflect.ownKeys, symbols included), checks ok boolean, command === spec.name, as_of === the resolved asOf, data plain (local isPlainObject; canonical.ts untouched), errors/warnings arrays with each entry plain, no extra keys, `typeof code === "string"` and `Object.hasOwn(CODES, code)` with the right kind, message string, file/field/hint strings and line a safe integer when present (own key), then ok === (errors.length === 0). It rebuilds the result from the locals. A failure throws InvalidResult("handler returned an invalid result: <rule and path>") and goes through internal(): exit 1, INTERNAL_ERROR, data {}. run() checks `typeof text === "string"` after spec.text(). Messages name the rule and path, never the value. docs/commands.md `## Output` gains one bullet. Tests: all 16 planned bad results plus one (a warning entry that is not a plain object), each in JSON mode (exit 1, exactly [INTERNAL_ERROR], one document, the bad value absent from stdout) and text mode (stdout empty, `capdesk: INTERNAL_ERROR: handler returned an invalid result:` on stderr); the ok getter read exactly once; text() returning undefined and 42. Red before: all 35 R2 guard tests fail on pre-R2 main.ts. No regression: succeed() with a warning, fail() with every optional field, and ok:false with warnings give the exact bytes asserted in the test, and that test passes on pre-R2 main.ts too. QE property 1 (contract-qe.test.ts) green and unedited.

## R3 (S2)
Stage 4 walks the strict parse tokens for `profile`: one PROFILE_INVALID per distinct invalid value in first-seen order; otherwise the most restrictive valid value by position in PROFILES (now `readonly Profile[]`, commented least to most restrictive). No --profile gives interactive. docs/commands.md `--profile` row records it. Tests: all 8 planned cases. Red before: the 4 S2 behaviour cases fail on pre-R3 main.ts.

## Deviations
1. Added one test (3bbff40) beyond the plan: the gate's first coverage run showed the entry plain-object rule untested. Own test only; no product change.
2. The re-plan's R0 G/W/T says `git diff 16a2b42 -- src/core/model ...` is empty. It is not, and cannot be: src/core/model/date.ts is a CAP-006 file (T3). The diff over src/core, eslint.config.js, tsconfig*.json, test/lint, package.json and package-lock.json names exactly CAP-006's own src/core/codes.ts, src/core/result.ts and src/core/model/date.ts; no CAP-001 or CAP-005 file is changed. `git diff --stat 16a2b42` lists exactly the 19 CAP-006 files.
3. contract.test.ts spawn-count comment updated (45 -> about 60); a comment, not an assertion.

Before/after repros, QE G1 (`probe --as-of=-1 --json` under the fake clock):
- before (e5673be): `"as_of":"2026-01-15"` and `"as_of":"2028-01-15"` for the same argv.
- after (3bbff40): `"as_of":"-1"` in both runs, byte-identical, exit 2, AS_OF_INVALID.
Security S2 (`probe --profile readonly --profile interactive`, profile seen by the handler): before interactive, after readonly, exit 0 both.

Not checked: Node 24.11.0 floor, macOS and the Temporal global on 24.11 (UNKNOWN - verify, CAP-004 matrix). The text-mode text() check runs only on ok results, as before (a failing result never calls text()).
