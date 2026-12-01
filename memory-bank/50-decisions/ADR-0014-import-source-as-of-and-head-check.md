# ADR-0014: Import source name, position version as-of, and the head check

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0006 (position version shape, mapping order, mapping file) and ADR-0007 (`positions import|add` flags). Answers System Analyst question SA-Q14. It also fixes the "head moved between dry run and apply" mechanism, which FEAT-003's behaviour table left to the Architect (context `gf-analysis`).

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0025: the dry run also returns `data.mapping_additions[]` and `data.mapping`. With `--run` it records the mapping file as a `mapping` proposal, and the apply's approval names it.
- ADR-0026 names the codes for the two calls this ADR's Consequences left open. Both are refused: `ROW_DUPLICATE`, and `CURRENCY_MISMATCH` for a row currency that differs from the master.
- ADR-0018 (gf-arch6): a trade batch's `AS_OF_BEFORE_HEAD` compares with each touched account's `accounts[].as_of`.

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). ADR-0026 (gf-arch22), item 4, places `NO_CHANGE` last in group 5. Inside a run, a `NO_CHANGE` apply gives no `VERDICT_REQUIRED`. A `NO_CHANGE` dry run with `--run` records no proposal, and `data.proposal` and `data.mapping_proposal` are `null`. "Rows equal" means field by field as stored strings (ADR-0007, gf-arch22). The text below is not edited.

Pointer (Architect/Design, subtask gf-arch86, 2026-12-01). The `--map` grammar stays `isin|symbol`; there is no `instrument:` kind. A refused-import row whose only identifier is the `instrument` cell gets `map_command: null` (ADR-0007, gf-arch86). The text below is not edited.

## Context

ADR-0006 saves mappings in `imports/mappings/<source>.yaml`, but nothing says how `<source>` is chosen per import. A position version has one `as_of`, but nothing says whether it is the export date or the import date. The generic CSV has no date column.

An import is scoped to one account (§9.2). Accounts are therefore updated at different times, and a single version-wide `as_of` misstates the accounts carried forward. The "stale data" block (ADR-0010) needs per-account dates.

The owner confirms a dry-run diff and the apply happens afterwards. If the head moved in between, the owner would have confirmed a diff against a different version.

## Decision

**Source name.** `positions import <file> --account <id> [--source <name>]`.
- `<name>` matches `[a-z0-9][a-z0-9-]{0,63}`. The default is `generic`.
- The saved mapping is `imports/mappings/<source>.yaml`: `{schema: 1, entries: [{kind: isin|symbol, value, instrument}]}`, sorted by `kind` then `value`.
- One source per broker is the intended use. The default shares one mapping across accounts. That is safe while identifiers mean the same instrument everywhere. Where two brokers use one symbol for different instruments, the owner passes `--source`.
- The version's `origin` becomes `{kind: import, account, file: sha256:<64hex>, format: csv, source: <name>}`. This replaces ADR-0006's `mapping:` key.

**Binding a broker identifier.** `--map <isin|symbol>:<value>=<instrument-id>`, repeatable, on `positions import`.
- It binds an identifier to an existing master instrument for this import. An unknown instrument id is refused with `INSTRUMENT_UNKNOWN`.
- A `--map` that contradicts a saved entry is refused with `MAPPING_CONFLICT`, never silently overridden.
- The mapping order (amends ADR-0006) is: `instrument` column, then the saved mapping of this source plus `--map`, then a unique ISIN in the master, then a unique symbol in the master.
- **On apply**, the mapping file gains an entry for every identifier this import resolved through `--map`, ISIN or symbol. It is written in the same change set. A second import from the same source therefore needs no `--map` and no questions (FR-02).
- A dry run writes no mapping.

**As-of.**
- A version's top-level `as_of` is the command's `--as-of`: the date the owner says these holdings are true. It is resolved in `src/cli` (default: today) and echoed (ADR-0002, ADR-0007). It is not the date of the import run, and not a date read from the file.
- New field `accounts: [{account, as_of}]`, sorted by `account`. The scoped account takes the command's as-of. The others carry forward their `as_of` unchanged.
- An as-of earlier than the scoped account's current `as_of` is refused with exit 2 `AS_OF_BEFORE_HEAD`.

**No-change rule.**
- The scoped account's rows equal the head's and its `as_of` is unchanged: report `NO_CHANGE` as a warning, exit 0, write nothing.
- The rows are equal but the as-of is later: write a new version. It records that the owner confirmed the account as of that date, which is what the stale-data block reads.

**Head check.**
- `--dry-run` returns `data.head`: the current head version id, or `none`.
- Applying requires `--expect-head <id|none>`. A mismatch with the current head is refused with exit 2 `HEAD_MOVED`, and the owner re-runs the dry run.
- The same applies to `positions add`.
- The guarded writer checks the head under the book lock, so no write can slip in between.

## Alternatives

- **Key mappings by account.** Rejected: a second account at the same broker would re-ask every question. A source names the thing that actually decides the identifiers, which is the broker.
- **Make `--source` required.** Rejected: the common case is one broker, and a forgotten flag would only cause one extra round of questions.
- **Use the import date as `as_of`.** Rejected: an export downloaded yesterday and imported today would be dated wrongly. The owner states the date, and the default covers the usual same-day case.
- **Add a date column to the CSV.** Not M0. Broker exports differ, and the generic format stays minimal. It can be added later as an optional column that must agree with `--as-of`.
- **Keep one version-wide `as_of`.** Rejected: an account untouched for months would look fresh after another account's import.
- **Compare content at apply time instead of the head id.** Rejected: the head id is exact, cheap, and already returned by the dry run.

## Consequences

- The Bookkeeper's dry run, the owner's confirmation and the apply are bound by the head id. Kit steps pass `data.head` through.
- The position-version schema gains `accounts[]`, and `origin` changes its key. Golden files for versions change. The format is still free to change before M7 (ADR-0006).
- ~~Duplicate rows for one instrument and account, and a row currency that differs from the master, remain `UNKNOWN - verify` behaviour calls in FEAT-003. Each needs a merge-or-refuse decision, which is not made here.~~ (gf-arch6) BA/PM decided to refuse both. The codes are `ROW_DUPLICATE` and `CURRENCY_MISMATCH` (ADR-0026).
- Tests needed: default and named source, saved-mapping hit on a second import, `--map` saved on apply, `MAPPING_CONFLICT`, `INSTRUMENT_UNKNOWN`, `AS_OF_BEFORE_HEAD`, `NO_CHANGE` vs a later as-of, `HEAD_MOVED`, and `--expect-head none` on the first import.

## Rollback

Before M7: change the flags or the version fields, regenerate the golden files, and supersede this ADR. Stored versions are immutable. A changed schema reads old versions by their `schema` value.
