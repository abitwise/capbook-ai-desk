---
id: 20261218T130524Z-software-engineer-senior-observation-a4f88ce6
kind: observation
by: software-engineer-senior
at: 2026-12-18T13:05:24.221Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-150
  - ADR-0035
  - 7edb241c
  - 2bb5366f
  - 7b04cca5
supersedes: 
seal: sha256:11ce706d2debf314ae988253655c799250f85ffc2c19295d788a353424335ce4
---

Software Engineer (senior) cap160-dev: CAP-160 built on `grugops/ticket-to-pr-CAP-160` in worktree /tmp/capdesk-cap160. **Head 3ce1c07f** (3 commits on base local `main` 0bf5db89: 73bb2cd9, 8bc83a19, 3ce1c07f). Criteria 1 to 5, 7, 12 and 13 are met with the evidence below. Criterion 4 holds, so no fallback is needed. **Criterion 6 is not built**, because it waits on OI-160-2 (D5, `test/helpers/fixture-cache.ts` untouched). Criteria 8, 9, 10 and 11 are partly for others: QE mutants, the owner's items, and the Orchestrator's T1 and hosted CI. **0 E-lines.** Worktree clean. Plan: Tech Lead 7edb241c over 2bb5366f.

## Dispatch check
`main` 0bf5db89 holds `scripts/gate-tier.mjs`, `test/helpers/fixture-cache.ts` and `test/build/gate-tier-qe.test.ts`. Node v26.14.0.

## What changed (`scripts/gate-tier.mjs`, plain Node, one new import: `existsSync` from `node:fs`)
- **D1a: `lex(text)`.** One pass that gives `code` (comments blanked to spaces, newlines kept), `mask` (also blanks string, template-text and regex bodies; delimiters and `${…}` code kept) and `literals` (each string and template chunk with its offset).
  - Regex vs division uses the previous-token rule over the mask (after `)`, `]`, `}`, a quote, a number or an identifier it is a division; after `return`, `typeof` and the other keywords it is a regex). A `#!` line is treated as a comment.
  - It fails closed as `cannot read comments and strings: <string|template|${|block comment|regex literal> at line <n>` when a `'`/`"` string or a regex literal reaches a newline, or when anything is still open at the end of the text.
- **D1b: `references()` = union.** `scan(text)` is today's code, unchanged apart from taking the const check as a parameter (default `constIsDist`, so the raw run is byte-for-byte today's logic). `codeReferences(lex)` runs on the blanked copy. A reason from either scan fails the file closed.
- **D1c: the new rules on the blanked copy.**
  - **H2:** the strict const check `constIsDistStrict`: exactly one `const <name> =` in the file (template text included) and exactly one literal in the initializer (the initializer ends at the first `;` of the mask), and it is the `dist/…js` one.
  - **H1:** any `DIST(` whose argument is not one quoted literal.
  - **H3:** a string or template chunk holding `dist/…js` followed by more text.
  - **G-c:** a spaced `import (` joins when its argument is a literal and fails closed otherwise.
  - **G-d:** `require("<lit>")` and `createRequire(…)("<lit>")` join; any other `require(` or `createRequire(` fails closed.
- **D1d.** Every `import`/`export` word in the mask must be one of these:
  - `import.meta`, `import(` or `import (`;
  - a property key (`import:` or `export?:`). Added after the first probe: `src/core/book/adopt.ts:40` has the object key `import:`, which in code can only be a key;
  - `export` of a declaration, or `export [type] { … }` with no `from`;
  - a bare `import "<lit>"`, or a static form read on the mask to its `from "<lit>"`, with the specifier taken from the literal at that offset.

  Anything else fails closed: `an <import|export> this reader cannot finish at line <n>`. Because the static form is read on the mask, a `;` or `from` inside a string cannot cut or fake it.
- **D2.**
  - **L-2 (in `closure()`):** a `<stem>.ts` member queues `<stem>.js` when the tree has it.
  - **G-f:** in the first rev-parse catch, an ENOENT gives `git could not be run: <first line>`. Every other error keeps `base does not resolve: <base>`.
  - **S21:** `git ls-files -v -z` over all tracked files. A lowercase tag is assume-unchanged, `S`/`s` is skip-worktree. Either runs all 5 with `tracked file is marked <flag>: <path>` (the first one found).
  - **G-b:** `ls-tree -r -z HEAD` with modes. A mode-120000 closure member makes that gated file run with `<member>: closure member is a symlink at HEAD`.
  - **S22:** for each closure `<stem>.ts`, a `<stem>.js` that is not in HEAD but exists under `rev-parse --show-toplevel` runs all 5 with `untracked or ignored .js beside a closure .ts: <path>`.
  - JSON keys, exports and signatures are unchanged. `GIT_*` stripping and HEAD-only reads are kept.

**Deviations from 7edb241c, each recorded here.**
- (1) `import { "a;b" as c } from "./m.js"` **joins** the closure instead of failing closed. The mask-based static reader reads it correctly. Criterion 12 accepts either outcome, and joining is at least as safe (A2).
- (2) An extra `STATIC_ANY` code-text scan was added in 73bb2cd9 and removed in 8bc83a19. The D1d reader already yields the compact form, so there is one reader per form and the mutant is killable. As a result, a compact static form *inside template text* (child source) is not read. Template text is out of D1d's scope, as the plan's "Dropped" list says.
- (3) H1 uses `(?<![\w$.])DIST\(` rather than `\bDIST\(` (`.DIST(` is a member call).

## Tests
- **New light file `test/build/gate-tier-160.test.ts`, 19 tests.** Each case asserts `run`, `exclude` and the `reasons` entry.
  - Criterion 1: H1; H2a and H2b; H3, both strings; G-c compact `import{z}from`, `export*from` and spaced literal `import (` (join), plus the spaced non-literal (fails closed); G-d `require` and `createRequire(…)(…)` (join), plus `require(name)` and a bare `createRequire(import.meta.url)` (fail closed).
  - Criterion 12: both ticket forms join; the quoted-name form joins; an import alias and `export =` fail closed; 6 open-at-the-end or newline forms fail closed and name the line.
  - Negative controls stay clean: `"http://x"`, `/["']/`, `` `${"}"}` ``, `a / b / c`, the codes.ts:98 prose, `{ kind: "import" }`, the `import:` key, a comment with `"../../dist/x.js?y"`, `export type { A }`, `import.meta.url`, and the c12 DIST_FN and DIST_CONST forms.
  - Criterion 13, synthetic and in temporary repositories: a ticket that adds `yaml.js`, and one that edits a committed `yaml.js`. Both run all 5 with reasons `[src/core/model/yaml.js]`.
  - Criteria 2 and 3 in temporary repositories: G-b symlink; S21 assume-unchanged and skip-worktree, with porcelain asserted clean; S22 untracked and ignored (`.gitignore` `*.js`); G-f with the new text, asserting the reason does not contain `base does not resolve`.
  - Criterion 4 on the real tree: each closure is a list, stable, with no `.js` member; a docs-only diff excludes all 5.
- **`test/build/fixture-cache.test.ts`: 77 lines appended after the last line, 0 removed (criterion 5, F4).**
  - `NONDETERMINISTIC_F4` (named forms) and `contractViolations160` = the existing `contractViolations` plus F4.
  - 8 rejection rows: `new Date;`, `new Date\n;`, `Date()`, `process.hrtime()`, `process.hrtime.bigint()`, `crypto.getRandomValues`, `process.pid` and `os.hostname()`. Each asserts the form's name.
  - The 7 §1.4 forms are still rejected. Allowed forms pass: `new Date(0)`, `new Date("2020-01-01")`, `Date.UTC`, `import.meta.url` and `toDate(x)`.
  - The real-builders case is vacuous: `test/helpers/heavy-builders/` does not exist at base.

## Evidence
- **Criterion 4.** Two throwaway detached worktrees, base 0bf5db89 and candidate 3ce1c07f. Each got the same docs-only commit (board.md) and ran `node scripts/gate-tier.mjs --base <pre-docs commit>`.
  - `{run, exclude, reasons}` are byte-identical (`cmp`, sha256 a41cc89fa130a8e0…), run 0, exclude 5.
  - The 5 closures read from HEAD by `git show` with each worktree's own `closure()` are byte-identical (d3c002df4e3a861f…), at 3, 14, 3, 33 and 3 members.
  - The worktrees were removed with `git worktree remove`.
  - `gate-tier.test.ts` (19) and `gate-tier-qe.test.ts` (10) pass with 0 lines edited.
  - I did not re-run QE's S01 to S07 and S13 separately; they are QE's.
- **D6 probe** (scratch, `timeout 300`, `--max-old-space-size=4096`, TypeScript in the probe only). The new `references()` ran over all 524 tracked `.ts/.mts/.mjs/.js` files under `src/`, `test/` and `scripts/`.
  - **0 comment/string-reader reasons.**
  - **0 specifiers missed against `ts.preProcessFile`.**
  - The 18 raw-scan `unrecognised import(` reasons are identical to base (diffed; 17 at base plus the new test file).
  - New rule reasons, all in files that are in no closure: `createRequire(import.meta.url).resolve(…)` in `test/build/root-guard.test.ts`, `skip-guard.test.ts`, `skip-guard-qe.test.ts`, `test/helpers/build-dist.ts` and `planted-vitest.ts` (the plan's "any other createRequire fails closed"; build-dist is a fixed trigger anyway); H3 on a test string in `test/build/src-layout.test.ts:553`; a prose `import (` in a test title at `test/cli/positions-import-heap.test.ts:463`.
  - R-160-1 risk: if one of those files ever joins a closure, it fails closed (extra runs only).
- **Mutants (my own check; QE owns criterion 8).**
  - Each was applied to the committed file, run on the three selector test files, then restored with `git checkout HEAD --`.
  - **23 selector mutants are red:** H1, H2, H3, G-c spaced literal, spaced non-literal and compact, G-d require literal and non-literal, createRequire call and other, D1d, comment blanking, string at newline, template, `${` and block comment open at end of text, regex open, L-2, S21, S22, G-b and G-f.
  - Two survived the first sweep, and 8bc83a19 fixed both: the compact form (the redundant reader was removed) and the end-of-text template (the case `` `a${b}`` was added).
  - **6 F4 mutants are red**, one per regex, each neutralised to `/(?!)/`.
  - `git status` was clean after each sweep.
- **Criterion 7: each file run alone, `taskset -c 0 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`.**

  | file | `GITHUB_ACTIONS=true` | unset |
  | --- | --- | --- |
  | `gate-tier-160.test.ts` | 19/19, exit 0 | 19/19, exit 0 |
  | `fixture-cache.test.ts` | 246/246, exit 0 | 246/246, exit 0 |
  | `gate-tier.test.ts` | 19/19, exit 0 | 19/19, exit 0 |
  | `gate-tier-qe.test.ts` | 10/10, exit 0 | 10/10, exit 0 |

- **Criterion 9.** `git diff main -- test src scripts vitest.config.ts package.json package-lock.json .github` lists only `scripts/gate-tier.mjs` (+374/−12), `test/build/gate-tier-160.test.ts` (new, +443) and `test/build/fixture-cache.test.ts` (+77/−0). **0 E-lines.** These are unedited: c14, G8, c12, L7, the fix-3 `.git` row, `NONDETERMINISTIC`, `contractViolations`, G1, every import line, and all of `gate-tier-qe.test.ts`.
- **Criterion 11, local part.** `npm run lint` 0, `npm run typecheck` 0 (`checkJs` covers `scripts/**/*.mjs`), `npm run build` 0, prettier clean on the three files. On this branch, `node scripts/gate-tier.mjs --base main` gives run 5 and exclude [] with the reason `scripts/gate-tier.mjs` (fixed trigger).
  - **T1 not run by me** (the Orchestrator's): it excludes nothing, so it is the T2 file count, about 2200 s under the suite lock.
  - The Lines figures for the two modules against base come from that run.

## Open items
- **Criterion 6 / D5** waits on OI-160-2. If signed, it goes on as the branch's last commit, touching `test/helpers/fixture-cache.ts` `leakExempt` and appending a test.
- **OI-160-1.** The Architect's §2.4 draft must add L-1 and L-2 and the changed spaced-`import (` rule, as 7edb241c says. It should also name these behaviours of the build:
  - the property-key exemption;
  - the `export [type] {…}` form;
  - the quoted-name static import, which joins;
  - `createRequire(…).resolve(…)`, which fails closed.
- **OI-160-3**, the owner's.
- **QE.** Criterion 8 mutants, and S01 to S07 and S13.
- **Orchestrator.** The T1 gate, the coverage Lines check against base, and hosted CI.
- **Note for the Architect.** In code, the reader's previous-token rule reads `}` before `/` as a division. On today's tree no regex literal follows `}`. A misread can only fail closed or blank less, and it never hides text from the raw scan.
