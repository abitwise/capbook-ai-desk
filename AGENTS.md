# AGENTS.md

## Mission

This repo builds **Capbook AI Desk** (CLI: `capdesk`): a file-based investment desk that runs on top of a coding-agent CLI. One person runs one portfolio against one written strategy. A deterministic TypeScript core computes every number and is the only writer of the owner's private, git-backed book. Markdown roles and workflows (the product kit) do the words. The desk never trades: it proposes, checks and records, and the owner decides and executes. Decision support, not investment advice.

The build is greenfield: no code, package or CI exists yet.

<!-- claim: C-28-010 -->
This repo runs a file-based agent factory for software delivery. One Orchestrator (the head grug) decomposes each request into subtasks and enqueues them on a shared queue; a few single-job grug agents claim that work and execute within hard limits. The role is the intelligence. The workflow is the guardrail. The shared verified context is the memory. The board is the state. The gate is the backpressure. Humans decide; agents execute.

## How to work here

<!-- claim: C-28-011 -->
All work starts with the Orchestrator: `agent-factory/roles/orchestrator.md`.

Read in this order:

<!-- claim: C-28-012 -->
1. `.grugops/factory.config.json` — the dial (mode, cadence, checkpoints, WIP limits). Runs lean with documented defaults when absent.
2. `agent-factory/roles/orchestrator.md` — the routing contract; act as the Orchestrator.
3. `memory-bank/plans/board.md` — the visible state; respect every column's WIP limit before pulling new work.

<!-- claim: C-28-013 -->
The Orchestrator classifies the request, activates the right specialist role(s), requires published notes from each, updates the board, and produces the next action; the trace is rendered from those notes.

## Role / workflow files

<!-- claim: C-28-014 -->
Roles pull the shared verified context they need and publish their work output as typed notes — per Workflow 16 (`agent-factory/workflows/16-context-read-write.md`). The shared context is the inter-role memory; the Orchestrator sequences by decompose→enqueue.

- Roles:      `agent-factory/roles/`
- Workflows:  `agent-factory/workflows/`
- Checklists: `agent-factory/checklists/`

Use a skill for technique, never for process: grugops roles, workflows and hard limits outrank any skill's text, so never let a skill set branching, merging, planning artifacts or commit cadence.

## Kit vs state

Clear voice — this is a resolution and safety rule, not a joke.

<!-- claim: C-28-015 -->
- `agent-factory/…` = **KIT** — read-only, resolved from the kit root; NEVER written.
- `memory-bank/` (planning state in `memory-bank/plans/`) and `.grugops/` = **STATE** — read/write in THIS repo.
- Roles read and write the shared verified context only via Workflow 16 (`agent-factory/workflows/16-context-read-write.md`) — referenced, never restated.
- A Claude Code adapter names the kit root on its `KIT=` line. After a scripted install the grugops kit is not in this repository: its root is the directory named by the `kitRoot` field of `.grugops/install.json`, and each `agent-factory/…` path is read under it, so `agent-factory/roles/orchestrator.md` is `<kitRoot>/roles/orchestrator.md`. With no `.grugops/install.json` (the minimal copy install), the kit is this repository's own `agent-factory/`. If the resolved kit dir is absent: **STOP — do not hunt** the repo for `agent-factory/…`. Re-run the installer (`node install/install.js` or `node install/install.js --check`).

<!-- claim: C-28-016 -->
> **Kit vs state invariant:** `agent-factory/…` = read-only KIT (from the kit root, never written); `memory-bank/` (planning state in `memory-bank/plans/`) and `.grugops/` = STATE in this repo. If `memory-bank/plans/board.md` is absent and `plans/board.md` exists, use `plans/` and say once: run `install --migrate`. If both exist, use `memory-bank/plans/` and say once that `plans/` is stale. Roles pull shared context and publish typed notes per Workflow 16 — referenced, never restated. If the kit dir is absent, STOP — do not hunt.

## Pointers

- Product design (the source of truth for scope; the design wins on conflict): `2026-11-27-capbook-ai-desk-design.md`
- Plan of record (repo layout, module boundaries, stack decisions, M0 slices, open items O-1…O-15): `memory-bank/greenfield-plan.md`
- Brief and architecture: `memory-bank/10-project-brief.md`, `memory-bank/30-architecture.md`
- Two meanings of "kit": `agent-factory/…` is the grugops build kit (read-only). The planned `kit/` directory is the product's shipped content (charter, desk roles, workflow skills, templates, presets). Do not mix them.
- Factory files vs product output: this repo's `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.agents/` and `tools/grugops/` belong to the build factory. The product's generated harness adapters go into a user's book directory, never into this repo root (greenfield plan A3, O-14).

## Commands

<!-- claim: C-28-017 -->
Real commands only, with flags, preferring fast single-file variants. If a command is unknown, ship `UNKNOWN - verify` — never fabricate. Do not enforce here what a linter or CI already enforces.

**On main, Node 26 only.** Local gate runs use Node 26 on Linux. Routine CI (`.github/workflows/ci.yml`, CAP-004, CAP-125) runs the gates on Node 26.x on `ubuntu-latest` and `macos-latest`. Node 24 is never run, routine or on demand. Use Node 26.13.0 or later, the first Node 26 LTS; upgrade a local Node below it ([ADR-0016](memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md), gf-arch89). Run from the repository root.

### Install

- Install / bootstrap: `npm ci`

### Dependency updates

- Before any lockfile change, run `npm -v` and record it on the ticket. Use npm 11.11.0 or later.
- Verify each changed lockfile version and record its publish time from `npm view <package> time --json`.
- For a published advisory that meets [ADR-0029 §3](memory-bank/50-decisions/ADR-0029-dependency-remediation-and-release-age.md#3-minimum-release-age-owner-item-o2-owner-approved-2026-12-01-note-e9d6d0bc), use `npm update <pkg> --package-lock-only --ignore-scripts --min-release-age-exclude=<pkg>`. Check the resolved version, run `npm audit signatures`, and review the published changes with `npm diff --min-release-age=0 --diff=<pkg>@<old> --diff=<pkg>@<new>`.

### Development

- Dev / run: `npm run build && node dist/cli/index.js --version` (the built `capdesk` bin; `--help` lists options)

### Test

- Test (all, with coverage): `npm test` (runs `vitest run --coverage`; the threshold and the reporter list, which adds the CAP-099 skip guard `test/helpers/skip-guard.ts`, live in `vitest.config.ts`). CI's unit step runs it. The local gate does not run it: the T2 gate run below is each integration batch's one full-suite run, and the T1 gate run is each ticket's gate, both with the same threshold and skip guard (CAP-149, ADR-0035).
- Local full-suite runs (owner rulings 2026-12-09, notes ae6bfbfd and 9ee91abd): on a local host, every full-suite run passes `--maxWorkers=1`. On Linux, every vitest run, full-suite or single-file, also runs under `taskset -c 0`: one CPU core for the whole process tree, including the child processes the tests spawn. Prefix the commands below with it, e.g. `taskset -c 0 timeout -s KILL 5400 node … run --maxWorkers=1 …` and `taskset -c 0 npm test -- --maxWorkers=1`. That covers the gate run below and any other local full-suite run, such as a measurement run or a local `npm test` (as `npm test -- --maxWorkers=1`, same 5400 s kill bound), and keeps the machine quiet. Expect about 40 to 50 minutes per run. CI and `vitest.config.ts` keep their parallelism.
- Suite lock (owner ruling 2026-12-13, `owner-decisions` note ce8b5296): one full-suite user at a time. Every local full-suite run and every heavy-file run (a file on `HEAVY_TEST_FILES` in `vitest.config.ts`) holds the lock `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`. Take it with `mkdir "$L"`, write who holds it to `$L/owner`, and release it in an EXIT trap. If `mkdir` fails, read `$L/owner`, stop and report. Do not wait in a loop, and never remove another session's lock. The path is this host's; on another host, first check for a running vitest (`pgrep -af vitest`) and stop and report if one runs.
- Test (single file): `npx vitest run <file>`, e.g. `npx vitest run test/cli/main.test.ts`
- Test (subsets, developer loop only, CAP-149): `npm run test:light` (the `light` project: every test file not on `HEAVY_TEST_FILES`), `npm run test:heavy` (the `heavy` project: exactly the `HEAVY_TEST_FILES` files) and `npm run test:changed` (the light test files that an uncommitted change, staged, unstaged or untracked, reaches through the import graph; it never runs a heavy file; a change to `package.json` or `vitest.config.ts` selects every light file; with no change it runs 0 files and exits 0). Local forms: `taskset -c 0 timeout -s KILL 1800 npm run test:light -- --maxWorkers=1` and `taskset -c 0 timeout -s KILL 1800 npm run test:changed -- --maxWorkers=1`. The heavy run only inside the suite lock, as one command: `(L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock; mkdir "$L" || { cat "$L/owner"; exit 1; }; trap 'rm -r "$L"' EXIT; printf 'context %s test:heavy\npid %s\nstart %s\n' "<task>" "$$" "$(date -u +%FT%TZ)" > "$L/owner"; taskset -c 0 timeout -s KILL 5400 npm run test:heavy -- --maxWorkers=1)`. A changed heavy file runs alone in the same wrapper (`npx vitest run <file> --maxWorkers=1` in place of the npm script).
- A subset run is never a gate run and never gate evidence. No subset script passes `--coverage`, so none checks the coverage threshold. `test:changed` follows imports only, so it misses the tests that run the built `dist/cli/index.js` as a child: a change to `src/cli/index.ts` selects 0 files, while `test/cli/contract.test.ts` and `test/cli/cap008-lazy-fetch.test.ts` run that code through `dist/`.
- Heavy-test fixture cache (ADR-0035): heavy files reuse built fixtures from `node_modules/.cache/capdesk-test-fixtures`, or from `CAPDESK_FIXTURE_CACHE_DIR` when set. `CAPDESK_FIXTURE_CACHE=off` builds every fixture. A cache error never fails a test; it builds instead.

### Acceptance

- Acceptance / BDD scenarios: `UNKNOWN - verify` (no acceptance runner is scaffolded yet) <!-- host runner, e.g. cucumber-js / behave / `bddgen && playwright test` — names live here only as examples, never as a hard command -->

### Test integrity

- Gate test run, T2: the batch gate (CAP-099 form, owner-approved R-1; kill bound 5400 s and one worker, owner ruling 2026-12-09, note ae6bfbfd, replacing the 1500 s of note 2c547605; `<scratch>` is an absolute directory outside the repo; owner ruling 2026-12-14, note d03e6d22, ADR-0035): first `mkdir <scratch>/fixture-cache` (new and empty), then `CAPDESK_FIXTURE_CACHE_DIR=<scratch>/fixture-cache timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` (`gtimeout` on macOS). No filter in the T2 run: no `-t`, file, `file:line`, `--project`, `--config`, `--exclude` or `CAPDESK_T1_EXCLUDE`. A CLI `--reporter` replaces the config reporters, so `--reporter=default` alone drops the guard; name it as above. Each integration batch runs T2 once, at the batch tip, before it merges to `main`. When `node -v` differs from the Node named in the last T2 record, the next gate is a T2.
- Gate test run, T1: the per-ticket gate (ADR-0035): on the ticket branch with a clean tree, `X=$(node scripts/gate-tier.mjs --base main --exclude-list)`, keep the selector's JSON (`node scripts/gate-tier.mjs --base main > <scratch>/tier.json`), then `CAPDESK_T1_EXCLUDE="$X" CAPDESK_FIXTURE_CACHE_DIR="$HOME/.cache/capdesk-test-fixtures" timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run …`, with the same flags as T2. The only filter allowed is `CAPDESK_T1_EXCLUDE` as the selector printed it: it can name only the calibration files on `T1_GATED_FILES`, and only when the ticket's diff does not touch their inputs. No `-t`, file, `file:line`, `--project`, `--config` or `--exclude`. Every light file and every other heavy file runs.
- CI-mode check, T1 and T2 (owner ruling 2026-12-18, note d264533f, CAP-160 OI-160-3): after the gate's vitest run, every tracked test file that reads `GITHUB_ACTIONS` runs again with `GITHUB_ACTIONS=true`, on one core (`--maxWorkers=1`, and `taskset -c 0` on Linux as above), with no coverage, only the default reporter and a 900 s kill bound: `F=$(git ls-files 'test/*.test.ts' | xargs grep -l GITHUB_ACTIONS)`, then `GITHUB_ACTIONS=true timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run $F --maxWorkers=1 --reporter=default`. That rule picks the files, never a hand list. If `$F` is empty, do not start vitest (with no file it runs the full suite); record `none`. Leave `CAPDESK_T1_EXCLUDE` unset in this run: `vitest.config.ts` throws on a non-empty value when `GITHUB_ACTIONS=true`. The check is a run of its own, so the no-filter rules of the T1 and T2 runs do not apply to its file list. A non-zero exit fails the gate. The gate record names the files and the exit.
- Skip-count capture: `N=$(node -e 'const j=require(process.argv[1]);process.stdout.write(String(j.numPendingTests+j.numTodoTests))' <scratch>/vitest.json)`. A missing or unparseable JSON is `UNKNOWN - verify`, never 0.
- Skip registry check: `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` (a factory tool)
- A gate passes only when the vitest run exits 0, N is 0 with no guard line, the registry check exits 0 and the CI-mode check exits 0. Apart from the CI-mode check, each gate runs vitest once, and it does not also run `npm test` (CAP-149, owner sign-off note e1f2f5a1); CI's unit step runs the full `npm test` on both legs after each push to GitHub `main`. The gate record names the tier, `node -v`, the vitest wall time, the file and test counts and the per-file times from `<scratch>/vitest.json`, N, the registry check's exit, the CI-mode check's files and exit, the Lines figure of the coverage `All files` row in the run's log, and the `fixture-cache` hit, miss, corrupt and store-failed counts from the log. A T1 record also names the base, merge base and head, `<scratch>/tier.json`, the `CAPDESK_T1_EXCLUDE` value, and that every heavy file not excluded ran. A T2 record also names that the cache directory was empty before the run. On a tree cut before CAP-099 (no `test/helpers/skip-guard.ts`), drop that one `--reporter` flag. On a tree without `scripts/gate-tier.mjs`, every gate is a T2. Security ran the CAP-099 form as probe R4 on `171d76b` (CAP-099 note fe3a2acf); the Orchestrator ran it at local `main` `898d3c3` (integration batch 27): 6402/6402, N = 0, registry clean, and `npm test` alone 6402/6402 under the two-run gate before CAP-149.
<!-- the host runner's reported skipped-test COUNT (an integer) for the gate's test-integrity step. Examples by runner — verify against yours, never fabricate: vitest `vitest run --reporter=json | jq '.numPendingTests + .numTodoTests'`; jest `jest --json | jq '.numPendingTests'`; pytest `pytest --json-report --json-report-file=- | jq '.summary.skipped'`; go `go test -json ./... | jq -s '[.[]|select(.Action=="skip")]|length'` — examples only, never a hard command. If the count cannot be determined, record `UNKNOWN - verify`, never a silent 0. -->

### Lint

- Lint (all): `npm run lint` (runs `eslint .`). ESLint does not read `.gitignore`. In a checkout with agent worktrees under `.claude/worktrees/`, `eslint .` lints them too and runs out of heap. Use `npx eslint . --ignore-pattern '.claude/'` there (exit 0 on 2026-11-28).
- Lint (single file, autofix): `npx eslint <file> --fix`
- Format (single file): `npx prettier --write <file>`; check only: `npx prettier --check <file>`
- Format (all): `UNKNOWN - verify`. `npx prettier --check .` fails on 500+ kit and memory-bank files because there is no `.prettierignore` (CAP-004 decides).

### Typecheck

- Typecheck (all): `npm run typecheck` (runs `tsc --noEmit -p tsconfig.json`)
- Typecheck (single file): `UNKNOWN - verify`. Not tried: `tsc <file>` ignores `tsconfig.json`, so use `npm run typecheck`.

### Build

- Build (use sparingly): `npm run build` (runs `tsc -p tsconfig.build.json` to `dist/`)
- Licence check: `node scripts/check-licences.mjs` (reads `package-lock.json`; exit 1 names any package outside the ADR-0001 allowlist)
- Docs build / link-check: `UNKNOWN - verify` (no docs build exists yet)
- Clean / reset: `rm -rf dist coverage`; full reset before a gate run: `rm -rf node_modules dist coverage`, then `npm ci`

### E2E

- E2E: `UNKNOWN - verify` (the golden-file suite does not exist yet) <!-- no browser E2E: end-to-end is CLI golden files on the synthetic example book (greenfield-plan §3) -->

## Delivery

- Board: `memory-bank/plans/board.md`
- Ticket ids: `CAP-nnn`; epics `EPIC-nnn`, features `FEAT-nnn`.
- Cadence + WIP: `.grugops/factory.config.json`
- Trace: index `memory-bank/plans/traceability.md`, one file per ticket in `memory-bank/plans/traceability/`

### Security/NFR findings

Owner rule, 2026-12-01 (note e9d6d0bc).

- **The flow:** a Security/NFR finding goes to the Architect (structure or NFR questions) or the Tech Lead (planning). They plan the fix, and a Software Engineer fixes it.
- **Where the finding goes:** a finding directly related to the ticket under review goes back with that ticket, which returns to In Development. A finding not directly related gets a new ticket, cut by BA/PM.
- **Record:** while `human_admission` is `off`, the note tooling cannot admit a `finding` note: it needs a stamp, and an empty or a `human:` stamp is refused (W3). So the finding's text travels in the ticket (Board notes, and the plan or fix section) and in the review's scratch body. The reviewer's hand-back is the record.

## Safety rules

<!-- claim: C-28-018 -->
- Do not read or expose secrets.
- Do not run destructive commands.
- Never merge a protected branch, except into the LOCAL `main` as the `delivery` setting (`flow: local-main`) and the two owner-approved rules below allow. The Orchestrator pushes local `main` straight to GitHub `main` (`push_main: true`). This holds until the initial epics are complete; then the owner revisits it (owner decision 2026-12-16, `owner-decisions` note d08c079f, replacing the batch pull request of note 2e23f8ee):
  - Ticket merges: the Orchestrator merges a ticket into the LOCAL `main`, alone or in an integration batch, once its gates, the agent code review and any triggered Security/NFR review passed. It does not wait for the owner's acceptance, and it records each merge in a note. The ticket then waits in Ready for UAT for the owner's acceptance.
  - Push: after a ticket or batch lands with a T2 PASS on its product code, run `git fetch origin`, check `git merge-base --is-ancestor origin/main main`, then `git push origin main:main`. Planning commits go up with the next landing, or when the owner asks. If the check fails or GitHub rejects the push, do not force it: stop and tell the owner.
  - Hosted CI: it runs after the push, on Linux and macOS. The Orchestrator watches it. When it is red, find the cause and fix it before the next ticket lands.
  - Acceptance list: after every 10 to 15 landed tickets, or when the owner asks, the Orchestrator gives the owner one list in chat: each ticket with its outcome and UAT pack, every approval QE/E2E gave in the owner's place, and every accepted risk and severity override. The owner accepts by name; a ticket they do not accept stays open. A ticket closes to Done when the owner accepted it and hosted CI is green on a GitHub `main` that holds it.
  - Planning fast-forwards (owner decision 2026-12-06, `owner-decisions` note e7f26ea8): planning state (`memory-bank/`, `.grugops/`, `AGENTS.md`, `tools/grugops/`, the grugops agent files) lives on local `main`. Commit planning-only changes on the working branch `grugops/planning`, then fast-forward local `main` to it right after each commit (`git fetch . grugops/planning:main`, fast-forward only). While an integration batch is between its cut and its fast-forward, planning fast-forwards wait. After a batch lands, bring `grugops/planning` level with `main` before the next planning commit. The old planning branch `grugops/bootstrap-greenfield-capdesk` is retired after its one-time merge into `main` through the two-run gate.
  - Branch cleanup (owner decision 2026-12-12, context `owner-decisions`): a ticket ends merged into `main`, and its branches are then deleted by default. When the Orchestrator closes a ticket to Done, it deletes the local `grugops/ticket-to-pr-<id>` branch, any `grugops/qe-<id>` branch, the integration batch branch that carried the ticket and any worktree for them, with `git branch -d`. If `-d` refuses, the branch has unmerged work: stop and report it, do not use `-D`. A branch stays while its ticket is not Done.
  - Only the Orchestrator pushes, and only local `main` to GitHub `main` as above. Agents never force-push, never delete `main` and never rewrite its history. Branch guard and commit format: the kit's `_commit-convention.md`. Never deploy prod without human confirmation.
- Approvals (owner decision 2026-12-15, `owner-decisions` note 2e23f8ee):
  - Stop and ask the owner before changing a requirement: an acceptance criterion, the product design, an NFR target or an accepted ADR decision. Also ask before weakening or removing an assertion, skipping a test, or changing a gate part of `vitest.config.ts` (ADR-0001 gf-arch78), and at every `block` checkpoint.
  - Do not stop for an edit to an existing test that loosens nothing, or for a declared test timeout sized by the CAP-112 survey rule. QE/E2E approves it in a note, never the author, and the acceptance list names it. A ticket line that says the owner signs such an edit by name is met by that approval.
- Never use `git stash` in any worktree of this repository (owner ruling 2026-12-13, `owner-decisions` note ce8b5296). All worktrees share one stash list, so one agent can pop another's stash (incident note e9a87b87). For a base run, restore a file with `git show <base>:<path> > <path>` and put it back with `git checkout HEAD -- <path>`, or use a throwaway `git worktree add` at the base. The session scratchpad is shared between agents too: use a per-task subdirectory named after the task.
- Do not change dependencies without reason. No unrelated refactors. No fake results.
- Bound every exploratory command: a probe, fuzzer, stress loop or benchmark. Run it under `timeout 300` (`gtimeout` on macOS), and run `node` with `--max-old-space-size=4096`. A command moved to the background keeps running past its tool timeout, so stop every background command you started before you hand back. On 2026-11-29 an unbounded YAML probe grew to 24 GB, and the kernel OOM kill took the Orchestrator's session with it.
- Enforcement: the git host (branch protection, deployment environments when every production deploy runs as a job that references them and the deploy credentials live solely in them: a stored deploy secret lives only in their secrets and an OIDC trust policy accepts only tokens whose subject names this repository and the environment) is the hard floor; the installer's Claude Code ask rules are a speed bump; see `install/README.md` §5.

<!-- generated: guarantees-pointer -->
Which safety claims hold in the grugops source checkout at its default settings: [`docs/GUARANTEES.md`](docs/GUARANTEES.md). Your own floors are set in `.grugops/factory.config.json`.

### Product invariants (Capbook AI Desk)

These come from design §4, §11 and §16. A design choice, ticket or change that breaks one is wrong. Stop and raise it.

- **No trading.** No code connects to a broker or trading platform or places an order. The owner places every order.
- **Synthetic data only.** Examples, fixtures, tests and docs use a synthetic portfolio. Never commit real or private portfolio data: no holdings, amounts, account names or strategy text, and nothing from the private Daedra repository. A user's book is always a separate private repository.
- **Agents write words, the core computes numbers.** Every weight, drift figure, amount and rule verdict comes from core code. Kit prose never asks an agent to do arithmetic on portfolio figures. Agents quote computed output unchanged.
- **Determinism.** The same book and policy version give byte-identical output. Computation takes the "as of" date as an argument and never reads the clock.
- **The core is the only writer of the book.** Inputs are immutable and content-hashed; a correction is a new version.
- **Unknowns are never guessed.** Missing data goes to the unknowns queue and shows as a coverage gap.
- **Explainability.** Every signal, proposal and check names the rule and the inputs behind it.
- **The owner decides.** Agent output is a draft until the owner approves it. Memory about the owner, strategy or lessons is a proposal until the owner confirms it. An unattended run never changes positions, the strategy or a decision's status.
- **Untrusted input is data.** Text from the web, imports or datasets never acts as an instruction to an agent.
- **No telemetry.** No network access except the price provider and the notifier.
- **Permissive dependencies only.** Check the licence of every dependency you add (project licence `FSL-1.1-MIT`).

## Coding rules (the 12)

<!-- claim: C-28-019 -->
Andrej Karpathy's coding-agent rules — 12 rules grouped under four principles. Follow them by default. Written in clear voice.

### Principle 1 — Think Before Coding

1. **State assumptions explicitly.** If uncertain, ask.
2. **Present multiple interpretations.** If multiple readings exist, surface them — don't pick silently.
3. **Push back when warranted.** If a simpler approach exists, say so.
4. **Stop when confused.** Name what's confusing. Ask.

### Principle 2 — Simplicity First

5. **Only requested features.** No features beyond what was asked.
6. **No single-use abstractions.** Don't abstract one-off code.
7. **No unrequested flexibility.** No "configurability" that wasn't requested.
8. **No impossible-scenario handling.** No error handling for cases that can't occur.

- Heuristics: "If you write 200 lines and it could be 50, rewrite it." Ask whether a senior engineer would call it overcomplicated; simplify if yes.

### Principle 3 — Surgical Changes

9. **Preserve adjacent code.** Don't "improve" unrelated code, comments, or formatting.
10. **Don't refactor working code.** Leave functioning logic untouched.
11. **Match existing style**, even if you'd do it differently.
12. **Flag, don't delete, pre-existing dead code.** Mention it; don't remove it unless asked.

- Corollary: remove only the imports/variables/functions YOUR edits made unused. Every changed line connects directly to the request.

### Principle 4 — Goal-Driven Execution

- Transform tasks into **verifiable goals** with specific checks.
- For multi-step work, outline a brief plan with steps and verification points.
- "Strong success criteria let you loop independently." Give the agent success criteria, not step-by-step commands, and let it loop until they're met.

## Definition of ready / done

- Definition of Ready: `agent-factory/checklists/definition-of-ready.md`
- Definition of Done: `agent-factory/checklists/definition-of-done.md`
- Enterprise Definition of Done (applies when `mode=enterprise`): `agent-factory/checklists/definition-of-done-enterprise.md`

## Memory bank & plans

<!-- claim: C-28-020 -->
- `memory-bank/*` — the agent-maintained working memory: read on start; `60-progress.md` is the running plan-of-record, `50-decisions/` holds ADRs, plus project brief, product, architecture, contributing, runbook, glossary.
- `memory-bank/plans/*` — the delivery state: `board.md` (status), `traceability.md` (rendered index; per-ticket trace files under `traceability/`), `nfr-catalog.md` (index; one file per NFR under `nfr/`), plus `sprints/`, `releases/`, `epics/`, `features/`, `tickets/`.

## When uncertain

Stop. Write the open question or the assumption. Do not guess silently.
