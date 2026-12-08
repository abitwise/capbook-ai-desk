---
id: 20261208T123426Z-tech-lead-decision-7d62c2ea
kind: decision
by: tech-lead
at: 2026-12-08T12:34:26.909Z
verified_by: 
confidence: high
refs:
  - CAP-130
  - memory-bank/plans/tickets/CAP-130.md
  - package.json
  - package-lock.json
supersedes: 
seal: sha256:55244db8c80f465752d8be17a407995387cea22f12f789e718e5755c438b12dc
---

# cap-130-tl: CAP-130 plan, sum 2, level mid (grugops-software-engineer-mid)

Inputs, read-only: CAP-130 (Ready, XS, P2, DoR PASS); Architect ruling gf-arch89 85607111; brief 647867b9; BA/PM note gf-plan-node26 9c68c7b5; Orchestrator brief d6d371bf; AGENTS.md:64 and "Dependency updates"; `main` at c9da2dc1, which contains the CAP-126 merge 191b0ac7 (start condition met). No repo file edited; no commit.

## Tech Lead probe (2026-12-08, Linux)
Run in a throwaway copy of `git archive main` (c9da2dc1) under the session scratchpad (`.../scratchpad/cap130-tl/tree`), with `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH`: node v26.14.0, npm 11.21.3, `npm config get min-release-age` = 7 (repo `.npmrc`; no user-level override).
- Registry, read 2026-12-08T12:32:41Z: `@types/node` `latest` = 26.6.11, the newest 26.x, published 2026-11-26T00:49:59.710Z (12 days old). `undici-types` 8.9.0, published 2026-07-24T12:32:56.109Z; it is the only version that satisfies `~8.9.0`. Both MIT.
- Edited `engines.node` by hand, then at 2026-12-08T12:32:51Z ran `npm install -D '@types/node@^26' --package-lock-only --ignore-scripts`. It exited 0 and printed "found 0 vulnerabilities".
- Diff: package.json 2+2 lines (`engines.node` `>=26.13.0`, `@types/node` `^26.6.11`, saved by npm). package-lock.json 9+9 lines, byte for byte the BA/PM probe's set: root devDependency and engines; `node_modules/@types/node` 24.19.4 to 26.6.11 (`sha512-uUyQ2XLE...PROyeeQ==`) with `undici-types` `>=7.24.0 <7.24.7` to `~8.9.0`; `node_modules/undici-types` 7.24.6 to 8.9.0 (`sha512-KTDyRTYX...zp0kQg==`). No other entry changed.
- `npm ci --ignore-scripts`: exit 0, 0 `EBADENGINE` lines. `npm ls @types/node undici-types`: only 26.6.11 and 8.9.0 (vite and vitest dedupe to 26.6.11). `npm audit --audit-level=high`: exit 0, 0 vulnerabilities.
- **R-130-1 answered on the probe: `npm run typecheck` (TypeScript 6.0.3) exits 0 against @types/node 26.6.11.** `npm run lint` exit 0, `npm run build` exit 0, `node scripts/check-licences.mjs` prints `check-licences: ok (package-lock.json)`.
- Not run: the CAP-099 gate and `npm test` (criterion 7). The engineer runs them. This probe is evidence for planning only and replaces no criterion.

## npm version (R-130-2)
npm 11.21.3, the npm in the nvm v26.14.0 install, is acceptable. The ticket asks for "npm 11.20.0 or records its version", and AGENTS.md asks for 11.11.0 or later. Under 11.21.3 the probe wrote exactly the 9 lockfile lines that 11.20.0 wrote, with no extra churn. Criterion 3 still decides. The engineer records `npm -v` and does not swap npm.

## Method (decided)
1. Branch from local `main` at c9da2dc1 or later; it must contain 191b0ac7 (CAP-126). Prefix **every** shell command with `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH`: the nvm default and the plain PATH still give v26.12.1, and shell state does not carry over between calls. Check that `node -v` prints v26.14.0 first.
2. Edit `package.json` `engines.node` by hand: `">=24.11.0"` to `">=26.13.0"`.
3. Resolve with `npm install -D '@types/node@^26' --package-lock-only --ignore-scripts`. Pass no `--min-release-age*` flag and no `--save-exact`. npm writes `^26.X.Y` into package.json and the lockfile. Record the UTC time just before it runs. If a newer 26.x has passed the 7 days by then, npm picks it. That is allowed (Test notes), but the integrity hashes above then no longer apply.
4. Do not touch `node_modules` until criterion 5's reset: `rm -rf node_modules dist coverage && npm ci --ignore-scripts`.

Dropped options:
- `npm pkg set engines.node=...`: equivalent, but the hand edit is simpler to review.
- A plain `npm install` without `--package-lock-only`: needless, because criterion 5 reinstalls from the lockfile.
- An exact pin with no caret: the ticket requires `^26.X.Y`.
- Deleting and regenerating the lockfile, `npm update`, or bumping any other package: churn that fails criterion 3.
- `--min-release-age-exclude` or `--min-release-age=0`: forbidden by criterion 4.
- `engine-strict`, a runtime version check, or a pinned 26.13.0 CI leg: out of scope.
- Swapping npm to 11.20.0: needless, see above.

## Reach (every place the change touches)
- Files: `package.json` lines 9 and 32; `package-lock.json` root (about lines 20 and 31), `node_modules/@types/node` (about 1255-1263) and `node_modules/undici-types` (about 2732-2735).
- Callers: nothing reads `engines`. `git grep` on main for `engines|@types/node|24.11|24.19|undici` across `src test scripts tools .github vitest.config.ts tsconfig*.json eslint.config.js` hits only the prose comment at eslint.config.js:438, which stays correct. `process.versions` is not used in src.
- The type surface changes for every importer of `node:`: 14 src files, 274 test files and 2 scripts. The probe's typecheck, lint and build cover them.
- **Existing-test edits: none.** No test pins `engines`, `@types/node` or `undici-types`. The tests that read package.json or the lockfile (package-private, check-licences*, test-totals*, workflow*) check other fields. Nothing needs the owner's sign-off.

## Never-cut floor
- Release age 7 with no exception. Record the evidence of criterion 4.
- The lockfile diff stays limited to the two entries plus the root (criterion 3). Anything more: stop and report (R-130-2).
- A failed typecheck: stop and report to BA/PM and the Tech Lead. No source, config or ESLint change (R-130-1).
- A high advisory: stop and report to BA/PM (R-130-4). With no network, the audit is `UNKNOWN - verify`, never a pass.
- The gate runs unfiltered in the CAP-099 form; N = 0; no test, skip or config edit (criteria 7 and 8).

## Dev tasks
T0 Baseline at `<base>`, before any edit, under the 26.14.0 PATH.
- Given the branch at `<base>`, when `node -v`, `npm -v`, `npm config get min-release-age` and the CAP-099 gate (1500 s bound) run, then the note records v26.14.0, 11.21.3, 7, and the base test total with N = 0.
- Given the same tree, when `npm audit` runs, then it prints 0 advisories (expected, since CAP-126 is in).

T1 `package.json` `engines.node`.
- Given the hand edit, when `git diff -- package.json` runs, then exactly one line pair changed: `">=24.11.0"` to `">=26.13.0"`.

T2 Resolve `@types/node` and write the lockfile (the method's step 3).
- Given T1, when the command runs, then it exits 0. `git diff --stat` lists only the two files, package.json shows 2+2 lines, and package-lock.json shows 9+9 lines in the root, `node_modules/@types/node` and `node_modules/undici-types` (criteria 1 and 3).
- Given the resolved versions, when `npm view @types/node time --json` and `npm view undici-types time --json` run, then each resolved version is at least 7 days older than the recorded run time, and `git diff <base> -- .npmrc` is empty (criterion 4).
- Given the head files, when the criterion 2 and 3 `node -e` checks run, then the specifier equals `^` plus the lockfile version; `dev: true`, MIT and exactly one entry hold for each package; and the undici-types version satisfies the range in `@types/node`'s dependencies.

T3 Clean install and audit (criterion 5).
- Given `rm -rf node_modules dist coverage`, when `npm ci --ignore-scripts 2>&1 | tee` runs, then it exits 0 and `grep -c EBADENGINE` prints 0. `npm ls @types/node undici-types` shows only the lockfile versions. `npm audit --audit-level=high` exits 0 and plain `npm audit` matches the base.

T4 Gates on the floor line (criteria 6 and 7).
- Given the head tree after the AGENTS.md Build reset, when `npm run typecheck`, `npm run lint`, `npm run build` and `node scripts/check-licences.mjs` run, then each exits 0.
- When the CAP-099 gate runs, then it exits 0. N from `vitest.json` is 0, `skip-integrity.js --skip-count 0` exits 0, `npm test` alone exits 0, and the total equals T0's.

T5 Scope proof and hand-off (criterion 8).
- Given the head commit, when `git diff <base> -- .github .npmrc test vitest.config.ts eslint.config.js tsconfig.json tsconfig.build.json scripts src docs AGENTS.md memory-bank` runs, then it is empty.
- Then commit `chore(deps): CAP-130 ...` on the feature branch, and publish the engineer's note with every output above. Criterion 9 waits for the owner's push.

## Score (complexity rubric)
- F1 files touched = 0: the file list holds 2 files, `package.json` and `package-lock.json`.
- F2 spec completeness = 0: exact files, values, command and Given/When/Then are named, and the probe already reproduced the expected diff.
- F3 risk surface = 1: tags: config (a manifest `engines` field) and a dependency version change. No security tag: both packages are dev-only types, and the Security/NFR lane is not triggered. No test-integrity tag: no test is edited.
- F4 novelty = 0: precedent CAP-126 8b54ae42 (a lockfile-only dependency bump under release age 7 with the same evidence) and CAP-121 (`.npmrc`).
- F5 test burden = 0: no new test; only the existing gates run.
- F6 blast radius = 1: `engines` is the manifest's public install contract, and @types/node is the type surface for 14 src, 274 test and 2 script files that import `node:`. Nothing reads `engines`, and the probe typecheck is green.
- **Sum 2.** Rule 4: a sum of 0-3 with F3 = 1 maps to mid. No SPLIT_REQUIRED (XS, 2 files), no In Design (F2 = 0). **Level mid; adapter `grugops-software-engineer-mid`.**

## Follow-on (not this ticket)
- After the merge, the AGENTS.md scribe removes the "Until CAP-130 lands ..." sentence from AGENTS.md:64 (Orchestrator note c73ff75d).
- After the merge, for the Orchestrator to route: ADR-0016's Status says "Not yet on `main`" (Architect), and NFR-13's evidence says "main still declares 24 until CAP-130" (BA/PM). Both go stale once this merges.
- An owner action, not a block: `nvm alias default 26.14.0` would make new shells use 26.14.0. Until then, use the PATH prefix.

## Owner items
None, apart from the owner's push for criterion 9, as with every merge.
