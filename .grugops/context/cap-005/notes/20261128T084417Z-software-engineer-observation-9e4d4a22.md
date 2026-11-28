---
id: 20261128T084417Z-software-engineer-observation-9e4d4a22
kind: observation
by: software-engineer
at: 2026-11-28T08:44:17.459Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:f32d1a3d72cc0c8ab11c3df2f771294d8143016c8644c10962264b3055e8afaa
---

CAP-005 Workflow 05 gate, subtask cap-005-r4, run once on the final head 9bef2b1 on grugops/ticket-to-pr-CAP-005 (base CAP-001 8b99e6a). These are recorded results, not a gate stamp, because this host has none. Environment: Linux, isolated worktree, after `rm -rf node_modules dist coverage`.

- `npm ci`: exit 0. 144 packages added, 0 vulnerabilities. Informational warning: the esbuild 0.28.2 postinstall is not covered by allowScripts (rated under CAP-001).
- `npm run lint`: exit 0. `grep -rn eslint-disable src`: 0 hits.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 21 files, 437 passed, 0 failed. Coverage: statements 96.66% (145/150), branches 95.27%, functions 100%, lines 97.08% (threshold 80). Uncovered: scripts/check-licences.mjs 166-169 and src/cli/main.ts 37 (branch). src/core/model is fully covered.
- `npx vitest run --reporter=json`: total 437, passed 437, failed 0, pending 0, todo 0.
- `npm run build`: exit 0. `node dist/cli/index.js --version` prints 0.0.0.
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx prettier --check` on the changed files (canonical.ts, num.ts and their tests): clean.
- Skip count N = 0, measured two ways: vitest json reports 0 pending and 0 todo; a grep of test/ (fixtures excluded) for .skip, .only, .todo, xit, xdescribe, xtest, skipIf and runIf finds 0.
- `node tools/grugops/skip-integrity.js <main repo>/.grugops/test-skips.md --skip-count 0`, run from the main repo: exit 0, "No findings."
- Self-fix attempts used: 0 of 2. One formatting slip (prettier on the new canonical test) and one misplaced doc comment in num.ts were fixed before each commit. Neither was a gate failure.

Not run: host-protection, trace-render and state-check (Orchestrator steps). Result for the engineer's part: every check passed. No gate stamp on this host: no verdict stands behind this result.
