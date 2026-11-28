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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0004, ADR-0006, ADR-0007, ADR-0011, ADR-0012, ADR-0014, ADR-0016, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`) against ADR-0024 (SA-Q33: `context --run` is a write, writes under a pending edit, `ledger adopt` during a run) and ADR-0026 (error codes), and the BA/PM export rule (SA-Q31, context `gf-plan3`). Lines updated 2026-11-27 (context `gf-analysis5`): the full refusal order with the CLI usage checks and `NOT_A_BOOK` first (ADR-0026 and ADR-0024 rule 2 as amended in gf-arch8, ADR-0007; SA-Q40 resolved)._ Lines updated 2026-11-27 (context `gf-analysis6`): the config check's place in the refusal order and its cases (ADR-0026 section "Where the config check sits", ADR-0020 rules 1 and 3, ADR-0011, ADR-0024, all as amended in gf-arch10; SA-Q44 resolved), and `FLAG_MISSING` among the usage checks (ADR-0007 gf-arch10; SA-Q46 resolved)._ Lines updated 2026-11-28 (context `gf-analysis7`): one failing check stops the command and lists all of its own faults, and the order of the step 3 groups (ADR-0026 section "One failing check stops the command", gf-arch13; SA-Q48 resolved); `adapter generate`'s target check placed after the config check (ADR-0005 rule 2, ADR-0026 gf-arch13; SA-Q47 resolved, mapped in FEAT-008)._ _Lines updated 2026-11-28 (context `cap-008`, CAP-008): the `doctor` paragraph and the `doctor` case rows, against ADR-0004 "doctor" and gf-arch21, ADR-0006 gf-arch21, ADR-0011, ADR-0020 rule 1, ADR-0026 and ADR-0007 gf-arch15; the CAP-007 QE gap 9 tamper cases, `git.autocommit: false`, the leftover `.capdesk/lock.break`, the empty init directories, and non-regular entries. A row marked "pending SA-C08-n" holds the System Analyst's recommended outcome for a read rule, code slot or chain check no ADR names yet; the Architect rules it (question note in context `cap-008`)._

Actors: owner; core CLI (the only writer of the book); an out-of-band editor (the owner by hand, or an agent with file tools); git; the Desk Lead, which reacts to refusals and tells the owner what to do.

Write path, the same for every mutating command (guarded writer, ADR-0004 as amended by ADR-0011, ADR-0012, ADR-0014):
1. Profile check (M0: `interactive`, `readonly`). Denied: exit `2` `PROFILE_DENIED`, nothing written.
2. Book lock. Held: exit `1` `BOOK_LOCKED`. A lock whose pid is dead on the same host is broken with a warning.
2a. Doctor scan (ADR-0011). Any blocking finding: exit `2` `OUT_OF_BAND_PENDING`, each finding listed in `errors[]` with its doctor code and file, hint `capdesk ledger adopt <path>` or revert with git. Exempt: `init`, `adapter generate`, `ledger adopt` (adopt still refuses on `CHAIN_BROKEN`). No other command that writes the ledger skips this scan: `context --run` (it stores a pack), every dry run with `--run` (it records a proposal), `run finish` and `run abandon` all run it (ADR-0024).
3. Validate the whole change set before writing, in the ADR-0026 group order (gf-arch13; the codes are not repeated here): (1) the config check; (2) run state (`RUN_OPEN`, `RUN_NOT_OPEN`, `RUN_FLAG_REQUIRED`, ADR-0013, ADR-0021); (3) the head check for position writes, under the lock (`HEAD_MOVED`, ADR-0014); (4) the flags the book or the config makes required (`DISPATCH_REQUIRED`, then the approval on gated commands, `APPROVAL_REQUIRED`, ADR-0012); (5) the change set itself: schema and cross-file rules, the import's row check, the trade-batch codes, `ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED` and the rest, as each command's ticket and ADR name them; (6) the gate: `VERDICT_REQUIRED` (a `PASS` on every item a gated write inside a run writes, ADR-0021), then `REVISION_LIMIT` (once, when a dry run with `--run` is about to record its proposal, for every scope at once, ADR-0021 rule 7). `adapter generate`'s target check runs right after the config check, before group 2 (FEAT-008). `ledger adopt` is exempt from both `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED` (ADR-0024). Any failure: exit `2`, 0 bytes changed, error names the field or file (NFR-10).
4. Write all files, then append ONE ledger entry for the command listing every file. A gated command's entry also carries `approval {instruction, items[], mode}` (ADR-0012).
5. Commit only the ledgered paths (auto-commit on by default), so a core commit never carries an out-of-band edit.
Observable result: +1 ledger entry, +1 commit, `doctor` exits 0 when nothing else is pending.
Every command except `init`, `--version` and `--help`, read or write, also needs `--book` (default: the working directory) to be a book, meaning `.capdesk/ledger.jsonl` exists; otherwise exit `2` `NOT_A_BOOK`, naming the directory, with no upward search (ADR-0007, ADR-0026).
Refusal order (ADR-0026 section "Where `NOT_A_BOOK` sits in the refusal order", ADR-0024 rule 2; SA-Q40 resolved). A command reports the first step that refuses:
1. CLI usage checks in `src/cli`, from argv alone, no book needed: the ADR-0007 usage codes (`FLAG_MISSING` included, gf-arch10) and `FLAG_NOT_APPLICABLE`.
2. `NOT_A_BOOK` (it must precede the profile check, which reads the open run's pinned profile from the book).
3. For a write, the guarded-writer steps above: `PROFILE_DENIED`, `BOOK_LOCKED`, `OUT_OF_BAND_PENDING`, then step 3, whose FIRST check is the config check (`CONFIG_INVALID`, or the field's own code `DISPATCH_SETTING_INVALID` / `APPROVAL_MODE_UNSUPPORTED`, `file: .capdesk/config.yaml`), then the other step 3 codes. `ledger adopt` skips step 2a but keeps its `CHAIN_BROKEN` refusal at that place, before the config check; `adapter generate` skips step 2a and runs the config check at the same place.
4. For a read: the scan (blocking findings to `warnings[]` as `OUT_OF_BAND_PENDING`), then the config check, which REFUSES (exit `2`, the scan warnings kept in `warnings[]`, no data), then the read's own checks. `doctor` never refuses on config; it reports the fault as a finding (ADR-0020 rule 1).
The order, its reasons and the case table are in ADR-0026 section "Where the config check sits" (gf-arch10; SA-Q44 resolved) and are not repeated here. A config file that is missing or not parseable YAML is `CONFIG_INVALID` with `file` and no `field`; a deleted config is also `FILE_MISSING`, so a write stops at `OUT_OF_BAND_PENDING` first.
Example: with an edit pending and a run left open, `run start` reports `OUT_OF_BAND_PENDING`; only after the findings clear does it report `RUN_OPEN` (ADR-0024). An unadopted config hand edit is reported the same way at a write, valid or not: the config is validated only after the scan (ADR-0020 rule 3).
One failing check stops the command (ADR-0026 section "One failing check stops the command", gf-arch13; SA-Q48 resolved). Through the whole order, steps 1 to 3, writes and reads alike, a command stops at the FIRST check that fails, and that check lists EVERY fault it finds; no later check runs to add its errors. A check is one entry of the order: a usage stage of step 1, `NOT_A_BOOK`, the profile check, the lock, the scan, the config check, `adapter generate`'s target check, or one step 3 group code (each code named in groups 2, 3, 4 and 6 is its own check, in the order written; group 5 holds the command's own checks). Faults listed together because they belong to one check: every missing flag (`FLAG_MISSING`), both head codes (policy first), `NOTHING_TO_ADOPT` per path, every failing row of an import (row check stages in FEAT-003). The step 3 case table is in ADR-0026 and is not repeated here; the per-command rows are in FEAT-003, FEAT-005 and FEAT-002.

Blocking and non-blocking findings (ADR-0011). `doctor` itself reports every finding and exits `2` on any of them; the split only decides whether writes proceed.

| Finding | Blocks writes | Remedy |
|---|---|---|
| `CHAIN_BROKEN` | yes, and `ledger adopt` too | restore `.capdesk/ledger.jsonl` from git, run `doctor` again, then revert or adopt what remains |
| `FILE_MODIFIED`, `FILE_MISSING` | yes | revert with git and re-run the proper command; adopt only for the adoptable classes below |
| `OWNER_EDIT` (`strategy.md`) | yes | `ledger adopt strategy.md` with the owner's approval |
| `FILE_UNTRACKED` under a core-managed path (layout files, `policy/`, `positions/`, `imports/`, `prices/`, `reports/`, `runs/`, `.capdesk/` minus ignored paths) | yes | delete it, or adopt if it is a new price file or mapping file. A leftover break guard `.capdesk/lock.break` is in this class (it lies under `.capdesk/` and is not an ignored path, ADR-0004 gf-arch21 item 4); it is `NOT_ADOPTABLE`, and the remedy is to remove it when no capdesk process is running |
| `FILE_UNTRACKED` elsewhere (for example an export dropped in the book root) | no | none needed for writes; `doctor` still exits `2` until the owner moves or deletes it (SA-Q31, BA/PM rule in context `gf-plan3`: the kit tells the owner to keep exports in `.capdesk/scratch/inputs/` or outside the book) |
| `UNCOMMITTED` | no | the next write commits it (with `git.autocommit: true`; under `false` no write commits, see the `doctor` paragraph, pending SA-C08-2) |
| `INSTALL_DRIFT` | no | regenerate the adapter (ADR-0005) |

Read commands (`compute`, `render`, `context` without `--run`, `show`, `verify`, `policy show|validate`, `positions diff`, `run status`) run the same scan, add each blocking finding to `warnings[]` as `OUT_OF_BAND_PENDING`, and still answer, unless the config on disk is invalid: then they refuse at the config check and keep the warnings (ADR-0026, ADR-0011 as amended in gf-arch10). Nothing they produce can enter the book until the findings clear, because `artifact submit` is a write. `context … --run <id>` is not a read: it stores the pack, so it is a write and is refused `OUT_OF_BAND_PENDING` with no pack stored (ADR-0024).

`doctor` (context `cap-008`; ADR-0004 "doctor" and gf-arch21, ADR-0006 gf-arch21, ADR-0011, ADR-0020 rule 1, ADR-0026, ADR-0007). A read, not a write: the usage checks, then `NOT_A_BOOK`, then the scan below. It never refuses on config (ADR-0020 rule 1). It writes nothing: no file, no directory (a missing init directory is not created), no ledger entry, no commit; every book byte and git HEAD are the same before and after (CAP-008 test notes). Whether it takes the book lock is pending SA-C08-7 (recommended: no). It reports every finding and exits `2` on any, `0` on none. What it checks:
- **The chain** (ADR-0004): every entry's `seq` is 1, 2, 3, … with no gap and no repeat; `prev` is 64 zeros for seq 1 and the previous entry's `hash` after that; `hash` is recomputed as SHA-256 of the canonical JSON of the entry without `hash`. The first entry that fails is `CHAIN_BROKEN`; entries after it are not checked one by one. Pending: whether a ledger with 0 entries, a torn or non-entry line, a tail removed from what git HEAD holds, a non-canonical line and an entry path that breaks the writer's path rules also break the chain (SA-C08-3, SA-C08-6); which slot holds the first bad seq (SA-C08-4, recommended `line`); and what is still reported beside `CHAIN_BROKEN` (SA-C08-5, recommended: `CONFIG_INVALID` and `INSTALL_DRIFT` only).
- **Every ledgered path**, at the state the replay gives it: `FILE_MODIFIED` (other bytes on disk), `FILE_MISSING` (nothing at the path), `OWNER_EDIT` (`strategy.md` changed). The ledger file itself is the record and is never a finding of this kind.
- **Every other entry in the book**: `FILE_UNTRACKED`, except the ignored paths `.git/`, `.capdesk/lock`, `.capdesk/scratch/` and unchanged paths listed in `.capdesk/install.json`, and except `.capdesk/ledger.jsonl`. The break guard `.capdesk/lock.break` is not ignored (ADR-0004 gf-arch21 item 4, ADR-0006 gf-arch21 "Not layout files"). A directory is not a finding in itself: the 7 empty directories `init` writes (`policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/`, `.capdesk/scratch/`, ADR-0006 gf-arch21) give no finding, an empty directory elsewhere gives none, and a clone that lacks them gives none (CAP-008 criterion 1; Architect confirmation pending SA-C08-1).
- **Non-regular entries** (a symbolic link, FIFO, socket, device, or a directory where a ledgered file belongs): pending SA-C08-1. Recommended: doctor never follows a symbolic link and never opens anything but a regular file, so no entry can block or redirect its read; at a ledgered path such an entry is `FILE_MODIFIED`; elsewhere it is `FILE_UNTRACKED`.
- **`UNCOMMITTED`** (ADR-0004: ledgered but not in git HEAD), with `git.autocommit: true`. Pending: one finding per path or per entry (SA-C08-10, recommended: one per ledgered path, the ledger file not listed), the check under `git.autocommit: false` (SA-C08-2, recommended: not run), and a book whose git cannot be read (SA-C08-8).
- **`INSTALL_DRIFT`** against `.capdesk/install.json` (ADR-0005).
- **The config**: an invalid `.capdesk/config.yaml` is a finding with its code (`CONFIG_INVALID` or the field's own code), `file` and `field`, next to every other finding (ADR-0020 rule 1, ADR-0026).
With `--json`: `ok: false` and each finding in `errors[]` with its code, a fixed `message`, `file` and the remedy `hint`, as step 2a lists them (ADR-0011). Pending SA-C08-9: that a name from a directory listing may sit in `file` under the gf-arch15 data-slot rule (ADR-0007), the order of the findings, and that the list is not capped.

`init`. BA/PM rule: runs only on an empty directory or an empty git repository. A directory that already holds `.capdesk/` gives exit `2` `BOOK_EXISTS` (checked first); any other non-empty directory gives exit `2` `INIT_TARGET_NOT_EMPTY`, naming the directory and the entries found, sorted by code unit, `.git` excluded (ADR-0026). Writes the ADR-0006 layout, `.capdesk/config.yaml` schema 1 with every key explicit (`schema: 1`, `approval_mode: chat`, `dispatch: auto|role-load` from `init --dispatch`, `git.autocommit: true`; ADR-0020), `.gitignore` (scratch and lock), the book `.gitattributes` with `* -text` (ADR-0016), a genesis entry (`prev` = 64 zeros) and a commit; `doctor` exits 0. Stored paths are POSIX (ADR-0016).

`ledger adopt <path>… --approval <text>|--approval-file <path>` (ADR-0011, ADR-0012). Gated; all-or-nothing across its paths; every path must carry a pending finding, else exit `2` `NOTHING_TO_ADOPT`, one error per such path with `file`, nothing adopted (ADR-0026). +1 entry whose `approval.items` has one `adopt` item per path, +1 commit. Allowed while a run is open: it takes no `--run`, is exempt from `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED`, and its ledger entry has `run: null`. It still needs the owner's approval and still refuses on `CHAIN_BROKEN` (ADR-0024), and, after that, while the config on disk is invalid (ADR-0020, ADR-0026 gf-arch10).

| Path class | Adoptable | Checked |
|---|---|---|
| `strategy.md` | modified (`OWNER_EDIT`) | valid UTF-8 |
| `.capdesk/config.yaml` | modified | config schema 1 (ADR-0020): `CONFIG_INVALID` for an unknown or missing key, `DISPATCH_SETTING_INVALID` for `dispatch` other than `auto`/`role-load`, `APPROVAL_MODE_UNSUPPORTED` for `approval_mode` other than `chat`, reported once (the adopt class check and the config check are one validation). A refused adopt leaves the edit pending. An invalid edit is never adoptable, and while it is on disk every other adopt is refused too; the way out is to revert it with git or correct it to a valid value, then adopt (ADR-0020 rule 3, ADR-0026, gf-arch10) |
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
| `doctor` on a fresh book (6 ledgered files and 7 empty directories, ADR-0006 gf-arch21) | exit `0`, 0 findings; the empty directories are not findings (CAP-008 criterion 1) |
| `doctor` on a clone of a fresh book, which lacks the 7 empty directories (git does not track them) | exit `0`, 0 findings; `doctor` does not create them (ADR-0006 gf-arch21: writers create missing parents) |
| `doctor` on an empty directory created by hand anywhere in the book | not reported; only a file or another non-directory entry is `FILE_UNTRACKED` (pending SA-C08-1, confirmation) |
| one character of one ledger entry changed (seq `k`), the line still valid JSON | exit `2`, one `CHAIN_BROKEN`, `file: .capdesk/ledger.jsonl`, first bad seq `k` (the recomputed `hash` or the `seq`/`prev` link fails at `k`; CAP-008 criterion 3). Slot of `k`: pending SA-C08-4, recommended `line: k`. Other ledger-derived findings: pending SA-C08-5, recommended none |
| the `hash` of the LAST entry (seq `n`) changed (CAP-007 QE gap 9) | exit `2`, `CHAIN_BROKEN` at seq `n`: the recomputed hash differs, which the ADR-0004 chain check already covers. Every write is refused `OUT_OF_BAND_PENDING` at step 2a and adopt is refused, so the next write never chains to the forged hash once the step 2a scan exists (CAP-009) |
| two entries with the same `seq`, or a gap in `seq` (the QE stale-lock race left two seq 2 entries) | exit `2`, `CHAIN_BROKEN` at the first repeated or missing seq (ADR-0004: `seq` contiguous, `prev` links) |
| the last line torn: cut mid-line, or missing its final LF (a hand cut, or a crash during the append) | exit `2`, `CHAIN_BROKEN` at that line's seq, not `INTERNAL_ERROR` exit `1` (pending SA-C08-3). The remedy (restore from git) loses any full entry not yet committed; the files of those entries then show as `FILE_MODIFIED` or `FILE_UNTRACKED` and are reverted with git and re-run (ADR-0011 crash recovery) |
| the ledger's tail cut at a line boundary, the removed entries already in git HEAD (CAP-007 QE gap 9) | pending SA-C08-3. Recommended: exit `2`, `CHAIN_BROKEN` at the first seq HEAD holds and the disk lacks, because the ledger in HEAD must be a byte prefix of the ledger on disk. As the ADRs read today the chain is intact, the removed entries' files show only as `FILE_MODIFIED` or `FILE_UNTRACKED`, and the next write takes a seq HEAD already has and leaves its files out of the commit (QE gap 9) |
| the ledger's tail cut at a line boundary, the removed entries never committed (a failed commit, or `git.autocommit: false`) | not detectable as a break: no copy exists. The removed entries' files show as `FILE_MODIFIED` or `FILE_UNTRACKED` (blocking); the owner reverts with git and re-runs. The honest limit of the chain plus git (ADR-0004 Alternatives) |
| the ledger file emptied (0 bytes) in a book with history (CAP-007 QE gap 9: the next write starts a second genesis) | pending SA-C08-3. Recommended: exit `2`, one `CHAIN_BROKEN` at seq 1, because a chain must start with the genesis entry (seq 1, `prev` 64 zeros; ADR-0004), and no `FILE_UNTRACKED` per file (SA-C08-5). Every write is then refused `OUT_OF_BAND_PENDING` at step 2a, so no second genesis is written (CAP-009). As the ADRs read today a 0-entry chain passes, and every book file is reported `FILE_UNTRACKED` with the remedy "delete it" |
| a `.capdesk/ledger.jsonl` of 0 bytes with no history (made by hand; CAP-007 QE gap 9: "an empty ledger treated as a book") | still a book: the file exists (ADR-0007, ADR-0026), so not `NOT_A_BOOK`, and `init` gives `BOOK_EXISTS`. `doctor`: pending SA-C08-3, recommended exit `2`, `CHAIN_BROKEN` at seq 1 (no genesis); the same outcome as the emptied ledger above, so `doctor` need not tell the two apart |
| a ledger entry with a valid `hash` whose `files[].path` breaks the writer's path rules (`..`, absolute, `.git` in a segment, a symbolic link on the path; NFR-14, ADR-0004 gf-arch21 item 2) | pending SA-C08-6. Recommended: `CHAIN_BROKEN` at that seq; `doctor` never reads a path the ledger names outside those rules |
| `.capdesk/ledger.jsonl` is a symbolic link to a regular file | the book check passes today (CAP-007 `notABook` follows the link). `doctor`: pending SA-C08-1, recommended `CHAIN_BROKEN`, `file: .capdesk/ledger.jsonl`, no line; the link is not followed |
| a leftover `.capdesk/lock.break` and no `.capdesk/lock` | `doctor`: exit `2`, exactly 1 finding, `FILE_UNTRACKED` naming `.capdesk/lock.break`; the guard is byte-identical afterwards (CAP-008 criterion 7). A write takes the lock normally, then step 2a refuses it `OUT_OF_BAND_PENDING` listing that finding (blocking class: under `.capdesk/`); `ledger adopt .capdesk/lock.break` gives `NOT_ADOPTABLE`; the remedy is to remove it when no capdesk process is running |
| a leftover `.capdesk/lock.break` and a stale `.capdesk/lock` (dead pid, same host) | `doctor`: exit `2`, the same single `FILE_UNTRACKED` (the lock is an ignored path), if `doctor` takes no lock (pending SA-C08-7). A write: exit `1` `BOOK_LOCKED` with the fixed hint naming `.capdesk/lock.break`; lock and guard untouched (ADR-0004 gf-arch21 item 4) |
| `.capdesk/lock` present (a command running, or a stale lock) and nothing else changed | `doctor`: exit `0`; the lock is an ignored path (ADR-0004). With no lock taken by `doctor` (pending SA-C08-7) it answers while another command holds the lock; findings it shows during a concurrent write (a temp file, a renamed file before the append) are transient |
| a symbolic link at a ledgered path (for example `instruments.yaml -> /elsewhere`) | pending SA-C08-1. Recommended: exit `2`, `FILE_MODIFIED` naming the path; the target is never read |
| a ledgered file's parent replaced by a symbolic link to a directory (for example `prices -> /elsewhere`) | pending SA-C08-1. Recommended: exit `2`, `FILE_UNTRACKED` naming `prices` (blocking, core-managed) and `FILE_MISSING` for each ledgered path below it; the link is not followed. `git checkout` cannot restore through the link, so the owner removes it first |
| a FIFO, socket or device at a ledgered path | pending SA-C08-1. Recommended: exit `2`, `FILE_MODIFIED` naming the path; it is never opened, so `doctor` and every write's step 2a scan do not block on it |
| a directory at a ledgered path (for example `instruments.yaml/`) | pending SA-C08-1. Recommended: exit `2`, `FILE_MODIFIED` naming the path, and `FILE_UNTRACKED` for each file inside it |
| an untracked symbolic link, FIFO, socket or device anywhere in the book (outside the ignored paths) | pending SA-C08-1. Recommended: exit `2`, `FILE_UNTRACKED` naming it, blocking or not by its location; it is never opened or followed |
| `git.autocommit: false` (adopted config), then a successful write | pending SA-C08-2. Recommended: no `UNCOMMITTED` finding in this mode, so `doctor` exits `0` when nothing else is pending. As written in ADR-0004 every write leaves `UNCOMMITTED` findings that only a hand commit clears, and the remedy "the next write commits it" does not hold |
| `git.autocommit: false`, the owner commits by hand, including an out-of-band edit | the edit is still `FILE_MODIFIED` (ledger against disk, not git against disk); a hand commit never adopts anything |
| `doctor` with an invalid or unparseable config, so `git.autocommit` cannot be read | pending SA-C08-2. Recommended: the parsed value when it is a boolean, otherwise `true` (the value `init` writes), next to the `CONFIG_INVALID` finding |
| `doctor` with `git.autocommit: true` when the book's git cannot be read (`.git` removed, or git not installed) | pending SA-C08-8. Recommended: every non-git finding still reported, plus one `GIT_FAILED` error with its fixed text, exit `1` |
| a write whose commit failed (`GIT_FAILED`), then `doctor` | exit `2`, `UNCOMMITTED`, non-blocking. One finding per path of the uncommitted entries, the ledger file not listed (pending SA-C08-10; CAP-008 criterion 4's "exactly that code and path" needs a fixture whose write touched exactly one path) |
| `doctor --json` with several findings | `ok: false`; each finding in `errors[]` with code, fixed message, `file`, hint (ADR-0011 step 2a form). Pending SA-C08-9: `file` as a data slot for a name from a directory listing, an order fixed by the code (recommended: `CHAIN_BROKEN`, then the config finding, then by `file` in code-unit order, then by code), and no cap (the ADR-0007 200 cap covers only the import, policy and instrument checks) |
| `strategy.md` edited by hand | `OWNER_EDIT`; `run start` and every other write refused `OUT_OF_BAND_PENDING`; the Desk Lead asks the owner to adopt it. No policy field changes; Compliance may `FAIL` a citation whose sentence changed (BA/PM rule, was SA-Q11) |
| `instruments.yaml` edited by hand | `FILE_MODIFIED`, blocking; adopt gives `NOT_ADOPTABLE`. Remedy: copy the edit to scratch, revert, run `instruments set` (ADR-0009) |
| a price entry added by hand to a date file | adoptable after the checks above; a changed existing entry gives `PRICE_CONFLICT` |
| an untracked file under `reports/` or `runs/` | blocking; `NOT_ADOPTABLE`; the owner deletes it |
| an export dropped in the book root | non-blocking: imports and other writes proceed; `doctor` exits `2` until it is moved or deleted. After a successful import the Bookkeeper says the raw file is now stored under `imports/` and that the owner may move or delete their copy; the core never deletes an owner file (SA-Q31, BA/PM rule in context `gf-plan3`) |
| `ledger adopt` without an approval | exit `2` `APPROVAL_REQUIRED`, nothing written |
| `ledger adopt` on a path with no pending finding | exit `2` `NOTHING_TO_ADOPT`, one error per such path with `file`; all-or-nothing, so no path is adopted (ADR-0011, ADR-0026) |
| kit or adapter file edited in the book | `INSTALL_DRIFT`, non-blocking; untouched install files are ignored |
| out-of-band edit made after `run start`, mid-run | every later write in the run is refused `OUT_OF_BAND_PENDING` with no exemption: `context --run` (no pack stored), dry runs with `--run` (no proposal recorded), `artifact submit`, the gated applies, `run finish` and `run abandon` (ADR-0024, ADR-0021). The run stays `open`; the edit does not close it. The Desk Lead stops, quotes each finding's code, file and hint, and asks the owner to revert with git or to adopt (an adopt needs the owner's own words). Once the scan is clean the SAME run continues at the refused step; records stored before the edit stay valid (ADR-0024; SA-Q33 resolved) |
| `ledger adopt` while a run is open (for example of a mid-run `strategy.md` edit) | accepted with the owner's approval and no `--run`; not refused `RUN_FLAG_REQUIRED` or `VERDICT_REQUIRED`; its ledger entry has `run: null` (ADR-0024) |
| an adopt mid-run moved a derived ref (a price date file or a mapping file) | the next `artifact submit` of a block rendered before the adopt gives `BLOCK_STALE`; the agent re-renders (ADR-0024, ADR-0010) |
| a blocked run the owner wants to stop | `run abandon` is refused while the finding is pending; after a revert or adopt it works (ADR-0024) |
| the session ends while the run is blocked | the run stays `open`; the next session's `run start` reports `OUT_OF_BAND_PENDING` first, then `RUN_OPEN` once the findings clear; the Desk Lead reports the abandoned run (ADR-0024, ADR-0013) |
| another gated write without `--run` while a run is open | exit `2` `RUN_FLAG_REQUIRED`, naming the open run; only `ledger adopt` is exempt (ADR-0021, ADR-0024) |
| `--profile readonly` on any mutating command | exit `2` `PROFILE_DENIED`, nothing written |
| `init` on an existing book (`.capdesk/` present) | exit `2` `BOOK_EXISTS`, naming the directory; checked before the emptiness check (BA/PM rule; ADR-0026) |
| `init` on any other non-empty directory (anything but an empty directory or an empty git repository) | exit `2` `INIT_TARGET_NOT_EMPTY`, naming the directory and the entries found, sorted by code unit, `.git` excluded (BA/PM rule; ADR-0026) |
| `--book` (default: working directory) is not a book, or does not exist | exit `2` `NOT_A_BOOK`, naming the directory; no upward search; applies to every command except `init`, `--version` and `--help` (BA/PM rule; ADR-0007, ADR-0026) |
| `--profile readonly` with a mutating command on a directory that is not a book | exit `2` `NOT_A_BOOK`, not `PROFILE_DENIED` (ADR-0026; the CAP-007 test) |
| a usage error (for example an unknown flag or `--as-of 2026-02-30`) on a directory that is not a book | the usage code (`FLAG_UNKNOWN`, `AS_OF_INVALID`, …), not `NOT_A_BOOK`; usage checks read argv only (ADR-0026, ADR-0007) |
| `--profile` with a value other than `interactive` or `readonly` | exit `2` `PROFILE_INVALID`, a usage check, before `NOT_A_BOOK` and before any profile decision (ADR-0007, ADR-0026) |
| `.capdesk/config.yaml` invalid (unknown key, missing key, bad value) and no pending finding (for example a file written by a newer capdesk) | every command that opens the book exits `2` `CONFIG_INVALID` (or the field's own code) with `file` and `field`, nothing written, at the config check's place in the order above; `doctor` reports it as a finding and still reports everything else (ADR-0020 rule 1, ADR-0026) |
| `run start` (or any write) after a hand edit that makes the config invalid (for example `dispatch: always`) | exit `2` `OUT_OF_BAND_PENDING`, `errors[]` holds `FILE_MODIFIED` with `file: .capdesk/config.yaml`; the config is not validated yet, so no `CONFIG_INVALID` and no `DISPATCH_REQUIRED` (ADR-0026 case table, ADR-0020 rule 3; SA-Q44 resolved) |
| `compute` (or any read) with the same invalid hand edit | refused, exit `2`: `CONFIG_INVALID` or the field code in `errors[]`, `OUT_OF_BAND_PENDING` naming the config file in `warnings[]`, no figures (ADR-0026) |
| `--profile readonly` with a write it denies, config invalid | exit `2` `PROFILE_DENIED`; the profile check comes before the config check (ADR-0026) |
| `ledger adopt strategy.md` while the config on disk is invalid | exit `2` `CONFIG_INVALID` (or the field code); nothing adopted, the `strategy.md` edit stays pending (ADR-0026, ADR-0011 gf-arch10) |
| `ledger adopt .capdesk/config.yaml` with an invalid edit | exit `2` with the field code (or `CONFIG_INVALID`), reported once; the edit stays pending (ADR-0026, ADR-0020 rule 3) |
| the owner corrects the config edit to a valid value, then `ledger adopt strategy.md .capdesk/config.yaml` | exit `0`; all-or-nothing, one approval naming both paths, +1 entry, +1 commit (ADR-0026) |
| `.capdesk/config.yaml` deleted, or not parseable YAML | `CONFIG_INVALID` with `file` and no `field`; a write stops earlier at `OUT_OF_BAND_PENDING` (`FILE_MISSING`, not adoptable, so the remedy is a git revert); a read refuses with the warning kept (ADR-0026) |
| `doctor` with an invalid config | exit `2`; a `CONFIG_INVALID` (or field-code) finding next to `FILE_MODIFIED` and every other finding; `doctor` never refuses (ADR-0020 rule 1, ADR-0026) |
| `OUT_OF_BAND_PENDING` naming `.capdesk/config.yaml` | kit rule (Desk Lead): run `capdesk doctor` before asking the owner to adopt, because `doctor` shows whether the edit is valid (ADR-0026) |
| a required flag absent from argv, on a directory that is not a book | exit `2` `FLAG_MISSING`, `field` = the flag name without dashes, one error per missing flag; before `NOT_A_BOOK` (ADR-0007 gf-arch10, ADR-0026; SA-Q46 resolved). A flag present with no value or an empty value stays `FLAG_VALUE_INVALID` |
| `init --dispatch spawn` (or any value but `auto`/`role-load`) | exit `2` `DISPATCH_SETTING_INVALID`, nothing written (ADR-0020) |
| two commands race for the book | the second gets exit `1` `BOOK_LOCKED`; nothing it would write is written |
| a write that would fail two step 3 checks (for example a moved head and no approval on a position apply) | only the first failing check in the group order: `HEAD_MOVED` (group 3), no `APPROVAL_REQUIRED` (group 4); the next attempt reports the next fault (ADR-0026 gf-arch13) |
| a gated write with invalid input and no approval | `APPROVAL_REQUIRED` only (group 4); with the approval added, the validation error only (group 5) (ADR-0026 gf-arch13; CAP-012 criterion 6) |
| a gated write inside a run with neither an approval nor a `PASS` verdict | `APPROVAL_REQUIRED` only; with the approval added, `VERDICT_REQUIRED` (group 6) (ADR-0026 gf-arch13; CAP-051 criterion 9) |
| a check with several faults (several missing flags, several pending paths, several failing import rows) | every fault of that check listed in one result; nothing from later checks (ADR-0026 gf-arch13) |
