---
id: 20261215T075601Z-tech-lead-decision-2bb5366f
kind: decision
by: tech-lead
at: 2026-12-15T07:56:01.009Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-150
  - CAP-154
  - CAP-153
  - EPIC-001
  - ADR-0035
  - 038d8b74
  - 11399b9d
  - a89733b7
  - affa83b4
supersedes: 
seal: sha256:bae85919b8d62bc83112e9ab36a9c85e3afb9b311a6e6dd170ba33694fabce24
---

Tech Lead cap160-tl: CAP-160 scored and planned. **Sum 7, level mid, adapter `grugops-software-engineer-mid`. Not SPLIT_REQUIRED: size M is confirmed and the plan is 3 files, or 4 if OI-160-2 is signed. One PR.** The BA/PM seam (A = criteria 1 to 4, B = criteria 5 and 6) is recorded, not used.

Planned from reads only. Code was read at c0910502 (selector, grugops/ticket-to-pr-CAP-154), 7ea2a147 (QE file, grugops/qe-CAP-154) and d9d56161 (fixture cache, grugops/ticket-to-pr-CAP-153). Main was 0206dfcb, and `git merge-base --is-ancestor` shows that it holds neither CAP-153 nor CAP-154. Sources: Architect 11399b9d, QE a89733b7 and b80efbef (CAP-154), QE affa83b4 (CAP-153), BA/PM 038d8b74. No test suite was run. One read-only probe ran the committed `closure()` from c0910502 over a `git show` tree at c0910502. It gave closures of 3, 14, 3, 33 and 3 members, with no fail-closed reason, which matches 11399b9d.

## Scores (complexity rubric, F1 to F6)
- **F1 = 1.** The files are: `scripts/gate-tier.mjs`, a new `test/build/gate-tier-160.test.ts`, `test/build/fixture-cache.test.ts` and, only if OI-160-2 is signed, `test/helpers/fixture-cache.ts`. That is 3 or 4 files.
- **F2 = 1.** Files, forms and Given/When/Then cases are named below. Two things stay open:
  - the exact regex shapes are the engineer's call;
  - criterion 6 depends on an owner answer.

  No design gap. The Architect fixed the rules (H1 to H3) and QE gave the fail-closed shapes (G-b to G-f).
- **F3 = 2.** Test integrity: the selector decides which calibration files the per-ticket gate skips.
- **F4 = 1.** A new mix of known repo patterns:
  - the regex scanner in `gate-tier.mjs`;
  - the fail-closed leftover scan of CAP-153 F2 (`UNRECOGNISED` in `fixture-cache.ts`);
  - `withRepo` temp repositories (`gate-tier-qe.test.ts`);
  - the Q8 leak rows (`fixture-cache.test.ts`).

  The new parts are `git ls-files -v`, reading the `ls-tree` mode and a working-tree sibling check.
- **F5 = 1.** All new tests are light unit tests in one layer (`test/build`), on synthetic trees and temp repositories built the existing way. They need no new committed fixtures.
- **F6 = 1.** No signature or schema change. The selector's JSON keys `{base, mergeBase, head, run, exclude, reasons}` and the `closure`/`select`/`main` exports stay the same, and only new reason strings appear. Its callers are the AGENTS.md T1 gate line and 2 test files. `fixture-cache.ts` has no importer apart from its guard (G3), but its store contract binds the CAP-155 to CAP-157 builders.
- **Sum 7.** Mapping rule 5 (4 to 7) gives mid, and rule 7 (F3 = 2, at least mid) holds. Sensitivity: F2 = 0 gives 6 (mid); F6 = 2 gives 8 (senior). I keep F6 at 1 because no shared signature changes, unlike CAP-154's `vitest.config.ts`.

## Base, branch, dependency
- **Base.** Local `main` after CAP-153 (d9d56161 or its merged successor) and CAP-154 (c0910502, plus QE file 7ea2a147) merge. Dispatch waits for both.
- **Branch.** `grugops/ticket-to-pr-CAP-160`.
- **The QE file.** Whether `test/build/gate-tier-qe.test.ts` is on `main` is `UNKNOWN - verify` until the batch lands. The plan does not depend on it, because every new selector test goes in a new file. If the QE file is absent, criterion 4's "every QE test passes" is vacuous, and QE re-runs S01 to S07 and S13 from a89733b7.
- **Check at dispatch.** The engineer first records in the engineer note that `main` holds `scripts/gate-tier.mjs`, `test/helpers/fixture-cache.ts` and the QE file. Line numbers below are at the named heads, so re-anchor them by content.

## Facts that shape the plan
1. **The determinism grep is not in the helper.** It is `NONDETERMINISTIC` and `contractViolations()` in `test/build/fixture-cache.test.ts` (lines 906 to 927 at d9d56161), and G1 uses it (lines 949 to 990). The helper enforces only the import rule (`builderImports`). So F4 is a test-side change. The ticket's Scope line "`test/helpers/fixture-cache.ts`: F4" assumed otherwise. Criterion 9's file list still holds, as a subset.
2. **A spaced `import (` must not fail closed on a non-literal.** `src/core/codes.ts:98` has the comment `// positions import (CAP-017)`. `codes.ts` is in the p4b (14) and p4b-children (33) closures, so that rule would fail both files closed at every T1, about +590 s (R-160-1). c12 also pins prose `import (` as clean.
3. **c14 pins the unknown-ref reason.** `test/build/gate-tier.test.ts` c14 pins `base does not resolve: no-such-ref` for an unknown ref. G-f may change only the git-cannot-run branch. G8 asserts only that the reason is a string.
4. **L7 pins the exemption.** `fixture-cache.test.ts` L7 (line 585) pins `.git/objects/ab/cd` and `.git/index` as exempt. F5 must keep both.
5. **What the real tree holds.**
   - Main and the 59 closure-candidate files (`src/core/**`, `test/helpers/book.ts` and the calibration files) hold no `require`, no `createRequire`, no compact import, no `DIST(` with a non-literal argument and no quoted `dist/…js` followed by more text. Each file has one `const DIST =`.
   - Main has no mode-120000 entry.
   - This checkout has no stray `.js` file under `src` or `test` (outside fixtures).
   - `git ls-files -v` shows no assume-unchanged or skip-worktree flag.

## Dev tasks
**D1. `scripts/gate-tier.mjs`, `references()` and `constIsDist()`: criterion 1 (H1, H2, H3, G-c, G-d).** Every rule fails closed or adds a path to the closure. None removes a path.
- **H1.** After the `import(` loop, any `\bDIST\(` whose argument is not a single string literal fails closed, with a reason that names the form. The `const DIST = (rel…` definition and `JSON.stringify(DIST)` must stay clean.
- **H2.** `constIsDist` needs:
  - exactly one `\bconst\s+<name>\s*=` in the file;
  - exactly one quoted literal of any quote kind in the initializer, and it is the `dist/…js` one.

  Otherwise it fails closed through the existing unrecognised-`import(` reason. The real p4b-qe initializer (one literal) stays recognised.
- **H3.** A quoted string that holds `dist/<p>.js` followed by anything other than its closing quote fails closed. Examples: `"…/dist/a.js?v=1"` and `"node dist/cli/index.js --x"`. The existing closing-quote form still maps to `src/<p>.ts`.
- **G-c joins the closure; it does not fail closed.**
  - `STATIC` accepts no whitespace around `{…}`/`*` and `from` (`import{z}from"./m.js"`, `export*from"./m.js"`). It keeps a word boundary after `import`/`export` and before `from`, so `important` and `xfrom` do not match.
  - A spaced `import\s+\(\s*"<lit>"\s*\)` with a literal argument is a specifier.
  - A spaced `import (` with anything else stays ignored, as today (fact 2).
- **G-d.**
  - `require\s*\(\s*"<lit>"\s*\)` and `createRequire(<…>)("<lit>")` are specifiers, and `.cjs` resolves through the existing `tree.has(target)`.
  - Any other `require(` or any other `createRequire` fails closed.
- **No change to the existing API.** `closure()`'s signature and the `Tree` typedef stay the same.

**D2. `scripts/gate-tier.mjs`, `decide()`: criteria 1 (G-b), 2 (S21, S22) and 3 (G-f).**
- **G-f.** In the first `rev-parse` catch, an error with `code === "ENOENT"` gives `git could not be run: <first line>`. The exact text is the engineer's; the test pins it. Any other error keeps `base does not resolve: <base>`.
- **S21.** After the porcelain check, run `git ls-files -v -z`. Any entry whose tag is a lowercase letter (assume-unchanged) or `S` (skip-worktree) runs all 5 gated files, and the reason names the path and the flag.
  - **My call: all tracked files, not only closure files.** A flagged fixed trigger (`package.json`, `tsconfig*.json`) hides an edit the same way and is in no closure. It is also one git call.
  - Cost: a sparse checkout would fail closed at every run. That adds runs only (A2), and this checkout has no flags.
- **G-b.** Read `ls-tree -r -z HEAD` with modes instead of `--name-only`, and keep the set of mode-120000 paths. A closure member in that set makes its gated file run, with a reason that names the member as a symlink. Do not resolve the link.
- **S22.** For each closure member `<stem>.ts`, check for a `<stem>.js` in the working tree that is not in HEAD's file list. If one exists (untracked or ignored), all 5 gated files run, and the reason names the path and "untracked or ignored .js beside a closure .ts". Resolve paths from `git rev-parse --show-toplevel`, not from `cwd`.
- **Still true:** content is read from HEAD, `GIT_*` is stripped, the exit is 0 on every fail-closed path and usage errors are unchanged.

**D3. A new light file `test/build/gate-tier-160.test.ts`: criteria 1 to 4.** It copies the QE file's `treeOf`/`withRepo`/`withEnv`/`decide` helper shapes. It edits no other test file, so all 0 E-lines hold whether or not the QE file landed. It is not a fixed trigger path. Each case restores the env it sets, removes its temp repository and has a 60 s timeout. Each case asserts `run`, `exclude` and the `reasons` entry.
- **Synthetic `closure`/`select` cases**, with `G` in `realClosures` and the form's target changed:
  - H1: `[DIST(name)]` in a spawn argument list fails closed.
  - H2a: a second `const DIST =` inside a template string fails closed.
  - H2b: the initializer `"…/dist/a.js".replace("a","b")` fails closed.
  - H3: `"…/dist/a.js?v=1"` and `"node dist/cli/index.js --x"` each fail closed.
  - G-c: `import{z}from"./m.js"` and `import ("./m.js")` each put `m.ts` in the closure, and editing it runs G.
  - G-d: `require("./m.cjs")` and `createRequire(import.meta.url)("./m.cjs")` put `m.cjs` in the closure; `require(x)` fails closed.
- **Negative controls, which stay clean (A1):**
  - the codes.ts prose `// positions import (CAP-017)`;
  - `const o = { kind: "import" }`;
  - `"../../../dist"` inside the c12 DIST_FN form;
  - the c12 DIST_CONST form.
- **Temp-repository `main(["--base","main"])` cases:**
  - G-b: `yaml.ts` is a committed symlink to `real.ts`, and the ticket commit edits `real.ts`. The gated files run, and the reason names the symlink.
  - S21: `--assume-unchanged` on one file, and `--skip-worktree` on one file, set only in the temp repository. Porcelain is clean. All 5 run, and the reason names the path and the flag.
  - S22: an untracked `src/core/model/yaml.js`, and an ignored one (`.gitignore`). Porcelain is clean. All 5 run, and the reason names the path.
  - G-f: the G8 PATH setup. Exit 0, all 5 run, the reason matches the new text and does not contain `base does not resolve`.
- **Criterion 4, on the real tree:** each of the 5 real closures is an array, equal to `closure()` and stable. The byte-identity check against the base is the probe in D6.

**D4. Append to `test/build/fixture-cache.test.ts`: criterion 5 (F4).** Add it after the last line, in a new describe block. The existing `NONDETERMINISTIC` (906 to 915), `contractViolations`, G1 and every import line stay untouched. A new import goes in a new `import` statement, as QE did at lines 44 and 45.
- **The list.** A new `NONDETERMINISTIC_F4` list and a combined `contractViolations160(s)`, made of the existing violations plus F4 matches, each named:
  - `\bnew\s+Date\b(?!\s*\()` for `new Date;`;
  - `Date(` not preceded by `new`;
  - `\bprocess\.hrtime\b`;
  - `\bgetRandomValues\b`;
  - `\bprocess\.pid\b`;
  - `\bhostname\s*\(` or `os.hostname`.
- **The cases:**
  - Each of the 6 forms, plus `process.hrtime.bigint()`, is rejected, and the result names the form.
  - The 12 existing G1 reject sources are still rejected.
  - These allowed forms still pass: `new Date(0)`, `new Date("2020-01-01")`, `Date.UTC(2020, 0, 1)` and `import.meta.url`.
  - Every `.mjs` under `test/helpers/heavy-builders/` at the candidate passes. This is vacuous until CAP-155 lands, and a failure is a finding for that builder's ticket (R-160-2).

**D5. `test/helpers/fixture-cache.ts` `leakExempt` plus an appended test: criterion 6 (F5). Only if OI-160-2 is signed.** Make this the branch's last commit, so a decline drops it cleanly.
- **The change.** `.git/objects/info/alternates` is not exempt. The rest of `.git/objects/` and `.git/index` stay exempt.
- **Test, with the Q8 helpers `qeScratch`/`qeBuild`/`qeRun`:**
  - `repo/.git/objects/info/alternates` holding the destination path throws `/holds the destination path/`, and `entries/` and `tmp/` stay empty;
  - the same holds for the realpath;
  - the control, with `.git/objects/ab/cd` and `.git/index` holding the path and no alternates file, is stored.
- **If OI-160-2 is not signed:** do not touch the helper. The Orchestrator strikes criterion 6.

**D6. Probes and checks: criteria 4, 7 and 11.**
- **Criterion 4 probe.** This is the named debug path: the exported `closure()` over a `git show <rev>:` tree, as in `decide()`.
  - In two throwaway worktrees, base plus one docs-only commit and candidate plus the same docs-only commit, run `node scripts/gate-tier.mjs --base <base>`.
  - Also run a `node -e` script that imports `closure` and `GATED` from that worktree's script and prints the JSON of the 5 closures.
  - `cmp` both outputs. Bound each with `timeout 300`.
  - Record the result in the engineer note. Remove the worktrees with `git worktree remove`. Never use `git stash`.
- **Criterion 7.** Run each of these alone under `taskset -c 0 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, once with `GITHUB_ACTIONS=true` and once unset:
  - `gate-tier-160.test.ts`;
  - `fixture-cache.test.ts`;
  - and, because the script changed, `gate-tier.test.ts` and `gate-tier-qe.test.ts`.

  Record both pass counts per file. All four are light, so no suite lock is needed.
- **Criterion 11.**
  - Run `npm run lint`, `npm run typecheck` and `npm run build`.
  - Then one T1 gate in the AGENTS.md form, holding the suite lock.
  - Record N = 0, a registry exit of 0 and Lines of at least 80%.
  - Also record the two modules' Lines against base. Base's figures come from the gate record of the batch that lands CAP-153 and CAP-154, or are `UNKNOWN - verify` for the Orchestrator to supply. CAP-154's dev figure was 96.33% at 97cda017.

## Gate tier
- **The T1 for this ticket excludes nothing.** `scripts/gate-tier.mjs` is a fixed trigger path (ADR-0035 §2.4 item 3), so the run has the T2 file count. Plan about 2373 s (CAP-154 PR-3 triggered) inside the 5400 s bound.
- **It runs once.** No heavy file is run separately.

## E-lines
**0 expected.** Every test change is a new file or an append. Any of these would make one, and the engineer then stops and asks the Orchestrator for an owner E-line (28e33095):
- an edit to c14's or G8's reason assertions;
- an edit to c12's prose case;
- an edit to L7;
- an edit to `NONDETERMINISTIC` or G1;
- an edit to an existing import line in `fixture-cache.test.ts`.

## Dropped
- A TypeScript or AST parser in the selector.
- Failing closed on a spaced `import (` with a non-literal argument (fact 2).
- Enforcing the determinism grep at run time inside `cachedFixtureWith`, which is new cache behaviour.
- Moving the grep into the helper.
- Other `.git/objects/info/*` files.
- Resolving symlink targets.
- A tracked `.js`, or `.mjs`/`.cts` siblings, for S22.
- A `--debug` CLI flag.
- `new Worker` and `#` subpath imports.
- CAP-153 F3.
- Any edit to ADR-0035, AGENTS.md, `vitest.config.ts`, `T1_GATED_FILES`, the fixed triggers, `ci.yml` or the gate scripts.

## Floor
- Every new rule only adds runs (A2).
- No selection change on today's tree, including the codes.ts:98 prose (criterion 4).
- Exit 0 on every fail-closed path, with reasons that name the path and the cause.
- HEAD-only reads and `GIT_*` stripping are kept.
- Tests never edit the real tree and never use `git stash`. Temp repositories and env are restored.
- A leak is refused before any cache write, and "a cache error never fails a test" (CAP-153 F1) is untouched.
- 0 E-lines, no skip, green in CI mode.

## Overlap
- **CAP-155 to CAP-157 (Backlog)** add builders under `test/helpers/heavy-builders/`. Under G3 and F7 they also append to `fixture-cache.test.ts`, so the only conflicts are textual ones at the end of the file. The merge order is free. D4's real-builder case covers whichever builders have landed.

## Owner items, as they stand on 2026-12-15
None is answered, and the Tech Lead answers none.
- **OI-160-1** (§2.4 wording, 11399b9d (a)/(b)): open. Not a merge precondition.
- **OI-160-2** (§1.4 text for F4 and F5): open. It decides D5 and criterion 6.
- **OI-160-3** (the CI-mode light check in the AGENTS.md gate form, and its tiers): open. It is the owner's alone.

All three are needed before Done, not before dispatch.
