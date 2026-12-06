---
id: 20261128T232028Z-tech-lead-decision-ac0e534f
kind: decision
by: tech-lead
at: 2026-11-28T23:20:28.816Z
verified_by: 
confidence: high
refs:
  - CAP-059
  - ADR-0002
  - ADR-0001
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - 20261128T230616Z-architect-design-decision-6a5213f6
  - 20261128T230959Z-ba-pm-decision-ba0ab3d2
  - CAP-052
  - CAP-058
  - eslint.config.js
supersedes: 
seal: sha256:baa6cd2d6654c3ecb7e6284312a449931a8144128051f2dc8e608032e3ac1346
---

Tech Lead plan, CAP-059 (Workflow 04 step 2), subtask gf-tl4, 2026-11-28.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 2 (F1 0, F2 0, F3 1, F4 0, F5 1, F6 0). Mapping rule 4: a sum of 0-3 gives junior only with F2 = 0 and F3 = 0; F3 = 1 (config), so mid. Size XS confirmed, no SPLIT_REQUIRED. Not F2 = 2: the pattern is ruled (ADR-0002 rule 2 gf-arch23, 20261128T230616Z-architect-design-decision-6a5213f6).
Branch: `grugops/ticket-to-pr-CAP-059`, cut from local main 1c360d5.

Sources read: the ticket; BA/PM readiness 20261128T230959Z-ba-pm-decision-ba0ab3d2 (gf-plan17); ADR-0002 rule 2 gf-arch6 and gf-arch23 bullets; on main 1c360d5 (`git show main:<path>`): eslint.config.js, test/lint/scope.test.ts, package.json, tsconfig.json. Context cap-059 was empty before this note.

## Measured (scratch copy of main 1c360d5 in the session scratchpad, node_modules linked, nothing written to the repo)
- With `".claude/"` appended to the global ignores, `new ESLint({ cwd }).isPathIgnored(abs)`: true for `.claude/worktrees/agent-x/src/core/model/a.ts`, `.claude/x.js`, `tools/grugops/note.js`; false for `src/core/model/x.ts`, `src/cli/x.ts`, `test/lint/scope.test.ts`, `tools/capdesk-probe/x.js`, `claude/x.ts`, `src/.claude/x.ts`, `.claude-x/y.js`. Matches criteria 1 and 2 and the gf-arch23 measurement.
- eslint.config.js on main passes `prettier --check` (prettier 3.10.1, defaults). The one-line form `{ ignores: [..., ".claude/"] },` is 89 characters, and prettier rewrites that object to a multi-line array (one entry per line). See T2.
- `.claude/worktrees/` in the main checkout holds 51 entries today (criterion 3 precondition holds).

## Scope (every place the change reaches)
- Edited: eslint.config.js (the global ignores object only). New: test/lint/scope-claude.test.ts.
- Not touched: package.json (`"lint": "eslint ."` stays), test/lint/scope.test.ts (unedited), any rule, any other ignore, AGENTS.md (scribe refreshes it after merge), CI.
- Callers: `npm run lint`, CI lint step, every `new ESLint({ cwd: root })` in test/lint (they read the same config). A clean clone has no `.claude/`, so CI results do not change.

## Dev tasks
T1. test/lint/scope-claude.test.ts (new). Criteria 1 and 2. Write it first; criterion 1 cases are red on main.
- Harness exactly as test/lint/scope.test.ts: `const root = fileURLToPath(new URL("../../", import.meta.url)); const eslint = new ESLint({ cwd: root });` and `eslint.isPathIgnored(`${root}${p}`)`. No overrideConfig (isPathIgnored needs none). No `.claude/` file has to exist.
- C1 (criterion 1): Given `.claude/worktrees/agent-x/src/core/model/a.ts` and `.claude/x.js`, When isPathIgnored, Then each is `true` (`it.each`).
- C2 (criterion 2): Given `src/core/model/x.ts`, `src/cli/x.ts`, `test/lint/scope.test.ts`, `tools/capdesk-probe/x.js`, `claude/x.ts`, `src/.claude/x.ts` and `.claude-x/y.js`, When isPathIgnored, Then each is `false` (`it.each`). The last two pin the anchored pattern: a `"**/.claude/"` entry turns `src/.claude/x.ts` true and fails C2.
- Header comment: ADR-0002 rule 2 gf-arch23, lint scope `.claude/`.

T2. eslint.config.js. Criteria 1, 2 and 4.
- Append `".claude/"` as the last entry of the global ignores array (after `"tools/grugops/"`). Exactly that string: not `".claude/**"`, not `"**/.claude/"`.
- Write it in the prettier form, so the file stays prettier-clean and a later `prettier --write` (for example by CAP-052's engineer) is a no-op on this object: the object becomes `{` / `ignores: [` / one entry per line / `],` / `},`. Change no other line: not the two comment lines above it, not any rule. No new comment (ADR-0002 gf-arch23 holds the why; criterion 4 allows only the entry).
- Criterion 4 reading for QE: `git diff main -- eslint.config.js` touches only the lines of that one ignores object, and its array holds exactly the old four entries plus `".claude/"`, in that order.

T3. Recorded runs, in the engineer's artifact note (criteria 3 and 4).
- Criterion 3 method (runs in the engineer's own worktree, no branch switch in the main checkout): `git worktree add --detach .claude/worktrees/cap059-probe HEAD`, so the checkout holds a real git worktree with `.ts` files. `.git/info/exclude` lives in the common git dir, so the probe is excluded there too and `git status` stays clean (check it). Then `npm run lint` must exit 0, and `npx eslint . --format json` must list no `filePath` containing `/.claude/`. Control: `git stash push eslint.config.js`, run `npx eslint . --format json`, `git stash pop`; without the entry the JSON lists files under `/.claude/worktrees/cap059-probe/`, proving the probe is seen. (Do not copy main's config elsewhere: ignores resolve against the config file's folder.) Then `git worktree remove .claude/worktrees/cap059-probe`. Never commit the probe.
- Optional, for the Orchestrator after merge: `npm run lint` in the main checkout (51 worktrees) exits 0 with no `--ignore-pattern`.
- Gate: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; `git diff main -- package.json package-lock.json` empty; `npx prettier --check eslint.config.js test/lint/scope-claude.test.ts` exit 0.

Order: T1 (red), T2 (green), T3.

## Scores (complexity rubric)
- F1 files touched = 0. 2 files: eslint.config.js, test/lint/scope-claude.test.ts (new).
- F2 spec completeness = 0. Exact entry, files and cases named; isPathIgnored results measured.
- F3 risk surface = 1. Tag: config (global lint scope). Security considered: it hides only `.claude/` at the root; capdesk code there does not exist and `src/.claude/` stays linted (C2) and fails the CAP-056 layout check anyway. Test integrity not applied: no test edited or weakened.
- F4 novelty = 0. Precedent: test/lint/scope.test.ts and the `tools/grugops/` ignore (same shape).
- F5 test burden = 1. New tests in one layer (two `it.each` tables, vitest), plus a recorded command run.
- F6 blast radius = 0. One config object; no signature; callers are the lint command and the lint tests, all reading the same file.
- Sum 2. Rule 4 gives mid (F3 = 1).

## Dropped (nobody asked)
- `includeIgnoreFile` / reading `.gitignore` (ADR rejected); ignoring only `.claude/worktrees/`; `"**/.claude/"`; naming paths in the lint script; editing AGENTS.md; prettier, tsc or vitest scope changes; a test that imports eslint.config.js to compare the array (pulls the config into checkJs typecheck; the diff check covers criterion 4).

## Floor (never cut)
- The pattern is exactly `".claude/"`, anchored; `src/.claude/x.ts` and `.claude-x/y.js` stay linted.
- No other line of eslint.config.js changes; no rule relaxed.
- Existing test/lint/scope.test.ts cases pass unedited; no test skipped.
- No new dependency; package.json and package-lock.json unchanged.
- The probe folder for criterion 3 is never committed.

## Parallel safety and order with CAP-052 and CAP-058
- CAP-058 shares no file with this ticket. Run in parallel.
- CAP-052 also edits eslint.config.js, in other hunks: the shared arrays near the top, `tier()`, the tier calls, and one new L4 block that the CAP-052 plan places at the END of `defineConfig(...)`. The CAP-052 plan forbids touching the two comment lines and the ignores object. So the two diffs are separated by unchanged lines and git merges them in either order (measured: both prototype edits applied to one scratch copy without overlap). Semantics do not interact (ignores vs rules).
- Recommended order: CAP-059 first. It is XS, and once on main `npm run lint` works in the main checkout, which CAP-052's gate uses. Not a hard dependency: if CAP-052 is ready first it merges first, and CAP-059 rebases and reruns T3. The second lander keeps both sets of changes and reruns the full gate.
- Because T2 keeps the file prettier-clean, CAP-052's `prettier --write eslint.config.js` will not reflow the ignores object, in either order.

## How CAP-007 is affected
Not at all. CAP-007 (branch grugops/ticket-to-pr-CAP-007, head ff1d081) does not change eslint.config.js or test/lint (empty `git diff main...` over those paths).
