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
- All-or-nothing: an import with any unmapped or invalid row is refused whole (exit 2, 0 bytes changed in the book). Unmapped rows are reported as unknowns in the dry-run result and the errors, with line number and identifiers, for the owner to resolve in the same `update` run (BA/PM decision on SA-Q1, option a, context `gf-tickets`, 2026-11-27).
- Saved import mappings per source.
- `positions add` / `positions close` for a change described in conversation.
- Bookkeeper role; the `update` workflow with a dry run and owner confirmation.

## Out of scope
- Reconciliation of executed decisions (FEAT-010).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an import file with 1 row that cannot be mapped, **when** `capdesk positions import` runs, **then** it exits `2`, no new position version is written, every book file (including `unknowns.yaml`) is byte-identical to before, and the dry-run result and the errors list that row as unknown with its line number, its identifiers and the exact `capdesk instruments set` command to add the missing instrument (owner decision 8). (Revised 2026-11-27 by BA/PM, SA-Q1 option a: the earlier wording also required an `unknowns.yaml` entry, which contradicted NFR-10.)
- **Given** a successful import from a source, **when** a second file from the same source is imported, **then** 0 mapping questions are asked.
- **Given** an import scoped to account A, **when** it is applied, **then** every position in other accounts is byte-identical to the parent version.
- **Given** a trade described in conversation, **when** the owner confirms it, **then** a new position version exists whose parent is the previous version's hash.

## Requirements
- Functional: FR-02, FR-03
- Non-functional: NFR-01, NFR-10

## Dependencies
FEAT-001, FEAT-002 (instrument master).

## Open items
- JSON import is not part of the M0 exit (gf-analysis decision). It stays in this feature as ticket CAP-019, off the exit path, so FR-02 is covered before the first public release (BA/PM, gf-tickets).
- Tickets: CAP-015, CAP-016, CAP-017, CAP-018, CAP-019, CAP-020, CAP-038 (context `gf-tickets`).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0006, ADR-0007, ADR-0009, ADR-0012, ADR-0014, ADR-0018, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions._

`update` flow (design 8: Bookkeeper → Compliance; owner gate: resolves unknowns and confirms the diff; reconciliation is M1). Compliance runs before the owner gate (owner decision 10).

Import path:
1. The owner supplies an export; the Desk Lead routes to `update`; `run start --workflow update`.
2. `positions import <file> --account <id> [--source <name>] [--map …] [--as-of <d>] --dry-run --run <id>`. `--source` defaults to `generic`; `--as-of` is the date the owner says the holdings are true (default today, echoed), never the export date or the run date (ADR-0014). The dry run changes no book state and returns the parsed rows, the diff for the scoped account, `data.head` (the head id or `none`) and `data.proposal`: with `--run` it records the exact version bytes the apply would store as a run proposal (ADR-0021). A refused dry run records nothing.
3. The Bookkeeper's pack holds the dry-run result, the saved mapping, the head and the instrument master (ADR-0008). The Bookkeeper presents the diff by quoting the result, never by computing.
4. Compliance before the gate (owner decision 10): `context compliance-checker --workflow update --run <id> --subject proposal:<id16>`, then a `compliance-verdict` with `items` naming the `positions` proposal and `gate: update` (ADR-0021).
5. Owner gate: the owner confirms or declines that diff.
6. Apply: the same command without `--dry-run`, plus `--expect-head <data.head>`, `--run <id>` and `--approval-file` (ADR-0012, ADR-0014). Refused `VERDICT_REQUIRED` unless the new version's bytes have a latest `PASS` in the run (ADR-0021). The head is checked under the book lock. The new version replaces the scoped account's rows and carries every other account forward byte-identical; `parent` = previous head; `origin {kind: import, account, file: sha256:…, format: csv, source}`; `accounts[]` gives the scoped account the command's as-of and carries the others' dates forward. One change set writes the version, `imports/<id16>.csv` (stored once), the mapping file (every identifier resolved through `--map`, ISIN or symbol is saved, so the next import from that source asks nothing), and `.capdesk/state.yaml`.
7. `run finish`; closing message.

Refused import (owner decision 8, ADR-0007). Any unmappable or invalid row refuses the whole import, on dry run and on apply: exit `2`, nothing written (no version, no `imports/` file, no mapping, no `unknowns.yaml` entry). The result lists EVERY failing row: `errors[]` (`ROW_UNMAPPED` or the row's validation code, with line and field) and `data.unmapped[]` (`line`, `account`, identifiers, `currency`, `reason` `NOT_IN_MASTER|AMBIGUOUS_ISIN|AMBIGUOUS_SYMBOL`, an `instrument_draft` whose `id`, `name`, `type` and `sleeve` are `null`, `add_command`, `map_command`), plus `data.retry_command`. The Bookkeeper hands back to the owner (design 6.3). A refused dry run records no proposal. Route (ADR-0009, ADR-0021): the owner fills the draft in `.capdesk/scratch/instruments-add.yaml` → `instruments set … --dry-run --run <id>` (proposal) → Compliance verdict (a gate such as `update-instruments`) → owner confirmation → `instruments set … --run <id> --approval-file` → the `retry_command` dry run, which records a new positions proposal. For an instrument already in the master under another identifier, the owner uses `map_command` (`--map isin|symbol:<value>=<instrument-id>`) instead.

Mapping order (ADR-0014): `instrument` column; the saved mapping of this source plus `--map`; a unique ISIN in the master; a unique symbol in the master.

Conversation path (`positions add`, owner decision 12, ADR-0018):
1. The owner states each trade: action, account, instrument, quantity, price, fees and currency (or an amount for a deposit or withdrawal). The Bookkeeper only transcribes them into a batch file in `.capdesk/scratch/`, every figure a quoted decimal string.
2. `positions add <file> --dry-run` returns `data.head`, each entry's computed `gross` and `cash_change`, every touched row before and after, and warnings. The core computes exactly (BigInt decimals, no rounding): buy cash −(gross + fees), quantity +q, cost basis +(gross + fees); sell cash +(gross − fees), quantity −q, a position sold to zero is removed. Entries apply in file order.
3. With `--run`, the dry run records a `positions` proposal; Compliance gives its verdict on it; then the owner confirms the diff the Bookkeeper quoted (ADR-0021).
4. Apply with `--expect-head`, `--run` and `--approval-file` (`VERDICT_REQUIRED` without a `PASS`): ONE version per confirmed batch; the batch may touch several accounts and changes exactly the rows it names; `origin {kind: manual, accounts, file, format: trades}`; the batch is stored once as `imports/<id16>.yaml`. `accounts[].as_of` is not advanced by a trade batch (Architect default; BA/PM may change it).

Rules: a version is a full snapshot including cash rows; it is immutable; a correction is a new version; any two versions can be diffed (`positions diff`); every write is all-or-nothing.

| Case | Expected observable result |
|---|---|
| file with 1 unmappable row | exit `2`; every book file byte-identical, `unknowns.yaml` included; the row listed with its line, identifiers, `instrument_draft` and the exact `instruments set` command (owner decision 8, BA/PM SA-Q1 option a) |
| several unmapped or invalid rows | every one listed, never only the first |
| a symbol matching two master instruments | `AMBIGUOUS_SYMBOL`, refused; resolved with `--map` |
| `--map` naming an instrument not in the master | exit `2` `INSTRUMENT_UNKNOWN` |
| `--map` contradicting a saved mapping entry | exit `2` `MAPPING_CONFLICT`, never silently overridden |
| second file from the same source | 0 mapping questions; the saved mapping resolves every row |
| a row whose `account` differs from `--account` (a multi-account export) | refused, exit `2`, every foreign-account row listed. The owner splits the file per account |
| semicolon separator or decimal comma | refused, exit `2`, readable error (ADR-0006) |
| account absent from the previous version | added; it gets its own `accounts[]` entry |
| same rows and same as-of as the head | warning `NO_CHANGE`, exit 0, nothing written (ADR-0014) |
| same rows, later as-of | a new version: the owner re-confirmed the account as of that date, which the `stale` block reads |
| `--as-of` earlier than the scoped account's current as-of | exit `2` `AS_OF_BEFORE_HEAD` |
| two rows for the same instrument and account | refused (BA/PM rule); error code `UNKNOWN - verify` (Architect) |
| row currency differs from the instrument master | refused (BA/PM rule); error code `UNKNOWN - verify` (Architect; ADR-0018's `CURRENCY_MISMATCH` is the candidate) |
| owner declines the dry run | nothing written; the run finishes with no version |
| head moved between dry run and apply | exit `2` `HEAD_MOVED`; the Bookkeeper re-runs the dry run. The new version has another parent, so its bytes differ: a new proposal, a new Compliance verdict and a new owner confirmation are needed |
| apply inside the run with no `PASS` on its version bytes | exit `2` `VERDICT_REQUIRED`, nothing written |
| apply without `--run` while the update run is open | exit `2` `RUN_FLAG_REQUIRED` |
| the owner applies an import from a terminal with no run open | allowed with an approval; no verdict needed (ADR-0021, outside any workflow gate) |
| apply without `--expect-head` or without an approval | exit `2` (`APPROVAL_REQUIRED` for the approval); nothing written |
| first import into a book with no version | `--expect-head none`; version 1 with `parent: null` |
| two accounts to load (for example at setup) | one dry run, Compliance, gate and apply per account, in sequence, because each apply binds to its own dry run's head (SA-Q35) |
| trade batch: instrument not in the master | exit `2` `INSTRUMENT_UNKNOWN`, hint: the exact `instruments set … --dry-run` command |
| trade batch: account not in the head | exit `2` `ACCOUNT_UNKNOWN`; accounts come into being only through `positions import` |
| trade batch: currency differs from the master or the held row | exit `2` `CURRENCY_MISMATCH`. A trade settled through broker FX cannot be expressed in M0; the next import corrects cash (open, BA/PM) |
| trade batch: sell of an instrument not held, or more than held at that point in the batch | exit `2` `POSITION_NOT_HELD` / `QUANTITY_EXCEEDS_HELD` |
| trade batch: a figure written as a YAML number | exit `2` `DECIMAL_STRING_REQUIRED` |
| trade batch: no entries | exit `2` `TRADES_EMPTY` |
| trade batch leaves cash negative | warning `CASH_NEGATIVE` in the dry run, shown to the owner; apply allowed (Architect default; BA/PM may make it a refusal) |
| partial sell: remaining cost basis | BLOCKED on the owner: average cost (Architect's recommendation) or owner-stated `cost_basis_after` (ADR-0018 decision 6). CAP-020 waits |
| trade batch `--as-of` earlier than the head's | exit `2` `AS_OF_BEFORE_HEAD`. Which date this compares to, now that an import can give the version an as-of earlier than its parent's: SA-Q34 (Architect) |
| first positions stated in conversation with no export | not possible in M0 (`ACCOUNT_UNKNOWN`); open, BA/PM (ADR-0018 open item) |
| a removal that is not a sale (transfer out, delisting): `positions close` | in this feature's scope (design 10.1) but in no ADR command list; open, BA/PM with the Architect (ADR-0018 open item). A full `sell` covers closing by sale |
| JSON import | the same rows through the same mapper and the same refusal contract (CAP-019); off the M0 exit path |
