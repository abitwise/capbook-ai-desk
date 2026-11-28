---
id: 20261127T235130Z-software-engineer-observation-b4349995
kind: observation
by: software-engineer
at: 2026-11-27T23:51:30.372Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - CAP-001
  - ADR-0016
  - ADR-0001
  - NFR-01
  - NFR-12
  - NFR-13
  - test/ci/workflow.test.ts
supersedes: 
seal: sha256:ab59913d545f546f7cc51c8e31d9eac64b64fbc6fd046b6a67999e187a4a81d1
---

Implementation of CAP-004 (subtask cap-004-dev, Software Engineer mid, 2026-11-27). Plan: 20261127T233820Z-tech-lead-decision-ebc190e3. Not pushed, no PR opened (checkpoints.open_pr: block).

Branch: grugops/ticket-to-pr-CAP-004, cut from grugops/ticket-to-pr-CAP-001 at 73c3bc8 (CAP-001 R1 fix not committed yet; rebase later is conflict-free: CAP-004 touches only .github/ and test/ci/). The CAP-001 branch is untouched.
Head: 388313c  ci(ci): CAP-004 add five-job GitHub Actions gate workflow and structure test (one commit).

Files (2 new, 0 modified):
- .github/workflows/ci.yml
- test/ci/workflow.test.ts (10 tests, none skipped)
`git diff grugops/ticket-to-pr-CAP-001 -- package.json package-lock.json src` is empty. No dependency change.

Workflow as built: name ci; on pull_request (no branch filter) and push to main; permissions contents: read; one job `gates` named `node ${{ matrix.node }} / ${{ matrix.os }}`, timeout 20, fail-fast false, matrix.include exactly {24.11.0, ubuntu-latest}, {24.x, ubuntu-latest}, {24.x, macos-latest}, {26.x, ubuntu-latest}, {26.x, macos-latest}. Steps: checkout, setup node (node-version matrix.node, check-latest true), then seven run steps in order: `npm ci --ignore-scripts`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`, `npm audit --audit-level=high`. No secrets, no GITHUB_TOKEN reference, no pull_request_target.

Action pins (looked up online 2026-11-27 with git ls-remote against the actions' own repositories, and each SHA confirmed to be a real commit through the GitHub commits API; both tags are lightweight tags, so the tag SHA is the commit SHA):
- actions/checkout v7.0.1 = 3d3c42e5aac5ba805825da76410c181273ba90b1 (commit dated 2026-07-17; `v7` points to the same commit). persist-credentials: false.
- actions/setup-node v7.1.0 = 949feb2413d6458794dcd2491c4babbbce0c15c1 (commit dated 2026-10-08; `v7` points to the same commit).
Record tag and SHA in the PR. UNKNOWN - verify: that these v7 releases run on the GitHub-hosted runner images with Node 24.11.0 as the job's tool Node (the first CI run will show it); I did not read the actions' own runtime or release notes.

Deviation from plan: none in scope. Step names in the file: checkout, setup node, install, lint, typecheck, unit, build, licences, audit (as planned). Job id `gates` (the test asserts it is the only job).

Tests (test/ci/workflow.test.ts, `parse` from yaml, reads the real file): one job; the five pairs exactly and fail-fast false; the seven run commands exactly, in order; install before the licence gate (criterion 5 first part, A3); no `npm ci`/`install`/`i` without --ignore-scripts and no `npm rebuild` in any step (criterion 4, A2a); npm scripts named exist in package.json; both actions pinned to a 40-hex SHA, checkout persist-credentials false; on has only pull_request (no branches) and push.branches [main]; permissions equals {contents: read}, no `secrets.` or `GITHUB_TOKEN` text; runs-on and node-version use the matrix, timeout in (0, 30].
Mutation check done by hand (edit workflow, run `npx vitest run test/ci`, restore): `npm ci` without the flag fails 2 tests; dropping one matrix cell fails 1; replacing the checkout SHA with `@v7` fails 1; `pull_request_target` fails 1. File restored byte-identical (test passes 10/10, prettier clean). Not mutated one by one: permissions write, audit level, timeout 60, fail-fast true, check-licences removal; those assertions are exact-equality checks, but I did not run each.

Local failure-path proofs (scratch only, nothing committed):
- Criterion 3 local analogue: an unused variable added to src/cli/main.ts made `npm run lint` exit 1 (`'unusedScratch' is assigned a value but never used`); reverted, tree clean.
- Criterion 5 failure path: a scratch dir holding package.json and a lockfile with only the root entry: `npm ci --ignore-scripts` exits 1, EUSAGE "package.json and package-lock.json ... are in sync", listing Missing packages. So in CI every job stops at install and the licence step does not run.
- Criterion 6 failure path: a scratch dir (outside the repo, lockfile-only install with --ignore-scripts) of lodash@4.17.15: `npm audit --audit-level=high` exits 1, "1 high severity vulnerability" (GHSA-xxjr-mmjv-4gpg). The repository's own audit exits 0, 0 vulnerabilities.
- Criterion 2: the CAP-001 fixture test (test/fixtures/licences/gpl, test/scripts/check-licences.test.ts) already shows the checker exits 1 and names `node_modules/fixture-copyleft-lib 3.1.4 GPL-3.0-only`.
- YAML validity: parsed by the yaml package inside the test (a syntax error would fail it). actionlint and yamllint are not installed, so GitHub's own workflow schema validation is UNKNOWN - verify until the first push.

HUMAN STEPS to prove criteria 1-6 with real runs (an agent cannot push; checkpoints.open_pr is block):
0. Confirm GitHub Actions is enabled on abitwise/capbook-ai-desk (Settings, Actions) and that macOS runner minutes are available. UNKNOWN - verify. The workflow runs from the PR's own head, so it only runs on a branch that contains .github/workflows/ci.yml.
1. Criteria 1, 4 (clean-tree half), 6 (clean half): push grugops/ticket-to-pr-CAP-004 and open a PR (base is the human's choice; a PR to main would also contain the CAP-001 commits, a PR to the CAP-001 branch contains only 388313c). Expect 5 statuses named `node 24.11.0 / ubuntu-latest`, `node 24.x / ubuntu-latest`, `node 24.x / macos-latest`, `node 26.x / ubuntu-latest`, `node 26.x / macos-latest`, each green, each log showing the seven run steps (install, lint, typecheck, unit, build, licences, audit). Check in the install log that no esbuild postinstall output appears. Record the run link and the Node and npm versions each job printed.
2. Criterion 3: from the CAP-004 head, make a throwaway branch (for example grugops/throwaway-CAP-004-lint) that adds `const unusedScratch = 1;` inside a function in src/cli/main.ts, push it, open a throwaway PR against the CAP-004 branch. Expect all 5 jobs red at the lint step, later steps skipped (not cancelled; fail-fast is false). Record the link.
3. Criterion 2: from the CAP-004 head, make a throwaway branch (for example grugops/throwaway-CAP-004-licence) and run `npm install --save-dev --ignore-scripts <name>@<exact version>` for one small dependency-free package whose registry `license` field is outside the ADR-0001 allowlist (MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, CC0-1.0), after checking it with `npm view <name>@<version> license dependencies`. The engineer did not pick the package: it needs a registry lookup of a candidate and a human decision to put it in a public repository. Push, open a throwaway PR against the CAP-004 branch. Expect install, lint, typecheck, unit and build green and the licences step red naming the package. Record name, version and link.
4. Criterion 5 failure half: throwaway branch that replaces package-lock.json with the root-only lockfile (see the scratch shape above), PR. Expect every job red at install and the licences step skipped.
5. Criterion 6 failure half: throwaway branch that adds a package with a published high or critical advisory, for example `npm install --save-dev --ignore-scripts lodash@4.17.15` (high, GHSA-xxjr-mmjv-4gpg; MIT, so the licence step passes), PR. Expect the audit step red in every job. npm audit reads the live advisory database, so a new advisory can fail an unchanged PR; that is the intended signal.
6. Close every throwaway PR unmerged and delete its branch. Record the run links in the CAP-004 PR. Nobody merges these.
7. For the mid-ticket NFR-01 and NFR-13 cells (Node 24.11.0, macOS) the first green run is the evidence. Until then they stay UNKNOWN - verify, as the plan says. In particular `npm ci --ignore-scripts` on macOS: @esbuild/darwin-arm64 and darwin-x64 are in the lockfile as optional packages, and esbuild's JS entry should find the binary without its postinstall, but this was only measured on Linux (Node 26.12.1, npm 11.20.0). UNKNOWN - verify on macos-latest.

Branch protection (required status checks on main) is not part of this ticket: without it a red status shows but does not technically block a merge. Owner's open question.

Not checked: real GitHub-hosted runs (all 5 cells, Node 24.11.0 and macOS never ran anywhere), GitHub-side workflow schema validation, whether Actions is enabled, and the six failure/success criteria 1 to 3, 4 (CI half), 5 (CI half), 6 (CI half) as CI runs. Only the structure, the local command results and three failure paths were shown locally.
