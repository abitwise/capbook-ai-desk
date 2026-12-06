---
id: 20261128T232416Z-software-engineer-observation-8a253d51
kind: observation
by: software-engineer
at: 2026-11-28T23:24:16.088Z
verified_by: 
confidence: high
refs:
  - CAP-059
  - eslint.config.js
  - test/lint/scope-claude.test.ts
  - ADR-0002
supersedes: 
seal: sha256:b8fc0a10b8f47859a2153a37d4e85c96adb48deae4a4a191ac2d4f250690f35b
---

CAP-059 implemented by the mid software engineer (subtask cap-059-dev). Branch `grugops/ticket-to-pr-CAP-059`, cut from local main 1c360d5, head fd2dc45. Two commits, both ending with the Co-Authored-By line:
- f9e3207 test(lint): pin the .claude/ lint ignore and anchored scope (CAP-059). New test/lint/scope-claude.test.ts (T1).
- fd2dc45 build(lint): ignore the root .claude/ agent worktrees (CAP-059). eslint.config.js (T2).

Files: eslint.config.js (global ignores object only: now `dist/`, `coverage/`, `test/fixtures/`, `tools/grugops/`, `.claude/`, in prettier multi-line form; +9 -1 lines, no comment or rule touched); test/lint/scope-claude.test.ts (new, 29 lines). test/lint/scope.test.ts unedited. package.json and package-lock.json unchanged (empty diff main..HEAD).

## Criteria and evidence
1. PASS. `.claude/worktrees/agent-x/src/core/model/a.ts` and `.claude/x.js` are `isPathIgnored` true. Red first: on main's config, vitest on the new file gave 2 failed, 7 passed (both criterion 1 cases failed). With the entry: green.
2. PASS. `src/core/model/x.ts`, `src/cli/x.ts`, `test/lint/scope.test.ts`, `tools/capdesk-probe/x.js`, `claude/x.ts`, `src/.claude/x.ts`, `.claude-x/y.js` are all false (`it.each` table, 7 cases). Existing scope.test.ts cases pass unedited: `npx vitest run test/lint` = 10 files, 214 tests passed.
3. PASS (recorded run, not a CI test). Probe: `git worktree add --detach .claude/worktrees/cap059-probe HEAD` inside my worktree (78 .ts files in it; `git status` stayed clean because the exclude lives in the common git dir). With the entry: `npm run lint` exit 0; `npx eslint . --format json` exit 0, 73 files, 0 with a root-relative path under `.claude/`. Control (config restored to main's version, probe present): JSON exit 1, 146 files, 73 under `.claude/worktrees/cap059-probe/` (so the probe is seen without the entry). Config restored afterwards (`git checkout -- eslint.config.js`, diff vs main is the intended 9+/1-). Probe removed with `git worktree remove --force`; `git worktree list` no longer shows it; never committed.
   Method note (deviation, no effect on result): my engineer worktree itself sits under the main checkout's `.claude/worktrees/`, so every absolute `filePath` contains `/.claude/`, and the criterion's literal check ("no filePath contains /.claude/") is trivially false here. I checked paths relative to the worktree root (the repository root for this config) instead. A reader running it in a checkout whose root is not itself under a `.claude/` folder gets the literal check. For the control I copied main's config over the file and restored it with git checkout instead of `git stash push`, to keep the shared stash stack untouched.
4. PASS. `npm run lint` 0, `npm run typecheck` 0, `npm test` 0 (1073 tests), `npm run build` 0; `node scripts/check-licences.mjs` 0; `npx prettier --check eslint.config.js test/lint/scope-claude.test.ts` clean. Vitest JSON: total 1073, passed 1073, failed 0, pending 0, todo 0, so skip count 0; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` printed "No findings." (exit 0). `git diff main..HEAD -- package.json package-lock.json` empty. The only eslint.config.js change is the `".claude/"` entry in the global ignores (the other lines of the object are the old four entries, reflowed one per line by prettier).

## Not checked
`npm run lint` in the main checkout with its 51 worktrees (heap-out-of-memory case) was not run; that is the optional post-merge check for the Orchestrator. CAP-052 rebase interaction not exercised (plan measured it clean). UNKNOWN - verify: the exit 134 itself was not reproduced here.
