---
id: 20261127T221843Z-tech-lead-decision-cd1dbd49
kind: decision
by: tech-lead
at: 2026-11-27T22:18:43.794Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - EPIC-001
  - ADR-0001
  - ADR-0002
  - ADR-0007
  - ADR-0016
  - NFR-01
  - NFR-08
  - NFR-09
  - NFR-12
  - NFR-13
  - memory-bank/plans/tickets/CAP-001.md
supersedes: 
seal: sha256:69ea96a2db2e3eff5a5f16211a447e6950b8fa8556e41afa1c977445b23428d1
---

Tech Lead plan for CAP-001, Toolchain scaffold (Workflow 04 step 2). Level: senior. Adapter: grugops-software-engineer-senior. Sum: 11.

Branch: work on a new branch cut from `grugops/bootstrap-greenfield-capdesk`, for example `grugops/ticket-to-pr-CAP-001`. Never cut it from main. This is the first code in the repo.
Local facts (2026-11-27): Node v26.12.1 and npm 11.20.0 on the dev machine. Both satisfy `>=24.11.0`. The floor and 24.x runs belong to CAP-004.

## Licence blocker and the planned route (see observation 20261127T221752Z-tech-lead-observation-0f542403)
vite 8.4.0 (vitest's peer) hard-depends on `lightningcss`, which is MPL-2.0. As written, the stack fails criterion 3 on the real lockfile. Planned route A: add `vite` `^7.3.8` as a direct devDependency. vitest 5 accepts vite ^6.4, ^7 and ^8. A probe found every one of the 195 packages allowlisted. Route A keeps ADR-0001 and NFR-12 unchanged, with no exception and no runtime change.
It is still a toolchain choice, and toolchain choices belong to the Architect, so the Tech Lead does not ratify it. Recommendation to the Orchestrator: queue the Architect for a one-line ADR-0001 amendment (vite 7.x pin, and why) before the PR opens. Development can start in parallel. If the Architect picks another route, the change is one devDependency line plus the lockfile, and the Tech Lead re-plans.

## Where the change reaches
- Callers in code: none (grep: no code files tracked).
- Consumers of the contract: CAP-004 runs the npm scripts and `node scripts/check-licences.mjs`. CAP-002 runs `capdesk --version`. CAP-005, CAP-006 and CAP-016 build inside the lint, tsconfig and test config. Keep script names and the checker's argument shape exactly as below.
- Config: package.json, lockfile, tsconfig, ESLint, vitest, .gitignore, .gitattributes. Exports: the `bin` and the library `exports` entry.

## Dev tasks
T1. Package, lockfile and repo hygiene: `package.json`, `package-lock.json`, `.gitignore`, `.gitattributes`.
- package.json:
  - name `capdesk`, `"type": "module"`, `engines.node ">=24.11.0"`, `license "FSL-1.1-MIT"`.
  - `bin.capdesk = "dist/cli/index.js"`. `exports["."]` has `types: ./dist/index.d.ts` and `default: ./dist/index.js`.
  - dependencies exactly `yaml ^2.9.1` and `zod ^4.6.7`.
  - devDependencies: the ADR-0016 versions, `@types/node ^24`, plus `vite ^7.3.8` (route A).
  - scripts: `lint` = `eslint .`; `typecheck` = `tsc --noEmit -p tsconfig.json`; `test` = `vitest run --coverage`; `build` = `tsc -p tsconfig.build.json`. The engineer may change the exact flags and records why.
- `.gitignore`: node_modules/, dist/, coverage/.
- `.gitattributes`: `* text=auto eol=lf`. ADR-0016 rule 5 assigns this file to this repo, and no ticket owns it, so it lands here. It is one line.
- G/W/T: Given a fresh clone on Node >=24.11.0, when `npm ci` runs, then it exits 0 and `git diff --exit-code package-lock.json` exits 0.

T2. TypeScript: `tsconfig.json` (typecheck src and test, noEmit) and `tsconfig.build.json` (src only, rootDir src, outDir dist, declaration). Use TS ~6.0.3, `strict`, `noUncheckedIndexedAccess`, module/moduleResolution `nodenext`.
- G/W/T: Given the tree, when `npm run typecheck` runs, then it exits 0.
- G/W/T: Given the tree, when `npm run build` runs, then it exits 0 and writes `dist/cli/index.js`, `dist/index.js` and `dist/index.d.ts`, with no test files in dist.

T3. CLI and library entry: `src/cli/main.ts`, `src/cli/index.ts`, `src/index.ts`, `test/cli/main.test.ts`.
- `main.ts` exports `run(argv)` and returns exit code, stdout and stderr. It uses `node:util` parseArgs in strict mode. It reads the version from `new URL('../../package.json', import.meta.url)`, which resolves the same from src and from dist. Do not use a JSON import, because package.json sits outside rootDir.
- `index.ts` is the bin shim. It starts with `#!/usr/bin/env node`, calls run(process.argv.slice(2)), writes the output and sets the exit code. Keep it tiny.
- `src/index.ts` is the library entry. An empty module is fine.
- G/W/T: Given argv `--version`, when run, then stdout is the package.json `version` plus a newline and the exit code is 0.
- G/W/T: Given `--help`, then stdout has a `Usage: capdesk` line, lists no commands, and exits 0.
- G/W/T: Given `--bogus`, then the exit code is 2 and stderr names `--bogus`. ADR-0007 says usage errors exit 2.
- G/W/T: Given no arguments, then help is printed and the exit code is 0. This is an assumption. Record it in the PR.
- Smoke check for criterion 1, recorded in the PR: `npm run build && node dist/cli/index.js --version` prints the version and exits 0.

T4. ESLint flat config: `eslint.config.js`, `test/lint/determinism.test.ts`, `test/fixtures/lint/*.ts`.
- Base config:
  - Global ignores: dist/, coverage/, test/fixtures/.
  - @eslint/js recommended.
  - typescript-eslint type-aware (projectService) on `**/*.ts`.
  - `scripts/**/*.mjs` without type info, with Node globals listed by hand. Do not add the `globals` package: it is not in the ADR-0001 dev list.
- The ADR-0002 section 2 rules come in three tiers:
  - (a) `src/core/**` bans `Date.now`, a no-argument `new Date()`, bare `Date()`, `performance.now`, `Math.random`, `crypto.randomUUID`/`randomBytes`, `process.env`/`argv`/`cwd`, `Intl`, `localeCompare`, `toLocaleString`, `toLocaleDateString` and `fetch`. Imports of `node:os`, http, https, net, dns, tls and dgram are banned.
  - (b) `src/core/{model,context,artifacts}/**` adds bans on `node:fs`, `node:fs/promises`, `node:child_process` and `node:process`.
  - (c) `src/core/model/**` adds bans on `Math.exp`, `Math.log*`, `Math.pow`, `Math.sqrt` and the trig and hyperbolic functions. abs, min, max, floor, ceil, round, trunc and sign stay allowed.
- TRAP: in flat config, a later block that sets the same rule replaces the earlier options. It does not merge them. Build tiers (b) and (c) from shared arrays so they keep the tier (a) bans.
- Floor additions that close trivial bypasses of the same ADR rules:
  - Bare-name twins of the banned `node:` modules (`http`, `fs` and so on).
  - Named imports `randomUUID`, `randomBytes` and `randomInt` from `node:crypto`.
  - Named imports `env`, `argv` and `cwd` from `node:process` in src/core.
- Test cases, using the ESLint Node API on committed fixtures:
  - G/W/T: Given a src/core file that calls `Date.now()`, when linted, then there is an error that names the rule and `Date.now`.
  - G/W/T: Given a src/core file that imports `node:http`, then no-restricted-imports fires.
  - G/W/T: Given a src/core/model file that imports `node:http`, then it still errors. This test guards the trap.
  - G/W/T: Given a src/core/context file that imports `node:fs`, then it errors. Given a src/core/book file that imports `node:fs`, then there is no error.
  - G/W/T: Given a src/cli file that calls `Date.now()`, then no determinism error fires.
  - G/W/T: Given a src/core/model file using `Math.sqrt`, then it errors. Given `Math.floor` there, then there is no error.
  - G/W/T: Given the clean tree, when `npm run lint` runs, then it exits 0, because the fixtures are ignored.
- Mechanics, UNKNOWN - verify. Choice 1: `lintText(code, { filePath: '<root>/src/core/...' })` with a virtual path. typescript-eslint's project service may reject a file that is not on disk. Choice 2: `new ESLint({ ignore: false })` on real fixture files, with globs that also match the fixture mirror path. Pick one that tests the real config file, not a copy, and record it in the PR.
- The literal proof of criterion 2 is manual and goes in the PR. Copy the Date.now and node:http fixtures into `src/core/`. `npm run lint` then exits non-zero and names both files and rules. Remove them, and it exits 0.

T5. Tests and coverage: `vitest.config.ts`.
- v8 coverage, `thresholds.lines: 80`. Include `src/**/*.ts` and `scripts/**/*.mjs`. Tests come from `test/**/*.test.ts`, and fixtures are excluded.
- G/W/T: Given the tree, when `npm test` runs, then it exits 0.
- The proof of criterion 5 is manual and goes in the PR. Add a temporary uncovered module under src/. `npm test` then exits non-zero with the threshold message. Remove it.
- Record the skip-count command that works for the gate. The candidate is `npx vitest run --reporter=json`, reading `numPendingTests + numTodoTests`.

T6. Licence and dependency gate: `scripts/check-licences.mjs`, `test/scripts/check-licences.test.ts`, and `test/fixtures/licences/{gpl,extra-dep,no-licence}/package.json` plus `package-lock.json`. Use synthetic package names only.
- Command shape: `node scripts/check-licences.mjs [<lockfile>]`. The default lockfile is `./package-lock.json`. The checker reads the `package.json` next to the lockfile for the dependency check.
- Check every `packages` entry except the root key `""`. The root carries our own FSL-1.1-MIT, which is not on the allowlist. The licence must be exactly one ADR-0001 allowlist id.
- A missing licence or an SPDX expression fails closed. An expression needs an ADR, and none exists in today's tree.
- Report every offender as `<path> <version> <licence>`, sorted by code unit, and exit 1. A clean run exits 0. Export the check functions and guard main with `import.meta.main` so unit tests are covered.
- G/W/T (criterion 3): Given the gpl fixture with a `GPL-3.0-only` package, when run, then it exits non-zero and names the package and the licence.
- G/W/T: Given the real lockfile, then it exits 0.
- G/W/T: Given the no-licence fixture, then it exits non-zero and names the package.
- G/W/T: Given the root entry licensed FSL-1.1-MIT, then it is not reported.
- G/W/T (criterion 4): Given the extra-dep fixture whose package.json dependencies are yaml, zod and a third package, then it exits non-zero and names the extra one. Given dependencies with zod missing, then it exits non-zero and names zod.

## Commands to record in the PR for the AGENTS.md Scribe
Record each command that worked, with its exit code: `npm ci`, `npm run lint`, `npx eslint <file> --fix`, `npx prettier --write <file>`, `npm run typecheck`, `npm test`, `npx vitest run <file>`, the skip-count command, `npm run build`, `node dist/cli/index.js --version`, `node scripts/check-licences.mjs` and `rm -rf dist coverage`. Write UNKNOWN - verify for any that did not work, such as single-file typecheck.

## Scores
- F1 files touched = 2. The plan lists about 20 files: 7 config/hygiene, 4 src, 3 test files, 1 script, and fixtures (lint, plus 3 licence fixture directories). That is 6 or more.
- F2 spec completeness = 1. Files and Given/When/Then are known. The approach is open in two details: the lint-fixture mechanics under type-aware parsing (UNKNOWN - verify, two choices named) and the vite pin waiting on Architect ratification. This is not 2: route A is verified and breaks no ADR.
- F3 risk surface = 2. Tags: test integrity (it sets the coverage threshold and the gate commands every later ticket relies on), security (the NFR-08 network-ban lint rules and the NFR-12 licence gate), config, and public interface (bin and exports).
- F4 novelty = 2. Precedent file: none. It is the first code in the repo, and it brings the whole new dependency tree.
- F5 test burden = 2. New fixtures (lint sources and synthetic lockfiles), checks through the ESLint API and through child processes, plus manual proofs.
- F6 blast radius = 2. grep finds 0 code callers. But the ESLint per-directory rules, tsconfig and npm scripts are the shared contract across all src/core modules. Five tickets name CAP-001 as a dependency: CAP-002, CAP-004, CAP-005, CAP-006 and CAP-016.
- Sum 11. Mapping rule 6 (8-12) gives senior. Rule 7 (F3 = 2) also holds. There is no SPLIT_REQUIRED: size M, and the files are mostly small config files, so one PR is fine.

## Scope, dropped options, floor
- Scope: the ticket's scope plus the repo `.gitattributes` (ADR-0016 rule 5) and the vite 7 dev pin (route A).
- Dropped:
  - CI workflow (CAP-004).
  - `format` and `format:check` scripts and a Prettier config. The defaults are enough, and `npx prettier` covers it.
  - eslint-config-prettier and the `globals` package. They are not in the ADR-0001 list.
  - SPDX expression parsing.
  - Coverage thresholds on branches, functions and statements. The ticket and criterion 5 name lines.
  - `--json` on `--version`.
  - `private`/`files` fields and a LICENSE file (O-7, M7).
  - A bundler, tsx or ts-node.
  - An npm alias script for the licence check.
  - Bans on dynamic `import()` and `createRequire` bypasses. These are flagged to Security/NFR as a residual.
- Floor, never cut:
  - The licence gate fails closed: a missing or unknown licence fails, and all offenders are reported.
  - The root entry is skipped only by key `""`.
  - The network bans hold in every src/core tier, and the trap test proves it.
  - The real lockfile passes.
  - Fixtures are synthetic. There is no real portfolio data anywhere.
  - CLI usage errors are readable and exit 2.
  - Every acceptance criterion is proven, automated or recorded in the PR.

## Flags for other roles
- NFR-01 "Verified by" still says "Node 22/24/26". ADR-0016 changed this to 24.11.0/24.x/26.x. Owner: Architect or BA/PM.
- ADR-0016's tool table and the NFR-12 evidence line need the lightningcss fact recorded (Architect, with the route A ratification).

The ticket stays in Ready for Dev. The Orchestrator makes the pull.
