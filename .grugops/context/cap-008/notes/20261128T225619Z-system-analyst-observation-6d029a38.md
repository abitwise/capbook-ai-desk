---
id: 20261128T225619Z-system-analyst-observation-6d029a38
kind: observation
by: system-analyst
at: 2026-11-28T22:56:19.987Z
verified_by: 
confidence: medium
refs:
  - CAP-008
  - FEAT-001
  - CAP-009
  - CAP-007
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0020
  - ADR-0026
  - NFR-03
  - NFR-04
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/tickets/CAP-008.md
  - 20261128T224318Z-ba-pm-decision-61307837
  - 20261128T221424Z-qe-e2e-observation-1490b1b5
  - 20261128T222004Z-tech-lead-decision-82060276
supersedes: 
seal: sha256:ffcd5856721d272673c55c709b31990210c3c1abae4539f85fd1f5e57b2ce81b
---

System Analyst, CAP-008 analysis (subtask cap-008-sa), 2026-11-28. Input: the BA/PM gf-plan14 gaps for CAP-008 (note 20261128T224318Z-ba-pm-decision-61307837, section CAP-008, items a to f); CAP-007 QE gap 9 (note 20261128T221424Z-qe-e2e-observation-1490b1b5) as routed by the Tech Lead re-plan (note 20261128T222004Z-tech-lead-decision-82060276). Read against the design (sections 9, 10.4, 10.5), ADR-0004 ("doctor", steps 2 and 5, gf-arch21 items 1 to 4), ADR-0006 (gf-arch21 "What init writes", "Not layout files"), ADR-0007 (Output, gf-arch15 data-slot rule, gf-arch17/18 cap, exit codes), ADR-0011, ADR-0020 (rule 1, gf-arch21 interim) and ADR-0026 (gf-arch10 order, gf-arch15 "Reading an input file"). For behaviour as built I read the CAP-007 branch (grugops/ticket-to-pr-CAP-007, head 790cf24): src/core/book/ledger.ts (parseLedger throws on a torn line, returns [] for an empty file), open.ts (notABook: statSync follows a link, isFile), git.ts (commit scope by HEAD ledger line count), lock.ts (the guard exists only during a break and is removed in finally). No ADR, code, ticket or board row was edited.

## What changed
memory-bank/plans/features/FEAT-001.md, section Behavior, only:
- a dated line in the Behavior header (context cap-008, pending SA-C08-n convention);
- blocking table: the FILE_UNTRACKED core-managed row names the leftover .capdesk/lock.break (NOT_ADOPTABLE, remove it when no capdesk process runs); the UNCOMMITTED row says its remedy holds only under git.autocommit: true;
- a new "doctor" paragraph before "init": doctor is a read (usage, NOT_A_BOOK, scan; never refuses on config), writes nothing (no file, directory, lock, entry or commit), and what it checks: chain, ledgered paths, every other entry, non-regular entries, UNCOMMITTED, INSTALL_DRIFT, config; the JSON form;
- 27 case-table rows after the "ledger file edited" row.

## Rows added (observable outcomes)
Consistent with the ADRs as written:
1. Fresh book (6 ledgered files, 7 empty directories): exit 0, 0 findings; directories are not findings (criterion 1).
2. Clone lacking the empty directories: exit 0; doctor creates nothing.
3. One character of entry k changed: one CHAIN_BROKEN, file .capdesk/ledger.jsonl, first bad seq k (criterion 3).
4. Last entry's hash changed (gap 9, case "changed last hash"): CHAIN_BROKEN at seq n, by the ADR-0004 hash recompute. Every write refused OUT_OF_BAND_PENDING once the step 2a scan exists (CAP-009), so the next write never chains to the forged hash.
5. Repeated or missing seq (the QE race left two seq 2 entries): CHAIN_BROKEN at the first repeated or missing seq.
6. Tail cut, removed entries never committed: no break is detectable; their files show as FILE_MODIFIED or FILE_UNTRACKED. The honest limit (ADR-0004 Alternatives).
7. Leftover .capdesk/lock.break, no lock: exactly 1 FILE_UNTRACKED, guard byte-identical (criterion 7). A write takes the lock normally (lock.ts checks the guard only when breaking), then step 2a refuses OUT_OF_BAND_PENDING; adopt gives NOT_ADOPTABLE.
8. Leftover guard and a stale lock: doctor the same single finding; a write gives BOOK_LOCKED exit 1 with the guard hint.
9. .capdesk/lock present only: exit 0 (ignored path).
10. git.autocommit: false and a hand commit that includes an out-of-band edit: still FILE_MODIFIED; a hand commit never adopts.
11. A write whose commit failed: UNCOMMITTED, non-blocking.
Pending an Architect ruling (row holds my recommendation): torn last line (SA-C08-3), tail cut with the entries in HEAD (SA-C08-3), emptied ledger (SA-C08-3, SA-C08-5), 0-byte ledger with no history (SA-C08-3), invalid entry path with a valid hash (SA-C08-6), ledger file as a symlink (SA-C08-1), symlink at a ledgered path, symlinked parent directory, FIFO/socket/device at a ledgered path, directory at a ledgered path, untracked non-regular entries, empty directory elsewhere (SA-C08-1), autocommit false after a write and an unreadable autocommit value (SA-C08-2), git unreadable (SA-C08-8), UNCOMMITTED granularity (SA-C08-10), doctor --json shape (SA-C08-9), doctor and the lock (SA-C08-7).

## Gap 9 mapping, in one place
- Changed last hash: CHAIN_BROKEN at seq n. Already ruled (ADR-0004 recompute).
- Truncated tail, at a line boundary, entries in HEAD: not caught by the chain as written; recommended CHAIN_BROKEN via the HEAD prefix check (SA-C08-3). Entries never committed: not detectable.
- Truncated tail mid-line (torn): recommended CHAIN_BROKEN at that line, not INTERNAL_ERROR (SA-C08-3). CAP-007's parseLedger throws today; doctor must not.
- Emptied ledger (0 bytes, history in git): as written a 0-entry chain passes and every book file is FILE_UNTRACKED with remedy "delete it", which would lead the owner to delete state. Recommended CHAIN_BROKEN at seq 1, nothing else ledger-derived (SA-C08-3, SA-C08-5).
- Ledger with 0 entries and no history: still a book by the ADR-0026 rule; recommended the same CHAIN_BROKEN at seq 1 (SA-C08-3). doctor need not tell it from the emptied case.
The writer side of gap 9 (no second genesis) follows from step 2a refusing on CHAIN_BROKEN. That is CAP-009, which inherits these rows.

## Open questions for the Architect (no code, read rule or chain check invented in FEAT-001)
Existing codes are preferred throughout; no new code is recommended.

- SA-C08-1. Doctor's read rules for entries that are not regular files (BA/PM item d).
  Recommended:
  - doctor walks the book with lstat, never follows a symbolic link and never descends through one;
  - it opens only a regular file, as ADR-0026 "Reading an input file" does: O_RDONLY | O_NONBLOCK, plus O_NOFOLLOW, then fstat; a swap to a non-regular entry is treated as non-regular;
  - at a ledgered path, a symlink, FIFO, socket, device or directory is FILE_MODIFIED (the ledgered bytes are not there); files inside such a directory are FILE_UNTRACKED;
  - a ledgered path below a symlinked directory is FILE_MISSING, and the symlink itself is FILE_UNTRACKED at its own path;
  - an untracked non-regular entry is FILE_UNTRACKED, blocking or not by location (ADR-0011); untracked entries are listed, never read;
  - a directory is never a finding in itself, except at a ledgered path. Criterion 1 and ADR-0006 gf-arch21 (a clone lacks the empty directories and still works) already imply this; please confirm;
  - .capdesk/ledger.jsonl that is a symlink or not a regular file is CHAIN_BROKEN, file the ledger, no line. Today notABook follows the link, so a linked ledger passes the book check; whether the book check itself should use lstat is for the Architect or Security/NFR (CAP-007 scope).
  Why: the step 2a scan runs on every write, so a FIFO at a ledgered path would hang every write, and following a link would let a book entry make doctor hash a file outside the book. The writer already refuses every symlink (ADR-0004 gf-arch21 item 2b).

- SA-C08-2. doctor under git.autocommit: false (BA/PM item b).
  Recommended: the UNCOMMITTED check is not run when the config says false; every other check, the HEAD prefix check of SA-C08-3 included, is unchanged. doctor exits 0 after writes in that mode when nothing else is pending.
  For an invalid or unparseable config: use the parsed git.autocommit when it is a boolean, otherwise true (the value init writes), so the check errs on reporting.
  Why: ADR-0004 says the chain "works with auto-commit off"; ADR-0011 makes UNCOMMITTED non-blocking because "the next write retries", which has no meaning in that mode; as written doctor could never exit 0 there without a hand commit. Rejected alternative: keep UNCOMMITTED and let the owner clear it by hand commits. It turns "commit by hand" into a doctor obligation the config does not state.
  Edge for the Architect: an adopt that switches the config to false. Step 5 of that very write reads the config on disk, now false, so the adopt entry itself may stay uncommitted. Which config step 5 reads (before or after the change set) is not ruled. UNKNOWN - verify.

- SA-C08-3. What the chain check covers beyond seq/prev/hash (BA/PM item e).
  Recommended, as chain rules:
  - a chain must start with the genesis entry (seq 1, prev 64 zeros), so a ledger with 0 entries is CHAIN_BROKEN at seq 1. This catches the emptied ledger without git and keeps the ADR-0026 book rule (the file exists) unchanged;
  - a line that is not an entry (torn, unterminated, not JSON, missing a field) is CHAIN_BROKEN at that line, never INTERNAL_ERROR;
  - each line must equal the canonical JSON (ADR-0002) of its parsed entry plus LF, with exactly the ADR-0004 keys. Without this, an added key with a recomputed hash, or reformatting, passes;
  - when git HEAD holds .capdesk/ledger.jsonl, those bytes must be a prefix of the disk ledger ending at a line boundary. Otherwise CHAIN_BROKEN at the first seq HEAD holds that the disk lacks or holds differently. This catches a truncated tail and a rewritten committed entry. It works whatever git.autocommit says and does not need the commit to be a capdesk commit.
  Rejected alternative: compare the disk's last seq with HEAD's Capdesk-Ledger-Seq trailer. A hand commit (autocommit false) carries no trailer, and the trailer misses a rewrite of the same length.
  If the Architect rejects the HEAD check: a truncated tail shows only as FILE_MODIFIED or FILE_UNTRACKED, and the remedy text must not say "delete it" for paths HEAD's ledger names.

- SA-C08-4. Which slot holds CHAIN_BROKEN's first bad seq (BA/PM item e, criterion 3).
  Recommended: file .capdesk/ledger.jsonl and line = the first bad seq, which in a valid ledger is also its 1-based line number; for a missing tail the line is one past the last line on disk. One CHAIN_BROKEN finding only, because nothing after the first bad entry can be trusted. The ADR-0007 error shape already has line.

- SA-C08-5. What doctor reports beside CHAIN_BROKEN.
  Recommended: no ledger-derived finding (FILE_MODIFIED, FILE_MISSING, FILE_UNTRACKED, OWNER_EDIT, UNCOMMITTED), because the expected state is unknown and ADR-0011's remedy is "restore the ledger from git, run doctor again"; CONFIG_INVALID (or the field code) and INSTALL_DRIFT are still reported, because they do not depend on the ledger. Criterion 3 says "reports CHAIN_BROKEN with the first bad seq"; BA/PM may add "exactly 1 finding" once ruled.
  Rejected alternative: replay up to the last good entry and compare. One changed character in entry 3 of 10 would then list every file of entries 3 to 10 as modified or untracked, and an emptied ledger would list every file, with "delete it" as the remedy.

- SA-C08-6. A ledger entry with a valid hash whose files[].path breaks the writer's path rules (.., absolute, .git in any segment, a reserved path, a symlink on the path).
  Recommended: CHAIN_BROKEN at that seq; doctor never reads such a path. ADR-0004 says paths are "book-relative, POSIX, no ..", but nothing says what doctor does with one that is not. A forged entry with a recomputed hash could otherwise point doctor's hash read outside the book (Security/NFR may want to see this).

- SA-C08-7. Does doctor take the book lock?
  Recommended: no. doctor is read-only, and it must answer when a stale lock or a leftover guard exists, which is exactly when the owner needs it. A doctor run during a concurrent write may show transient findings (a temp file, a renamed file before the append). The step 2a scan runs under the writer's own lock as ADR-0011 says.
  Edge, for CAP-009: a breaker that judged a lock stale holds .capdesk/lock.break briefly even when another writer then holds a live lock. That writer's step 2a scan could see the guard and refuse OUT_OF_BAND_PENDING spuriously. Whether step 2a should skip the guard while it holds the lock is for the Architect. UNKNOWN - verify.

- SA-C08-8. doctor with git.autocommit: true when the book's git cannot be read (.git removed, not a repository, git not installed).
  Recommended: every non-git finding still reported, plus one GIT_FAILED error with its fixed text and hint, exit 1 (ADR-0007: 1 is a git failure; ADR-0004 gf-arch21 item 1: git stderr is not echoed). An alternative is to report every ledgered path UNCOMMITTED, but that hides the cause.

- SA-C08-9. The JSON result (BA/PM item f, low).
  Recommended:
  - findings in errors[] with code, fixed message, file and hint, the step 2a form (ADR-0011), ok false;
  - amend the ADR-0007 gf-arch15 data-slot rule to name file as a data slot for a book-relative path from a directory listing or the ledger. ADR-0007's value escape already lists file, so text mode is covered;
  - a fixed order for NFR-01: CHAIN_BROKEN, then the config finding, then by file in code-unit order (byCodeUnit), then by code;
  - no cap: the ADR-0007 200 cap names only the import, policy and instrument checks. A dropped folder of many files gives a long list. UNKNOWN - verify whether that needs a cap;
  - a name that is not valid UTF-8 (Linux allows any byte but / and NUL) can never be ledgered, so it is always FILE_UNTRACKED. How file shows it (Node decodes invalid bytes to U+FFFD by default, which can make two names look the same) is UNKNOWN - verify.

- SA-C08-10. UNCOMMITTED granularity (criterion 4).
  Recommended: one finding per ledgered path whose replayed state is not what git HEAD holds (absent from HEAD, or HEAD's bytes hash to another sha256). The ledger file is not listed, because ADR-0004 says "ledgered", and the ledger is not in any entry's files[]. Then a fixture whose failed-commit write touched one path gives exactly one finding, as criterion 4 asks. A path can be both FILE_MODIFIED and UNCOMMITTED.

## For BA/PM after the Architect rules
- Criterion 3: add "exactly 1 finding" if SA-C08-5 is ruled as recommended, and name the slot (SA-C08-4).
- New criteria, one per gap 9 case: changed last hash, tail cut with the entries in HEAD, emptied ledger, 0-byte ledger with no history. They map to the rows above.
- Criterion 4: the UNCOMMITTED fixture depends on SA-C08-10.
- A criterion for git.autocommit: false (SA-C08-2) and one for each SA-C08-1 class the Architect keeps (a FIFO at a ledgered path is the one that could hang a write).
- Criterion 7 holds as written; the row adds the write-side outcome (OUT_OF_BAND_PENDING, NOT_ADOPTABLE).
Size impact, my estimate (UNKNOWN - verify, Tech Lead): the HEAD prefix check, the lstat walk and the strict line form add work; M may become L if every SA-C08-1 class gets its own fixture.

Board: the ticket stays In Analysis. SA-C08-1 to SA-C08-10 need Architect rulings before the rows lose "pending". Per the brief, the board and the ticket were not edited, and FEAT-003 was not touched.
