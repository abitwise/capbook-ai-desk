---
id: 20261213T104054Z-tech-lead-observation-25a32ce8
kind: observation
by: tech-lead
at: 2026-12-13T10:40:54.369Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0002
  - ADR-0005
  - ADR-0028
  - ADR-0031
  - CAP-034
  - CAP-041
  - test/build/src-layout.test.ts
  - test/kit/role-files.test.ts
supersedes: 
seal: sha256:18f941edb41a54d111df224971e9e7396d229199478899190ff3d284cd7e4c00
---

# Tech Lead: CAP-039 planning facts at grugops/planning (2026-12-13)

Read-only checks. No test run, no code change.

## The generator's folder is outside the ADR-0002 layout rule
- ADR-0005 rule 1 (line 34) names `src/adapters/<harness>.ts`. So does the greenfield plan section 4.
- ADR-0002 rule 2, gf-arch15 "Layout" (line 233) says: "The tracked files under `src/` are exactly `src/index.ts` and the files under `src/cli/` and `src/core/` ... A new top-level folder under `src/` needs an amendment here, because it would sit outside every rule 2 tier." No ADR amends it for `src/adapters/`. `grep -rn src/adapters memory-bank/50-decisions` finds ADR-0005 only.
- The rule is enforced. In test/build/src-layout.test.ts, `checkSrc` (lines 95-108) gives `<file>: layout rule` to any path other than `src/index.ts`, `src/cli/*` and `src/core/*`. Line 232 runs it on `git ls-files -- src` (line 155). So a tracked `src/adapters/claude-code.ts` fails a merged test.
- The ESLint tier blocks in eslint.config.js match `src/core/**` only. Under `src/adapters/`, only the base blocks and `src/**` no-eval/no-new-func apply. None of the clock, locale, `process` or `node:fs` bans would apply.
- The `src/core` import boundary (ADR-0002, checkSrc) lets `src/core` import only `src/core`, `node:*`, `yaml` and `zod`. So CAP-041's writer in `src/core/book` cannot import a generator under `src/adapters/`. `src/cli` would have to call it and pass the file set in. Under `src/core/...`, the writer can import it.
- Today no file in `src/` mentions adapters (grep).

## The CAP-034 checker cannot be imported, and there is a precedent for reading it
- test/kit/role-files.test.ts: `frontMatter` (line 114), `roleFileProblems` (line 122), `M0_COMMANDS`, `KEYS`, `NAME`, `JOB` and `EFFORTS` are file-local, with no export. Importing the test file would also register its tests a second time.
- Precedent, CAP-063 QE: test/build/src-layout-qe.test.ts (lines 1-36) reads src-layout.test.ts as text, slices the checker out between two marks, transpiles the slice with `ts.transpileModule` and runs it through `node:vm` `runInThisContext`. Its comment: "runs that exact code; it copies no rule". The same method lets criterion 8 judge files with the real CAP-034 checker, with no edit to the merged test.
- The checker has 28 negative cases (a `cases` table of 13 one-line and 15 multi-line entries) plus `VALID`. role-files-qe.test.ts adds strict-form rules from ADR-0028 decision 2 that the CAP-034 checker does not apply: `web: False`, a float budget, and flow collections.

## Helpers that exist
- `stringifyBook` and `parseBook` are in src/core/model/yaml.ts, and `byCodeUnit` is in src/core/model/order.ts.
- The `CODES` registry in src/core/codes.ts must equal docs/commands.md (test/core/codes.test.ts). Its header says it holds "every code a command emits". No command emits a generator refusal before CAP-041.
- There is a golden-file precedent: test/cli/compute-golden.test.ts, with goldens in test/fixtures/, "checked by hand". There is no update flag. test/golden/ does not exist yet.
- The kit at HEAD is 9 tracked files, 31886 bytes: the charter, the 5 roles and 2 preset files. There is no `kit/workflows/`.
- `.claude/worktrees/` is in `.git/info/exclude`, so `git ls-files --others --exclude-standard` skips the worktrees.

## Criterion 2 against later kit tickets
CAP-036, CAP-037 and CAP-038 add `kit/workflows/<w>/SKILL.md` (greenfield plan section 4). Criterion 2, read word for word ("no `SKILL.md` ... outside the factory's own"), would then fail. Neither harness discovers a skill there: Claude Code reads `.claude/skills/`, and Antigravity reads `.agents/skills/` (design 12.1). ADR-0005 rule 3's word is "discoverable".
