---
id: 20261128T235050Z-system-analyst-observation-a20d83c4
kind: observation
by: system-analyst
at: 2026-11-28T23:50:50.077Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-002
  - FEAT-003
supersedes: 
seal: sha256:40427b69686f782e4a7bb4b72eb441d9492bf852cf877577a75f650f8b35bd49
---

System Analyst, subtask gf-analysis8, 2026-11-28. A mechanical refresh of the Behavior sections of FEAT-001, FEAT-002 and FEAT-003. The rows that waited on Architect rulings now carry them. No new rule was made here.

Sources:
- gf-arch24, note 20261128T232225Z-architect-design-decision-50390000, plus the ADR-0004, ADR-0011, ADR-0007 and ADR-0006 gf-arch24 sections (FEAT-001, SA-C08-1 to SA-C08-10).
- gf-arch22, note 20261128T230138Z-architect-design-decision-73e13a53, plus the ADR-0006, ADR-0012 and ADR-0026 gf-arch22 sections (FEAT-002 SA-C10-1 to 4; FEAT-003 SA-Q61 to 64 and 66 to 68).
- gf-plan16, note 20261128T230955Z-ba-pm-decision-3702b9fe: SA-Q65 option (a), and CAP-010 and CAP-015 criteria.
- gf-plan19, note 20261128T234315Z-ba-pm-decision-8131eb09: CAP-008 and CAP-009 criteria, and the FIFO-ledger open item.

Each file gained one dated gf-analysis8 header line. Every replaced marker carries a source tag (gf-arch24, gf-arch22 or gf-plan16), plus the ADR item and the ticket criterion. The earlier header lines were left as history.

## FEAT-001 (git numstat +32 -29: 29 lines edited, 3 added: the header, the guard row and the FIFO-ledger row)
- Blocking table:
  - The core-managed FILE_UNTRACKED row no longer puts .capdesk/lock.break in the blocking class.
  - New row: FILE_UNTRACKED at exactly .capdesk/lock.break does not block. doctor still reports it with the BOOK_LOCKED guard hint, and it stays NOT_ADOPTABLE. Entries below it still block (ADR-0011 gf-arch24).
  - The UNCOMMITTED row: under autocommit false the check does not run.
- doctor paragraph:
  - No lock, no write, the re-run advice, and exit 1 on GIT_FAILED.
  - Chain rules a to f, the one finding with line = the first bad seq, and nothing ledger-derived beside it.
  - Directories, and the non-regular entry table.
  - UNCOMMITTED and git.
  - The --json shape, order, no cap and U+FFFD names.
- Case rows:
  - Rows ruled: empty hand-made directory; one changed character; torn line; tail cut that was committed; emptied ledger; 0-byte ledger with no history; forged entry path; symlinked ledger (also .capdesk as a symlink).
  - Lock rows: lock.break with no lock (write side corrected: the write proceeds, CAP-009 criterion 12); lock.break with a stale lock; lock present.
  - Non-regular rows: symlink at a ledgered path; symlinked parent; FIFO, socket or device; directory at a ledgered path; untracked non-regular entry.
  - Config and git rows: autocommit false; invalid config value; git unreadable, plus the unborn HEAD case; failed commit then doctor; doctor --json.
  - New open row: .capdesk/ledger.jsonl is a FIFO.

## FEAT-002 (git numstat +10 -9: 9 lines edited, 1 header line added)
- Head and versions:
  - No head is read from state.yaml.
  - The one version read, never policy.yaml as a version.
  - One file per id, and NNNN is the order of first storage.
- Case rows:
  - POLICY_HEAD_NONE rows (policy show; validate with or without --instruments; a hand-copied policy.yaml).
  - The NO_CHANGE apply: last in group 5, and group 6 does not run, so there is no VERDICT_REQUIRED.
  - The NO_CHANGE dry run with --run: still a write in the order; data.proposal: null; no ledger entry; REVISION_LIMIT not reached.
  - Head moved back (A, B, A), with the ADR-0012 policy-item rule.
  - A changed head file: FILE_MODIFIED with file. The sibling cases are named: FILE_MISSING with field policy, and malformed state.yaml.
  - Where the --run halves are tested: CAP-050 and CAP-051 (gf-plan16), and CAP-048 criterion 15 (gf-plan19).

## FEAT-003 (git numstat +23 -23: 1 header line added; the 4-line check list became 3 lines; the other lines edited in place)
- Prose flow:
  - One argument is ARGUMENT_MISSING.
  - The own-check order in both forms (ADR-0026 gf-arch22 item 2). This replaces the earlier "base first", which the ruled order contradicts.
  - The accepted forms, the data shape, and FILE_MODIFIED and FILE_MISSING for every version reader.
- Case rows:
  - data shape ratified, and equal references.
  - as_of-only change: 1 accounts.changed entry.
  - "12.5" against "12.50" is a change.
  - ARGUMENT_MISSING; POSITIONS_HEAD_NONE.
  - SA-Q65 option (a): from null, every row in added[], key set unchanged, one text line per added entry.
  - REF_NOT_FOUND, REF_MALFORMED, accepted forms, REF_AMBIGUOUS.
  - FILE_MODIFIED with the ruled read order; FILE_MISSING with no file, and field positions or parent.
  - A malformed state.yaml.

## Left open, owner named
- FEAT-001:
  - A part-written append seen by a concurrent reader: UNKNOWN - verify. Owner Architect/Design (gf-arch24 Open).
  - Hundreds of doctor findings: UNKNOWN - verify. A cap would be an owner question (NFR-04).
  - The ancestor-swap residual: accepted. Owner Architect/Design.
  - The FIFO ledger: CHAIN_BROKEN by the ruling, but CAP-007's notABook (stat plus isFile) may answer NOT_A_BOOK first. Owners: the Tech Lead at the CAP-008 plan, and Security/NFR at the CAP-007 review (gf-plan19).
  - Writer hardening for a symlinked ledger or .capdesk (lstat, O_NOFOLLOW). Owner Security/NFR at the CAP-007 review (gf-arch24 follow-up 1).
- FEAT-003:
  - Account-id code points: UNKNOWN - verify. Held by BA/PM as CAP-015 open item a.
  - Whether a REF_* error follows FILE_MODIFIED when a reference's only candidates are not intact: UNKNOWN - verify. Owner the Tech Lead plan or Architect/Design (CAP-015 open item b).
  - How the REF_AMBIGUOUS collision fixture is built. Owner the Tech Lead (open item c).
  - Canonical decimal strings, if broker formats flip. Owner BA/PM, before M7 (gf-arch22 Open).
- Not touched: FEAT-003's SA-Q49 trade-batch row. It is a separate open question, not part of these rulings.

## Marker counts (grep -c, case-sensitive), before -> after
- FEAT-001: "pending SA-" 24 -> 1; "not ruled" 0 -> 0; "code not named" 0 -> 0.
- FEAT-002: "pending SA-" 10 -> 1; "not ruled" 0 -> 0; "code not named" 0 -> 0.
- FEAT-003: "pending SA-" 0 -> 0; "not ruled" 3 -> 0; "code not named" 0 -> 0.

The 1 left in FEAT-001 and in FEAT-002 is the historical cap-008 or cap-010 header sentence that defines the marker. It was left as history.

The exact phrases undercount:
- FEAT-001 also had 4 capitalised "Pending" markers;
- FEAT-003 used "The code is not named" (7 lines) and "not yet ruled" (1 line).

All of these are now 0 (checked case-insensitively).

## Checks
- Hidden-character scan: grep -P over the three files for the C1, soft-hyphen, ALM, MVS, zero-width, bidi, line-separator, word-joiner, BOM, interlinear and tag ranges found no match (exit 1).
- Every added line is ASCII: 0 bytes in 0x80-0xFF. U+FFFD is written as text.
- Every table row still has its table's column count.

No board, ticket, ADR or code edit. No commit.
