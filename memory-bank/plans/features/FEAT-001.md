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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0004, ADR-0006 and ADR-0007. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

Actors: owner; core CLI (the only writer of the book); an out-of-band editor (the owner by hand, or an agent with file tools); git.

Write path, the same for every mutating command (guarded writer, ADR-0004):
1. Profile check (M0: `interactive`, `readonly`). Denied: exit `2` `PROFILE_DENIED`, nothing written.
2. Book lock. Held: exit `1` `BOOK_LOCKED`.
3. Validate the whole change set before writing. Any failure: exit `2`, 0 bytes changed, error names the field or file (NFR-10).
4. Write all files, then append ONE ledger entry for the command (all its files listed).
5. Commit only the ledgered paths (auto-commit on by default), so a core commit never carries an out-of-band edit.
Observable result: +1 ledger entry, +1 commit, `doctor` exits 0.

- `init` on an empty directory: the ADR-0006 layout, a genesis entry (`prev` = 64 zeros), a commit; `doctor` exits 0. `init` on a non-empty directory or an existing book: `UNKNOWN - verify` (refuse or no-op).
- `doctor` reports `CHAIN_BROKEN`, `FILE_MODIFIED`, `FILE_MISSING`, `FILE_UNTRACKED`, `OWNER_EDIT`, `UNCOMMITTED`, `INSTALL_DRIFT`. Clean: exit 0; any finding: exit `2` (ADR-0007). An allowed hand edit of `strategy.md` (`OWNER_EDIT`) also gives exit `2` until it is adopted, so any test expecting a clean `doctor` after such an edit must run `ledger adopt` first.
- `ledger adopt <path>`: +1 entry, +1 commit. Revert is a plain git action by the owner; afterwards `doctor` is clean.

| Case | Expected observable result |
|---|---|
| validation failure on any write | exit `2`; byte compare before/after shows 0 changes |
| git commit fails | files and ledger stay consistent; `doctor` reports `UNCOMMITTED`; the next successful write commits them (ADR-0004); exit `1` |
| crash after file renames, before the ledger append | `doctor` reports the files; the owner reverts or adopts |
| ledger file edited | `doctor` reports `CHAIN_BROKEN`, exit `2` |
| `strategy.md` edited by hand | `OWNER_EDIT`. What happens to policy fields whose cited sentence changed: SA-Q11 |
| kit or adapter file edited in the book | `INSTALL_DRIFT` (ADR-0005); untouched install files are ignored |
| `ledger adopt` on a position version or imported file | proposed: refused, exit `2` (invariant 2: inputs never rewritten). Not stated in ADR-0004; `UNKNOWN - verify` (Architect) |
| `ledger adopt` on an edited `policy.yaml` that fails the schema | proposed: refused, exit `2`; `UNKNOWN - verify` |
| out-of-band edit pending when an interactive run starts, or on a path a write targets | reported (design 10.4); whether writes are blocked until adopt/revert: SA-Q10 |
| `--book` (default: working directory) is not a book | refused; exit code `UNKNOWN - verify` (ADR-0007 has no upward search) |
