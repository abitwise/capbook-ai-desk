---
id: 20261128T215332Z-tech-lead-decision-fdaf97bb
kind: decision
by: tech-lead
at: 2026-11-28T21:53:32.027Z
verified_by: 
confidence: high
refs:
  - CAP-056
  - ADR-0002
  - ADR-0001
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - NFR-01
  - NFR-08
  - CAP-007
  - CAP-055
  - 20261128T085127Z-architect-design-decision-fe272bdf
  - 20261128T213541Z-ba-pm-decision-699ec3f5
  - eslint.config.js
supersedes: 
seal: sha256:c3f80e3eda310637f6a54e36e9478de7c811e45b954d3f8eb71bb9dafbf66e9e
---

Tech Lead plan, CAP-056 (Workflow 04 step 2), subtask cap-056-tl1, 2026-11-28.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 5 (F1 1, F2 0, F3 1, F4 1, F5 1, F6 1). Size S confirmed, no SPLIT_REQUIRED. Not F2 = 2: the design is ruled (ADR-0002 rule 2, gf-arch15 ruling 6, 20261128T085127Z-architect-design-decision-fe272bdf).
Branch: `grugops/ticket-to-pr-CAP-056`, cut from main 7b2a5d2.

Sources read: the ticket; the gf-arch15 ruling 6 note; the BA/PM note 20261128T213541Z-ba-pm-decision-699ec3f5 (gf-plan11); the CAP-007 plan 20261128T213939Z-tech-lead-decision-0ac65d46 and the CAP-055 plan 20261128T214158Z-tech-lead-decision-77e3c44e. On main 7b2a5d2: eslint.config.js, package.json, tsconfig.json, vitest.config.ts, every file under src/, test/lint/*, test/fixtures/lint/*, test/build/config.test.ts. Context cap-056 was empty before this note.

## Measured on main 7b2a5d2 (scratch copy of main, node_modules with an identical package-lock, nothing written to the repo)
- Tree walk: 14 tracked files under src/, 0 failures from a prototype of the rules below. The src/core bare specifiers on main are only `node:crypto` and `yaml`, and no src/core file imports src/cli or src/index.ts.
- The same prototype at the in-flight branch heads: CAP-007 at 6c1b706 has 18 files and 0 failures (adds src/core/book/{config,ledger,lock,paths}.ts; bare specifiers node:fs, node:path, yaml, zod). CAP-055 at 75c7670 has 15 files and 0 failures (adds src/core/model/escape.ts; bare specifier node:util/types).
- A full prototype test file (the T1 shape below) in a scratch copy of main: vitest 8 passed, `eslint` exit 0 on the file, `tsc --noEmit -p tsconfig.json` exit 0.
- `ts.preProcessFile(text, true, true).importedFiles` lists: static import, side-effect import, `export * from`, `export {..} from`, `import type`, `export type {..} from`, `import()` with a literal, `require()`, `import x = require()`. A non-literal `import(x)` is not listed (residual below).
- With the T2 block added to main's eslint.config.js (ESLint 10.16.0, lintText, disableTypeChecked):
  - `/* eslint-disable no-restricted-syntax */` in src/core/model/dis.js: warning (ruleId null, severity 1, "has no effect because you have 'noInlineConfig' setting") plus the no-restricted-syntax error "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2)."
  - `// eslint-disable-next-line no-restricted-globals` before `fetch` in src/core/model/x.ts: the warning plus the no-restricted-globals error on line 2.
  - `/* eslint-disable */` before `Date.now()` in src/core/book/x.ts: the warning plus the no-restricted-properties `Date.now` error on line 2.
  - src/cli/x.ts: `// eslint-disable-next-line no-debugger` before `debugger;` gives 0 messages; without the directive it gives a no-debugger error. `no-debugger` is on through `js.configs.recommended`. This settles criterion 6's `UNKNOWN - verify`: use `no-debugger`.
  - `npx eslint .` exit 0 and `npx vitest run test/lint` 7 files, 196 tests passed, all unedited.
- Lint-fixture test note settled: a grep of test/lint/* and test/fixtures/lint/* on main finds no inline ESLint directive (no eslint-disable, eslint-enable, /* eslint */, /* global */ or /* exported */). No src file on main carries one. Criterion 7 needs no edit.

## Scope (every place the change reaches)
- New: test/build/src-layout.test.ts (checker and its cases). New: test/lint/no-inline-config.test.ts. Edited: eslint.config.js (one block).
- No production code under src/ changes. No caller, export, fixture file, package.json, tsconfig or vitest.config.ts change. Coverage includes only src/** and scripts/**, so the new test code does not move the threshold.
- test/build/ is the home because it already holds the build-internal checks that import `typescript` (test/build/config.test.ts). test/lint/ gets only the new criterion 6 file (ticket test note, cheap rebases).

## Dev tasks
T1. test/build/src-layout.test.ts (new). Criteria 1 to 5.
- Checker inside the test file: `checkSrc(files: readonly string[], read: (file: string) => string): string[]`. It returns one message per failure, each naming the file and the rule: `<file>: layout rule`, `<file>: file-type rule`, `<file>: import-boundary rule: <specifier>`. No export needed. Fixture cases feed it a synthetic list and an in-memory reader; the real run feeds it the tracked list and a disk reader.
- Layout: pass only `src/index.ts` exactly, or a path starting `src/cli/` or `src/core/` (case-sensitive string compare).
- File type: pass only names matching `/\.(?:ts|mts|cts)$/` (case-sensitive, so `.d.ts` passes and `x.TS` fails). All of src, not only src/core.
- Import boundary, for every listed file starting `src/core/`: for each `fileName` in `ts.preProcessFile(read(file), true, true).importedFiles` (`import ts from "typescript"`, as test/build/config.test.ts does):
  - a specifier starting with `.` is relative: `path.posix.normalize(path.posix.join(path.posix.dirname(file), spec))` must equal `src/core` or start with `src/core/`;
  - any other specifier must match `/^(?:node:.+|(?:yaml|zod)(?:\/.*)?)$/`. So `fs`, `util/types`, `/abs`, `file:...`, `#x` and `yamlx` all fail.
  - Which node: built-ins a tier may use stays with lint (ADR-0002 rule 2).
- Tracked list: `execFileSync("git", ["ls-files", "-z", "--", "src"], { cwd, env, encoding: "utf8" })`, split on NUL, drop the empty tail. Use `-z`, because git otherwise quotes unusual names. `env` is process.env with every `GIT_*` key removed, so a hook-set GIT_DIR or GIT_INDEX_FILE can neither redirect the read nor let the temp-repo case touch the real repository's index.
- Cases (Given/When/Then):
  - C1 (criterion 1): Given the lists [`src/core/model/x`], [`src/core/model/x.JS`], [`src/core/model/x.jsx`], [`src/core/model/x.es6`] and [`src/cli/x.js`], each read as "", When checked, Then each gives a message containing the file and `file-type`, and no `layout` message.
  - C2 (criterion 2): Given [`src/Core/x.ts`], [`src/util/x.ts`] and [`src/x.ts`], When checked, Then each gives exactly one message, containing the file and `layout`.
  - C3 (criterion 3): Given `src/core/model/x.ts` holding, one per case, `import a from "../../cli/main.js";`, `import "../../index.js";`, `import { readFile } from "fs";`, `import t from "util/types";`, `export * from "../../cli/x.js";`, and also `import type { Profile } from "../../cli/commands.js";`, When checked, Then each gives exactly one message, containing `src/core/model/x.ts` and `import-boundary`. The `import type` case is kept because it is the likely real slip (see the CAP-007 conflict).
  - C4 (criterion 4): Given `src/core/book/x.ts` importing `node:fs/promises`, `yaml`, `zod`, `zod/v4` and `../model/order.js`, plus listed `src/core/model/x.d.ts`, `src/core/model/x.mts` and `src/core/model/x.cts` (read as `export {};`), When checked, Then the result is `[]`. Also Given `src/cli/x.ts` importing `../core/result.js` and `fs`, Then `[]` (the boundary applies only to src/core).
  - C5a (criterion 5, real run): Given the repository root, When the tracked list is read and checked with `readFileSync(join(root, f), "utf8")`, Then the list contains `src/index.ts` (so an empty list from a wrong cwd fails instead of passing) and the result is `[]`.
  - C5b (criterion 5, untracked litter): Given a mkdtemp dir with `git init -q`, `src/core/a.ts` added with `git add`, and an untracked `src/core/.DS_Store`, When the tracked list is read there, Then it equals [`src/core/a.ts`]. No commit, so no git identity is needed. Remove the dir in `finally`.
- A thrown git or read error fails the test; never catch it into a pass.

T2. eslint.config.js. Criterion 6 (with T3).
- Add one config object `{ files: ["src/core/**"], linterOptions: { noInlineConfig: true } }`, placed right after the "src/core is TypeScript only" block and before the first `tier(...)` call. Comment: ADR-0002 rule 2 (gf-arch15): no inline lint config in src/core; rule 2 exceptions live in this file (for example the CAP-020 decimal.ts exception). Change nothing else. src/cli keeps inline config.

T3. test/lint/no-inline-config.test.ts (new). Criteria 6 and 7.
- Harness as in test/lint/core-typescript-only.test.ts: `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })`, `lintText` with a virtual `filePath` under root; assert no fatal message.
- Cases (Given/When/Then):
  - Given `/* eslint-disable no-restricted-syntax */` at the top of `src/core/model/dis.js`, When linted, Then there is a no-restricted-syntax error whose message contains "TypeScript only", and a severity-1 message with ruleId null containing "has no effect".
  - Given `// eslint-disable-next-line no-restricted-globals` then `export const f = fetch;` in `src/core/model/x.ts`, Then a no-restricted-globals error on line 2 and the "has no effect" warning.
  - Given `/* eslint-disable */` then `export const n = Date.now();` in `src/core/book/x.ts`, Then a no-restricted-properties error naming `Date.now` on line 2 and the "has no effect" warning.
  - Given `// eslint-disable-next-line no-debugger` before `debugger;` inside a function in `src/cli/x.ts`, Then 0 messages. Control: the same text without the directive gives one no-debugger error (proves the directive did the work).
  - Assert ruleId, line and severity, and match message text only by the short substrings above.
- Criterion 7: run `npx vitest run test/lint` after T2; every existing file passes unedited (measured: 196 tests).

Order: T2 and T3 test-first (T3 red without T2), then T1. Gate: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`; `git diff main -- package.json package-lock.json` is empty (criterion 5).

## Scores (complexity rubric)
- F1 files touched = 1. 3 files: test/build/src-layout.test.ts (new), test/lint/no-inline-config.test.ts (new), eslint.config.js.
- F2 spec completeness = 0. Exact files, changes and cases named above; the mechanism, the rule regexes and the ESLint output were measured on main.
- F3 risk surface = 1. Tag: config (eslint.config.js). Security considered and not applied: no runtime surface, the change only adds checks and relaxes nothing. Test integrity not applied: no test is weakened or skipped.
- F4 novelty = 1. Precedents: test/build/config.test.ts (`import ts from "typescript"`), test/lint/core-typescript-only.test.ts (lintText harness), test/build/no-js-emit-qe.test.ts (mkdtemp). New mix: a git child process and `ts.preProcessFile` in a test. No new dependency.
- F5 test burden = 1. New unit tests in one layer (vitest), no new fixture files (cases are in-memory; one temp dir).
- F6 blast radius = 1. No signature changes and 0 production callers. But the new rules bind every src/core module (11 on main) and the two in-flight branches, CAP-007 and CAP-055, which must pass them.
- Sum 5. Mapping rule 5 (4-7) gives mid. Rule 4 does not apply (sum above 3).

## Dropped (nobody asked)
- A symlink mode check (`git ls-files -s`): a tracked symlink under src/core is left to review.
- Triple-slash `/// <reference>` directives: types only, none in the tree.
- Non-literal dynamic `import(x)` and `Reflect` or alias routes: preProcessFile cannot see them; they stay with review and accepted risk A1 (ticket Out of scope).
- Which node: built-ins each tier may use: that stays lint's job (ADR-0002 rule 2).
- Untracked files (X2 for uncommitted files): accepted risk (Security/NFR).
- A shared helper module or a CLI script for the check, and any `src/` production code.
- A new top-level src folder allow-list knob: a new folder needs an ADR-0002 amendment.
- Any CAP-052 ban, the `node:util` ban (CAP-055), the rule 3 `__proto__` rule, and any change to CAP-001's R1 block.

## Floor (never cut)
- Every failure names the file and the rule.
- The real run reads `git ls-files` from the repository root and fails on an empty list or on a git error; it never passes silently.
- Import and export specifiers both count, including `import type` and `export *`.
- The temp-repo case strips `GIT_*` env so it can never write the real index.
- No new dependency or dev dependency; no production code change.
- Every existing test/lint file passes unedited; no test is skipped.

## Conflicts with in-flight work and merge order
- CAP-007 (In Development, branch at 6c1b706). No shared files: CAP-007 touches src/core, src/cli, docs/commands.md and tests, but not eslint.config.js or the two new test files. So there is no textual conflict in either order. The conflict is semantic: the tree walk is retroactive, so whichever lands second must pass the full `npm test` over the other's files. It passes today (18 files, 0 failures). Expected hazard: CAP-007's remaining tasks (T8 writer, T9 open.ts and the `opensBook`/`mutates` gate, T10 init.ts). The `Profile`, `CommandArgs` and `CommandSpec` types live in src/cli/commands.ts on main. An `import type` of any of them from src/core/book/* fails CAP-056 C5a. The fix is to define or move the type into src/core and import it from src/cli, never to loosen the test. src/core/book/git.ts importing `node:child_process` passes (bare node: is allowed; tiers are lint's job). The CAP-007 plan floor already commits to these rules and an engineer self-check.
- CAP-055 (In Development, branch at 75c7670). Shared file: eslint.config.js. CAP-055 T6 adds "util" to the coreImportsBase banModules list near the top of the file. CAP-056 T2 adds a new config object between the TypeScript-only block and the first tier() call. Different hunks, so git is expected to merge them cleanly, but flat config is order- and replace-sensitive. The second lander keeps both sets of entries: CAP-055's `util` ban and CAP-056's noInlineConfig block. Test files do not collide: test/lint/node-util-ban.test.ts (CAP-055) and test/lint/no-inline-config.test.ts (CAP-056). Semantic: src/core/model/escape.ts and canonical.ts must use `node:util/types` (bare `util/types` fails C3) and must carry no inline eslint directive; once noInlineConfig is on, a suppressed error comes back as a lint error. The CAP-055 plan already commits to both, and the branch passes the walk today (15 files, 0 failures).
- Merge-order rule (one rule for all three):
  1. If CAP-056 reaches the gate together with CAP-007 or CAP-055, CAP-056 merges first. This is Security/NFR's preferred order and matches the CAP-007 plan. CAP-056 is S and conflict-free with CAP-007, so it costs nothing.
  2. Otherwise, the first ready merges first. Never hold CAP-007 or CAP-055 for CAP-056.
  3. Whichever lands second rebases on the new main, keeps both sets of eslint.config.js entries (CAP-055 plan rule), and reruns the full gate: lint, typecheck, `npm test` including test/build/src-layout.test.ts, and build. A tree-walk or lint failure after the rebase is fixed in the second lander's own code, not by editing CAP-056's rules.
- CAP-052 (Backlog) will also edit eslint.config.js later; the same keep-both rule applies.

## How the tree walk treats files CAP-007 and CAP-055 add
It has no list of file names and no snapshot. It checks whatever `git ls-files src` returns at run time with the same three rules, so their new files are checked on the first run after they land, and CAP-056's test needs no edit. Per file: CAP-007's src/core/book/*.ts and CAP-055's src/core/model/escape.ts pass layout and file type; their src/core specifiers must be relative inside src/core, `node:*`, `yaml`, `zod` or a subpath. Their test files and test/helpers/book.ts are outside src/ and are not checked.

## Open, non-blocking
- None for the engineer. Both ticket unknowns are settled above (no-debugger; no lint fixture uses an inline directive).
- Ticket text is stale: the Dependencies line calls CAP-001 "in UAT", but it is merged in 7b2a5d2 (already flagged in Board notes).
