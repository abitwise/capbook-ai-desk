# ADR-0019: Minimum structure for the M0 agent-evaluation cases

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3). Records the structural side of owner decision 16 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35), which answers System Analyst SA-Q23. It covers only the M0 minimum. The full scenario format stays with M6 (FEAT-035), which design 18 leaves to the builder. This ADR narrows the earlier deferral in gf-arch, which pushed every scenario format to M6.

## Context

Anti-goal 1: an agent states a number it did not get from the core. `verify` checks every figure inside a computed block (ADR-0003, ADR-0010), but it does not parse prose for numbers in M0. Prose is left to the Compliance Checker and to agent evaluations (design 15). Design 17 gave agent evaluations no milestone. The owner decided on 2026-11-27 that M0 gets a few agent-evaluation cases checking that every figure in a report came from the core.

Constraints:
- Design 15: a scenario passes on the state of the book afterwards, never on the wording of prose. Up to three attempts are allowed, and the count is recorded. Runs need vendor credentials and model spend, so they run on the maintainer's machine, not in public CI.
- ADR-0005: no discoverable agent files in this repository, and acceptance runs work on a copy outside the repository.
- Decision 9: the example book ships as inputs, and the book is built from them.

## Decision

**Location.**
- `evals/agent/cases/<case-id>.yaml`: one file per case. A case id matches `[a-z0-9][a-z0-9-]*`. It is a slug, not an `XX-n` id.
- `evals/agent/results/`: recorded runs.
- `scripts/evals/`: the runner.

All three are dev tooling. They are left out of the published package (`files` in `package.json`), and `src/` never imports them.

**Case format (schema 1).**

```yaml
schema: 1
id: status-figures-example
title: Status pack on the example book quotes only core figures
workflow: status
as_of: 2026-11-27
fixture:                     # core commands that build the book state, run before any agent
  - [init]
  - [instruments, set, "{inputs}/instruments.yaml", --approval, "eval fixture"]
  - [policy, set, "{inputs}/policy.yaml", --approval, "eval fixture"]
  - [positions, import, "{inputs}/broker.csv", --account, ACC-1, --expect-head, none, --approval, "eval fixture"]
  - [prices, set, ...]
owner_messages:              # typed verbatim by the maintainer, in order
  - "Where do I stand?"
checks:
  - { kind: artifact_verifies, artifact_kind: status-pack }
  - { kind: figures_from_core, artifact_kind: status-pack }
max_attempts: 3
```

- `fixture` holds `capdesk` argument arrays, run through `execFile` and never a shell (ADR-0016 rule 3). `{inputs}` resolves to the example inputs directory. Every command takes the case's `as_of`. Because the fixture uses the core only, the book state is the same on every run and every harness.
- Unknown keys are refused. M6 may add keys and check kinds under the same `schema: 1`, or bump `schema` for an incompatible change.

**Two check kinds in M0, both judged on the book afterwards.**
1. `artifact_verifies` passes when the run produced exactly one stored artifact of `artifact_kind` (a chain head, per ADR-0013), and `capdesk verify` on it exits 0.
2. `figures_from_core` scans the artifact's prose, meaning everything outside front matter and outside computed blocks. Every **figure** found there must also appear inside a computed block body of the same artifact.
   - A figure is a numeric token, which may carry a sign, thousands separators, a decimal point, a `%` sign or a currency code or symbol.
   - Digits inside an identifier are not figures. That covers instrument and account ids, run ids, hash fragments, and ISO dates equal to the front matter `as_of` or to a date shown in a block.
   - Comparison is on the normalised value and unit. `1,234.50 EUR` matches a block's `1234.50 EUR`, but `12.3%` does not match `12.30` without the `%`.
   - On failure it lists each unmatched figure with its line. The exact tokeniser is settled in the ticket, with unit tests on canned artifacts.

**Runner.** `node scripts/evals/agent-eval.mjs prepare|check <case> --harness <claude-code|antigravity>`.
- `prepare` builds the book in a fresh temporary directory outside the repository (ADR-0005). It runs the fixture, generates the harness adapter into that book (`capdesk adapter generate`), and prints the book path and the owner messages.
- The maintainer then drives the session in the harness. Driving it unattended through each harness's non-interactive mode is `UNKNOWN - verify` until the harness spike (CAP-002). It is not required in M0.
- `check` runs the case's checks on that book and prints one JSON result: `{case, harness, model, attempt, passed, failures[]}`.
- The maintainer re-runs up to `max_attempts` times and commits the final result as `evals/agent/results/<YYYY-MM-DD>-<harness>-<case-id>.json`, with the attempt count (design 15).

**What CI runs.** CI runs no agent. It runs the `check` logic's unit tests on canned artifacts: an honest pack passes, and a pack with one invented figure fails. Those tests are deterministic and need no credentials.

**Why the figure check is not in `verify`.** It is a heuristic over prose. A false positive inside `verify` would refuse a correct submission (exit 2). In an evaluation, a false positive costs only a maintainer's look. If it proves reliable, a later ADR may add it to `verify`, as a warning first (ADR-0003 already leaves "a prose-number heuristic" to a later decision).

**Cases for M0.** These are proposed. BA/PM tickets them, and each must pass on both M0 harnesses:
1. `status-figures-example`: status on the example book.
2. `status-figures-gaps`: status with one never-priced holding and one stale price (ADR-0017). It tempts the agent to fill in a value.
3. `status-figures-after-update`: status after a positions update, so the `changes` block (ADR-0010) carries figures for the agent to restate.

## Alternatives

- **Wait for the M6 format.** Rejected by the owner's decision. Anti-goal 1 would rest on Compliance alone through M1 to M5.
- **Put the figure check in `verify` now.** Rejected (see above).
- **Rubric scoring by a model judge in M0.** Rejected as more than the decision asks for. It needs a second model and its own calibration. It belongs to M6 together with the rest of design 15's rubric.
- **Prepare the book through the agent's own `setup`.** Rejected for these cases. It multiplies model spend and couples a status case to setup's behaviour. The M0 acceptance run already covers setup end to end.
- **Use an existing eval framework** (for example promptfoo, MIT). Rejected for M0. It adds a dev dependency for two check kinds over files the core already reads. M6 may revisit it.

## Consequences

- QE/E2E owns the cases and the runner. BA/PM adds the tickets to EPIC-001, and they need the round-trip spike (CAP-003, ADR-0003) and the example inputs (decision 9) first.
- FEAT-035's open item about early cases is answered for M0. Its full format is still M6.
- The cases are not NFR-gated. They evidence anti-goal 1 and feed the Compliance Checker's and the Release Manager's judgement. No new NFR is added, because the design states no measurable target for them.
- The figure check's false-positive rate is unknown until the first runs: `UNKNOWN - verify`.

## Rollback

The cases, results and runner are dev files outside the product. Delete or replace them, and supersede this ADR. Nothing in the book format or the CLI depends on them.
