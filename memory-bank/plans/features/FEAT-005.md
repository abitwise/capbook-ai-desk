---
id: FEAT-005
kind: feature
epic: EPIC-001
title: "Context packs and run manifests"
requirements: [FR-05, NFR-01, NFR-03, NFR-07]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.2, 9.5
created: 2026-11-27 by BA/PM
---
# FEAT-005 Context packs and run manifests

Epic: EPIC-001

## Value
Each agent starts from a small, purpose-built pack instead of browsing the book, and every artifact traces to exactly what the agent saw.

## Scope
- `capdesk context <role> --workflow <w> [--subject <id>]`: standing, situation and memory layers.
- Per-role size budget, filled in priority order; omitted items reported.
- `run start`, `run finish`, `run status`; manifest fields per design section 9.5, including each role's pack hash.

## Out of scope
- Roll-ups of older periods (FEAT-031).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the same book contents and policy version, **when** the same pack is built twice, **then** the two packs are byte-identical (equal hash).
- **Given** a role with budget N, **when** its pack is built, **then** the pack size is at most N and every omitted item is listed.
- **Given** a finished run, **when** its manifest is read, **then** it lists the workflow, policy version, position version hash and each role's context-pack hash.

## Requirements
- Functional: FR-05
- Non-functional: NFR-01, NFR-03, NFR-07

## Dependencies
FEAT-001, FEAT-004.

## Open items
- Per-role budget values and their unit: `UNKNOWN - verify` (design section 18, left to the builder).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0006, ADR-0007 and ADR-0008. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

`context <role> --workflow <w> [--subject <id>] [--run <id>]`. M0 roles: Desk Lead, Strategist, Bookkeeper, Portfolio Analyst, Compliance Checker. M0 workflows: `setup`, `update`, `status`.
- Filled in priority order within the role's `pack_budget_bytes`: required sections, standing, situation, memory. A section that does not fit whole is skipped and listed under `## Omitted` with the `capdesk show` call that fetches it (ADR-0008).
- No timestamps or absolute paths, so the same state gives the same pack id.
- With `--run`, the core stores the pack in `runs/<id>/packs/<role>.md` and writes its id, size and omitted list into the manifest. An agent never types a pack hash. Kit rule for FEAT-007: every workflow step calls `context` with `--run`, or NFR-03 is not met.
- Desk Lead pack: no holdings detail or dossiers. Compliance pack: only the artifact, the verify result, the limits and the checklist; never the conversation.

Runs: `run start --workflow <w> [--dispatch] [--harness]` creates `runs/<NNNN>-<workflow>/manifest.yaml` with `status: open`. Packs, artifacts and verdicts are added to it. `run finish <id>` closes it. `run status` answers "finished, and a verified artifact exists" (design 12.4).

| Case | Expected observable result |
|---|---|
| same pack built twice | equal id |
| role/workflow pair the role does not serve | proposed: exit `2`, names it; `UNKNOWN - verify` |
| `context` without `--run` | pack to stdout only; nothing recorded (ADR-0008) |
| required sections alone exceed the budget | exit `2` `PACK_REQUIRED_OVER_BUDGET`, sizes named |
| a run left open after an agent crash; `run start` while a run is open | SA-Q19 |
| harness and model | recorded as the Desk Lead declares them ("where known") |
| manifest times | audit timestamps from the CLI's injected `now`; not computed output (ADR-0002) |
