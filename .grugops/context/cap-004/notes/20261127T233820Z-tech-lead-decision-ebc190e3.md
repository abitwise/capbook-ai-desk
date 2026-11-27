---
id: 20261127T233820Z-tech-lead-decision-ebc190e3
kind: decision
by: tech-lead
at: 2026-11-27T23:38:20.769Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - CAP-001
  - CAP-005
  - CAP-006
  - CAP-016
  - EPIC-001
  - ADR-0016
  - ADR-0001
  - ADR-0002
  - NFR-01
  - NFR-12
  - NFR-13
  - memory-bank/plans/tickets/CAP-004.md
  - .github/workflows/ci.yml
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:b9322bb8953e0f07170da595fa387039cbbf5ffd4ad236afe75bc532799fed92
---

Tech Lead plan for CAP-004, CI pipeline on the Node and OS matrix (Workflow 04 step 2). Subtask cap-004-tl. Level: mid. Adapter: grugops-software-engineer-mid. Sum: 7.

Read: memory-bank/plans/tickets/CAP-004.md; ADR-0016 (matrix, GitHub Actions, no vendor credentials), ADR-0001 (CI row, licence gate, npm ci); owner decision 4A (GitHub Actions) and the open owner question on branch protection (3rd set, item 2); cap-001 Security/NFR notes 20261127T232715Z-security-nfr-observation-96aaf0e7 and 20261127T232719Z-security-nfr-decision-3a508e9c, which name required fixes for CAP-004 (A2a, A3, A4); gf-arch11 (esbuild posture); gf-plan5 recommendation (CAP-004 2nd). Context cap-004 held no notes.

## Base branch
- Cut `grugops/ticket-to-pr-CAP-004` from `grugops/ticket-to-pr-CAP-001`: its head after the Security/NFR R1 fix if that is committed when the engineer starts, else 73c3bc8 and rebase later. CAP-004 depends on CAP-001 only (the npm scripts and scripts/check-licences.mjs).
- Not from CAP-005 or CAP-006: CAP-004 needs nothing from them, and basing it there would tie a CI PR to unreviewed product code.
- R1 touches eslint.config.js and test/lint; CAP-004 touches .github/ and test/ci/ only, so every rebase is conflict-free. The same holds for CAP-005, CAP-006 and CAP-016 rebasing onto CAP-004 later.
- Effect for NFR-01: GitHub runs the workflow files of the PR's own head. CAP-005, CAP-006 and CAP-016 get CI only once their branches contain .github/workflows/ci.yml (merge order or a rebase onto CAP-004). Until then their Node 24.11.0 and macOS cells stay UNKNOWN - verify. Which order is a human and Orchestrator choice.
- A human decides the PR base.

## Measured facts (2026-11-27)
- Remote: origin is git@github.com:abitwise/capbook-ai-desk.git. No .github/ directory exists on main, CAP-001 or CAP-005.
- package.json scripts at 73c3bc8: lint (`eslint .`), typecheck (`tsc --noEmit -p tsconfig.json`), test (`vitest run --coverage`, lines threshold 80 in vitest.config.ts), build (`tsc -p tsconfig.build.json`). The licence gate is `node scripts/check-licences.mjs` (reads ./package-lock.json and the package.json beside it; prints every problem sorted; exit 1). It also enforces runtime dependencies exactly yaml and zod.
- tsconfig.json includes `test/**/*.ts`, so a new test under test/ci is typechecked and linted.
- From Security/NFR (measured there, at 73c3bc8, Node 26.12.1, npm 11.20.0): the esbuild 0.28.2 postinstall RUNS on plain `npm ci` despite the allowScripts warning; with `npm ci --ignore-scripts` all five gate steps exit 0 and 196 tests pass. `npm ci` refuses an out-of-sync lockfile (EUSAGE). `npm audit`: 0 vulnerabilities. Which npm ships with each matrix Node is UNKNOWN - verify, so plain allowScripts cannot hold the posture across the matrix.
- `.grugops/factory.config.json`: security.block_on is "high"; checkpoints.open_pr is "block" (an agent does not open a PR without a human).
- Whether GitHub Actions is enabled on the repository, and its runner minutes: UNKNOWN - verify (repository setting, human).

## Where the change reaches
- New: .github/workflows/ci.yml and test/ci/workflow.test.ts.
- Every later PR, including stacked ticket PRs whose base is another ticket branch, gets five statuses.
- No src, config, dependency or lockfile change. AGENTS.md command slots are the AGENTS.md scribe's; the workflow commands are the evidence they can cite.
- Making the statuses required (branch protection on main) is a GitHub setting, held by the owner's open question "is it needed?". Without it a red status shows but does not technically block a merge; the ticket's problem statement ("must block a merge") is fully met only after that human decision.

## Scope note: Security/NFR additions
Security/NFR assigned three required fixes to CAP-004; the ticket text predates them. They are in this plan as part of the security floor:
- A2a: install with `npm ci --ignore-scripts`.
- A3: `npm ci` runs before `node scripts/check-licences.mjs`, in the same job.
- A4: `npm audit` runs in CI. This plan uses `--audit-level=high`, matching security.block_on.
So each job runs seven steps (the six of criterion 1 plus audit). BA/PM may reword criterion 1's "six steps" and the scope line; the plan does not wait for that. Not fundamental: it adds a check and relaxes nothing.

## Dev tasks
The engineer may move a file or deviate, and records why.

T1. Workflow: .github/workflows/ci.yml (new).
- `name: ci`. Triggers: `pull_request` with no branch filter (stacked ticket PRs target ticket branches), and `push` to `main`. Never `pull_request_target`.
- `permissions: contents: read` at workflow level. No `secrets.` reference, no token env, no vendor credentials (design 15, ADR-0016).
- One job `gates`, `name: node ${{ matrix.node }} / ${{ matrix.os }}`, `runs-on: ${{ matrix.os }}`, `timeout-minutes: 20`.
- `strategy.fail-fast: false` (criterion 3 needs every job to fail at lint itself, not be cancelled), `matrix.include` exactly:
  - {node: "24.11.0", os: ubuntu-latest}
  - {node: "24.x", os: ubuntu-latest}, {node: "24.x", os: macos-latest}
  - {node: "26.x", os: ubuntu-latest}, {node: "26.x", os: macos-latest}
- Steps, in this order:
  1. actions/checkout pinned to a full 40-hex commit SHA (tag in a trailing comment), `persist-credentials: false`.
  2. actions/setup-node pinned the same way, `node-version: ${{ matrix.node }}`, `check-latest: true` (so 24.x and 26.x are the latest of the line, ADR-0016).
  3. `npm ci --ignore-scripts`
  4. `npm run lint`
  5. `npm run typecheck`
  6. `npm test`
  7. `npm run build`
  8. `node scripts/check-licences.mjs`
  9. `npm audit --audit-level=high`
  Each `run` step has a short `name` (install, lint, typecheck, unit, build, licences, audit) so the failing step is readable in the PR.
- The engineer looks up the two action SHAs from the actions' own repositories (current major release tags) and records tag and SHA in the PR.

T2. Structure test: test/ci/workflow.test.ts (new).
- Parse .github/workflows/ci.yml with `parse` from `yaml` (YAML 1.2 core schema, so the key `on` stays the string "on"). Read package.json for the scripts.
- G/W/T: Given the workflow, then matrix.include as a set of (node, os) pairs equals exactly the five ADR-0016 pairs, and fail-fast is false.
- G/W/T: then the `run` steps, in order, are exactly the seven commands of T1 steps 3-9; `npm ci --ignore-scripts` comes before `node scripts/check-licences.mjs` (A3).
- G/W/T: then every npm script the workflow runs (lint, typecheck, test, build) exists in package.json.
- G/W/T: then every `uses:` value matches `^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+@[0-9a-f]{40}$`, and the checkout step has persist-credentials false.
- G/W/T: then `on` has `pull_request` with no `branches` key and `push.branches` equal to ["main"], and `pull_request_target` is absent.
- G/W/T: then `permissions` equals {contents: "read"}, and the raw file text contains neither `secrets.` nor `GITHUB_TOKEN`.
- G/W/T: then runs-on is `${{ matrix.os }}`, node-version is `${{ matrix.node }}`, and timeout-minutes is set and at most 30.

T3. Local proof (engineer, before any push; recorded as an observation note).
- In a fresh worktree on the base, run the seven commands in T1 order. Each exits 0. Record Node and npm versions.
- Lint failure path: in a scratch copy, add an unused variable in src/cli/main.ts; `npm run lint` exits non-zero. Discard.
- Licence failure path: the CAP-001 fixture test (test/fixtures/licences/gpl) already proves the checker names the package; cite it.
- `npx prettier --check .github/workflows/ci.yml test/ci/workflow.test.ts` exits 0.

T4. CI proof runs (criteria 1-3). These need a push to GitHub, which checkpoints.open_pr holds for a human. The engineer prepares the branches and commands; the Orchestrator asks the human to push and open the PRs. Record every run link in the CAP-004 PR.
- G/W/T (criterion 1): Given the CAP-004 PR, when CI runs, then the PR shows 5 statuses, one per job named as in T1, each green, and each job log shows all seven steps.
- G/W/T (criterion 3): Given a throwaway branch from the CAP-004 head that adds an unused variable in src/cli/main.ts, when its throwaway PR runs, then all 5 jobs fail at the lint step and the later steps are skipped.
- G/W/T (criterion 2): Given a throwaway branch that adds one small dependency-free npm package with a licence outside the ADR-0001 allowlist as a devDependency, installed with `npm install --save-dev --ignore-scripts <name>@<exact version>` so the lockfile stays in sync, when its PR runs, then install, lint, typecheck, unit and build pass, and the licences step fails with output naming that package. The engineer picks the package, checks its registry licence field, and records name and version.
- Throwaway PRs are closed unmerged and their branches deleted afterwards. Nothing is merged by an agent.

## Gate
Workflow 05 on the branch: lint, typecheck, unit (`npm test`, lines >= 80), build, check-licences, prettier on the two new files, skip-integrity with N measured. `git diff <base> -- package.json package-lock.json src` is empty. Record results as observation notes (no gate stamp on this host).
Security/NFR: triggered. CI supply chain (third-party actions, token permissions, install scripts) and the A2a/A3/A4 fixes this ticket closes. Ask Security/NFR to confirm those three items closed and the action pinning.

## Scores (complexity rubric)
- F1 files touched = 0. 2 files: .github/workflows/ci.yml, test/ci/workflow.test.ts.
- F2 spec completeness = 1. Files, steps, order and G/W/T are named. Left to the engineer: the two action SHAs and the throwaway licence package. Ticket wording lags the Security/NFR additions (six vs seven steps). No design question is open (ADR-0016 fixes host and matrix).
- F3 risk surface = 2. Tags: security (CI supply chain: third-party actions, GITHUB_TOKEN permissions, dependency install scripts); test integrity (CI becomes the enforcement point of the mandatory gates and the licence gate; a missing step or a cancelled job silently weakens every later merge); config.
- F4 novelty = 2. No precedent: the first GitHub Actions workflow, a new external integration.
- F5 test burden = 2. One new unit test file, plus end-to-end proof runs on five GitHub runners, including two failure-path throwaway PRs.
- F6 blast radius = 0. grep finds 0 code callers; no code interface changes. The workflow gates every PR, but its failures are loud; the silent-weakening risk is scored under F3.
- Sum = 7. Rule 5 (4-7) gives mid. Rule 7 (F3 = 2) gives at least mid. Not SPLIT_REQUIRED.

## Dropped (nobody asked)
- npm caching in setup-node.
- A concurrency group that cancels superseded runs.
- Coverage or build artifact upload, and a status badge.
- A Windows or WSL job (ADR-0016: covered by Linux, native Windows later).
- Running skip-integrity, prettier --check or trace tools in CI (local Workflow 05 steps).
- `npm audit signatures` and a minimum release age (ADR-0001 amendment pending, Security A4).
- Dependabot or other update automation.
- Release publishing and harness runs (ticket out of scope).
- Branch protection and required checks (owner's open question; a human GitHub setting).

## Floor (never cut)
- Exactly the five ADR-0016 jobs, fail-fast off, every job running every step.
- `npm ci --ignore-scripts`: no dependency install script runs in CI (Security A2a).
- The licence gate runs after `npm ci` in the same job (A3); `npm audit --audit-level=high` runs (A4).
- No secrets, tokens or vendor credentials; `contents: read` only; no `pull_request_target`; actions pinned by commit SHA; checkout does not persist credentials.
- Each criterion is proven by a recorded CI run link; no agent merges or pushes without the human's go.
- Every T2 case is an automated test, none skipped.

## Dependency notes
- Human needed for T4 (push and PRs, checkpoints.open_pr block) and to confirm GitHub Actions is enabled on the repository.
- ADR-0001 amendment on install scripts (Security A2b) is the Architect's; CI does not wait for it.
- Branch protection: owner's open question. CI delivers the statuses either way.

Ticket stays in Ready for Dev. Next: the Orchestrator dispatches grugops-software-engineer-mid.
