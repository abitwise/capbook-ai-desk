---
id: 20261129T191842Z-tech-lead-decision-df5818f9
kind: decision
by: tech-lead
at: 2026-11-29T19:18:42.115Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-070
  - CAP-010
  - CAP-063
  - CAP-073
  - CAP-064
  - CAP-067
  - CAP-072
  - CAP-012
  - CAP-015
  - CAP-066
  - CAP-009
  - ADR-0001
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0012
  - ADR-0020
  - ADR-0026
  - NFR-01
  - NFR-04
  - NFR-14
  - NFR-15
  - 20261129T111336Z-tech-lead-decision-a57b64bb
  - 20261129T120538Z-tech-lead-decision-9fc78faf
  - 20261129T142535Z-tech-lead-decision-75bf01e0
  - memory-bank/plans/tickets/CAP-008.md
supersedes: 20261129T000235Z-tech-lead-decision-6bcd448b
seal: sha256:6faf11e5082b5ddf871aaad2bace5d14cedbf319f7e4e8c16e2bf66aea8e11e5
---

Tech Lead plan refresh, CAP-008 `doctor` (Workflow 04 step 2), subtask cap-008-tl10, 2026-11-29. This note REPLACES plan gf-tl6 (note 20261129T000235Z-tech-lead-decision-6bcd448b) and its amendments cap-008-tl7 (20261129T111336Z-tech-lead-decision-a57b64bb), cap-008-tl8 (20261129T120538Z-tech-lead-decision-9fc78faf) and cap-008-tl9 (20261129T142535Z-tech-lead-decision-75bf01e0). It stands alone: the engineer reads this note only. Where an older note differs, this note wins. It is a re-plan of the same ticket at the same level, not an escalation, and it carries no `Move:` line.

Result: dispatchable now, NO split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2). Mapping rule 6 (8-12) gives senior; rule 7 (F3 = 2) agrees. 8 tasks, 24 files (20 new or edited outside test/ plus 4 declared edits to existing test files).

Start: pull now. CAP-007, CAP-066, CAP-015 and CAP-070 are all on local main a5ee32c (batch 7, push pending). Branch `grugops/ticket-to-pr-CAP-008` from local main a5ee32c, or from its successor if main moves before the pull. The PR opens after a rebase on whatever main holds then (see H for CAP-010).

## What changed against tl6 to tl9 (read against main a5ee32c)
1. read.ts is CAP-015's and CAP-067's, with a positional bound: `readBookFile(root, rel, maxBytes = VERSION_FILE_MAX_BYTES)`, plus `readListedFile`. The tl8 `opts: {limit, io}` shape is withdrawn. Every call passes the bound positionally, as versions.ts does.
2. No `io` seam on read.ts and no `seams` argument on doctor. The recorders and stubs use `vi.mock("node:fs")` and `vi.mock("node:child_process")`, the precedent in config-race.test.ts, cap067-qe.test.ts and cap067-version-cap.test.ts. This keeps every read.ts signature unchanged. gitRead keeps no `run` parameter either.
3. DirEntry and listDir are NOT widened (tl7 said `raw` and `utf8` join DirEntry). test/core/book/read.test.ts asserts listDir entries with `toEqual({name, kind})`, so extra keys would fail it. walkBook gets its own entry type instead.
4. loadConfig still moves onto readBookFile (see B1). It costs 3 more CAP-070 test edits than criterion 30 declares. ACTION BA/PM below.
5. Criterion 30 is in T5: `unreadable` with errno `ENXIO` or `EOPNOTSUPP` from the config read gives `the config file is not a regular file`. The mapping lives in config.ts, not in readPath, because test/core/book/cap067-version-cap-qe.test.ts:453-466 pins `the stored version cannot be read (ENXIO)`.
6. gf-arch37: doctor treats a ledger line or an install.json value holding a key or string that is not well-formed as not an entry (T2, T6).
7. The approval key (R5): CAP-012 shipped no reader schema, so chain.ts checks the shape itself with `APPROVAL_ITEM_KINDS` from approval.ts.
8. The ledger read passes `Number.MAX_SAFE_INTEGER`: ADR-0004 gf-arch32 says "The ledger keeps none [no bound]", and readBookFile has no unbounded form.
9. The CAP-007 test command is local to test/cli/book.test.ts, not exported. test/helpers/doctor.ts writes through `applyChanges` (src/core/book/writer.ts). The tl9 UNKNOWN is closed: the writer has no size check (checkChanges at a5ee32c), and `.capdesk/install.json` is not in paths.ts RESERVED, so a 65537-byte install.json goes through the write path and is ledgered.
10. Declared edits to existing tests: 4 files (list in C). Was "codes.test.ts only".

Sources read: CAP-008.md (criteria 1-30, Dependencies through gf-plan39); the four plan notes above and the Orchestrator acceptances in cap-008; ADR-0004 gf-arch24 items 2, 3, 6, 7 with the gf-arch29, gf-arch32 and gf-arch35 lines; ADR-0001 YAML strings (gf-arch37) and YAML aliases (gf-arch42, gf-arch43) rows; ADR-0006 gf-arch41/42 headers; ADR-0007 line 141; ADR-0012 "Checking it"; gf-arch37 and gf-arch43 notes; CAP-070 Security note 6a8f404e (QE gap 1, R-066-2 residual); CAP-064 caller-watch rows (gf-plan46); CAP-010 ticket plan section; CAP-073 ticket. Code at local main a5ee32c with `git show main:` and `git grep main`: src/core/book/{read,config,ledger,writer,approval,versions,git,open,paths}.ts, src/core/codes.ts, src/cli/{commands,main}.ts, docs/commands.md, eslint.config.js, test/core/book/{config-race,config-race-qe,read,cap067-version-cap,cap067-version-cap-qe,config-bounds-qe}.test.ts, test/cli/{book,stderr-lines}.test.ts, test/core/codes.test.ts, test/helpers/*.ts. Branches: CAP-010 (a5ee32c, 0 commits), CAP-063 (bb0d9cc).

## A. Facts on main a5ee32c that the tasks rely on
- loadConfig (config.ts:159) does its own `lstatSync(<root>/.capdesk/config.yaml)` and then CAP-070's open (O_RDONLY|O_NONBLOCK|O_NOFOLLOW, fstat, bounded read). It rethrows every open errno other than ELOOP and ENOENT, and every fstat or read error. One lstat on the full path resolves a symlinked `.capdesk`.
- readBookFile: `locate` lists each component (readdir) and lstats it, then `readPath` opens without following, fstats, reads at most maxBytes + 1, and returns fixed reasons. ENOENT gives missing, ELOOP gives not-regular, and anything else gives unreadable with an ASCII errno. Errors from fstat and read are caught too.
- A component that is not a real directory gives `missing`, so a config under a symlinked `.capdesk` reads as missing.
- paths.ts does not export `spellingFault` or `SCRATCH_DIR`. open.ts has only notABook.
- CommandSpec has no `diagnoses` field. bookGate (main.ts) runs notABook, PROFILE_DENIED, then loadConfig for a read. DEFAULT_COMMANDS = [initCommand].
- codes.ts holds 49 codes. FILE_MODIFIED and FILE_MISSING are registered (CAP-015). codes.test.ts asserts `toHaveLength(49)` and the union of its lists.
- parseLedger checks every key and string with `isWellFormed()` in a JSON.parse reviver (CAP-072). writeChangeSet reads its own line back before writing it, so the core never writes a line that check refuses.

## B. Rulings on the watch items
B1. Is the loadConfig move still needed? YES. CAP-070's open sits in both places, but loadConfig is not on the book read:
- criterion 14 (a symlinked `.capdesk` gives CONFIG_INVALID): the single lstat follows the parent link, and the open's O_NOFOLLOW covers only the last component, so today the config would load and the finding would be missing;
- criterion 26 ("doctor reads the config through the book read") and criterion 30's Given ("loadConfig reading through readBookFile");
- the R-066-2 residual (Security 6a8f404e: "must open config.yaml with lstat on each component when it moves the read onto readBookFile");
- doctor must never throw on config (ADR-0020 rule 1), and loadConfig rethrows EACCES and EIO;
- it leaves one book-file opener.
Cost: readPath turns every open, fstat and read error into a result, so loadConfig can no longer rethrow. Four CAP-070 tests pin the rethrow. Criterion 30 declares 1 of them and says "no other CAP-070 test changes". The other 3 are listed in C. Under R3 they expect CONFIG_INVALID `the config file cannot be read (EIO)` (file, no field or line), with the same open and close counts. Precedent for the message: versions.ts `the heads file cannot be read (<errno>)`. The thrown error carried the absolute path in its message, so this also contains it (gf-sec1 section 6).
The other route, keeping loadConfig's own open and adding a per-component pre-check, was rejected: it fails criterion 30's Given, keeps two openers, and doctor would still throw on an unreadable config.
B2. readListedFile and the CAP-064 caller-watch rows (gf-plan46), run on main a5ee32c:
- `git grep -n "readListedFile(" main -- src`: 2 hits (read.ts:161 definition, versions.ts:241). CAP-008 adds no caller. hashBookFile and walkBook go through `locate` or a full listing, never through readListedFile. So the R-067-3 row does not fire.
- `git grep -n "appendEntry(" main -- src`: 2 hits (ledger.ts:152, writer.ts:260). doctor writes nothing, so it adds no caller.
- trigger (a) grep (`applyChanges|applyChangesOrUnchanged|storeScopedVersion|writeChangeSet|readLedger|appendEntry|takeLock`, excluding writer/ledger/lock.ts): 4 known hits (init.ts:176, init.ts:189, store.ts:45, store.ts:52). doctor calls none of them. test/helpers/doctor.ts calls applyChanges from test code only, which is not a match.
- Security re-runs all three greps at review. The expected counts are unchanged.
B3. Writer round-trip (CAP-072): chain rule b uses the same well-formedness test as parseLedger: every key, and every string value, through a reviver. So every line the writer writes passes doctor's rule b, and a hand-made lone-surrogate line fails at that line. chain.ts tests that check BEFORE canonicalJson or sha256 runs, because model/hash sha256 throws on a lone surrogate. Every throw inside a line check is caught as that line's failure. checkChain never throws.
B4. Approval in onLockedBook (CAP-012): doctor never calls the writer, so the group 4 check does not reach it. Two touch points:
- R5 (chain rule b, `approval` in ADR-0012's shape). There is no reader schema on main. chain.ts checks the shape buildApproval returns: keys exactly `instruction`, `items`, `mode`; `instruction` a string; `items` an array of exactly `{id, kind}`, with `kind` in `APPROVAL_ITEM_KINDS` (imported from approval.ts) and `id` a string, sorted by kind then id with byCodeUnit; `mode` equal to `"chat"`. Rule c (canonical bytes) covers key order.
- doctor is not gated, so `capdesk doctor --approval x` gives APPROVAL_NOT_APPLICABLE in step 1 (existing CLI code). One CLI case pins it.
B5. gf-arch24 list rules (item 6), as built:
- order is GIT_FAILED, then CHAIN_BROKEN, then the config findings in the config check's order, then by `file` and then `code` with byCodeUnit, ties on raw bytes;
- no cap and no `data.errors_total`. The config group is at most 200 plus the count problem (gf-arch32), and doctor adds and removes none;
- install.json is bounded at 65536 bytes, which caps its INSTALL_DRIFT count (gf-arch35);
- four FILE_UNTRACKED hint classes (gf-arch29); `file` is a data slot; `warnings[]` is empty.
B6. R-066-2 residual (per-component lstat): closed in this ticket for every read doctor and loadConfig make. The config, the ledger, install.json and every hash go through `locate` (readdir plus lstat per component), and the walk never descends a symlink. What is left is the ancestor swap after the lstat, the accepted NFR-14 residual (ADR-0004 gf-arch24 item 2). Tested by criterion 14 (doctor) and a config-read.test.ts case (loadConfig under a symlinked `.capdesk` gives `the config file is missing`, and no outside key reaches any text).
B7. gf-arch37 (surrogates in JSON book files):
- ledger: a line holding a key or string that is not well-formed is CHAIN_BROKEN at that line (rule b);
- install.json: parse with the same reviver; any such key or string makes the list misshapen, which gives exactly 1 INSTALL_DRIFT naming `.capdesk/install.json`, and no listed path is read (ADR-0005 gf-arch26 handling);
- `.capdesk/lock` is never read by doctor, so it is out of scope here.
B8. NFR-15: not triggered. doctor parses no stored version. It hashes ledgered files by streaming and parses only config.yaml (at most 65536 bytes), install.json (at most 65536 bytes) and the ledger. Peak memory is roughly the ledger size plus HEAD's ledger blob (at most 64 MiB, cat-file maxBuffer). There is no NFR-15 measurement here. Security rates the unbounded ledger read (J7).
B9. gf-arch42 P2 (aliases refused in every book YAML file; owner-approved, built by its own ticket):
- doctor's only YAML parse is config.yaml through parseBook, inside loadConfig or readConfig. When P2 lands, an aliased config gives `CONFIG_INVALID` with `file` and `line` as a config finding, with no CAP-008 code change;
- install.json and the ledger are JSON, so P2 does not affect them;
- no CAP-008 test uses an alias, so either merge order stays green;
- state.yaml, instruments.yaml and versions are hashed, never parsed, by doctor.
B10. CAP-063 and CAP-073 lint (semantic, no shared file):
- CAP-063 bans the `crypto` global in src/core. Hash with `createHash` from node:crypto, as read.ts does;
- CAP-073's allow-list leaves `Buffer`, `TextEncoder`, `TextDecoder` and `process` as the only host globals in src/core. chain.ts, scan.ts and doctor.ts use no other host global (no console, timers, URL or structuredClone), and no `NodeJS.*` or `BufferEncoding` type reference.

## C. Scope: every file (24)
src (11):
1. src/core/book/read.ts (edit, T1);
2. src/core/book/chain.ts (new, T2);
3. src/core/book/scan.ts (new, T3);
4. src/core/book/git.ts (edit, T4);
5. src/core/book/config.ts (edit, T5);
6. src/core/book/doctor.ts (new, T6);
7. src/core/book/paths.ts (edit, T2: `export` on spellingFault and SCRATCH_DIR, nothing else);
8. src/core/book/open.ts (edit, T7);
9. src/cli/commands.ts (edit, T7);
10. src/cli/main.ts (edit, T7);
11. src/core/codes.ts (edit, T8).
docs (1): 12. docs/commands.md (T8).
New tests and helper (8):
13. test/core/book/read-walk.test.ts;
14. test/core/book/chain.test.ts;
15. test/core/book/scan.test.ts;
16. test/core/book/git-read.test.ts;
17. test/core/book/config-read.test.ts;
18. test/cli/doctor.test.ts;
19. test/cli/doctor-seam.test.ts;
20. test/helpers/doctor.ts.
DECLARED edits to existing tests (4 files, exactly these assertions; every other existing test stays byte-unchanged):
21. test/core/codes.test.ts: a `CAP008` list of the 5 codes, the first test's title and `toHaveLength(49)` raised by 5, and CAP008 added to the union. Extension only otherwise.
22. test/cli/book.test.ts line 151-155 ("registers init as mutating ..."): the DEFAULT_COMMANDS assertion gains `["doctor", true, false]` in registry order. The opensBook loop at line 162 then covers doctor unedited, because NOT_A_BOOK names the dir.
23. test/core/book/config-race-qe.test.ts:
   - line 223 (the socket test, criterion 30): expects REFUSED, still `h.fds.size` 0 and `h.bytesRead` 0;
   - line 249 ("closes it when fstat throws, and rethrows"): expects CONFIG_INVALID `the config file cannot be read (EIO)`, still opens 1 and closes 1;
   - line 257 ("closes it when the read throws, and rethrows"): the same.
   The two titles drop "and rethrows that error".
24. test/core/book/config-race.test.ts line 176 ("any other open error is rethrown"): expects CONFIG_INVALID `the config file cannot be read (EIO)`, with the title changed to match.
Items 23 (lines 249 and 257) and 24 are beyond criterion 30's declared change. See ACTION BA/PM.
No package.json, tsconfig, eslint or vitest config change. No new dependency. Callers: loadConfig keeps its signature (bookGate main.ts:186, onLockedBook writer.ts:300, unchanged). readBookFile, listDir and readListedFile keep their signatures and behaviour. No exported signature changes.

## D. Dev tasks (order: T1, T2, T4, T5 in parallel; then T3, T6, T7, T8)
T1. src/core/book/read.ts (edit): add the walk and the streamed hash. Existing exports, types and behaviour do not change.
- Extract the open plus fstat part of readPath into one private opener (same calls, same order, same reason mapping). readPath and hashBookFile use it. cap067 and read tests stay green unedited.
- `hashBookFile(root, rel)`: locate, as readBookFile does. Then open with the opener and stream 64 KiB chunks into createHash, with no bound, never holding the file. Returns `{ok: true, sha256: "sha256:<hex>"}` or `{ok: false, reason: "missing"|"not-regular"|"unreadable", errno?}`. An open errno `ENXIO` or `EOPNOTSUPP` gives `not-regular` (ADR-0004 item 2: a swapped entry is not regular). readBookFile keeps today's mapping (the CAP-067 test pins it).
- `walkBook(root, {skip, listOnly})` returns a sorted `WalkEntry[]`, where `WalkEntry = {path: string, raw: Buffer, utf8: boolean, kind: EntryKind, errno?: string}`:
  - depth-first from the root, reading directories with Buffer paths and `{encoding: "buffer"}` readdir, and lstat per entry;
  - `path` is the WHATWG decode with U+FFFD; `utf8` is the result of a fatal decode;
  - descends only real directories;
  - `skip` (exact book-relative paths: the root `.git` and SCRATCH_DIR) is neither yielded nor descended;
  - `listOnly` (`[LOCK_FILE]`) is yielded with its lstat kind and never descended, opened or readlinked;
  - a `.git` entry in any letter case below the root, or `.GIT` at the root (R4), is yielded and not descended;
  - an unlistable directory is yielded with `errno`, and an lstat failure drops the entry;
  - nothing throws out of walkBook.
- Each fs call sits inside a try. Errno text is ASCII-checked as `errnoOf` does. No path or err.message goes into any result.
- G/W/T (test/core/book/read-walk.test.ts, hand-made temp dirs; a `vi.mock("node:fs")` recorder for opens, readdirs and bytes read):
  - Given a regular file of 0 bytes, 3 bytes and 1 MiB, when hashBookFile runs, then it equals model/hash sha256 of the same bytes, and the recorder shows reads in chunks of at most 65536 bytes.
  - Given a final symlink (to a regular file, and dangling), a FIFO, a socket, and a stubbed lstat saying character device, when hashBookFile runs, then each gives not-regular and the recorder shows no open for the symlink, FIFO or device.
  - Given a file below a symlinked directory, below a regular file, or under a letter-case variant name, then each gives missing.
  - Given a mode-000 file, then unreadable with errno EACCES (skipped as root).
  - Given an open stubbed to throw ENXIO, then hashBookFile gives not-regular, while readBookFile on the same path still gives unreadable ENXIO.
  - Given an io error from lstat, readdir, open, fstat or read whose message holds `a` + LF + `capdesk: OK: forged` with code EACCES, then hashBookFile and walkBook return results and do not throw, and JSON.stringify of each result holds no `forged`. A code of `"E" + LF + "X"` gives errno UNKNOWN.
  - Given `.capdesk/lock` as a directory holding `x`, a symlink to an outside file, a FIFO, a dangling symlink and a regular file, when walkBook runs with listOnly [LOCK_FILE], then each is yielded once with kind dir, symlink, other, symlink and file. Nothing below the directory lock is yielded, and the recorder shows no readdir or open of the lock or its target.
  - Given `.capdesk/scratch/f`, `sub/.git/x`, `sub/.GIT/x` and a symlinked directory holding a file, then nothing under scratch is yielded, `sub/.git` and `sub/.GIT` are yielded and not descended, and the link is yielded as symlink and not descended.
  - Given (Linux only) root files named by the bytes 66 FE and 66 FF, built with `Buffer.from([0x66, 0xfe])`, then both are yielded with `utf8: false` and `path` equal to `f` + U+FFFD (built with String.fromCodePoint), the 66 FE one first.
  - Given a mode-000 directory (skipped as root), then it is yielded with errno EACCES and its contents are not.
  - read.test.ts, read-bounds.test.ts and the cap067 tests pass unedited.

T2. src/core/book/chain.ts (new), plus src/core/book/paths.ts (`export` on spellingFault and SCRATCH_DIR only). Rules a to f (ADR-0004 gf-arch24 item 3).
- `checkChain(bytes: Uint8Array, headBytes: Uint8Array | null)` returns `{ok: true, entries: LedgerEntry[]}` or `{ok: false, line: number}`, and never throws. `replay(entries)` returns `Map<path, {op, sha256}>`.
- Split at LF. A final segment without LF is a torn line, and 0 bytes fails at line 1. For each line in order, a failure at any step fails that line:
  1. fatal UTF-8 decode;
  2. JSON.parse with the well-formedness reviver (B3), checked before any canonicalJson or hash call;
  3. exact keys `at, command, files, hash, prev, profile, run, seq` plus optional `approval` (B4), and their types: `seq` a safe integer, `hash` and `prev` 64 lowercase hex, `run` a string or null, `at`, `command` and `profile` strings;
  4. `files` not empty, sorted by path with byCodeUnit, unique; each item exactly `{op, path, sha256}`, with write plus 64-hex or delete plus null;
  5. canonicalJson(entry) + LF equals the line bytes;
  6. seq equals the line number; prev equals the previous hash or GENESIS_PREV; hash equals bareSha256(canonicalJson(entry without hash));
  7. every path passes spellingFault (now exported) and isWellFormed().
- Rule f: when headBytes is not null, the first HEAD line (LF-terminated) that the disk lacks or holds differently is a failure at that line number (lines on disk plus 1 for a cut tail).
- The result is the smallest failing line.
- G/W/T (test/core/book/chain.test.ts; ledgers built with ledger.ts makeEntry and entryLine, and approval.ts buildApproval):
  - a good 3-line ledger is ok and replay gives the 3 paths; 0 bytes gives 1; line 1 with seq 2, or with another prev, gives 1;
  - one changed character in line k gives k for k = 1, 2, 3; a changed last hex digit of line 3's hash gives 3;
  - a torn line 3 gives 3; a blank line before line 2 gives 2; invalid UTF-8 in line 2 gives 2;
  - an added key, reordered keys, and an extra space after a colon, each with the link hash recomputed, give that line;
  - forged paths `../outside.txt`, an absolute path, `.GIT/config`, `a/./b.txt` and `.capdesk/lock.break`, each with the hash recomputed, give that line;
  - gf-arch37 cases, each line built from ASCII JSON text by hand with the hash computed over the ASCII canonical text and never through sha256 of a lone-surrogate string, each giving that line and no throw: a path holding the 6-character JSON escape of U+D800; `command` holding it; and a key holding it;
  - approval: an entry from buildApproval with an instruction holding an astral emoji (a well-formed pair, built with String.fromCodePoint) is ok. Each of these, with the hash recomputed, gives that line: `mode: "terminal"`; an item `kind: "other"`; items out of order; an extra approval key; an instruction holding the U+D800 escape;
  - files empty, unsorted, duplicated, or with an extra item key, gives that line;
  - rule f: HEAD 3 lines and disk 2 gives 3; HEAD 2 and disk 3 is ok; HEAD line 2 differing gives 2; headBytes null is ok.

T3. src/core/book/scan.ts (new): the scan shared with CAP-009 step 2a (ADR-0011 gf-arch24).
- `scanBook(root, {ledger: ReadBookFileResult, headBytes, installIgnored})` returns `{findings: Finding[], chain: {entries} | null}`. Finding = Problem plus `blocking: boolean`.
- Core files first: the ledger read result. Missing, not-regular or unreadable (including `.capdesk` not a real directory) gives one CHAIN_BROKEN with no line. Otherwise checkChain. On a broken chain, return only CHAIN_BROKEN (no ledger-derived finding, the lock included).
- Otherwise replay, then walkBook(root, {skip: [".git", SCRATCH_DIR], listOnly: [LOCK_FILE]}), and compare per the item 2 table:
  - at a ledgered path: same hash gives none; other bytes give FILE_MODIFIED, or OWNER_EDIT for `strategy.md`; a symlink or other gives FILE_MODIFIED (strategy.md too), never opened; a directory gives FILE_MODIFIED, and its contents are untracked; a hash failure gives FILE_MODIFIED with `(<errno>)`, or the not-regular class for ENXIO/EOPNOTSUPP (from T1);
  - a ledgered path not present by exact names through real directories gives FILE_MISSING, and the entry in the way is reported at its own path;
  - `.capdesk/lock`: kind file gives none; any other kind gives FILE_UNTRACKED with the lock hint and blocking true;
  - every other non-directory entry that is not install-ignored gives FILE_UNTRACKED, with the non-UTF-8 message class when utf8 is false and the unlistable-directory class with errno. `.git` below the root gives one FILE_UNTRACKED.
- blocking per ADR-0011: true under a core-managed location, false at exactly `.capdesk/lock.break`.
- `orderFindings(list)` follows B5.
- G/W/T (test/core/book/scan.test.ts, makeBook plus the T8 helper; open and readdir recorder by `vi.mock("node:fs")`):
  - criterion 15, device: stubbed lstat says character device at `instruments.yaml`, which gives exactly FILE_MODIFIED and an empty open recorder;
  - the recorder over the criteria 13, 15, 18, 26, 28 and 29 fixtures: no forged path, link target, FIFO, `../outside.txt`, lock, guard or unlisted AGENTS.md is opened;
  - blocking: untracked `prices/x.yaml` true; root `x.txt` false; `.capdesk/lock.break` false; `.capdesk/lock.break/x` true; a symlinked `.capdesk/lock` true;
  - lock (criterion 28): a symlink, FIFO, dangling symlink or stubbed device at `.capdesk/lock` gives exactly 1 FILE_UNTRACKED with the lock hint. A directory lock holding `x` gives 1 finding at `.capdesk/lock`, none below it, and no readdir of it. A regular lock gives 0. A FIFO lock plus a torn line 3 on book A gives exactly CHAIN_BROKEN line 3. A symlinked `.capdesk/lock.break` gives FILE_UNTRACKED with the guard hint, blocking false;
  - an open stubbed ENXIO at a ledgered path gives FILE_MODIFIED in the not-regular class, with no errno;
  - ordering: two names decoding to the same text order by raw bytes (Linux only).

T4. src/core/book/git.ts (edit, new exports only; git(), commitBook, gitInit and hasHistory unchanged). Security gf-sec1 section 4 in full.
- `gitRead(root, args)` runs execFileSync through the same flags as `git()` (--literal-pathspecs, explicit --git-dir and --work-tree), with Buffer output and maxBuffer 67108864. It returns `{ok: true, bytes} | {ok: false}`, catches EVERY throw (an Error, a string, a throwing `message` or `stack` getter, ENOBUFS, a signal, a non-zero exit), and keeps nothing from it.
- It throws `TypeError("gitRead: git subcommand not allowed")` before running anything when the subcommand is not `rev-parse`, `cat-file` (with `--textconv` or `--filters` refused) or `ls-tree`.
- `headState(root)` returns `{state: "failed"|"unborn"|"commit"}` and never throws.
- `headBlob(root, path)` returns `{state: "blob", bytes} | {state: "absent"} | {state: "other"} | {state: "failed"}` and never throws:
  - it runs `ls-tree -z --full-tree HEAD -- <path>` and keeps the record only when its path bytes equal `Buffer.from(path)`; otherwise `absent`;
  - a type other than blob gives `other`;
  - the blob id must match `/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/` before `cat-file blob <id>` runs; otherwise `failed`.
- G/W/T (test/core/book/git-read.test.ts; real git, plus `vi.mock("node:child_process")` stubs that pass every other call through):
  - criterion 25 bullet 3: a recorder over full doctor runs on book A, book B and an unborn repository shows only rev-parse, cat-file without --textconv or --filters, and ls-tree;
  - `gitRead(root, ["status", "a" + LF + "capdesk: OK: forged"])` throws exactly the fixed TypeError, its message holds no `forged`, and the stub was not called; `cat-file --textconv` is refused the same way;
  - stubs throwing `"Command failed: git ... -- a" + LF + "capdesk: OK: forged" + LF + "fatal: x"` at ls-tree, at cat-file and at rev-parse each give `failed`, and JSON.stringify of the result holds neither `forged` nor `fatal`; the same for a thrown string, a throwing `message` getter and ENOBUFS;
  - an ls-tree record with id `../x` or holding LF gives failed with no cat-file call; type tree gives other with no cat-file; a record for another path gives absent;
  - headState: book A gives commit; a fresh `git init` gives unborn; `.git` removed gives failed; git absent from PATH gives failed;
  - a committed ledgered file of 2 MiB gives no UNCOMMITTED and no GIT_FAILED;
  - core.fsmonitor in `.git/config` set to a marker-writing script leaves no marker after a doctor run.

T5. src/core/book/config.ts (edit): the config on the book read. Criterion 30, R3, R-066-2.
- `readConfig(root): {result: ConfigResult; autocommit: boolean}` reads with `readBookFile(root, CONFIG_FILE, BOOK_FILE_MAX_BYTES)` and maps the reasons:
  - missing gives `the config file is missing`;
  - not-regular gives `the config file is not a regular file`;
  - unreadable with errno ENXIO or EOPNOTSUPP gives `the config file is not a regular file` (criterion 30);
  - any other unreadable gives `the config file cannot be read (<ERRNO>)` (R3);
  - too-large gives `the config file is larger than ${BOOK_FILE_MAX_BYTES} bytes`;
  - then today's decode, parseBook and checkConfig, unchanged.
  All are CONFIG_INVALID with `file` and no `field` or `line`, except parse errors, which keep their `line`. `autocommit` is the parsed `git.autocommit` when parseBook succeeds and the value is a boolean; otherwise true (item 4).
- `loadConfig(root)` = `readConfig(root).result`. Its signature is unchanged. config.ts then imports no node:fs.
- G/W/T (test/core/book/config-read.test.ts; `vi.mock("node:fs")` as config-race.test.ts does):
  - criterion 30: the open stubbed to throw EOPNOTSUPP for the config path gives exactly 1 error, CONFIG_INVALID, file `.capdesk/config.yaml`, `the config file is not a regular file`, no field or line, 0 descriptors open, 0 bytes read; the same with ENXIO; ELOOP still gives not regular and ENOENT still gives missing (the Linux socket rename is the declared edit at config-race-qe.test.ts:223);
  - EIO from open, fstat or read gives `the config file cannot be read (EIO)`, and the descriptor is closed; a mode-000 config gives `(EACCES)` (skipped as root); an errno `"E" + LF + "X"` gives `(UNKNOWN)`;
  - a symlinked `.capdesk` (to a copy holding a config with an outside key) gives `the config file is missing`, and no outside key is in JSON.stringify of the result (R-066-2);
  - readConfig autocommit: `true` gives true, `false` gives false, `"no"` gives true with the field finding, too-large or unparseable gives true;
  - every existing config*.test.ts case passes, except the 3 declared edits (C items 23 and 24).

T6. src/core/book/doctor.ts (new): `doctor(root)` returns the CliResult parts, takes no lock and writes nothing.
1. headState. On failed: one GIT_FAILED (message `git could not read the book's repository`, the fixed hint), headBytes null, no UNCOMMITTED. Otherwise headBytes = headBlob(LEDGER_FILE) bytes, null for absent or unborn, or GIT_FAILED for failed.
2. readConfig: the config findings and autocommit.
3. Install: `readBookFile(root, ".capdesk/install.json", BOOK_FILE_MAX_BYTES)`:
   - missing gives no check;
   - not-regular or unreadable gives INSTALL_DRIFT naming install.json;
   - too-large gives exactly 1 INSTALL_DRIFT, message `the install file is larger than ${BOOK_FILE_MAX_BYTES} bytes`, no field, and is treated as misshapen (nothing decoded or parsed, installIgnored empty);
   - otherwise fatal decode, then JSON.parse with the well-formedness reviver (B7), then the R2 shape: `files` an array of exactly `{path, sha256}`, 64 bare hex, sorted by path with byCodeUnit, no duplicate;
   - a bad decode, parse, reviver or shape result gives one INSTALL_DRIFT naming install.json and reads no listed path;
   - a listed path failing spellingFault (`.capdesk/lock` included) gives INSTALL_DRIFT naming install.json;
   - a listed path is hashed (hashBookFile) only when it passes spelling. Not-regular or other bytes give INSTALL_DRIFT naming that path. Unchanged paths join installIgnored.
4. Ledger: `readBookFile(root, LEDGER_FILE, Number.MAX_SAFE_INTEGER)` (ADR-0004 gf-arch32: the ledger keeps no bound; a comment cites it), then scanBook.
5. UNCOMMITTED: only when the chain is intact, autocommit is true and head is not failed. For each ledgered path in the replay whose state differs from HEAD (headBlob `blob` with other bytes, `absent`, `other`, or unborn), give UNCOMMITTED, never for the ledger file. The first `failed` gives one GIT_FAILED, ends the pass, and drops that pass's UNCOMMITTED findings.
6. orderFindings. `ok` is false on any finding. Drop `blocking`. `warnings: []`. `data: {entries, paths}`, both null on CHAIN_BROKEN. No cap. Exactly one GIT_FAILED at most. No literal 65536 in doctor.ts.
- G/W/T: at the CLI layer (T7 and doctor-seam). No unit file of its own.

T7. src/core/book/open.ts, src/cli/commands.ts, src/cli/main.ts.
- open.ts: `notABookEntry(dir)` gives NOT_A_BOOK (same message and hint as notABook) unless lstat of `<dir>/.capdesk/ledger.jsonl` succeeds, of any type. notABook is untouched.
- commands.ts:
  - CommandSpec gains `diagnoses?: boolean`, placed after `requiredFlags?` and away from the `mutates` line (H, CAP-010);
  - `doctorCommand`: name `doctor`, `opensBook: true`, `mutates: false`, `diagnoses: true`, `takesAsOf: false`, no options, positionals 0..0, no `gated`, no refusalText;
  - its text prints `no findings (<entries> ledger entries, <paths> ledgered paths)` on a clean run; findings go through the existing problem lines;
  - it is appended to DEFAULT_COMMANDS.
- main.ts bookGate: the first statement is `if (spec.diagnoses) return notABookEntry(book);`, so there is no profile check, no scan slot and no config check. exitCodeFor is unchanged (GIT_FAILED exit 1 wins).
- G/W/T (test/cli/doctor.test.ts, every run through the T8 helper: dist bin, 10 s timeout, the full snapshot before and after):
  - criteria 1 to 29 at the CLI, as listed in the criterion map (E);
  - a fresh book whose ledger is a FIFO gives exit 2, exactly CHAIN_BROKEN with no line, within the timeout, and the FIFO is still present;
  - `--book` at a directory without `.capdesk/ledger.jsonl` gives NOT_A_BOOK; `--profile readonly doctor` runs; `doctor --approval x` gives APPROVAL_NOT_APPLICABLE with the book unchanged (B4);
  - S1 trigger 4 (tl8 d): a forged ledger entry `a` + LF + `capdesk: OK: forged` with real git: every finding naming it prints the ADR-0007 escape, there is one `capdesk:` line per `--json` error, and no line starts with `capdesk: OK: forged`. The mode-000 LF-named directory case (Linux, skipped as root) behaves the same;
  - criterion 29: `padInstall(65537)` gives exactly 1 INSTALL_DRIFT naming install.json with the bound message, 0 naming AGENTS.md, and 1 FILE_UNTRACKED for AGENTS.md. `padInstall(65536)` gives no bound message, and AGENTS.md is ignored;
  - gf-arch37: an install.json whose `files[0].path` holds the U+D800 JSON escape gives exactly 1 INSTALL_DRIFT naming install.json, and AGENTS.md is not opened (recorder half in doctor-seam);
  - R2: `b.txt` listed before `a.txt`, AGENTS.md listed twice, and `.capdesk/lock` listed each give INSTALL_DRIFT naming install.json and none naming a listed path.
- G/W/T (test/cli/doctor-seam.test.ts, NEW; in-process `run(argv, io)` on DEFAULT_COMMANDS, with `vi.mock("node:fs")` and `vi.mock("node:child_process")` passing through except at the injected point):
  - a forged last entry (path `a` + LF + `capdesk: OK: forged`, file absent, not committed) plus a child_process stub throwing Security's message at the ls-tree holding that path:
    - text mode: exit 1, exactly one line starting `capdesk: GIT_FAILED:`, none starting `capdesk: OK: forged` or `fatal:`, and the number of `capdesk:` lines equals the `--json` errors.length;
    - `--json`: 0 `capdesk:` lines on stderr, exactly 1 GIT_FAILED with the fixed message, and no message, hint or data value holding `forged` or `fatal`;
  - the same, table-driven, at cat-file, at rev-parse and at headBlob(LEDGER_FILE);
  - an fs stub throwing `Object.assign(new Error("x" + LF + "capdesk: OK: forged"), {code: "EACCES"})` from lstat, readdir, open, fstat and read in turn gives exit 2, no GIT_FAILED, and the item 2 finding with `(EACCES)`;
  - criterion 29: at most 65537 bytes read from install.json and no open of AGENTS.md; at 65536 bytes, AGENTS.md is opened once;
  - criteria 13, 15, 18, 26 and 28: the open recorder shows no open of a forged path, link target, FIFO, lock or guard.

T8. src/core/codes.ts, docs/commands.md, test/core/codes.test.ts, test/cli/book.test.ts, test/helpers/doctor.ts.
- codes.ts: a new block `// ADR-0004 gf-arch24 item 7, doctor (CAP-008).` with CHAIN_BROKEN, FILE_UNTRACKED, INSTALL_DRIFT, OWNER_EDIT, UNCOMMITTED, each `usage` (error, exit 2), after the APPROVAL block. FILE_MODIFIED and FILE_MISSING are reused.
- docs/commands.md:
  - a `### doctor` section placed between `### --help` and `### init` (H): exit 0/1/2, the `--json` shape, the order, no cap, `data`, the re-run advice (item 1), every message and hint class, the four FILE_UNTRACKED hints with the lock hint word for word, and the install bound message;
  - Book checks item 1 and item 3: one sentence each saying doctor checks only that `.capdesk/ledger.jsonl` exists (any type) and reports config faults as findings;
  - Codes rows for the 5 codes in code-unit order (CHAIN_BROKEN after BOOK_LOCKED, FILE_UNTRACKED after FILE_MODIFIED, INSTALL_DRIFT after INPUT_FILE_UNREADABLE, OWNER_EDIT after NO_CHANGE, UNCOMMITTED after SUPERSEDES_REQUIRED), each with Commands `doctor`; the GIT_FAILED row's Commands cell also names `doctor`. No column widens (rows are 271 characters at a5ee32c), so prettier keeps the table.
- codes.test.ts and book.test.ts: the declared edits (C items 21 and 22).
- test/helpers/doctor.ts:
  - `testWrite(root, files)` through applyChanges with a fixed WriteContext;
  - book A; book B (a pre-commit hook that exits 1 before entry 3);
  - the install fixture (install.json through testWrite, AGENTS.md by hand) and `padInstall(list, size)` (trailing ASCII spaces to the exact size);
  - mkfifo and socket helpers (node:net listen);
  - `fullSnapshot`: lstat-driven, `.git` included, type, mode, bytes of regular files only, readlink for links, no open of a FIFO or socket, an "unreadable" marker for mode 000, access times excluded. helpers/book.ts snapshot reads every file and would hang on a FIFO, so it is not used for doctor runs.

## E. Criterion to test
- 1, 2, 4-7, 14, 16, 20-23, 25 bullet 1, 26: doctor.test.ts.
- 3, 8-13: doctor.test.ts for the result; chain.test.ts for the rule edges.
- 13, 15, 18, 26, 28, 29 "not opened": the recorder in scan.test.ts and doctor-seam.test.ts. 15 device: the scan.test.ts stub.
- 17, 19, 24: doctor.test.ts. 25 bullet 2: every helper run. 25 bullet 3: git-read.test.ts.
- 27: codes.test.ts.
- 28: doctor.test.ts, scan.test.ts, read-walk.test.ts.
- 29: doctor.test.ts and doctor-seam.test.ts.
- 30: config-read.test.ts (EOPNOTSUPP, ENXIO stubs, ELOOP, ENOENT) and config-race-qe.test.ts:223 (the real socket, declared edit).
- S1 trigger 4 containment: git-read, doctor-seam, doctor (forged entry) and read-walk.

## F. Names and readings
- Names set here: CommandSpec `diagnoses?: boolean`; `notABookEntry`; `readConfig`; `hashBookFile`; `walkBook` and `WalkEntry`; `gitRead`, `headState`, `headBlob`; `checkChain` and `replay`; `scanBook` and `orderFindings`; `doctor`; `data: {entries, paths}`; the message and hint classes per code as gf-tl6 named them, plus `the config file cannot be read (<ERRNO>)`, with words pinned in docs/commands.md.
- Readings (low, non-blocking):
  - R3: an unreadable config gives CONFIG_INVALID with the errno for every command. It becomes criterion text if BA/PM takes the ACTION.
  - R4: a root `.GIT` is treated like `.git` below the root.
  - R1 and R2 are ruled (gf-arch26). R5 is settled by B4.

## G. Dropped and floor
Dropped (nobody asked, or another ticket's):
- step 2a and moving readLedger (CAP-009);
- writing install.json (CAP-041);
- a findings cap, `data.errors_total` and macOS normalisation;
- any doctor write or `--fix`;
- the Desk Lead kit line (CAP-034, UNKNOWN - verify);
- an `io` seam or `seams` argument (vi.mock instead);
- widening DirEntry or listDir;
- mapping ENXIO in readBookFile or readListedFile (a CAP-067 test pins today's text; pointer below);
- a new lock code, opening or readlink of the lock;
- bounding the ledger read or the streamed hashes;
- a separate install.json constant;
- the P2 alias refusal itself (its own ticket);
- the CAP-073 allow-list itself;
- the nlink > 1 refusal (Security: optional, not recommended).
Floor (never cut):
- every book read lists and lstats each component, then opens with O_RDONLY|O_NONBLOCK|O_NOFOLLOW and fstat;
- untracked entries, forged paths, bad install paths, `.capdesk/lock` and the guard are never opened, and the lock gets one lstat through the listing and nothing else;
- no FIFO blocks;
- doctor takes no lock and writes nothing: the full snapshot, `.git` included, is equal after every run;
- git runs only rev-parse, cat-file (no textconv or filters) and ls-tree, through gitRead, and every throw is contained. Git output reaches argv only after the hex pattern. Exactly one GIT_FAILED at most;
- no thrown value, err.message, child stdout or stderr, or argv text reaches a problem, `data` or a thrown value;
- `file` is a data slot and texts are fixed;
- no cap (NFR-04); byte-identical runs (NFR-01);
- install.json is never held beyond 65537 bytes;
- the ledger and install.json treat a string that is not well-formed as not an entry (gf-arch37);
- existing tests stay byte-unchanged except the 4 declared files, and nothing is skipped beyond the platform skips (as root for mode 000; non-UTF-8 names off Linux);
- the ADR-0002 src/core rules hold (no process.env, no clock, no node:util, createHash only from node:crypto), with no host global beyond Buffer, TextEncoder and TextDecoder in the new files;
- no new dependency;
- no code-point range table under src outside escape.ts;
- no raw invisible character and no typed backslash-u in src, test or docs: use String.fromCodePoint and Buffer.from([...]).

## H. Merge order and expected conflicts
Measured: `git merge-tree --write-tree --name-only main grugops/ticket-to-pr-CAP-063` is clean (tree 652ffd9). CAP-063 touches only eslint.config.js, test/build/src-layout*.test.ts and test/lint/core-globals*.test.ts, so it shares no file with this plan. CAP-010 sits at a5ee32c with 0 commits, so merge-tree has nothing to compare. Its conflicts below are predicted from its plan (CAP-010.md Tech Lead plan T5, T6 and the declared edits). CAP-073 (Backlog, cut) touches eslint.config.js, test/build and test/lint only.
Recommended order: CAP-063 (accepted; merge when its UAT slot comes), then CAP-010 (in development, ahead), then CAP-008, then CAP-009. CAP-073 any time after CAP-063. CAP-008 is the second lander against CAP-010 and resolves:
1. src/core/codes.ts: both append a block after APPROVAL_REQUIRED (same hunk). Keep both blocks, CAP-010's first.
2. test/core/codes.test.ts: both add a list after APPROVAL and edit the first test's title, `toHaveLength(49)` and the union. Keep both lists. The count is CAP-010's merged count + 5 (56 + 5 = 61 if CAP-010 registers VERSION_TOO_LARGE under P1-yes; 55 + 5 = 60 if another ticket registered it first). The title names both lists. Keep CAP-010's warnings-line edit as it is; CAP-008 adds no warning and no exit-1 code.
3. docs/commands.md Codes table: adjacent rows conflict at INSTALL_DRIFT/INSTRUMENT_UNKNOWN and UNCOMMITTED/VALUE_INVALID. Keep every row in code-unit order and run `npx prettier --check docs/commands.md`. Command sections: doctor goes between --help and init, and CAP-010's policy sections go after init, so there is no shared insertion point. Book checks: if CAP-010 edits item 2 (its mutates predicate), keep both sentences.
4. src/cli/commands.ts: DEFAULT_COMMANDS (both edit `[initCommand]`): take the union. CommandSpec: CAP-010 changes `mutates` (a flag predicate); `diagnoses?` sits after `requiredFlags?`, so no shared line; doctorCommand's `mutates: false` stays valid.
5. src/cli/main.ts bookGate: an adjacent hunk with CAP-010's `spec.mutates` edits. Keep CAP-008's `diagnoses` early return as the first statement, then CAP-010's body.
6. test/cli/book.test.ts line 151-155: both edit the registry assertion. Follow CAP-010's form for its predicate and add doctor's row.
After resolving, rerun the full gate (I). If CAP-008 lands first instead, CAP-010 resolves the same six hunks mirrored.
Semantic only: CAP-063's `crypto` ban and CAP-073's allow-list (B10). CAP-073's real-run case "passes on the tracked files" must stay green over CAP-008's files.

## I. Gate (Workflow 05; from the repo root, Node 26)
- `npm ci`; `npx eslint . --ignore-pattern '.claude/'` (or `npm run lint` without agent worktrees); `npm run typecheck`; `npm test` (0 failed, lines >= 80%); `npm run build`; `node scripts/check-licences.mjs`; `npx prettier --check <every changed file>`.
- Skip count: `npx vitest run --reporter=json --outputFile=<f>`, then N = numPendingTests + numTodoTests, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`. Register the platform skips; N is 0 on Linux CI as non-root.
- `git diff main --stat -- test/` shows only the 8 new files and the 4 declared files. `git diff main -- test/core/book/config-race*.test.ts` shows only the 4 declared tests.
- test/build/invisible-chars.test.ts and test/core/model/escape-source.test.ts pass (inside npm test).
- Review greps (results in the PR):
  - `git grep -nE "from \"node:(fs|child_process)\"" -- src`: the base list minus config.ts, and no chain.ts, scan.ts or doctor.ts;
  - `git grep -nE "\.message|\.stderr|\.stdout|\.stack" -- src/core/book/{git,read,doctor,scan,chain,config}.ts`: every hit listed, none copying thrown text;
  - `git grep -nE "pathProblems|diskFault|realpathSync|readListedFile|readLedger|appendEntry|takeLock" -- src/core/book/{doctor,scan,chain}.ts`: 0;
  - `git grep -n 65536 -- src/core/book/doctor.ts`: 0;
  - the three CAP-064 caller-watch and trigger (a) greps of B2 give 2, 2 and 4 known hits.

## J. Security/NFR review list (CAP-008 is triggered: NFR-14, S1 trigger 4)
1. gf-sec1 section 4 a-d: gitRead containment, the fixed refusal, the hex pattern before cat-file, maxBuffer 64 MiB, one GIT_FAILED; doctor-seam and git-read tests.
2. The call list: read.ts locate, listDir, the opener, the read loop, close, walkBook; git.ts gitRead for rev-parse, ls-tree and cat-file; open.ts notABookEntry. config.ts leaves the list (no node:fs). Every call is contained.
3. NFR-14: the open recorder over criteria 13, 15, 18, 26, 28 and 29; no link followed; the walk never descends a symlink; the lock gets one lstat only.
4. R-066-2 per-component residual closed here for the config read (B6); the ancestor swap stays the accepted residual.
5. Criterion 30, CAP-070 QE gap 1: ENXIO/EOPNOTSUPP map to not regular in config.ts and in hashBookFile. readBookFile and readListedFile keep `unreadable (ENXIO)`, pinned by a CAP-067 test. Security decides whether to widen that later, as its own change.
6. R3: config read errors become CONFIG_INVALID exit 2 with an ASCII errno, instead of a rethrow (INTERNAL_ERROR exit 1 with the absolute path in the message). Confirm the containment. No CLI command on main reaches it except doctor (DEFAULT_COMMANDS = [init]).
7. The ledger read is unbounded by ADR-0004 gf-arch32 (memory grows with the ledger; a hostile pull can make it large); HEAD's ledger over 64 MiB gives GIT_FAILED. Rate both; NFR-15 is not triggered (B8).
8. gf-arch37: a surrogate-holding ledger line gives CHAIN_BROKEN; install.json gives INSTALL_DRIFT; no sha256 throw.
9. The CAP-064 caller-watch rows: readListedFile 2, appendEntry 2, trigger (a) 4 known hits, all unchanged.
10. core.fsmonitor (git-read test), which closes the gf-arch24 UNKNOWN.
11. CAP-063 and CAP-073 globals (B10); ADR-0002 rules.
12. gf-arch42 P2: inherited through parseBook; doctor parses no other YAML (B9).

## K. Scores (complexity rubric)
- F1 files touched = 2: 24 files (11 src, 1 docs, 8 new test and helper files, 4 declared test edits).
- F2 spec completeness = 1: exact files, functions, result shapes, fixed texts and G/W/T are named. Open, low: the hint words (pinned in docs by the engineer); R3 and R4; the BA/PM wording of criterion 30's last sentence. None reopens the approach.
- F3 risk surface = 2. Tags: security (NFR-14, S1 trigger 4 containment, forged paths into fs and git); test integrity (4 declared edits to existing tests, recorders and stubs); concurrency (no lock, swaps after lstat); config (loadConfig for every command); public interface (a new command, a CommandSpec field, 5 codes).
- F4 novelty = 1. Precedents: read.ts (opener, reasons), config-race.test.ts (vi.mock recorder), commitBook (contained git), parseLedger (reviver), versions.ts (`cannot be read (<errno>)`). New mix: the raw-name walk, the streamed hash, chain verification against HEAD. No new dependency.
- F5 test burden = 2: core and CLI layers, dist runs with real git, FIFOs, sockets, mode 000, non-UTF-8 names, in-process stubs, a new snapshot helper.
- F6 blast radius = 2: read.ts is shared (CAP-015, CAP-067, CAP-009, CAP-010); loadConfig serves every book command; CommandSpec, the registry, codes.ts and docs/commands.md are shared with CAP-010.
- Sum 10: rule 6 gives senior, and rule 7 agrees. Junior is excluded. Same sum and level as gf-tl6 to tl9.

## L. Actions and board
- ACTION BA/PM (small, before QE review of CAP-008, not before the pull): criterion 30's last sentence says "no other CAP-070 test changes". The move it requires also changes 3 CAP-070 rethrow tests: config-race.test.ts:176, config-race-qe.test.ts:249 and :257. Each then expects CONFIG_INVALID `the config file cannot be read (EIO)` with no field or line, descriptor closed. Please widen the sentence to name them (B1). This is clearer acceptance, not a fundamental change: the rethrow was CAP-070's interim behaviour, and the change contains a path that leaked into INTERNAL_ERROR text. The engineer makes these edits in the T5 commit. If BA/PM disputes, T5's test edits wait. T1-T4 do not depend on it.
- ACTION Orchestrator: paste the replacement `## Tech Lead plan` section (given to the Orchestrator with this note). The ticket stays under 65536 bytes.
- Pointer, not routed, for Security: ENXIO/EOPNOTSUPP in readBookFile and readListedFile (J5).
- CAP-008 stays in Ready for Dev until the Orchestrator pulls it (In Development 1/3). No board, ticket, queue, ADR or code edit was made, nothing was committed, and claim.js was not run.
