---
id: 20261129T000235Z-tech-lead-decision-6bcd448b
kind: decision
by: tech-lead
at: 2026-11-29T00:02:35.076Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - FEAT-001
  - CAP-007
  - CAP-015
  - CAP-009
  - CAP-010
  - CAP-012
  - CAP-041
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0020
  - ADR-0026
  - NFR-01
  - NFR-04
  - NFR-14
  - 20261128T234315Z-ba-pm-decision-8131eb09
  - 20261128T232225Z-architect-design-decision-50390000
  - 20261128T235050Z-system-analyst-observation-a20d83c4
  - 20261128T225619Z-system-analyst-observation-6d029a38
  - 20261128T234714Z-tech-lead-decision-36c74e48
  - 20261128T231835Z-tech-lead-decision-4a25662a
  - 20261128T231407Z-security-nfr-decision-7df29340
  - memory-bank/plans/tickets/CAP-008.md
supersedes: 
seal: sha256:2e43c48c40d296324ff06cc9737b72cc68bac9bc0d480897403226a457a8cd80
---

Tech Lead plan, CAP-008 `doctor` (Workflow 04 step 2), subtask gf-tl6, 2026-11-29.

Result: dispatchable, NO split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2). Mapping rule 6 (8-12) gives senior; rule 7 (F3 = 2) agrees. Not F2 = 2: every rule is ruled (ADR-0004 gf-arch24 items 1-7, ADR-0011, ADR-0007, ADR-0006 gf-arch24 parts; ADR-0020 rule 1; ADR-0026 table). The few names the ADRs leave to this plan are set below, and readings R1 to R5 go to the Architect for an optional confirmation.
Branch: `grugops/ticket-to-pr-CAP-008`, cut from local main 1c360d5, rebased on main once CAP-007 is merged.

Sources read: CAP-008 ticket (27 criteria); BA/PM gf-plan19 8131eb09; Architect gf-arch24 50390000 and the ADR-0004 gf-arch24 section (items 1-7), ADR-0011 (blocking set, step 2a, gf-arch24), ADR-0026 (NOT_A_BOOK row, doctor and config, Registry), ADR-0020 rule 1, ADR-0005 (install.json); System Analyst cap-008 6d029a38 and gf-analysis8 a20d83c4; my CAP-015 plan 36c74e48 and CAP-007 hand-off 4a25662a; Security/NFR cap-007 7df29340. Code with git show: main 1c360d5 (codes.ts, model/hash.ts, input-file.ts, eslint.config.js) and grugops/ticket-to-pr-CAP-007 at ff1d081 (open.ts, ledger.ts, paths.ts, git.ts, config.ts, lock.ts hints, cli/commands.ts CommandSpec, cli/main.ts bookGate and exitCodeFor, test/helpers/book.ts). Contexts cap-008 (2 notes), gf-arch24, gf-plan19, gf-analysis8 and gf-tl6 (empty) read with note.js.

## 1. Order against CAP-015: CAP-008 first, one opener
- CAP-008 is in Ready for Dev; CAP-015 is in Backlog for the CAP-062 cut (gf-plan20). So CAP-008 goes first and builds `src/core/book/read.ts` (T1 below). This is the branch my CAP-015 plan named: "If CAP-008 is pulled before CAP-015, it builds read.ts with exactly these two exports, and CAP-015 reuses them."
- The contract is CAP-015 plan T1 (`listDir`, `readBookFile`, same result shapes and reasons), widened compatibly: each listing entry also carries its raw name bytes and a `utf8` flag (criterion 23), and read.ts adds the walk and a streaming hash. Both open paths share one private opener, so the repo has exactly one book-file opener. input-file.ts stays the separate reader of caller files outside the book (ADR-0026 gf-arch15, follows links by rule).
- CAP-015 after its cut drops its T1 and its read.test.ts cases move here. CAP-015 T2 (versions.ts) calls these exports.
- If CAP-015 is pulled while CAP-008 is in development, CAP-015 bases its branch on CAP-008's pushed T1 commit and never writes listDir or readBookFile. If CAP-015 is pulled first after all, it builds T1 to THIS contract and CAP-008 reuses it. Either way one ticket writes read.ts's primitives.
- Registry: whichever of CAP-008, CAP-015 and CAP-010 lands first registers FILE_MODIFIED and FILE_MISSING (error, exit 2); the next skips them at rebase (ADR-0026 gf-arch22 item 3, criterion 27).
- ACTION (Orchestrator / Tech Lead at the CAP-015 re-plan after the cut): CAP-015 plan T1 is satisfied by CAP-008 T1; CAP-015 file count drops by 2.

## 2. CAP-007 dependency: T1 can start now, the rest waits
- CAP-007 (Blocked; branch at ff1d081; H1-H4 pending) supplies: ledger.ts (LedgerEntry, GENESIS_PREV, bareSha256, entryLine), paths.ts (spellingFault, LEDGER_FILE, LOCK_FILE, BREAK_FILE, scratch), git.ts (the runner), config.ts (schema, checkConfig, fileFault), the GIT_FAILED code, the CommandSpec and bookGate, init and the writer for book A and book B, and test/helpers/book.ts.
- T1 (read.ts) imports nothing from CAP-007: node:fs, node:crypto, model/order.ts byCodeUnit. Its tests build directories by hand. It may start now on the branch from main.
- T2-T8 wait for CAP-007 on main. Do not stack on the CAP-007 branch: H4 (R2) may change spellingFault, H1/H2 change open.ts and config.ts.
- The PR opens only after the rebase on main with CAP-007.
- Orchestrator chooses: pull now (In Development 0/3) with two engineer passes, or pull when CAP-007 merges. Recommended: pull now; T1 is also CAP-015's and CAP-009's base.

## 3. The FIFO ledger and the book check (the open item), plus criterion 14
Finding: the conflict is wider than the FIFO. CAP-007 hand-off H1 (mine, 4a25662a) makes notABook lstat `.capdesk` (real directory) and the ledger (regular file), and bookGate runs notABook for every command that opens a book. gf-arch24 was ruled on the pre-H1 code (head 6bab330; its refs do not include 4a25662a). After H1, doctor through the shared gate would answer NOT_A_BOOK for:
- a FIFO ledger (the open item);
- a symlinked ledger and a symlinked `.capdesk`: both halves of criterion 14, which expect CHAIN_BROKEN (no line) and CHAIN_BROKEN then CONFIG_INVALID.
Also, bookGate's read branch runs loadConfig and refuses, which breaks criterion 6 and ADR-0020 rule 1 (doctor never refuses on config).

Plan expectation (follows the written rules; criterion 14 unchanged):
- doctor's book check is ADR-0026's table form: "a directory is a book when `.capdesk/ledger.jsonl` exists". Implemented as lstat of `<dir>/.capdesk/ledger.jsonl` succeeding, any type (a dangling link included). A missing directory or a missing entry is NOT_A_BOOK, same message and hint.
- The CommandSpec gains one optional field (name: `diagnoses`). With it, bookGate runs that existence check instead of notABook, and skips the read scan slot and the config check, which doctor reports itself (ADR-0020 rule 1; ADR-0011: doctor is the scan). Every other command keeps H1's stricter check.
- So a FIFO ledger on a fresh book gives exit 2 with exactly 1 finding: CHAIN_BROKEN, `file: .capdesk/ledger.jsonl`, no `line`; it returns within the test timeout and the FIFO is never opened. This plan adds that test (T7, not a criterion). BA/PM may fold it into criterion 14.
- Security is unchanged: doctor writes nothing, and its book read never follows a link (the walk does not descend a symlinked `.capdesk`; readBookFile refuses a non-real-directory parent), so nothing outside the book is read or written. Security/NFR sees this at the CAP-008 review.
- If CAP-007's engineer puts the R1 check in the writer instead of notABook, nothing here changes: doctor's own existence check is correct either way.
- Reading R1 below asks the Architect to confirm one line in ADR-0026 (the NOT_A_BOOK row: doctor uses the existence form; CAP-007 R1 narrows it for the other commands). Non-blocking: if the Architect rules NOT_A_BOOK for doctor instead, only criterion 14 and the T7 FIFO test change (BA/PM rewords).

## 4. Split: not taken
- BA/PM's fallback moves criteria 9, 19-21 and 24 (git half: rule f, UNCOMMITTED, GIT_FAILED exit 1, git.autocommit). It saves 2 files of about 20 (git.ts and its test) and roughly a quarter of the tests.
- Against it: both halves wait on the same CAP-007, unlike CAP-015 where the halves waited on different tickets (the decisive reason there). CAP-009 criterion 15 (cut tail refused) needs rule f, so CAP-009 would then wait on two tickets. A split adds a full QE and Security cycle for an NFR-14 surface.
- The file plan (20 files, 10 under src) fits one PR at the upper end, built as reviewable commits per task.
- Fallback kept: if the diff passes about 2500 changed lines outside fixtures, or QE blocks only on git cases, the Tech Lead takes BA/PM's seam at Workflow 04 step 15 (Move: split), and BA/PM cuts the next free id then. No new ticket now.

## 5. gf-arch24 follow-up 2 (move config.ts and ledger.ts onto the book read): split by side
- config.ts: here (T5). doctor needs the config check on bytes read by the book read (criterion 26), so loadConfig itself moves onto readBookFile; every command then reads the config without following a link or blocking on a FIFO. It keeps H2's refusal text.
- ledger.ts readLedger: CAP-009, next to step 2a on the writer path (CAP-009 depends on CAP-008). doctor never calls parseLedger or readLedger; it reads the ledger bytes with readBookFile and runs chain.ts. appendEntry is a write and stays.

## Scope (every place the change reaches)
- New under src: core/book/read.ts, core/book/chain.ts, core/book/scan.ts, core/book/doctor.ts.
- Edited under src: core/book/git.ts (new exports only), core/book/paths.ts (export spellingFault), core/book/config.ts (loadConfig on readBookFile; new export), core/book/open.ts (new export), core/codes.ts, cli/commands.ts (doctor spec, one optional CommandSpec field), cli/main.ts (bookGate honours it).
- docs/commands.md: doctor section and Codes rows.
- Tests: new test/core/book/read.test.ts, chain.test.ts, scan.test.ts, git-read.test.ts, config-read.test.ts, test/cli/doctor.test.ts, helper test/helpers/doctor.ts; edited test/core/codes.test.ts (extended only).
- That is 20 files.
- Callers: no exported signature changes. loadConfig keeps its signature; its callers (bookGate, writer step 3) are untouched. New exports have no caller on main. Later callers: CAP-009 (scan, chain, read), CAP-015/CAP-010/CAP-062 (read), CAP-041 (install.json shape, R2), CAP-034 (kit line).
- No package.json, tsconfig, eslint or vitest config change. No new dependency.

## Names this plan sets (the ADRs leave them to the Tech Lead)
- CommandSpec field `diagnoses?: boolean` (section 3).
- doctor `data`: `{entries: <ledger lines verified, or null on CHAIN_BROKEN>, paths: <paths in the replayed state, or null on CHAIN_BROKEN>}`. No book text. Text mode on 0 findings prints `no findings (<entries> ledger entries, <paths> ledgered paths)`.
- Message and hint classes (fixed text, never a path or err.message; the engineer pins the words in docs/commands.md):
  - CHAIN_BROKEN: with line "the ledger chain is broken at this line"; without line "the ledger is not a regular file in a real .capdesk directory". Hint: restore `.capdesk/ledger.jsonl` from git, then run capdesk doctor again (ADR-0011).
  - FILE_MODIFIED: regular, other bytes (hint: revert with git, or `capdesk ledger adopt <path>`); not a regular file (hint: restore it from git); open or read failed, `(<ERRNO>)` in the message, ASCII-checked as input-file.ts (hint: check permissions, run doctor again).
  - OWNER_EDIT: hint names `capdesk ledger adopt strategy.md`.
  - FILE_MISSING: hint restore it from git.
  - FILE_UNTRACKED messages: not in the ledger; not in the ledger and the name is not valid UTF-8; a directory that cannot be listed `(<ERRNO>)`. Hints: core-managed location (ADR-0011 list); the guard hint, verbatim from lock.ts ("if no capdesk process is running, remove .capdesk/lock.break and run the command again"); any other path.
  - UNCOMMITTED: hint the next capdesk write commits it, or commit it with git.
  - INSTALL_DRIFT: listed file differs or is not regular; install list not readable or misshapen. Hint: regenerate the adapter or restore the file.
  - GIT_FAILED (doctor): message "git could not read the book's repository" (ruled); hint "check that git is installed and that .git is the book's repository; the other findings are listed".
- Each scan finding carries `blocking: boolean` per ADR-0011 for CAP-009; doctor drops the flag from `errors[]` (criterion 22 key set).

## Readings recorded (Architect may confirm; non-blocking)
- R1 (medium). doctor's book check is the ADR-0026 existence form; CAP-007 R1's regular-file narrowing applies to every other command. So the ADR-0004 gf-arch24 core-files rule is reachable: a FIFO or symlinked ledger, or a symlinked `.capdesk`, gives CHAIN_BROKEN with no line (section 3).
- R2 (low; binds CAP-041). The `.capdesk/install.json` reader shape: a JSON object whose `files` is an array of `{path, sha256}`, `sha256` 64 lowercase hex bare as in the ledger; other top-level keys (kit version, core version, harness) are not checked by doctor. Not JSON, not an object, or a misshapen `files` gives INSTALL_DRIFT naming `.capdesk/install.json`. ADR-0005 names the fields only in prose. Architect confirms in ADR-0005 before CAP-041 is planned.
- R3 (low). A regular config whose open or read fails (EACCES) gives CONFIG_INVALID with `file` and no `field`, the errno in the message, for doctor and every command (today it throws INTERNAL_ERROR). doctor also gives FILE_MODIFIED there by the item 2 table.
- R4 (low). A root entry spelled `.git` in another letter case (`.GIT`, only possible beside a real `.git` on a case-sensitive file system) is treated like `.git` below the root: one FILE_UNTRACKED, never descended. Only the exact root `.git` is skipped.
- R5 (low). The `approval` key in rule b is validated against ADR-0012's shape. If CAP-012 lands an approval schema first, chain.ts reuses it; otherwise CAP-012 reuses chain.ts's.

## Dev tasks (order: T1 now; after CAP-007 on main: T2, T4, T5 in parallel, then T3, T6, T7, T8)
T1. src/core/book/read.ts (new): the book read (ADR-0004 gf-arch24 item 2). Starts now.
- One private opener: `constants.O_RDONLY | O_NONBLOCK | O_NOFOLLOW`, then `fstatSync(fd).isFile()`, close in `finally`. Used by readBookFile and hashBookFile only.
- `listDir(root, rel)`: each component of rel appears byte for byte in its parent's listing and is a real directory by lstat. Lists with raw names (Buffer encoding) and lstats each entry. Returns `{ok: true, entries: {name, raw, utf8, kind: "file"|"dir"|"symlink"|"other"}[]}` sorted by name with byCodeUnit, ties by raw bytes; or `{ok: false, reason: "missing"|"not-dir"|"unreadable", errno?}`. name is the WHATWG decode with U+FFFD.
- `readBookFile(root, rel)`: same component rule; final entry a regular file by lstat; returns `{ok: true, bytes, sha256}` (`sha256:<hex>`) or `{ok: false, reason: "missing"|"not-regular"|"unreadable", errno?}`.
- `hashBookFile(root, rel)`: same, streams 64 KiB chunks into node:crypto createHash; never holds the whole file.
- `walkBook(root, skip)`: depth-first from the root by listDir; yields every entry with its book-relative path (decoded and raw), kind, utf8, and `errno` for a directory it cannot list. Descends only real directories. Never descends `skip` paths (caller passes root `.git`, `.capdesk/scratch`, `.capdesk/lock`) or a `.git` entry in any letter case (R4). Uses Buffer paths for fs calls so non-UTF-8 directories are walked.
- Test seam: an optional `io` argument (lstat, readdir, open, fstat, read, close) defaulting to node:fs, used by the open recorder and the device stub.
- errno text ASCII-checked as input-file.ts. No path or err.message in any text.
- G/W/T (test/core/book/read.test.ts, hand-made temp dirs):
  - a regular file gives its bytes, and hashBookFile equals model/hash sha256 of the same bytes (also for a 1 MiB file);
  - a symlink as final entry gives not-regular, also when it targets a regular file; the recorder shows no open;
  - a FIFO (mkfifo) gives not-regular at once, never opened; a socket and (stubbed lstat) a character device give kind other, never opened;
  - a file below a symlinked directory gives missing; below a file gives missing; a letter-case variant name gives missing;
  - a mode-000 file gives unreadable with errno EACCES, and a mode-000 directory in walkBook carries EACCES (skip as root);
  - walkBook does not descend a symlinked directory, `sub/.git`, `sub/.GIT`, or the skip paths, and yields a root file named by bytes 66 FE as utf8 false with name `f` + U+FFFD;
  - CAP-015 plan T1's cases (its list) pass unchanged.

T2. src/core/book/chain.ts (new): chain rules a to f (ADR-0004 gf-arch24 item 3).
- `checkChain(bytes, headBytes | null)` returns `{ok: true, entries}` or `{ok: false, line}`. headBytes is HEAD's ledger blob, or null for no HEAD commit, no ledger in HEAD, or git unreadable.
- Split the bytes at LF; a final segment without LF is a torn line. For each line in order: fatal UTF-8 decode; JSON.parse in try; exact keys (`at, command, files, hash, prev, profile, run, seq`, plus `approval` per R5) and types; files non-empty, sorted by path byCodeUnit, unique, items exactly `{op, path, sha256}`; canonicalJson(entry) + LF equals the line bytes (catch a throw from a lone surrogate as a failure); seq = line number, prev = previous hash or GENESIS_PREV, hash = bareSha256(canonicalJson(entry without hash)); every path passes paths.ts spellingFault and isWellFormed(). 0 bytes fails at line 1.
- Rule f: HEAD split into LF-terminated lines; the first HEAD line k the disk lacks or differs at gives k (lines on disk plus 1 for a cut tail).
- Result line = the smaller of the first per-line failure and the rule f failure. Never throws.
- `replay(entries)` returns the path state map (op and sha256).
- G/W/T (test/core/book/chain.test.ts, ledgers built with ledger.ts makeEntry/entryLine):
  - a good 3-line ledger is ok; 0 bytes gives 1; line 1 with seq 2 or another prev gives 1;
  - one changed character in line k gives k for k = 1, 2, 3; a changed last hex digit gives 3;
  - a torn line 3 gives 3; a blank line before line 2 gives 2; invalid UTF-8 gives that line;
  - an added key, reordered keys, an extra space, each with the link hash recomputed, give that line;
  - forged paths (`../outside.txt`, absolute, `.GIT/config`, `a/./b.txt`, `.capdesk/lock.break`, and a JSON escape of U+D800 written as its 6 ASCII characters) with recomputed hash give that line. Build that line's text and hash from the ASCII JSON text by hand; model/hash sha256 throws on a lone surrogate string;
  - rule f: HEAD 3 lines and disk 2 gives 3; HEAD 2 and disk 3 is ok; HEAD line 2 differing gives 2; headBytes null is ok;
  - files empty, unsorted, duplicate, or an item with an extra key gives that line.

T3. src/core/book/scan.ts (new): the scan shared with CAP-009 step 2a (ADR-0011 gf-arch24).
- `scanBook(root, {headBytes, installIgnored})`: core files first (ledger through readBookFile: missing or not-regular or unreadable, or `.capdesk` not a real directory, gives CHAIN_BROKEN with no line); then checkChain; on a broken chain return only CHAIN_BROKEN (no ledger-derived finding). Otherwise replay and walkBook with the skip set from paths.ts constants and compare per the item 2 table:
  - regular, same hash: none; other bytes: FILE_MODIFIED, OWNER_EDIT for `strategy.md`; symlink or other: FILE_MODIFIED (strategy.md too), never opened; directory at a ledgered path: FILE_MODIFIED, its contents untracked; hash failure: FILE_MODIFIED with errno;
  - a ledgered path not present by exact names through real directories: FILE_MISSING; the entry in the way at its own path;
  - every other non-directory, non-ignored entry: FILE_UNTRACKED (non-UTF-8 message class where utf8 is false; unlistable directory with errno); a `.git` entry below the root: one FILE_UNTRACKED;
  - install-listed unchanged paths (passed in) are ignored.
- Each finding has `blocking` per ADR-0011 (FILE_UNTRACKED blocks under a core-managed location, not at exactly `.capdesk/lock.break`).
- `orderFindings(list)`: GIT_FAILED, CHAIN_BROKEN, config findings in their order, then by file byCodeUnit, then code byCodeUnit, ties on raw bytes.
- G/W/T (test/core/book/scan.test.ts, makeBook plus the CAP-007 test write path):
  - criterion 15 device case: stubbed lstat says character device at `instruments.yaml`: exactly FILE_MODIFIED, open recorder empty;
  - the open recorder over criteria 13, 15, 18 and 26 fixtures: no forged path, link target, FIFO or `../outside.txt` is opened;
  - blocking flags: an untracked `prices/x.yaml` blocks, `x.txt` in the root does not, `.capdesk/lock.break` does not, `.capdesk/lock.break/x` (directory guard) does;
  - ordering: two names that decode to the same text order by raw bytes.

T4. src/core/book/git.ts (edit, new exports only): read-only git (item 5).
- `gitRead(root, args, run?)` reuses the private runner's flags (--literal-pathspecs, explicit --git-dir and --work-tree), returns raw bytes (Buffer, no utf8 decode), and throws on any subcommand other than `rev-parse`, `cat-file` (refusing `--textconv` and `--filters`) or `ls-tree`. `run` is the recorder seam, default execFileSync.
- `headState(root)`: `{state: "failed"}` (git missing, no repository, HEAD not parsing), `{state: "unborn"}`, or `{state: "commit"}`. `headBlob(root, path)`: bytes or null when HEAD lacks the path (`ls-tree` then `cat-file blob`; per path, no LF-delimited --batch input since a path may hold LF). No git output is ever put in a message.
- The existing GIT_FAILED export and commitBook are unchanged.
- G/W/T (test/core/book/git-read.test.ts):
  - criterion 25 bullet 3: a recorder over a full doctor run on book A, on book B and on an unborn repository shows only rev-parse, cat-file without --textconv or --filters, and ls-tree;
  - gitRead with `status` or `cat-file --textconv` throws before running git;
  - headState: book A commit, a fresh `git init` unborn, `.git` removed failed, git absent from PATH (spawn env) failed;
  - core.fsmonitor (closes a gf-arch24 UNKNOWN for Security/NFR): with `.git/config` core.fsmonitor set to a script that creates a marker file, a doctor run leaves no marker.

T5. src/core/book/config.ts (edit): config on the book read (follow-up 2).
- Export `configFromBytes(bytes)`: decode, parseBook, checkConfig; returns the ConfigResult plus `autocommit: boolean` (the parsed `git.autocommit` when the file parses and it is a boolean, otherwise true; item 4).
- loadConfig(root) = readBookFile(root, CONFIG_FILE): missing gives today's "the config file is missing"; not-regular gives H2's "the config file is not a regular file"; unreadable gives CONFIG_INVALID with the errno (R3); then configFromBytes. Signature unchanged.
- G/W/T (test/core/book/config-read.test.ts): a FIFO config gives CONFIG_INVALID with no field at once; a symlinked config gives the same and no outside key reaches any text; `.capdesk` symlinked gives the same; a mode-000 config gives CONFIG_INVALID with EACCES; autocommit `"no"` gives the field finding and autocommit true; every config.test.ts case stays green unedited.

T6. src/core/book/doctor.ts (new): `doctor(root)` returns the CliResult parts.
- headState; on failed: one GIT_FAILED, headBytes null, no UNCOMMITTED. Otherwise headBytes = headBlob(ledger) or null.
- loadConfig through T5 (config findings; autocommit). Install: `.capdesk/install.json` absent means no check; else readBookFile and R2 shape; a listed path failing spellingFault, not-regular, or other bytes gives INSTALL_DRIFT (listed path, or install.json for a bad path or list); unchanged paths become installIgnored. A listed path is never opened unless it passes spelling and is a regular file in the listing.
- scanBook; when the chain is intact and autocommit is true and head is not failed: UNCOMMITTED per ledgered path whose replayed state is not HEAD's blob content (unborn: every path); never the ledger file.
- Order with orderFindings; `ok` false on any; warnings []; data per the names above; no cap; no lock taken, no write.
- G/W/T: covered at the CLI layer (T7) and in scan/chain units; doctor.ts has no unit file of its own.

T7. CLI: src/core/book/open.ts, src/cli/commands.ts, src/cli/main.ts.
- open.ts: export `notABookEntry(dir)`: NOT_A_BOOK unless lstat of `<dir>/.capdesk/ledger.jsonl` succeeds (section 3). notABook is untouched.
- commands.ts: CommandSpec `diagnoses?: boolean`; `doctorCommand` (`opensBook: true`, `mutates: false`, `diagnoses: true`, `takesAsOf: false`, no options, positionals 0) added to DEFAULT_COMMANDS; text renders the clean line, and findings print through the existing problem rendering (file escaped by ADR-0007).
- main.ts bookGate: for `diagnoses`, run notABookEntry and return; no profile, scan slot or config check. Exit stays exitCodeFor (GIT_FAILED exit 1 wins).
- G/W/T (test/cli/doctor.test.ts; every run through the T8 helper, which spawns dist/cli with a 10 s timeout and asserts the full before/after snapshot):
  - criteria 1, 2, 3 (k = 1, 2, 3), 4 (five fixtures), 5, 6, 7, 8, 9, 10, 11, 12, 13 (result half), 14, 15 (symlink, strategy.md symlink, socket), 16, 17, 18 (FIFOs, sub/.git, mode-000 cases skip as root), 19, 20 (also git off PATH, and no git output on stdout or stderr), 21, 22 (253 entries, key set, no errors_total, text mode prints all 253, second run byte-identical), 23 (Linux-only names), 24, 25 bullet 1 (a live lock), 26;
  - plan test (section 3): a fresh book whose ledger is a FIFO gives exit 2, exactly CHAIN_BROKEN with no line, within the timeout, FIFO still present;
  - `--book` on a directory with no `.capdesk/ledger.jsonl` gives NOT_A_BOOK; `--profile readonly` doctor runs.

T8. src/core/codes.ts, docs/commands.md, test/core/codes.test.ts, test/helpers/doctor.ts.
- codes.ts: CHAIN_BROKEN, FILE_UNTRACKED, OWNER_EDIT, UNCOMMITTED, INSTALL_DRIFT (error, exit 2); FILE_MODIFIED and FILE_MISSING unless already on main at rebase.
- docs/commands.md: the doctor section (exit 0/1/2, --json shape, order, no cap, data), the re-run advice of item 1, the Codes rows in code-unit order.
- codes.test.ts: a `CAP008` list, count raised, extend only (criterion 27).
- test/helpers/doctor.ts: book A and book B builders (book B by a pre-commit hook that exits 1 for entry 3), the install fixture (install.json written through the test write path so it is ledgered, AGENTS.md by hand), mkfifo and socket helpers, and `fullSnapshot` (lstat-driven, `.git` included, type, mode, bytes for regular files only, readlink for links, no open of a FIFO or socket, "unreadable" marker for mode-000, access times excluded). CAP-007's snapshot reads every file and would hang on a FIFO, so it is not used for these runs.
- Gate (Workflow 05): lint, typecheck, unit, build exit 0; prettier clean on changed files; `npm test` 0 failed, lines >= 80; check-licences ok; skip count 0 except the documented platform skips (root for mode 000; non-UTF-8 names off Linux); `git diff main -- test/` shows only new files plus the codes.test.ts extension; `git grep -nP` with the invisible-character class over src, test and docs gives 0 lines.

## Criterion to test
1, 2, 4-7, 14, 16, 20-23, 25 bullet 1, 26: test/cli/doctor.test.ts. 3, 8-13: test/cli/doctor.test.ts for the observable result, test/core/book/chain.test.ts for the rule edges. 13, 15, 18, 26 "never opened": open recorder in scan.test.ts. 15 device: scan.test.ts stub. 17, 19, 24: test/cli/doctor.test.ts. 25 bullet 2: every helper run. 25 bullet 3: git-read.test.ts. 27: codes.test.ts.

## Scores (complexity rubric)
- F1 files touched = 2: 20 files (10 src, 1 docs, 9 test and helper).
- F2 spec completeness = 1: files, functions, names and G/W/T are named; readings R1-R5 await an optional Architect confirmation, and R1 meets CAP-007's final H1 form at rebase.
- F3 risk surface = 2. Tags: security (NFR-14: never follow or open outside the book, forged entry paths, FIFO no hang); test integrity (open and git recorders; CAP-007 tests byte-unchanged); concurrency (no lock, transient findings); config (loadConfig for every command); public interface (a new command and a CommandSpec field).
- F4 novelty = 1. Precedents: input-file.ts (O_NONBLOCK plus fstat, errno text), paths.ts diskFault (lstat), git.ts (runner), ledger.ts makeEntry (canonical hash), config.ts. New mix: the raw-name lstat walk, the streaming hash, chain verification, the HEAD prefix. No new dependency.
- F5 test burden = 2: core and CLI layers, real git repositories with a failing hook, FIFOs, sockets, mode-000, non-UTF-8 names, two recorders and a new snapshot helper.
- F6 blast radius = 2: the book read and the scan are a shared contract (CAP-009, CAP-015, CAP-010, CAP-062 and the version readers); loadConfig serves every book command; CommandSpec and the code registry.
- Sum 10 gives senior (rule 6); rule 7 agrees. Junior is excluded.

## Dropped (nobody asked)
- step 2a and the writer's own lstat or O_NOFOLLOW (CAP-009; CAP-007 Security follow-up 1);
- moving readLedger (CAP-009);
- writing install.json (CAP-041);
- a findings cap, `data.errors_total`, macOS normalisation;
- a doctor `--fix` or any write;
- the Desk Lead kit line (BA/PM places it; CAP-034, the M0 role files, is the likely carrier; UNKNOWN - verify);
- a second book-file opener, or any reader of state.yaml or versions (CAP-015).

## Floor (never cut)
- Every book read uses lstat on each component plus O_RDONLY|O_NONBLOCK|O_NOFOLLOW and fstat; untracked entries are never opened; no link is followed; no FIFO blocks.
- A forged or install-listed path that fails spellingFault is never opened.
- doctor takes no lock and writes nothing (full snapshot, `.git` included, equal after every run); git calls only rev-parse, cat-file without textconv or filters, and ls-tree.
- `file` is a data slot; messages and hints are fixed text; no git output is echoed.
- Every finding is listed (NFR-04, no cap); two runs are byte-identical (NFR-01).
- CAP-007 tests stay byte-unchanged; no test is skipped or loosened beyond the named platform skips.
- The ADR-0002 src/core rules hold (no process.env, no clock, no node:util); no new dependency.
- No raw invisible character and no typed backslash-u in src, test or docs: code points via String.fromCodePoint, byte names via Buffer.from([0x66, 0xfe]).

## Parallel safety and order
- CAP-007 first (T1 may run before). Then CAP-008. Then CAP-015 (after its cut, reusing read.ts) and CAP-009 (needs CAP-008 and CAP-012). CAP-010 follows CAP-015.
- Shared hunks: codes.ts and docs/commands.md Codes rows with CAP-007, CAP-012, CAP-015 and CAP-010 (adjacent-line merges; the second lander rebases and reruns the full gate); config.ts with CAP-007 H2 (T5 keeps H2's text and tests); CommandSpec with CAP-012 (it adds approval handling in the gate; one optional field each).
- ACTIONS: (a) Orchestrator: queue the Architect for R1 (one ADR-0026 line) and R2 (ADR-0005 install.json fields), low, non-blocking; (b) Security/NFR at the CAP-007 R1 re-check: doctor intentionally uses the existence form of the book check; (c) Tech Lead at the CAP-015 re-plan: T1 comes from CAP-008.

Scan: grep -P for the hidden-character class over the edited ticket gave 0 lines. Board not edited; no commit.
