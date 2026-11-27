---
id: FEAT-006
kind: feature
epic: EPIC-001
title: "Computed blocks and artifact verification"
requirements: [FR-06, NFR-03, NFR-10]
source: 2026-11-27-capbook-ai-desk-design.md sections 10.3
created: 2026-11-27 by BA/PM
---
# FEAT-006 Computed blocks and artifact verification

Epic: EPIC-001

## Value
Agent prose can never carry a number the core did not compute.

## Scope
- `render <block>`: computed markdown blocks wrapped in markers carrying a hash of their inputs.
- `artifact submit` as the only way prose enters the book; it runs `verify` and refuses a failing artifact.
- `verify`: required front matter, intact computed blocks that match their inputs, referenced records exist.
- `drafts/` for agent drafts awaiting promotion.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an artifact with one digit changed inside a computed block, **when** `capdesk verify` runs, **then** it exits `2` and names the block.
- **Given** a failing artifact, **when** `capdesk artifact submit` runs, **then** it is refused and no file in the book changes.
- **Given** an artifact that mentions a decision id that does not exist, **when** `capdesk verify` runs, **then** it exits `2` and names the id.

## Requirements
- Functional: FR-06
- Non-functional: NFR-03, NFR-10

## Dependencies
FEAT-001, FEAT-004.

## Open items
- None known.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0003, ADR-0006 and ADR-0007. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

- `render <block>` is a pure read and needs no run. Its markers carry the block kind, as-of, input refs (policy, positions, prices) and the body hash. M0 kinds: `weights`, `drift`, `cash-buckets`, `caps`, `concentration`, `coverage`, `unknowns`.
- `artifact submit <file> --kind <k> --run <id> --role <r>` runs `verify`. On pass: stores the artifact under `reports/<kind>/`, adds 1 ledger entry and 1 commit, records it in the manifest, returns the path. On fail: exit `2`, book unchanged, reasons named.
- `verify <artifact>` checks: (1) required front matter (`kind`, `run`, `role`, `as_of`, `context_pack`); (2) per block, in order: `BLOCK_MALFORMED`, `BLOCK_ALTERED`, `BLOCK_INPUT_MISSING`, `BLOCK_STALE`; (3) every signal, decision and dossier id mentioned exists (design 10.3). M0 has none of these records, so any such reference fails.

| Case | Expected observable result |
|---|---|
| one digit changed inside a block | exit `2`, `BLOCK_ALTERED`, names the block |
| body and body hash both changed | exit `2`, `BLOCK_STALE` at submit (re-render differs) |
| marker malformed, unpaired, or a CRLF file | exit `2` |
| harness reflows a table inside a block | `BLOCK_ALTERED`: exact bytes are required. Whether agents copy blocks verbatim is unproven until the round-trip slice (ADR-0003) |
| a stored artifact verified later, after inputs moved on | passes with a `BLOCK_STALE` warning, not a failure (ADR-0003) |
| mentions a decision id that does not exist | exit `2`, names the id. Detection rule for "mentions": `UNKNOWN - verify` (Architect) |
| status-pack sections "what changed", "inbox", "stale data" | no M0 block kind covers them, so their figures would be unverified prose numbers: SA-Q28 |
| a required section missing from a status pack | whether `verify` checks required blocks per artifact kind: `UNKNOWN - verify`. FEAT-007 acceptance needs the check made somewhere |
| a number written in prose outside any block | not detected by `verify` in M0 (ADR-0003); Compliance and agent evaluations carry it (SA-Q23) |
| submit without `--run` | refused, exit `2` (required flag, ADR-0007) |
| the same file submitted twice | `UNKNOWN - verify` (two stored copies, or refused) |
