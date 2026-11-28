---
id: 20261127T232514Z-software-engineer-observation-da7528a7
kind: observation
by: software-engineer
at: 2026-11-27T23:25:14.655Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
  - src/core/model/canonical.ts
  - src/core/model/num.ts
  - src/core/model/hash.ts
  - src/core/model/yaml.ts
  - eslint.config.js
  - test/lint/determinism.test.ts
supersedes: 
seal: sha256:955d21801d0fef938e2a9aa54b216fb01a4bcdde3c65a8503aefe913a497e917
---

CAP-005 re-plan implementation (subtask cap-005-r3, Tech Lead note 20261127T230047Z-tech-lead-decision-73d5457d, tasks R0-R4). Not pushed, no PR.

Branch grugops/ticket-to-pr-CAP-005. Old head 0a5715c, new head 685848f. Base grugops/ticket-to-pr-CAP-001 at 73c3bc8 (not modified).

Commits on top of 73c3bc8, oldest first:
- ecd0814 feat(model): CAP-005 determinism primitives for canonical output and hashing (was 71df22f)
- b537637 test(determinism): CAP-005 correct the spawn count comment (was 88a5da1)
- 734a4c6 feat(model): CAP-005 align num.ts and model lint tier with ADR-0002 gf-arch7 (was aa5998f)
- 87caf5b test(model): CAP-005 QE edge cases for canonical JSON, hash, YAML, num and the helper (was 0a5715c)
- b843049 fix(model): CAP-005 canonicalJson refuses dropped properties and writes unambiguous error paths (R1)
- 6fd89de fix(model): CAP-005 formatters refuse non-numbers before scaling (R2)
- b952a22 fix(model): CAP-005 sha256 refuses strings with a lone surrogate (R3)
- 685848f fix(model): CAP-005 stringifyBook throws instead of returning undefined (R4)

R0 rebase: `git rebase --onto grugops/ticket-to-pr-CAP-001 73fc22e grugops/ticket-to-pr-CAP-005`.
- eslint.config.js auto-merged with no conflict, as the Architect predicted (gf-arch11, 20261127T231535Z-architect-design-decision-70701ec2). Result keeps: `syntax = coreSyntax` parameter of tier() and `modelSyntax`; `coreGlobals` (with globalThis/global) used unchanged by every tier; the `{ts,mts,cts}` glob on all four blocks including the model tier call (which carries `syntax: modelSyntax`); the `tools/grugops/` ignore. Checked by grep, and by the lint tests.
- test/lint/determinism.test.ts conflicted in commit aa5998f (both branches add `it` cases at the same spot). Kept both sets unedited: CAP-001's globalThis.fetch, global alias, .mts and .cts cases, and CAP-005's `**`/`**=` and bare Date() model-tier cases. Nothing dropped or edited.
- package.json and package-lock.json: `git diff grugops/ticket-to-pr-CAP-001 -- package.json package-lock.json` is empty.
- CAP-001 had not landed the `**`/`**=` selectors, so CAP-005's modelSyntax stays.

R1 (canonical.ts, canonical.test.ts): canonicalJson now reads Reflect.ownKeys. Plain object: a symbol key throws at the object path; a non-enumerable own string key throws at that key's path. Array: allowed own keys are indices and `length`; any other string key throws at its path, a symbol at the array path; the hole check is kept. Error paths use `.key` for identifiers and `["key"]` otherwise (`$["a.b"]`, `$["a[0]"]`, `$[""]`, `$.a["b c"]`); criterion-2 paths unchanged. Tests: the G/W/T cases, no-regression cases ([1,2], [], {}, frozen, Object.create(null), QE `__proto__` test stays green), and a fast-check never-drops property (JSON.parse(canonicalJson(v)) deep-equals v; re-encoding stable) over generated JSON values with numbers mapped to safe integers.
R2 (num.ts, num.test.ts, edges.test.ts): all three formatters call checkNumber first (`typeof x === "number"` and finite) and throw RangeError naming the typeof for a non-number; formatWeight keeps its scaled range check. num.test.ts covers null, [], "0.5", true, undefined, {}, 1n and Object.create(null) for all three. The only edit to QE's edges.test.ts is the comment that said formatWeight coerces; no assertion changed.
R3 (hash.ts, hash.test.ts): sha256(string) throws TypeError "not well-formed" when `!isWellFormed()`; Uint8Array unchanged. Tests: "\uD800", "\uDBFF", a lone low surrogate inside text throw; "😀" equals the Uint8Array [f0 9f 98 80]; existing vectors and QE's sha256Canonical lone-surrogate test are green.
R4 (yaml.ts, yaml.test.ts): stringifyBook throws TypeError when stringify returns a non-string. Deviation from the plan, recorded as the plan allowed: yaml 2.9.1 throws its own Error ("Tag not resolved for Function value") for a top-level function, so the test pins that message; only top-level undefined reaches the new TypeError.

Test integrity: `git diff grugops/ticket-to-pr-CAP-001 HEAD --numstat -- test` shows 0 deleted lines in every file. `git diff 0a5715c HEAD -- test` shows exactly 2 removed lines, the stale comment in edges.test.ts. No test from either pre-rebase head was deleted, skipped or weakened. No eslint-disable added in src (grep finds none).

Not checked: nothing in src/ calls these primitives yet (0 callers), so consumer behaviour is untested. Gap 3 (fake-clock residuals) goes to CAP-006 and the rest of gap 5 to CAP-007/CAP-015 as the Tech Lead decided. Node 24.11.0 floor and macOS stay UNKNOWN - verify until CAP-004's CI matrix runs.
