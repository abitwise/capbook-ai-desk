---
id: FEAT-003
kind: feature
epic: EPIC-001
title: "Positions: versions and imports"
requirements: [FR-02, FR-03, NFR-01, NFR-10]
source: 2026-11-27-capbook-ai-desk-design.md sections 9.2, 8.1
created: 2026-11-27 by BA/PM
---
# FEAT-003 Positions: versions and imports

Epic: EPIC-001

## Value
Positions stay true and complete, and a second import from the same broker asks no questions.

## Scope
- Position versions as full snapshots with origin, content hash and parent; `positions diff`.
- Generic CSV import (M0) and generic JSON import (FR-02); importer interface for contributors.
- Import scoped to one account; other accounts carried forward.
- All-or-nothing: unmapped rows go to the unknowns queue and nothing is applied.
- Saved import mappings per source.
- `positions add` / `positions close` for a change described in conversation.
- Bookkeeper role; the `update` workflow with a dry run and owner confirmation.

## Out of scope
- Reconciliation of executed decisions (FEAT-010).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an import file with 1 row that cannot be mapped, **when** `capdesk positions import` runs, **then** no new position version is written and that row is listed in `unknowns.yaml`.
- **Given** a successful import from a source, **when** a second file from the same source is imported, **then** 0 mapping questions are asked.
- **Given** an import scoped to account A, **when** it is applied, **then** every position in other accounts is byte-identical to the parent version.
- **Given** a trade described in conversation, **when** the owner confirms it, **then** a new position version exists whose parent is the previous version's hash.

## Requirements
- Functional: FR-02, FR-03
- Non-functional: NFR-01, NFR-10

## Dependencies
FEAT-001, FEAT-002 (instrument master).

## Open items
- Design section 17 names CSV only for M0; FR-02 also requires JSON. Whether JSON is part of the M0 exit: `UNKNOWN - verify` (owner).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0006 and ADR-0007. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

`update` flow (design 8: Bookkeeper → Compliance; owner gate: resolves unknowns; reconciliation is M1).
Import path:
1. The owner drops an export; the Desk Lead routes to `update`; `run start`.
2. `positions import <file> --account <id> --dry-run` against the current head.
3. The Bookkeeper pack holds the dry-run result (parsed rows, diff, unknowns), the mapping, the head and the instrument master (ADR-0008).
4. The Bookkeeper presents the diff and the unknowns; the owner confirms or declines.
5. Apply. The head must still be the one the dry run used. The new version replaces account A's rows and carries every other account forward byte-identical. `parent` = previous head id; `origin` = import plus the raw file hash. The raw file is stored once in `imports/`; the mapping is saved.
6. Compliance verdict; `run finish`; closing message.

Conversation path: the owner describes a change. The Bookkeeper expresses it as `positions add` (scoped to one account) without doing arithmetic; dry-run diff; owner confirms; new version. Cash effect and partial sells: SA-Q8.

Rules: a version is a full snapshot including cash rows; it is immutable; a correction is a new version; any two versions can be diffed; an import is all-or-nothing. Row mapping order: instrument id, saved mapping, unique ISIN, unique symbol (ADR-0006).

| Case | Expected observable result |
|---|---|
| file with 1 unmappable row | exit `2`; no version; every failing row listed with its line number. Also writing `unknowns.yaml` contradicts "exit 2 leaves the book unchanged": **BLOCKED**, SA-Q1, returned to BA/PM |
| a symbol not in the instrument master | unmappable, so the import is refused (ADR-0006). How the owner then adds the instrument: SA-Q27 |
| second file from the same source | 0 mapping questions; how the source name is chosen per import: SA-Q14 |
| a row whose `account` differs from `--account` (a multi-account export) | refused, exit `2`, foreign-account rows listed (ADR-0006). This is the behaviour the design implies (9.2 scope + all-or-nothing + never guess); silently skipping rows would break it. The owner splits the file per account |
| semicolon separator or decimal comma | refused, exit `2`, readable error (ADR-0006) |
| account absent from the previous version | added |
| content identical to the head | proposed: no new version, "no change" reported; `UNKNOWN - verify` |
| two rows for the same instrument and account | `UNKNOWN - verify` (merge or refuse) |
| row currency differs from the instrument master | `UNKNOWN - verify` |
| owner declines the dry run | nothing written |
| head moved between dry run and apply | apply refused; dry run re-run. Mechanism `UNKNOWN - verify` (Architect) |
| version `as_of`: export date or import date | SA-Q14 |
| JSON import | same rows through the same mapper; not M0 (design 17, ADR-0006); not on the exit path |
