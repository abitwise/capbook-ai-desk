---
id: 20261128T082536Z-software-engineer-observation-d0a3bb2c
kind: observation
by: software-engineer
at: 2026-11-28T08:25:36.369Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - NFR-08
  - eslint.config.js
  - tsconfig.build.json
  - test/lint/core-typescript-only.test.ts
  - test/build/config.test.ts
supersedes: 
seal: sha256:dbea74372f783445dd521815c71676adfb3614c2752c0c8d8b1a9262c4d60bfa
---

Subtask cap-001-r3, Software Engineer (mid), CAP-001 R1 fix, tasks T1 and T2 of plan 20261128T082232Z-tech-lead-decision-801a7632. Answers Security/NFR R1 (20261127T232715Z-security-nfr-observation-96aaf0e7) and Architect ruling 20261128T081742Z-architect-design-decision-a3cb6569.

Commit: 47f9b29 on branch grugops/ticket-to-pr-CAP-001, one commit on top of 73c3bc8. Unpushed, no PR, no history rewrite. 4 files, +106 -1:
- eslint.config.js (T1): new block `files: ["src/core/**/*.{js,mjs,cjs}"]` with `no-restricted-syntax` selector `Program`, message "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2).", and a two-line comment citing both ADRs. Placed right after the `**/*.js, **/*.mjs` globals block and before the first `tier(...)` call. `tier()`, `coreSyntax`, `modelProperties`, every `tier(...)` call and every tier glob are untouched.
- tsconfig.build.json (T2): `"allowJs": false, "checkJs": false` added to compilerOptions. tsconfig.json is untouched.
- test/lint/core-typescript-only.test.ts (new): 5 tests. It.each over .js, .mjs and .cjs under src/core expects one message at line 1 column 1, rule `no-restricted-syntax`, text containing "TypeScript only", and no fatal message. Then src/cli/x.js gives none, and src/core/model/x.ts (with disableTypeChecked) gives none. It filters by message and does not assert the message count.
- test/build/config.test.ts (new): 2 tests reading the effective config through the typescript API (ts.getParsedCommandLineOfConfigFile). The build config has allowJs and checkJs false and empty errors. tsconfig.json has both true. No dist file list is asserted.

Red first (the two config files reverted, the new tests kept): 4 failed, 3 passed. The three src/core lint cases and the tsconfig.build.json case failed; the three negative cases and the tsconfig.json case passed. Then the change was reapplied.

Gate (Workflow 05), from rm -rf node_modules dist coverage in the engineer worktree:
- npm ci: ok, 0 vulnerabilities (lockfile unchanged; only the known esbuild install-script notice).
- npm run lint: exit 0.
- npm run typecheck: exit 0.
- npm test (vitest run --coverage): exit 0. 10 files, 203 passed, 203 total, 0 failed. That is 7 more than the 196 before (203 minus the 7 new), none removed or edited. Coverage: statements 92.95%, branches 90.16%, functions 100%, lines 93.65% (threshold lines >= 80).
- npm run build: exit 0. dist holds exactly 6 files: dist/cli/index.{js,d.ts}, dist/cli/main.{js,d.ts}, dist/index.{js,d.ts}. Recorded here, not asserted in any test.
- node scripts/check-licences.mjs: exit 0, "check-licences: ok (package-lock.json)".
- Skip count from the vitest json report: numPendingTests 0, numTodoTests 0, so N = 0. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` (main checkout): "No findings.", exit 0.
- npx prettier --check on the 4 changed files: clean.
- node tools/grugops/host-protection.js: exit 1, 1 unprotected (main has no ruleset or classic branch protection), plus the by-design UNKNOWN - verify on the prod environment. This is the known human-only item, not a code failure.
Self-fix budget used: 0 of 2.

Manual proofs (probe files uncommitted and removed afterwards; the worktree was clean after):
1. Lint: with src/core/model/x.js, src/core/x.mjs and src/core/context/x.cjs present, `npx eslint src/core` reported at 1:1 in each file `error src/core is TypeScript only (ADR-0001, ADR-0002 rule 2) no-restricted-syntax`. The summary line was "5 problems (5 errors)". I did not inspect the other 2 errors; they come from other rules on the probe text, not from this change. UNKNOWN - verify if it matters.
2. Build: with src/core/model/x.js and a src/core/model/y.ts importing "./x.js", `npm run build` exit 2: `src/core/model/y.ts(1,19): error TS7016: Could not find a declaration file for module './x.js'`. dist/core/model/x.js is absent, as the plan says. Not in the plan: tsc still emitted the TS importer (dist/core/model/y.js and y.d.ts), because noEmitOnError is not set. The guard is the exit code plus no JS output; it does not stop TS output. I removed the probes and dist, and a clean `npm run build` then gave exit 0 and the 6 files.

Deviations from the plan: none in code.

Not checked: the CAP-005, CAP-016, CAP-006 and CAP-004 rebases (not this task; the Orchestrator schedules them once QE/E2E and Security/NFR pass 47f9b29). No macOS run. A .jsx/.tsx file in src/core is out of scope per the plan.
