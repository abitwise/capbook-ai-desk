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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0006, ADR-0007, ADR-0008, ADR-0010, ADR-0011, ADR-0013, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions._

`context <role> --workflow <w> [--subject <id>] [--run <id>]`. M0 roles: Desk Lead, Strategist, Bookkeeper, Portfolio Analyst, Compliance Checker. M0 workflows: `setup`, `update`, `status`.
- Filled in priority order within the role's `pack_budget_bytes`: required sections, standing, situation, memory. A section that does not fit whole is skipped and listed under `## Omitted` with the `capdesk show` call that fetches it (ADR-0008).
- No timestamps or absolute paths, so the same state gives the same pack id.
- With `--run`, the core stores the pack in `runs/<id>/packs/<role>.md` and writes its id, size and omitted list into the manifest. An agent never types a pack hash. Kit rule for FEAT-007: every workflow step calls `context` with `--run`, or NFR-03 is not met.
- Desk Lead pack: no holdings detail or dossiers. Bookkeeper pack: the dry-run result, the saved mapping, the head and the instrument master. Compliance pack: only the subject, the verify result, the limits and the checklist; never the conversation. Before an owner gate the subject is one or more run proposals (`--subject proposal:<id16>`, repeatable): each proposal's bytes plus its diff against the current head (or "no head yet"), or its `verify` result for an artifact (ADR-0021). Over budget: `PACK_REQUIRED_OVER_BUDGET`, and the kit splits the gate into several verdicts. Whether 24 KiB holds a strategy and its policy together is `UNKNOWN - verify` on the example inputs.

Runs (ADR-0006 as amended by ADR-0013):
- `run start --workflow <w> [--dispatch spawn|role-load] [--harness <h>] [--profile <p>] [--as-of <d>]` resolves the dispatch mode against config `dispatch` (ADR-0020: `auto` takes `--dispatch`, and omitting it gives `DISPATCH_REQUIRED`; `role-load` forces role-load, with warning `DISPATCH_FORCED` if `spawn` was passed), records `dispatch_mode` and `dispatch_forced`, and creates `runs/<NNNN>-<workflow>/manifest.yaml` with `status: open` and the run's single as-of, policy version, position version and price selection id. It is a write, so it passes the guarded writer, step 2a included (ADR-0011).
- One open run per book: `run start` while a run is open gives exit `2` `RUN_OPEN`, naming the open run and its `started_at`, hint `capdesk run abandon <id>`. There is no clock-based expiry.
- Any command given `--run <id>` for a run that is not open gives exit `2` `RUN_NOT_OPEN`. Commands that take no `--run` still work with no run open.
- Packs, proposals (`proposals[] {kind, id, path}`, from dry runs given `--run`, stored under `runs/<id>/proposals/`), artifacts (with `supersedes`) and verdicts (`verdicts[] {gate, artifact, items, verdict, reasons, record}`) are added to the manifest as they are stored (ADR-0021). A dry run with `--run` is a write: lock, pending-edit scan, refused under `readonly`. Re-recording a byte-identical proposal is a no-op.
- `run abandon <id> [--reason <text>]`: `status: abandoned`, `finished_at`, `reason`. Not gated. Stored artifacts and verdicts stay.
- `run finish <id>`: `finished` when every chain-head artifact of a kind that needs a verdict (every M0 kind except `compliance-verdict`) has a latest verdict of `PASS`, found by its path or by an `artifact` item with its content hash, so a pre-gate `PASS` on its proposal counts (ADR-0021); otherwise `failed` with `outcome_reasons[]` naming each such artifact and its last verdict reasons. Exit 0 either way; `data.status` carries the outcome.
- `run status [<id>]` answers "finished, with a passing artifact" for the harness checks (design 12.4) and the M0 exit run, and reports `outcome_reasons`.

| Case | Expected observable result |
|---|---|
| same pack built twice | equal id |
| role/workflow pair the role does not serve | proposed: exit `2`, names it; `UNKNOWN - verify` (Architect) |
| `context` without `--run` | pack to stdout only; nothing recorded (ADR-0008) |
| required sections alone exceed the budget | exit `2` `PACK_REQUIRED_OVER_BUDGET`, sizes named |
| `run start` while another run is open (for example left by a crashed session) | exit `2` `RUN_OPEN`; the Desk Lead runs `run abandon <id>`, starts again, and says so in its closing message |
| `context --run`, `artifact submit` or `run finish` naming a finished, failed or abandoned run | exit `2` `RUN_NOT_OPEN`, nothing written |
| `run start` with a blocking out-of-band edit pending | exit `2` `OUT_OF_BAND_PENDING`; no run is created |
| an out-of-band edit appears mid-run | later writes in the run are refused, including `run finish` and `run abandon`, until the owner reverts or adopts. Whether `context --run` warns or is refused: SA-Q33 (Architect) |
| every artifact `PASS` | `run finish` gives `status: finished` |
| a chain head without `PASS` (FAIL, or no verdict yet) | `run finish` gives `status: failed` with the reasons; exit 0 |
| a failed or abandoned `status` run | never becomes the `changes` block's default base (ADR-0010) |
| config `dispatch: role-load` | every run records `dispatch_mode: role-load`, `dispatch_forced: true`, whatever `--dispatch` said (ADR-0020) |
| a proposal of an item kind after three `FAIL` verdicts on that kind in the run | exit `2` `REVISION_LIMIT` (ADR-0021) |
| harness and model | recorded as the Desk Lead declares them ("where known") |
| manifest times | audit timestamps from the CLI's injected `now`; not computed output (ADR-0002) |
| `--as-of` omitted on later commands in a run whose session crosses midnight | the default moves to the new date; renders then disagree with the run's as-of and `artifact submit` is refused `AS_OF_MISMATCH` (ADR-0010). Kit rule: pass the run's as-of explicitly on every `context` and `render` call |
