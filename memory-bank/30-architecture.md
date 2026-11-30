# Architecture
_Updated: 2026-11-27 by greenfield-mapper; ADR pointers by architect-design_

<!--
  FORMAT — read before you fill this in. (clear voice; this is a technical file, not a role prompt.)

  Architecture, system patterns, and tech context: the shape of the system and the decisions
  that hold it together. Ships EMPTY — fill per-project during bootstrap. Record the why of a
  structural choice as an ADR in 50-decisions/, not here. Keep it short.
-->

## System context

Four parts with a strict line between the shared kit and the owner's private data (design §5):
harness → generated adapter → kit (markdown roles, workflows, templates, presets) → core
(`capdesk` library + CLI) → book (a separate private git repository: one portfolio, one
strategy). The owner talks to the harness; cron runs the token-free scan unattended. No server,
no database, no UI, no network except the optional price provider and notifier.

## Key components

- `src/core/model` — pure policy maths, compute, solvers, signal rules, screen; "as of" is an argument.
- `src/core/book` — the one guarded writer of the book: capability profile check, hash-chained ledger, git auto-commit, `doctor`.
- `src/core/context` — deterministic per-role context packs (standing / situation / memory) within a budget.
- `src/core/artifacts` — `render` computed blocks, `artifact submit`, `verify`.
- `src/core/codes.ts`, `src/core/result.ts` — the shared result contract (error-code registry, result object); leaf modules every core module and the CLI import (ADR-0007, gf-arch8).
- `src/cli` — thin `capdesk` CLI; the only place that reads clock, env and argv; exit codes 0/1/2/10.
- `src/adapters` — generates per-harness files from `kit/` (Claude Code and Antigravity CLI first).
- `kit/` — charter, role files, workflow skills, templates, presets. `examples/book/` — synthetic fixture and demo.

Layout and slice order: `greenfield-plan.md` §4–§7.

## System patterns

- Agents write words, the core computes numbers; computed blocks carry an input hash that `verify` checks.
- Files are the handoff: a role reads its pack, submits one artifact, returns its path.
- Inputs are immutable and content-hashed; corrections are new versions.
- Same book + policy version → byte-identical output (no clock reads in computation).
- Unattended runs are held to the `monitor` profile; the ledger exposes edits made around the core.
- Spawn mode where the harness has subagents; forced role-load mode as the tested fallback.

## Tech context

TypeScript on Node.js 22+ (design §18 call 2). `default_stack` web items (Fastify, Vue,
PostgreSQL, Playwright, Docker, Kubernetes) are overridden by the design; the per-item record is
in `greenfield-plan.md` §3. Permissively licensed dependencies only, few at runtime (§16,
NFR-09). Tooling (npm, tsc, vitest, ESLint/Prettier, `yaml`, `zod`) is proposed, pending the
toolchain ADR. Open structural items for ADRs: `greenfield-plan.md` §8 (O-1…O-15).

## Decisions (ADRs)

M0 structure is decided in `50-decisions/`: ADR-0001 toolchain (O-11), ADR-0002 determinism and
numbers (O-12), ADR-0003 computed-block markers and ADR-0004 ledger, guarded writer and git
(O-13), ADR-0005 adapter output location (O-14), ADR-0006 book layout and ADR-0007 CLI contract
(O-1, M0 part), ADR-0008 context-pack budgets (O-2). M0 follow-ups (subtask gf-arch2): ADR-0009 instrument
master writer, ADR-0010 block input classes and status-pack blocks, ADR-0011 out-of-band edits
and `ledger adopt`, ADR-0012 owner approval records, ADR-0013 run lifecycle and revisions,
ADR-0014 import source, as-of and head check, ADR-0015 manual price correction. Owner decisions of 2026-11-27 (subtask gf-arch3): ADR-0016 Node runtime floor
(24 LTS), platforms and CI, ADR-0017 valuation gaps, staleness thresholds and M0 policy defaults,
ADR-0018 `positions add` trade batch and exact stored arithmetic, ADR-0019 M0 agent-evaluation
cases; ADR-0006/0007 amended so a refused import writes nothing. Remaining M0 gaps (subtask gf-arch4): ADR-0020 book config schema 1
and the forced role-load setting, ADR-0021 Compliance before owner gates (proposals, pre-gate verdicts,
`VERDICT_REQUIRED`), ADR-0022 record-reference tokens checked by `verify`; ADR-0005 amended with the
install order `init` → `adapter generate` → setup. M0 edge cases (subtask gf-arch6): ADR-0023 one artifact
chain per run and kind (`ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED`), ADR-0024 `context --run` is a write,
a run blocked by an out-of-band edit, and `ledger adopt` during a run, ADR-0025 import mappings as
proposals and approval items, and Compliance subjects from the same run only, ADR-0026 codes for the
remaining M0 refusals; ADR-0018 amended (trade-batch `AS_OF_BEFORE_HEAD` per touched account) and
ADR-0002 amended (the `Math` ban as a class, `**` banned in `src/core/model`, lint ignores `tools/grugops/`).
Subtask gf-arch8: ADR-0027 M0 passive-core preset (proposed, awaiting owner approval); ADR-0018 average cost
on partial sells; ADR-0017 stale reading confirmed and cash rows in the `cash` sleeve; ADR-0008 Compliance
budget 32 KiB; ADR-0007 CLI usage codes and contract modules; ADR-0026 refusal order and head-refusing builders.
Subtask gf-arch71: ADR-0028 kit role-file front-matter keys and charter cap.
NFRs: `plans/nfr-catalog.md`.
