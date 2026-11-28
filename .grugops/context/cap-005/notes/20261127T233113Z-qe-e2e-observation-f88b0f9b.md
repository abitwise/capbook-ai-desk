---
id: 20261127T233113Z-qe-e2e-observation-f88b0f9b
kind: observation
by: qe-e2e
at: 2026-11-27T23:31:13.985Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
  - package.json
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:22d2a5142c6e577c89270ae0f25636e28dc40feb4303ea8fa7db3931c5722843
---

CAP-005 QE re-review gate run (Workflow 04 step 12, Workflow 05), subtask cap-005-qe2. These are recorded results. They are not a gate stamp, because this host has none.

Environment: Linux, isolated worktree, branch grugops/ticket-to-pr-CAP-005. Reviewed commits 73c3bc8..685848f (base CAP-001 73c3bc8). The gates ran on the whole tree.

Run 1, at 685848f, after `rm -rf node_modules dist coverage`:
- `npm ci`: exit 0, 0 vulnerabilities. npm prints the informational warning that the esbuild 0.28.2 postinstall is not covered by allowScripts (rated under CAP-001, gf-arch11).
- `npm run lint`: exit 0.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 15 files, 356 passed. Coverage: statements 96.5%, branches 94.91%, functions 100%, lines 96.96% (threshold lines 80). src/core/model is fully covered. The only uncovered lines are scripts/check-licences.mjs 166-169 and src/cli/main.ts 37.
- `npm run build`: exit 0.
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx vitest run --reporter=json`: total 356, passed 356, failed 0, pending 0, todo 0.
- `npx vitest run test/lint`: 4 files, 157 passed. determinism-breadth.test.ts has 92 cases.
- `TZ=Pacific/Kiritimati LANG=de_DE.UTF-8 LC_ALL=de_DE.UTF-8 npx vitest run test/core`: 144 passed.
- `git diff 73c3bc8 685848f -- package.json package-lock.json src/index.ts`: empty.
- `grep -rn eslint-disable src`: no hits.

Run 2, at 0224a22 (685848f plus the QE test commit), without a reinstall:
- lint 0, typecheck 0, build 0, check-licences 0.
- `npm test`: exit 0. 17 files, 391 passed. Coverage unchanged.
- `npx vitest run --reporter=json`: 391/391 passed, 0 pending, 0 todo.
- `npx prettier --check` on both new test files: exit 0.

Skip count N = 0, measured two ways:
- vitest json reports 0 pending and 0 todo;
- a grep of test/ (fixtures excluded) for .skip, .only, .todo, xit, xdescribe, xtest, skipIf and runIf finds nothing.

`node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`, run from the main checkout: exit 0, "No findings." The registry file now exists, so the earlier exit 2 (missing registry) is resolved.

Not run: host-protection, trace-render and state-check (these are Orchestrator steps). The Node 24.11.0 floor and macOS are UNKNOWN - verify until CAP-004's CI matrix runs.
