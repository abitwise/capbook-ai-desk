---
id: 20261127T225939Z-tech-lead-decision-fe34970e
kind: decision
by: tech-lead
at: 2026-11-27T22:59:39.031Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - NFR-08
  - NFR-09
  - NFR-12
  - eslint.config.js
  - scripts/check-licences.mjs
  - tsconfig.json
  - test/scripts/check-licences.test.ts
  - test/lint/determinism.test.ts
supersedes: 
seal: sha256:0b1b1a663d6e8e172249055066f8a428e80c961d0b411e3d7dda096e511e01be
---

Move: re-plan

Answers failed-attempt note 20261127T225557Z-orchestrator-failed-attempt-799d3842 (Cause: gate). It names QE verdict 20261127T225459Z-qe-e2e-observation-c7ddc90e. Tech Lead, subtask cap-001-tl2, 2026-11-27.

Gate-failure stop: `checkpoints.exhaust_self_fix_budget` is absent from `.grugops/factory.config.json`, so it takes the default `block`. This move is not carried out until a named human confirms it. The ticket stays in `Blocked`, and step 16 waits for a `Confirmed: yes` finding that names this note.

## Why re-plan
- None of the three blocking gaps is a level problem. The senior engineer met every criterion and floor item as the step 2 plan wrote them down. The gaps sit where my plan's T6 Given/When/Then cases were thin: they covered `dependencies` only, and they never named a lockfile that has no `packages` map. The `tools/` ignore became a review item only after the plan, through ADR-0002 gf-arch6. So the plan is what needs fixing, and the level does not.
- No design is open. ADR-0001, ADR-0002 rule 2 (gf-arch6) and NFR-09/NFR-12 already state each fix. An Architect pass and a split are not needed. The work is small, and it lands on the same branch.
- Move count for CAP-001 before this note: 0. The step 2 plan note 20261127T221843Z-tech-lead-decision-cd1dbd49 carries no `Move:` line. After this note, the one other move is spent and the escalation is still unspent. The next block on CAP-001 can therefore take only `Move: escalate` (senior has no level above it, so in practice a human stop) or a hand-off.

## Branch and commits
- Work on `grugops/ticket-to-pr-CAP-001`, on top of 7a2f0e4. Keep the QE test commit and do not rewrite history. Add new commits only. Do not push, and do not open a PR (`open_pr: block`).
- Every test in 73fc22e and 7a2f0e4 stays green and unedited. That includes test/scripts/check-licences-qe.test.ts and test/lint/determinism-breadth.test.ts. Their `licenceProblems({ packages: ... })` calls pass no `lockfileVersion`. That is why the version check goes in `check()` and not in `licenceProblems` (see T2).
- Rebase surface: `grugops/ticket-to-pr-CAP-005` was cut from 73fc22e. It edits eslint.config.js: it adds the `syntax` parameter to `tier()`, adds `modelSyntax`, and adds `syntax: modelSyntax` to the model tier call. Do not touch `tier()`, `modelProperties` or the model tier's `properties`/`syntax` lines. Make the glob change to the `files:` values only.

## Dev tasks
T1. Narrow the lint ignore (QE gap 1, ADR-0002 rule 2 "Lint scope", gf-arch6). File: `eslint.config.js`, and a new test file `test/lint/scope.test.ts`.
- In the global ignores, change `"tools/"` to `"tools/grugops/"`, and update the comment above it. No other ignore changes.
- G/W/T: Given the real config, when `new ESLint({ cwd: root }).isPathIgnored('<root>/tools/grugops/note.js')` runs, then it is true.
- G/W/T: Given the real config, when `isPathIgnored('<root>/tools/capdesk-probe/x.js')` runs, then it is false.
- G/W/T: Given the clean tree, when `npm run lint` runs, then it exits 0. QE confirmed this with a scratch config.

T2. Make the licence gate fail closed on the lockfile's shape (QE gap 2, plan floor "the licence gate fails closed", NFR-12). Files: `scripts/check-licences.mjs`, `test/scripts/check-licences.test.ts`, and new fixtures `test/fixtures/licences/no-packages/{package.json,package-lock.json}` and `test/fixtures/licences/lockfile-v1/{package.json,package-lock.json}`. Use synthetic names, with yaml and zod in `dependencies`, so that only the lockfile problem shows.
- `licenceProblems(lock)`: when `lock.packages` is missing, null, an array or not an object, return the single problem `lockfile has no packages map`. Do not treat it as `{}`. A package entry that is not an object is reported with the shown licence `(none)` and does not crash.
- `check()`: before the licence check, add a problem `lockfile not supported: lockfileVersion <value>, need 2 or 3` when `lockfileVersion` is not 2 or 3. That covers missing, 1, and an unknown future version, which fails closed until someone looks at it.
- G/W/T: Given the no-packages fixture (`{"lockfileVersion": 3}` and no `packages`), when `node scripts/check-licences.mjs test/fixtures/licences/no-packages/package-lock.json` runs, then it exits 1 and stderr names the missing packages map.
- G/W/T: Given the lockfile-v1 fixture (`lockfileVersion: 1`, with one package only under `dependencies`), when it runs, then it exits 1 and stderr names lockfileVersion 1.
- G/W/T: Given `licenceProblems({})`, then it returns `["lockfile has no packages map"]`. Given `licenceProblems({ packages: [] })`, then the result is the same.
- G/W/T: Given the real lockfile (v3, 195 packages), then it still exits 0.

T3. Check every runtime-dependency field (QE gap 3, NFR-09, criterion 4 "a third runtime dependency"). Files: `scripts/check-licences.mjs`, `test/scripts/check-licences.test.ts`, and a new fixture `test/fixtures/licences/optional-dep/{package.json,package-lock.json}`.
- Keep the signature `dependencyProblems(pkg)`. It already receives the whole package.json.
- Also read `optionalDependencies`, `peerDependencies`, `bundleDependencies` and `bundledDependencies`.
  - The two map fields must be absent, or hold only names in `RUNTIME_DEPENDENCIES`.
  - The two bundle fields must be absent, or be an array of names in `RUNTIME_DEPENDENCIES`.
  - Report anything else as `dependency not allowed (<field>): <name>`. A non-array bundle value, `true` included, is reported as `dependency not allowed (<field>): <value as JSON>`. That fails closed. Lifting it needs an ADR.
  - `dependencies` keeps today's lines, so the existing test expectations hold.
  - `devDependencies` is not checked here. The licence check covers it.
- G/W/T: Given the optional-dep fixture (yaml and zod in `dependencies`, plus `optionalDependencies: { "fixture-extra-opt": "^1" }`), when the checker runs, then it exits 1 and names `fixture-extra-opt` and `optionalDependencies`.
- G/W/T: Given `dependencyProblems({ dependencies: {yaml, zod}, peerDependencies: { "fixture-peer": "^1" } })`, then it names `fixture-peer`. Given `peerDependencies: { zod: "^4" }`, then it returns no problem.
- G/W/T: Given `bundleDependencies: true`, then there is one problem naming the field. Given `bundledDependencies: ["fixture-bundled"]`, then it names `fixture-bundled`.

T4. Readable failure when a file is missing or unreadable (QE item 5, folded in: same function and floor as T2). Files: `scripts/check-licences.mjs` and `test/scripts/check-licences.test.ts`.
- In `main()` or `check()`, catch a failure to read or parse the lockfile or the package.json next to it. Return exit 1 with one stderr line, `check-licences: cannot read <path>: <reason>`, instead of a stack trace. Exit 1 stays the only failure code, because CAP-004 tests for non-zero.
- G/W/T: Given `main(['test/fixtures/licences/does-not-exist/package-lock.json'])`, then the code is 1 and stderr starts with `check-licences: cannot read` and names the path.
- G/W/T: Given a lockfile whose directory has no package.json (use a temp dir under the OS tmpdir, written by the test and removed after), then the code is 1 and the package.json path is named.

T5. Close the trivial NFR-08 lint bypasses QE found (QE item 4, the first two bullets, folded in). Files: `eslint.config.js`, `tsconfig.json` and `test/lint/determinism.test.ts`, plus new fixtures `test/fixtures/lint/global-this-fetch.ts` and `test/fixtures/lint/date-now.mts`.
- Add `globalThis` and `global` to `coreGlobals` with the message "No access to the global object in src/core; values are passed in (ADR-0002, NFR-08)." This closes `globalThis.fetch`, `globalThis.Date.now()` and any alias such as `const g = globalThis`. No src/core code needs the global object. It is one entry each in the shared array, so every tier inherits it.
- Widen the four `files` globs that read `**/*.ts` or `src/core/...*.ts` (the type-aware block and the three tier calls) to `{ts,mts,cts}`. Add `src/**/*.mts` and `src/**/*.cts` to the `tsconfig.json` include, so the project service finds such files.
- G/W/T: Given `globalThis.fetch("x")` linted as `src/core/model/x.ts`, then `no-restricted-globals` fires. Given the same text as `src/cli/x.ts`, then it does not fire.
- G/W/T: Given `Date.now()` linted as `src/core/x.mts`, then `no-restricted-properties` fires and names `Date.now`. Today this file gets "no matching configuration".
- G/W/T: Given the clean tree, when `npm run lint` and `npm run typecheck` run, then both exit 0.
- UNKNOWN - verify: whether `lintText` with a virtual `.mts` path works under `disableTypeChecked`, as the `.ts` path already does. If it does not, lint a real `.mts` fixture copied into a temp dir under src/core inside the test, and remove it in `afterEach`. Record which one was used.
- These two closes are floor additions in the same class as the CAP-001 additions that gf-arch6 ratified. They go to the Architect to ratify in the ADR-0002 rule 2 floor list. They ban more and relax nothing.

Gate after the fix (Workflow 05): `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` (lines >= 80), `npm run build`, `node scripts/check-licences.mjs` (exit 0), and the skip count from `npx vitest run --reporter=json --outputFile=<file>`. Publish the new commit ids, the results and any changed commands as `observation` notes in cap-001. Then move CAP-001 to In Review for QE/E2E, per Workflow 04, or report that the move is needed.

## Where the change reaches
- Callers: tests only. `scripts/check-licences.mjs` exports are imported by the two test files under test/scripts. Nothing in src/ imports it.
- Consumers of the contract:
  - CAP-004 runs `node scripts/check-licences.mjs` and the npm scripts. The command shape and exit codes are unchanged.
  - CAP-005, CAP-006 and CAP-016 lint under eslint.config.js. The fix adds bans and relaxes none.
  - The CAP-005 branch edits the same file (see the rebase surface above).
- Config: eslint.config.js and tsconfig.json. No package.json or lockfile change.

## Scores (the fix tasks T1-T5)
- F1 files touched = 2. The tasks touch 12 files: eslint.config.js, tsconfig.json, scripts/check-licences.mjs, test/scripts/check-licences.test.ts, test/lint/determinism.test.ts, the new test/lint/scope.test.ts, the 6 new licence fixture files and 2 new lint fixtures. That is 6 or more.
- F2 spec completeness = 1. The files, changes and Given/When/Then cases are all named. One mechanic is open: linting a virtual `.mts` path, which is UNKNOWN - verify with a fallback named.
- F3 risk surface = 2. Tags: security (the NFR-08 network-ban lint and the NFR-12 licence gate), test integrity (the gate every later ticket relies on), config.
- F4 novelty = 0. Precedent files on the branch have the same shape: scripts/check-licences.mjs, test/scripts/check-licences.test.ts, test/lint/determinism.test.ts and eslint.config.js. No new dependency.
- F5 test burden = 2. New fixtures (3 lockfile fixture directories and 2 lint fixtures), plus the ESLint API and child-process checks.
- F6 blast radius = 2. grep finds 0 src callers. But eslint.config.js is the shared lint contract for every src/core module, the CAP-005 branch edits the same file, and the checker is CAP-004's CI gate.
- Sum 9. Mapping rule 6 (8-12) gives senior, and rule 7 (F3 = 2) holds. There is no SPLIT_REQUIRED: one PR, the same branch. This is the step 2 level, so it is not an escalation.

Level: senior. Adapter: grugops-software-engineer-senior.

## Scope, dropped options, floor
- Scope: QE gaps 1, 2 and 3, plus QE items 4 (globalThis and .mts/.cts only) and 5.
  - Why 4 and 5 fold in: both break the step 2 floor ("the network bans hold in every src/core tier", "the licence gate fails closed") or its readable-errors rule.
  - Each is a few lines in a file this fix already edits.
  - Security/NFR comes next and owns NFR-08. An open `globalThis.fetch` bypass would likely block CAP-001 a second time, and by then the re-plan is spent.
- Dropped, each to a follow-up and not this fix:
  - QE item 4, third bullet: dynamic `import()` and `createRequire` bypasses. They were already dropped at step 2, and closing them needs a new ban class (for example `node:module`, or `ImportExpression` selectors), which is an ADR-0002 change. Security/NFR rates the residual. If it must close, the Architect amends ADR-0002, and BA/PM cuts a ticket, or CAP-005/CAP-006 carries it under that amendment.
  - QE item 6: the esbuild@0.28.2 postinstall that npm `allowScripts` does not approve. This is a supply-chain decision (approve, deny or leave it), not a code fix. Security/NFR assesses it now. A config change it asks for (an npm `allowScripts` entry, or `--ignore-scripts` in CI) lands in CAP-004 or under an ADR-0001 amendment.
  - QE item 7: `npm pack` ships 565 files. The `files` field was dropped on purpose to the publishing decision (O-7, M7). CAP-049 already assumes a `files` field for dev tooling. No action now. BA/PM should make sure an M7 ticket owns `files`.
  - The `**`/`**=` model-tier ban. ADR-0002 gf-arch7 says the CAP-001 review "may" land it. The CAP-005 branch already carries it (aa5998f). Landing it here would make a sure conflict in `tier()`, so CAP-005 keeps it.
  - The human-only gate items (the skip-integrity registry `.grugops/test-skips.md` is missing; `main` is unprotected on the host). They are not agent-fixable. The Orchestrator raises them with the owner.
- Floor, never cut:
  - The gate fails closed on a missing packages map, an unsupported lockfileVersion, a non-object entry, any extra runtime-dependency field and an unreadable file. Every problem is listed, sorted, and exits 1.
  - The real lockfile still exits 0.
  - Every existing test, the QE commit included, stays green and unedited.
  - Fixtures are synthetic.
  - No lint ban is relaxed.

## Security/NFR trigger: confirmed
Run Security/NFR after the fix and after QE/E2E re-passes, before CAP-001 leaves review (In Review -> In Security/NFR). Reasons:
- CAP-001 brings in the whole supply chain: 195 packages, one install script that npm has not approved (esbuild), and the vite 7 pin.
- It brings in the NFR-12 licence gate, whose NFR file says "security-nfr checks at the gate".
- It brings in the NFR-08 network-ban lint. NFR-08's owner is security-nfr, and the dynamic import()/createRequire bypasses stay open on purpose as a residual for that role to rate.
- It adds the public `bin` and `exports` surface.

## Flags for other roles
- Architect: ratify the T5 floor additions (`globalThis` and `global` in `coreGlobals`, and the `{ts,mts,cts}` globs) in the ADR-0002 rule 2 floor list.
- Architect or BA/PM, carried over from step 2: NFR-01 "Verified by" still says Node 22/24/26.
- Orchestrator: wait for the human's yes or no on this move before re-queuing the senior engineer (step 16).
