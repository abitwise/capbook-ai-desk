---
id: 20261128T223043Z-architect-design-decision-c431ca78
kind: decision
by: architect-design
at: 2026-11-28T22:30:43.400Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0020
  - ADR-0026
  - 20261128T223038Z-architect-design-decision-370f4e0e
  - memory-bank/plans/tickets/CAP-007.md
supersedes: 
seal: sha256:0e76fc3673b16d631c1bb7084849098db65a86b8fd5d5798bb3e4d67bccff957
---

Criteria text for BA/PM to add to CAP-007 after the gf-arch21 rulings (the rulings note is in this context). The Architect edits no ticket. Each item names the ADR that holds the rule. Where the text replaces an existing criterion, the number is kept. Size: the additions are path rules, one git flag, one target check and one constant. They are about 10 G/W/T cases, most of which the Tech Lead re-plan already lists. Whether size stays L is BA/PM's and the Tech Lead's call.

## Replace criterion 1 (Q1, Q2; ADR-0006 gf-arch21). Behaviour is unchanged; the paths are now named
1. **Given** an empty directory, **when** `capdesk init` runs, **then**:
   - these files exist: `.capdesk/config.yaml`, `.capdesk/state.yaml`, `.gitattributes` holding `* -text`, `.gitignore` holding `.capdesk/scratch/` and `.capdesk/lock`, `instruments.yaml` holding an empty list, and `unknowns.yaml` holding an empty list;
   - these empty directories exist: `policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/` and `.capdesk/scratch/`;
   - `strategy.md`, `policy.yaml` and `.capdesk/install.json` do not exist;
   - `.capdesk/state.yaml` holds exactly `policy: null` and `positions: null`;
   - `.capdesk/config.yaml` holds exactly the 4 schema 1 keys, with `dispatch: auto`;
   - the ledger has exactly 1 entry, with `seq: 1` and `prev` of 64 zeros, listing those 6 files;
   - git has exactly 1 commit, and the command exits 0.

## Criterion 2, text-mode half (Q6; ADR-0007 gf-arch21)
Replace "the output prints the entry names one per line" with:
"stderr prints, after the problem line, the entry names one per line, `a.csv` then `notes.txt`".
The rest of criterion 2 is unchanged.

## Name the codes in criteria 4, 7 and 8 (Q3; ADR-0004 gf-arch21). No behaviour change
- Criterion 4: "it exits 2 with `PATH_REFUSED` or `FILE_IMMUTABLE`, whichever applies".
- Criterion 7: "it exits 1 with `GIT_FAILED`".
- Criterion 8: "it exits 2 with `PATH_REFUSED`".
- Scope, guarded-writer bullet, append: "Writer codes: `PATH_REFUSED` and `FILE_IMMUTABLE` (exit 2), `GIT_FAILED` (exit 1), and the warning `LOCK_BROKEN` (ADR-0004 gf-arch21)."

## New criteria
15. (QE gap 7; ADR-0026 gf-arch21; applies only if BA/PM confirms that the scope refuses history)
   - **Given** a directory holding only a git repository with 1 commit, **when** `capdesk init --json` runs, **then**:
     - it exits 2 with exactly 1 error, `INIT_TARGET_NOT_EMPTY`, naming the directory;
     - `data.entries[]` is `[]`;
     - `.capdesk/` does not exist;
     - the repository's HEAD commit and refs are unchanged.
   - **And given** a git repository whose HEAD is an unborn orphan branch while another branch has a commit, **then** the result is the same.
   - **And given** a directory holding only an empty git repository (no commit, no ref), **then** init exits 0 and git has exactly 1 commit.
16. (Q5; ADR-0026 gf-arch21)
   - **Given** a path that does not exist and whose parent does not exist either, **when** `capdesk init --book <path>` runs, **then** it exits 0, both directories exist, and the book is as criterion 1 describes.
   - **And given** a path that is a regular file, **when** `capdesk init --book <path>` runs, **then** it exits 2 with exactly 1 error, `INIT_TARGET_NOT_EMPTY`, naming the path. `data.entries[]` is `[]`, and the file is byte-identical.
17. (Q4; ADR-0026 gf-arch21)
   - **Given** an existing book, **when** `capdesk init --dispatch spawn` runs in it, **then** it exits 2 with `DISPATCH_SETTING_INVALID`, not `BOOK_EXISTS`.
   - **And when** `capdesk init --profile readonly --dispatch spawn` runs in an empty directory, **then** it exits 2 with `PROFILE_DENIED`.
   - Each run leaves the directory unchanged.
18. (Q8; ADR-0004 gf-arch21 item 2)
   - **Given** a book holding a directory `data/` and a symlink `in` pointing to it, **when** the guarded writer applies a change set that writes `in/x`, **then** it exits 2 with `PATH_REFUSED` naming `in/x`, and every book file hash, the ledger and git HEAD are unchanged.
   - **And given** a change set that writes `.capdesk/scratch/x`, or one that writes `sub/.git/config`, **then** the result is the same, naming that path.
   - **And given** a book whose `.git/info/exclude` holds `prices/`, **when** a test command writes `prices/2026-01-02.yaml`, **then** it exits 0, the new commit holds that path, and `git status --porcelain` is empty.
19. (Q9; ADR-0004 gf-arch21 item 3) **Given** a book, **when** the guarded writer applies a change set that deletes a path that does not exist, **then** it exits 2 with `PATH_REFUSED` naming that path, and every book file hash, the ledger and git HEAD are unchanged.
20. (F3 break guard; ADR-0004 gf-arch21 item 4) **Given** a book holding a stale lock (the pid of an exited process, on this host) and a leftover `.capdesk/lock.break`, **when** a write starts, **then**:
   - it exits 1 with `BOOK_LOCKED`;
   - its hint names `.capdesk/lock.break`;
   - the lock and the guard are byte-identical.

## Test notes line (Q7; ADR-0020 gf-arch21)
Until CAP-012 lands, an `approval_mode` other than `chat` gives `CONFIG_INVALID` with `field: approval_mode`. CAP-012 changes that one expectation to `APPROVAL_MODE_UNSUPPORTED`, as a planned contract change.

## Trace line
Append ADR-0004, ADR-0006, ADR-0007, ADR-0020 and ADR-0026 as amended in gf-arch21.
