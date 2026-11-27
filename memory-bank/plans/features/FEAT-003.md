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
- `positions add` for a change described in conversation. `positions close` is deferred to M1 (EPIC-002), BA/PM decision in context `gf-plan4`: a removal by sale is a full `sell` in `positions add`, and any other removal (transfer out, delisting) is picked up by the account's next `positions import`, which replaces that account's rows whole (ADR-0014).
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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0006, ADR-0007, ADR-0009, ADR-0012, ADR-0014, ADR-0018, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`): the mapping proposal and `mapping` approval item (ADR-0025, SA-Q37), the same-run Compliance subject (ADR-0025, SA-Q38), the trade-batch as-of per account (ADR-0018 as amended in gf-arch6, SA-Q34), the row codes (ADR-0026), and the BA/PM decisions on the ADR-0018 defaults and open items (context `gf-plan3`)._ Lines updated 2026-11-27 (context `gf-analysis6`): `positions close` deferred to M1 and same-day trade batches kept allowed (BA/PM decisions in context `gf-plan4`); average cost for a partial sell (owner 3A, ADR-0018 decision 6 as amended in gf-arch8); one cycle per account confirmed (owner 7A); `REVISION_LIMIT` per account and per mapping source, with `source` on the `mapping` entry of `proposals[]` (ADR-0021 rule 7, ADR-0025 gf-arch12; SA-Q42 resolved); `FLAG_MISSING` for an absent `--account` (ADR-0007 gf-arch10; SA-Q46 resolved)._

`update` flow (design 8: Bookkeeper → Compliance; owner gate: resolves unknowns and confirms the diff; reconciliation is M1). Compliance runs before the owner gate (owner decision 10).

Import path:
1. The owner supplies an export; the Desk Lead routes to `update`; `run start --workflow update`.
2. `positions import <file> --account <id> [--source <name>] [--map …] [--as-of <d>] --dry-run --run <id>`. `--account` is required on dry run and apply: absent, exit `2` `FLAG_MISSING`, `field: account`, before the book is opened (ADR-0007 gf-arch10, CAP-017). `--source` defaults to `generic`; `--as-of` is the date the owner says the holdings are true (default today, echoed), never the export date or the run date (ADR-0014). The dry run changes no book state and returns the parsed rows, the diff for the scoped account, `data.head` (the head id or `none`) and `data.proposal`: with `--run` it records the exact version bytes the apply would store as a run proposal (ADR-0021). When the import would add entries to `imports/mappings/<source>.yaml` (identifiers resolved through `--map`, a unique ISIN or a unique symbol), it also returns `data.mapping_additions[]` (`{kind, value, instrument}`, sorted by `kind` then `value`) and `data.mapping` (`{path, id}`, `id` = `sha256:` of the full mapping file as the apply would write it), and with `--run` records a second proposal `runs/<id>/proposals/mapping-<id16>.yaml` holding those exact bytes, returned as `data.mapping_proposal`; both proposals enter the manifest's `proposals[]` in one change set and one ledger entry, the `mapping` entry carrying `source: <name>` (ADR-0025 gf-arch12; CAP-017, CAP-018, CAP-050). With no additions, `data.mapping_additions[]` is empty, `data.mapping` is `null`, and only the `positions` proposal is recorded. A refused dry run records nothing.
3. The Bookkeeper's pack holds the dry-run result, the saved mapping, the head and the instrument master (ADR-0008). The Bookkeeper presents the diff by quoting the result, never by computing, and quotes `data.mapping_additions[]` with the diff against the saved mapping, so the owner's words at the gate cover them (ADR-0025 kit rule).
4. Compliance before the gate (owner decision 10): `context compliance-checker --workflow update --run <id> --subject proposal:<id16>` for each proposal (each must be a proposal of this run, else `PROPOSAL_NOT_IN_RUN`, ADR-0025). For a `mapping` proposal the pack's task section holds the added entries and the diff against the saved file, or "no saved mapping yet". Then a `compliance-verdict` with `items` naming the `positions` proposal and, when recorded, the `mapping` proposal, and `gate: update` (ADR-0021, ADR-0025). On `FAIL` the Bookkeeper re-runs the dry run; at most three `FAIL`s per revision scope in the run: (`positions`, the account) for an import, (`positions`) for a `positions add` batch, (`mapping`, the source) read from `proposals[].source` (ADR-0021 rule 7 gf-arch12). What Compliance judges at the setup gate 2 is in FEAT-002 (a breach in the recorded holdings is not a `FAIL` reason); BA/PM's gf-plan5 decision says the same rule is needed at the `update` gate, but CAP-038 and the Compliance Checker role (CAP-034) do not carry it yet (BA/PM follow-up, context `gf-plan5`).
5. Owner gate: the owner confirms or declines that diff and the mapping additions (one more item only at gates that add mappings; a repeat import from the same source usually adds none).
6. Apply: the same command without `--dry-run`, plus `--expect-head <data.head>`, `--run <id>` and `--approval-file` (ADR-0012, ADR-0014). The approval's `items` name the version and, when entries are added, the mapping file as item kind `mapping` with id `imports/mappings/<source>.yaml@sha256:<hex>` (ADR-0025). Refused `VERDICT_REQUIRED` unless the new version's bytes and, when entries are added, the mapping file's bytes each have a latest `PASS` in the run, matched by content hash (ADR-0021, ADR-0025). The head is checked under the book lock. The new version replaces the scoped account's rows and carries every other account forward byte-identical; `parent` = previous head; `origin {kind: import, account, file: sha256:…, format: csv, source}`; `accounts[]` gives the scoped account the command's as-of and carries the others' dates forward. One change set writes the version, `imports/<id16>.csv` (stored once), the mapping file (every identifier resolved through `--map`, ISIN or symbol is saved, so the next import from that source asks nothing), and `.capdesk/state.yaml`.
7. Optional prices step (SA-Q30, BA/PM rule in context `gf-plan3`): after the apply, the Bookkeeper transcribes owner-supplied prices with `prices set` and quotes the coverage (FEAT-002 step 9, FEAT-004).
8. `run finish`; closing message.

Refused import (owner decision 8, ADR-0007). Any unmappable or invalid row refuses the whole import, on dry run and on apply: exit `2`, nothing written (no version, no `imports/` file, no mapping, no `unknowns.yaml` entry). The result lists EVERY failing row: `errors[]` (`ROW_UNMAPPED` or the row's validation code, with line and field; row validation codes include `ROW_DUPLICATE`, `ROW_ACCOUNT_MISMATCH` and `CURRENCY_MISMATCH`, ADR-0026) and `data.unmapped[]` (`line`, `account`, identifiers, `currency`, `reason` `NOT_IN_MASTER|AMBIGUOUS_ISIN|AMBIGUOUS_SYMBOL`, an `instrument_draft` whose `id`, `name`, `type` and `sleeve` are `null`, `add_command`, `map_command`), plus `data.retry_command`. The Bookkeeper hands back to the owner (design 6.3). A refused dry run records no proposal. Route (ADR-0009, ADR-0021): the owner fills the draft in `.capdesk/scratch/instruments-add.yaml` → `instruments set … --dry-run --run <id>` (proposal) → Compliance verdict (gate `update-instruments`, CAP-038) → owner confirmation → `instruments set … --run <id> --approval-file` → the `retry_command` dry run, which records a new positions proposal and, when it adds mapping entries, a new mapping proposal (ADR-0025). For an instrument already in the master under another identifier, the owner uses `map_command` (`--map isin|symbol:<value>=<instrument-id>`) instead.

Mapping order (ADR-0014): `instrument` column; the saved mapping of this source plus `--map`; a unique ISIN in the master; a unique symbol in the master.

Conversation path (`positions add`, owner decision 12, ADR-0018):
1. The owner states each trade: action, account, instrument, quantity, price, fees and currency (or an amount for a deposit or withdrawal). The Bookkeeper only transcribes them into a batch file in `.capdesk/scratch/`, every figure a quoted decimal string.
2. `positions add <file> --dry-run` returns `data.head`, each entry's computed `gross` and `cash_change`, every touched row before and after, and warnings. The core computes exactly (BigInt decimals, no rounding): buy cash −(gross + fees), quantity +q, cost basis +(gross + fees); sell cash +(gross − fees), quantity −q, a position sold to zero is removed. Entries apply in file order.
3. With `--run`, the dry run records a `positions` proposal; Compliance gives its verdict on it; then the owner confirms the diff the Bookkeeper quoted (ADR-0021).
4. Apply with `--expect-head`, `--run` and `--approval-file` (`VERDICT_REQUIRED` without a `PASS`): ONE version per confirmed batch; the batch may touch several accounts and changes exactly the rows it names; `origin {kind: manual, accounts, file, format: trades}`; the batch is stored once as `imports/<id16>.yaml`. `accounts[].as_of` is not advanced by a trade batch (Architect default, kept by BA/PM in context `gf-plan3`). The version's top-level `as_of` is the batch's `--as-of`, and may be earlier than the parent's; no M0 rule reads it for ordering or freshness (ADR-0018 decision 7). A trade batch writes no mapping file.
As-of check (ADR-0018 decision 4 as amended in gf-arch6; SA-Q34 resolved): `--as-of` is compared with the `accounts[].as_of` of every account the batch touches, deposits and withdrawals included, never with the head's top-level `as_of`. Strictly earlier than a touched account's date: exit `2` `AS_OF_BEFORE_HEAD`, one error per such account naming the account and its date, `field: entries[i].account` for the first entry touching it. The same date is allowed (Architect default, kept by BA/PM in context `gf-plan4`, decision 2; CAP-020 criterion 9). Kit prose only, no code: when the dates match, the Bookkeeper asks the owner whether that export already holds the trade before it presents the gate.

Rules: a version is a full snapshot including cash rows; it is immutable; a correction is a new version; any two versions can be diffed (`positions diff`); every write is all-or-nothing.

| Case | Expected observable result |
|---|---|
| file with 1 unmappable row | exit `2`; every book file byte-identical, `unknowns.yaml` included; the row listed with its line, identifiers, `instrument_draft` and the exact `instruments set` command (owner decision 8, BA/PM SA-Q1 option a) |
| several unmapped or invalid rows | every one listed, never only the first |
| a symbol matching two master instruments | `AMBIGUOUS_SYMBOL`, refused; resolved with `--map` |
| `--map` naming an instrument not in the master | exit `2` `INSTRUMENT_UNKNOWN` |
| `--map` contradicting a saved mapping entry | exit `2` `MAPPING_CONFLICT`, never silently overridden |
| second file from the same source | 0 mapping questions; the saved mapping resolves every row |
| a row whose `account` differs from `--account` (a multi-account export) | exit `2` `ROW_ACCOUNT_MISMATCH`, one error per such row with `line` and `field: account`, every failing row listed, nothing written (ADR-0026). The owner splits the file per account |
| semicolon separator or decimal comma | refused, exit `2`, readable error (ADR-0006) |
| account absent from the previous version | added; it gets its own `accounts[]` entry |
| same rows and same as-of as the head | warning `NO_CHANGE`, exit 0, nothing written, mapping file included: the next import resolves those rows the same way again (ADR-0014, ADR-0025) |
| same rows, later as-of | a new version: the owner re-confirmed the account as of that date, which the `stale` block reads |
| `--as-of` earlier than the scoped account's current as-of | exit `2` `AS_OF_BEFORE_HEAD` |
| two rows for the same holding in the scoped account (same instrument for position rows, same currency for cash rows) | exit `2` `ROW_DUPLICATE`, one error per repeated row with `line`, naming the first row's line; checked after identifier resolution, so two different identifiers resolving to one instrument are duplicates; nothing written (BA/PM rule; ADR-0026). Rows are never summed |
| a file with both duplicate and unmapped rows | every failing row listed (`ROW_DUPLICATE` and `ROW_UNMAPPED`), nothing written (ADR-0026, ADR-0007) |
| row currency differs from the instrument master | exit `2` `CURRENCY_MISMATCH` with `line` and `field: currency`; same refused-import contract (BA/PM rule; ADR-0026) |
| owner declines the dry run | nothing written; the run finishes with no version |
| head moved between dry run and apply | exit `2` `HEAD_MOVED`; the Bookkeeper re-runs the dry run. The new version has another parent, so its bytes differ: a new proposal, a new Compliance verdict and a new owner confirmation are needed |
| apply inside the run with no `PASS` on its version bytes | exit `2` `VERDICT_REQUIRED`, nothing written |
| apply with a `PASS` on the version but none on the `mapping` proposal | exit `2` `VERDICT_REQUIRED`, naming the mapping item; nothing written (ADR-0025) |
| `instruments set` (or an adopted mapping edit) between the dry run and the apply | the mapping file the apply would write has another hash, so no `PASS` matches: exit `2` `VERDICT_REQUIRED`; the Bookkeeper re-runs the dry run, which records a new mapping proposal for a new verdict and confirmation (ADR-0025) |
| import that adds no mapping entries | one proposal (`positions`); the approval and the verdict name the version only (ADR-0025) |
| Compliance subject `proposal:<id16>` from another run, an unknown id, or given without `--run` | exit `2` `PROPOSAL_NOT_IN_RUN`, no pack stored; for another run's proposal the error names that run, hint: re-run the dry run with `--run` (ADR-0025) |
| ledger replay over an import entry that wrote `imports/mappings/<source>.yaml` | the entry carries a `mapping` item naming that file; a hand-edited mapping file still goes through `ledger adopt` with `adopt` items (ADR-0025, ADR-0011) |
| apply without `--run` while the update run is open | exit `2` `RUN_FLAG_REQUIRED` |
| the owner applies an import from a terminal with no run open | allowed with an approval; no verdict needed (ADR-0021, outside any workflow gate). The approval items still name the mapping file when entries are added (ADR-0025) |
| apply without `--expect-head` or without an approval | exit `2` (`APPROVAL_REQUIRED` for the approval); nothing written |
| first import into a book with no version | `--expect-head none`; version 1 with `parent: null` |
| two accounts to load (for example at setup) | one dry run, Compliance, gate and apply per account, in sequence, because each apply binds to its own dry run's head; confirmed by the owner (second decision set, 7A; SA-Q35 closed). `REVISION_LIMIT` counts per account, so `FAIL`s on one account's proposals never hand back early on the next (ADR-0021 rule 7 gf-arch12, worked example 1) |
| an import dry run that adds mapping entries while (`mapping`, its source) already has three `FAIL`s in the run | refused whole with `REVISION_LIMIT` naming `mapping` and the source, nothing recorded, even when the account's own `positions` scope is below three; the same import with no mapping additions, or from another source, is accepted (ADR-0021 rule 7 gf-arch12, worked example 3) |
| `positions import` without `--account` | exit `2` `FLAG_MISSING`, `field: account`, before `NOT_A_BOOK` (ADR-0007 gf-arch10, CAP-017 criterion 11) |
| import or trade-batch apply (no `--dry-run`) without `--expect-head` | exit `2`, nothing written. By the ADR-0007 gf-arch10 rule (a requirement that depends only on other flags is `FLAG_MISSING`), this is `FLAG_MISSING`, `field: expect-head`, from argv; CAP-017 and CAP-020 do not state the condition yet (BA/PM follow-up) |
| trade batch: instrument not in the master | exit `2` `INSTRUMENT_UNKNOWN`, hint: the exact `instruments set … --dry-run` command |
| trade batch: account not in the head | exit `2` `ACCOUNT_UNKNOWN`; accounts come into being only through `positions import` |
| trade batch: currency differs from the master or the held row | exit `2` `CURRENCY_MISMATCH`. A trade settled through broker FX cannot be expressed in M0; the next import corrects cash. Cross-currency settlement is out of CAP-020 scope (BA/PM, context `gf-plan3`) |
| trade batch: sell of an instrument not held, or more than held at that point in the batch | exit `2` `POSITION_NOT_HELD` / `QUANTITY_EXCEEDS_HELD` |
| trade batch: a figure written as a YAML number | exit `2` `DECIMAL_STRING_REQUIRED` |
| trade batch: no entries | exit `2` `TRADES_EMPTY` |
| trade batch leaves cash negative | warning `CASH_NEGATIVE` in the dry run, shown to the owner; apply allowed (Architect default, kept by BA/PM in context `gf-plan3`) |
| partial sell: remaining cost basis | average cost (owner, second decision set, 3A); the rule, its rounding and the worked examples are in ADR-0018 decision 6 as amended in gf-arch8; CAP-020 is no longer blocked |
| trade batch `--as-of` earlier than a touched account's `accounts[].as_of` | exit `2` `AS_OF_BEFORE_HEAD`, one error per such account, naming the account and its date (ADR-0018 as amended in gf-arch6; SA-Q34 resolved) |
| trade batch dated after every touched account's date but before the head's top-level `as_of` (another account was imported later) | accepted; the top-level `as_of` is not compared (ADR-0018) |
| trade batch dated the same day as a touched account's snapshot | accepted (BA/PM kept the Architect default, context `gf-plan4`); the Bookkeeper first asks the owner whether that export already holds the trade; the dry run shows every touched row before and after, and the next import replaces the account's rows (CAP-020 criterion 9) |
| first positions stated in conversation with no export | not possible in M0 (`ACCOUNT_UNKNOWN`); opening balances stated in chat are out of CAP-020 scope (BA/PM, context `gf-plan3`) |
| a removal that is not a sale (transfer out, delisting) | no `positions close` in M0: deferred to M1 (EPIC-002), BA/PM decision in context `gf-plan4` (note 20261127T231311Z-ba-pm-decision-68e443b0); the Scope line says so. The account's next `positions import` replaces its rows whole and so drops the holding (ADR-0014); a removal by sale is a full `sell` in `positions add` (ADR-0018). |
| JSON import | the same rows through the same mapper and the same refusal contract (CAP-019); off the M0 exit path |
