---
id: 20261127T222622Z-software-engineer-observation-895e2520
kind: observation
by: software-engineer
at: 2026-11-27T22:26:22.406Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - ADR-0016
  - NFR-08
  - NFR-09
  - NFR-12
  - package.json
  - eslint.config.js
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:ceb7b74eed854c2f000239fae35fdc4353c7c1178cb64220765046641fd3c48f
---

(Published as observation, not artifact-ref: note.js requires gate_run and content_hash for an artifact-ref, and no gate stamp exists on this install.) CAP-001 implemented (Software Engineer, senior). Branch `grugops/ticket-to-pr-CAP-001` in worktree `.claude/worktrees/agent-a88fde655260fc227`, cut from `grugops/bootstrap-greenfield-capdesk` at 94157d0. Commit 73fc22e. Not pushed, no PR (open_pr is a human checkpoint).

Files (all new):
- Package and hygiene: package.json, package-lock.json (lockfile v3, 195 non-root packages), .gitignore, .gitattributes.
- TypeScript: tsconfig.json (src, test, scripts/*.mjs with checkJs, vitest.config.ts; noEmit), tsconfig.build.json (src -> dist, declarations).
- CLI and library: src/cli/main.ts (`run(argv)` -> {code, stdout, stderr}), src/cli/index.ts (bin shim), src/index.ts (empty library entry).
- Lint: eslint.config.js.
- Tests: vitest.config.ts.
- Licence gate: scripts/check-licences.mjs. It exports licenceProblems, dependencyProblems, check and main. Main is guarded by import.meta.main.
- Tests: test/cli/main.test.ts (5), test/lint/determinism.test.ts (6), test/scripts/check-licences.test.ts (12).
- Fixtures (synthetic names only): test/fixtures/lint/{date-now,node-http,node-fs,math-sqrt,math-floor}.ts and test/fixtures/licences/{gpl,extra-dep,no-licence}/{package.json,package-lock.json}.

Contract kept for CAP-002/004/005/006/016: the script names are lint, typecheck, test and build. The checker shape is `node scripts/check-licences.mjs [<lockfile>]`. The bin is dist/cli/index.js. The library entry is dist/index.js with dist/index.d.ts.

Criteria map:
1. Fresh-install gate sequence exits 0, and `node dist/cli/index.js --version` prints 0.0.0. Shown by the commands in the observation note.
2. Automated by test/lint/determinism.test.ts. Also proven by hand with `npm run lint`, recorded in the observation note.
3. test/scripts/check-licences.test.ts: the gpl fixture exits 1, and the real lockfile exits 0.
4. Same test file: extra-dep exits 1 and names fixture-third-dep. A missing zod is named.
5. Proven by hand, recorded in the observation note.
