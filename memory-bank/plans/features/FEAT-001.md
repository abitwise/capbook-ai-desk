---
id: FEAT-001
kind: feature
epic: EPIC-001
title: "Book store, ledger and health check"
requirements: [NFR-04, NFR-08, NFR-10]
source: 2026-11-27-capbook-ai-desk-design.md sections 9, 10.5, 11
created: 2026-11-27 by BA/PM
---
# FEAT-001 Book store, ledger and health check

Epic: EPIC-001

## Value
The owner's records live in one private place that only the core writes, and any edit made around the core is visible.

## Scope
- Book layout per design section 9; `capdesk init`.
- The core as the only writer of the book; hash-chained ledger of every write.
- Git commit of each state change (on by default).
- `capdesk doctor` and `ledger adopt`.
- Exit codes per design section 10.5; `--json` and `--as-of` conventions.

## Out of scope
- Capability profiles `monitor` and `readonly` (FEAT-016).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a new empty directory, **when** `capdesk init` runs, **then** the directories named in design section 9 exist and `capdesk doctor` exits 0.
- **Given** a book in which one file was edited outside the core, **when** `capdesk doctor` runs, **then** it names that file and exits non-zero.
- **Given** any successful core write, **when** the write completes, **then** the ledger has exactly 1 new entry and the book's git history exactly 1 new commit.
- **Given** a command that fails validation, **when** it exits `2`, **then** no file in the book changed (byte compare before and after) and the error names the failing field or file.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-04, NFR-08, NFR-10

## Dependencies
None.

## Open items
- Ledger format and hashing scheme: Architect/Design (ADR).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0004, ADR-0006, ADR-0007, ADR-0011, ADR-0012, ADR-0014, ADR-0016, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions._

Actors: owner; core CLI (the only writer of the book); an out-of-band editor (the owner by hand, or an agent with file tools); git; the Desk Lead, which reacts to refusals and tells the owner what to do.

Write path, the same for every mutating command (guarded writer, ADR-0004 as amended by ADR-0011, ADR-0012, ADR-0014):
1. Profile check (M0: `interactive`, `readonly`). Denied: exit `2` `PROFILE_DENIED`, nothing written.
2. Book lock. Held: exit `1` `BOOK_LOCKED`. A lock whose pid is dead on the same host is broken with a warning.
2a. Doctor scan (ADR-0011). Any blocking finding: exit `2` `OUT_OF_BAND_PENDING`, each finding listed in `errors[]` with its doctor code and file, hint `capdesk ledger adopt <path>` or revert with git. Exempt: `init`, `adapter generate`, `ledger adopt` (adopt still refuses on `CHAIN_BROKEN`).
3. Validate the whole change set before writing: schema and cross-file rules, the approval on gated commands (`APPROVAL_REQUIRED`, `APPROVAL_NOT_APPLICABLE`, ADR-0012), the head check for position writes under the lock (`HEAD_MOVED`, ADR-0014), and, for a gated write inside a run, a `PASS` verdict on every item it writes (`VERDICT_REQUIRED`, `RUN_FLAG_REQUIRED`, ADR-0021). Any failure: exit `2`, 0 bytes changed, error names the field or file (NFR-10).
4. Write all files, then append ONE ledger entry for the command listing every file. A gated command's entry also carries `approval {instruction, items[], mode}` (ADR-0012).
5. Commit only the ledgered paths (auto-commit on by default), so a core commit never carries an out-of-band edit.
Observable result: +1 ledger entry, +1 commit, `doctor` exits 0 when nothing else is pending.

Blocking and non-blocking findings (ADR-0011). `doctor` itself reports every finding and exits `2` on any of them; the split only decides whether writes proceed.

| Finding | Blocks writes | Remedy |
|---|---|---|
| `CHAIN_BROKEN` | yes, and `ledger adopt` too | restore `.capdesk/ledger.jsonl` from git, run `doctor` again, then revert or adopt what remains |
| `FILE_MODIFIED`, `FILE_MISSING` | yes | revert with git and re-run the proper command; adopt only for the adoptable classes below |
| `OWNER_EDIT` (`strategy.md`) | yes | `ledger adopt strategy.md` with the owner's approval |
| `FILE_UNTRACKED` under a core-managed path (layout files, `policy/`, `positions/`, `imports/`, `prices/`, `reports/`, `runs/`, `.capdesk/` minus ignored paths) | yes | delete it, or adopt if it is a new price file or mapping file |
| `FILE_UNTRACKED` elsewhere (for example an export dropped in the book root) | no | none needed for writes; `doctor` still exits `2` (see SA-Q31) |
| `UNCOMMITTED` | no | the next write commits it |
| `INSTALL_DRIFT` | no | regenerate the adapter (ADR-0005) |

Read commands (`compute`, `render`, `context` without `--run`, `show`, `verify`, `policy show|validate`, `positions diff`, `run status`) run the same scan, add each blocking finding to `warnings[]` as `OUT_OF_BAND_PENDING`, and still answer. Nothing they produce can enter the book until the findings clear, because `artifact submit` is a write.

`init`. BA/PM rule: runs only on an empty directory or an empty git repository. Writes the ADR-0006 layout, `.capdesk/config.yaml` schema 1 with every key explicit (`schema: 1`, `approval_mode: chat`, `dispatch: auto|role-load` from `init --dispatch`, `git.autocommit: true`; ADR-0020), `.gitignore` (scratch and lock), the book `.gitattributes` with `* -text` (ADR-0016), a genesis entry (`prev` = 64 zeros) and a commit; `doctor` exits 0. Stored paths are POSIX (ADR-0016).

`ledger adopt <path>… --approval <text>|--approval-file <path>` (ADR-0011, ADR-0012). Gated; all-or-nothing across its paths; every path must carry a pending finding. +1 entry whose `approval.items` has one `adopt` item per path, +1 commit.

| Path class | Adoptable | Checked |
|---|---|---|
| `strategy.md` | modified (`OWNER_EDIT`) | valid UTF-8 |
| `.capdesk/config.yaml` | modified | config schema 1 (ADR-0020): `CONFIG_INVALID` for an unknown or missing key, `DISPATCH_SETTING_INVALID` for `dispatch` other than `auto`/`role-load`, `APPROVAL_MODE_UNSUPPORTED` for `approval_mode` other than `chat`. A refused adopt leaves the edit pending |
| `prices/<YYYY-MM-DD>.yaml` | modified or new | schema, filename date, instruments known, `source: manual`, additions only. A changed or removed existing entry gives `PRICE_CONFLICT` with the hint `prices set --correct` (ADR-0015) |
| `imports/mappings/<source>.yaml` | modified or new | schema (ADR-0014); every target instrument exists |
| every other path (`policy/*`, `positions/*`, raw `imports/*`, `policy.yaml`, `instruments.yaml`, `unknowns.yaml`, `.capdesk/state.yaml`, the ledger, `reports/**`, `runs/**`) | no: `NOT_ADOPTABLE`, naming the class and the remedy | — |
| any deletion (`FILE_MISSING`) | no | — |

Crash recovery is revert and re-run, not adopt: every M0 command is safe to repeat.

| Case | Expected observable result |
|---|---|
| validation failure on any write | exit `2`; byte compare before/after shows 0 changes, ledger unchanged |
| git commit fails | files and ledger stay consistent; exit `1`; `doctor` reports `UNCOMMITTED` (non-blocking); the next successful write commits them |
| crash after file renames, before the ledger append | `doctor` reports the files as modified or untracked; every later write is refused `OUT_OF_BAND_PENDING` until the owner reverts with git; then the command is re-run |
| ledger file edited | `CHAIN_BROKEN`; every write and every adopt refused; the owner restores the ledger from git |
| `strategy.md` edited by hand | `OWNER_EDIT`; `run start` and every other write refused `OUT_OF_BAND_PENDING`; the Desk Lead asks the owner to adopt it. No policy field changes; Compliance may `FAIL` a citation whose sentence changed (BA/PM rule, was SA-Q11) |
| `instruments.yaml` edited by hand | `FILE_MODIFIED`, blocking; adopt gives `NOT_ADOPTABLE`. Remedy: copy the edit to scratch, revert, run `instruments set` (ADR-0009) |
| a price entry added by hand to a date file | adoptable after the checks above; a changed existing entry gives `PRICE_CONFLICT` |
| an untracked file under `reports/` or `runs/` | blocking; `NOT_ADOPTABLE`; the owner deletes it |
| an export dropped in the book root | non-blocking: imports and other writes proceed; `doctor` exits `2` until it is moved or deleted (SA-Q31) |
| `ledger adopt` without an approval | exit `2` `APPROVAL_REQUIRED`, nothing written |
| `ledger adopt` on a path with no pending finding | refused, exit `2` (ADR-0011); the error code is not named: `UNKNOWN - verify` (Architect) |
| kit or adapter file edited in the book | `INSTALL_DRIFT`, non-blocking; untouched install files are ignored |
| out-of-band edit made after `run start`, mid-run | every later write in the run is refused, which includes `artifact submit`, dry runs with `--run` (they record proposals, ADR-0021), `run finish` and `run abandon`; whether `context --run` warns (read) or is refused (it stores a pack): SA-Q33 (Architect) |
| `--profile readonly` on any mutating command | exit `2` `PROFILE_DENIED`, nothing written |
| `init` on a non-empty directory or an existing book | refused, exit `2` (BA/PM rule); error code `UNKNOWN - verify` (Architect) |
| `--book` (default: working directory) is not a book | exit `2` (BA/PM rule; ADR-0007 has no upward search); error code `UNKNOWN - verify` (Architect) |
| `.capdesk/config.yaml` invalid (unknown key, missing key, bad value) | every command that opens the book exits `2` `CONFIG_INVALID` (or the field's own code) with `file` and `field`, nothing written; `doctor` reports it as a finding and still reports everything else (ADR-0020) |
| `init --dispatch spawn` (or any value but `auto`/`role-load`) | exit `2` `DISPATCH_SETTING_INVALID`, nothing written (ADR-0020) |
| two commands race for the book | the second gets exit `1` `BOOK_LOCKED`; nothing it would write is written |
