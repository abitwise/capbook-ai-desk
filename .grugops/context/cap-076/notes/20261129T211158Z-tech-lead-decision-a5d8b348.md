---
id: 20261129T211158Z-tech-lead-decision-a5d8b348
kind: decision
by: tech-lead
at: 2026-11-29T21:11:58.253Z
verified_by: 
confidence: high
refs:
  - CAP-076
  - NFR-14
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:f032bcae03190b4151aa2637ba613aee92075999631585e0fb0779af5cc6cdda
---

Tech Lead plan, CAP-076 (Workflow 04 step 2), subtask cap-076-tl, 2026-11-29. This is the first plan for this ticket, so it has no `Move:` line. Planned against local main 2269d62 (batch 10, CAP-064 included). I read the code with `git show main:<path>`. The engineer branches `grugops/ticket-to-pr-CAP-076` from 2269d62.

Level: mid. Adapter: grugops-software-engineer-mid. Sum 4. Rule 7 fired (F3 = 2). Size XS holds.

## What I measured (prototype in a scratch copy of 2269d62; not committed, not delivered, removed afterwards)
- The fix in T1 below: 12 changed lines in src/core/book/ledger.ts. typecheck, eslint and prettier --check exit 0 on it.
- The existing suite on the patched copy (`npx vitest run`): 2739 of 2741 passed, with no test edited. The 2 failures come from the environment, not the change. test/build/src-layout.test.ts and test/build/invisible-chars.test.ts run `git ls-files`, and a `git archive` copy has no .git. On main the count is 2741/2741.
- The seam probe ran in a child Node process on dist. It wraps `fs.openSync` and calls `syncBuiltinESMExports()`, as in test/core/book/config-race.test.ts (CAP-070). 12 cases: readLedger direct, appendEntry direct, applyChanges with the swap at the ledger read, and applyChanges with the swap at the append, each with a FIFO, a socket and a link.
  - At 2269d62, the 4 FIFO cases hung and were killed at 10 s (P6 and P7 reproduced; also through applyChanges). In the 2 applyChanges cases the stale `.capdesk/lock` stayed behind.
  - Patched: all 12 threw within 5 s, the swapped object stayed in place, the saved ledger was unchanged, the outside file was byte-identical and the lock was removed.
  - Messages seen: FIFO read gives `ledger: the ledger is not a regular file`. FIFO append with no reader gives ENXIO. A socket gives ENXIO (Linux). A link gives ELOOP.
- Case (iv), a FIFO with a reader child (open O_RDONLY|O_NONBLOCK, poll until a stop file appears). At 2269d62 appendEntry wrote 246 bytes (the whole line) into the FIFO, then threw `EINVAL ... fsync`. Patched, the fstat refusal fired and the reader got 0 bytes. No orphan process was left after either run.

## Dev tasks (red first)
T1. File: src/core/book/ledger.ts. The code change.
- `READ_FLAGS = constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW`.
- `APPEND_FLAGS` gains `constants.O_NONBLOCK` (O_WRONLY|O_APPEND|O_CREAT|O_NONBLOCK|O_NOFOLLOW). Mode 0o666 is unchanged.
- Add `fstatSync` to the node:fs import. Add a module-private check, for example `function mustBeRegular(fd: number): void { if (!fstatSync(fd).isFile()) throw new Error("ledger: the ledger is not a regular file"); }`. Use fixed ASCII text with no path and no ledger bytes (ADR-0007: "code that throws on purpose uses a fixed message").
- readLedger: call it as the first statement inside the existing try, before `readFileSync(fd, "utf8")`. The `finally { closeSync(fd) }` then covers it. ENOENT at the open still returns [].
- appendEntry: call it as the first statement inside the existing try, before `writeSync`. The finally closes the fd. A missing ledger is still created (O_CREAT gives a regular file).
- Update the comment above READ_FLAGS. It says NOFOLLOW gives ELOOP, NONBLOCK keeps a swapped FIFO from blocking the open (ENXIO for a write with no reader), and fstat refuses anything that is not a regular file before a byte is read or written. Every case stays a thrown error (INTERNAL_ERROR, exit 1), R-064-2.
- Leave unchanged: the signatures and exports, parseLedger, makeEntry, entryLine, writer.ts, lock.ts, config.ts and read.ts. Do not route readLedger through readBookFile (dropped, see below).

T2. New file: test/core/book/ledger-nonregular.test.ts. Criteria 1 to 5. No new helper or fixture file. Reuse makeBook, tempDir, commitCount, NOW and HOST from test/helpers/book.ts, and makeEntry and entryLine from src.
- Harness, copied from lock-nofollow.test.ts (CAP-064) and config-race.test.ts (CAP-070):
  - Every case that could block runs in an act child: `spawn(process.execPath, ["--input-type=module", "-e", CHILD])` on dist (built by globalSetup test/helpers/build-dist.ts).
  - A SIGKILL timer at 10 s, cleared on `close`. The test awaits `close` of every child it spawned before any assertion. An afterEach kills any child still alive.
  - "Within 5 s" is the child's own `performance.now()` delta around the call, which must be under 5000 (the CAP-070 precedent), plus `timedOut === false`. Per-test timeout 20 s.
  - The child writes one JSON line: `{ threw, message, stack, ms, seamFired }`.
  - Never run a FIFO case in-process: before the fix it blocks the vitest worker, and no timeout can fire.
- The swap seam. The parent prepares the object at `<prep>/s`, where `<prep>` is a fresh short temp dir:
  - (i) `execFileSync("mkfifo", [p])`;
  - (ii) `net.createServer().listen(p)`, bound at the short path for macOS's 104-byte sun_path. The server is closed in finally;
  - (iii) `symlinkSync("<outside>/ledger.jsonl", p)`, where the outside file holds `entryLine(makeEntry(undefined, {command: "ZZLEDGER", ...}))`.
  - The parent pre-binds the socket because a child cannot bind synchronously inside openSync.
  - The child does `import fs from "node:fs"`, wraps `fs.openSync`, then calls `syncBuiltinESMExports()` before it imports dist. When armed, the wrapper fires on the first openSync whose path equals `<root>/.capdesk/ledger.jsonl` and whose access mode matches the phase: O_WRONLY clear for "read", set for "append". It does `renameSync(ledger, saved)`, then `renameSync(prepared, ledger)`, then calls the real openSync.
  - "After notABook" holds by construction. notABook only lstats, and readLedger's open is the first open of the ledger path in applyChanges. The child reports seamFired, and every seam case asserts it is true.
  - For criteria 1 and 2 the parent places the object before it spawns the child, with the same two renames.
- C1 (readLedger direct), it.each over (i) to (iii). Given the object in place, when the child calls readLedger(root), then:
  - threw is true and ms < 5000;
  - message and stack do not contain "ZZLEDGER";
  - `<outside>/ledger.jsonl` is byte-identical;
  - lstat at the ledger path still gives the same kind (for the link, the same readlink target).
  - Red at 2269d62: (i) is killed at 10 s.
- C2 (appendEntry direct), it.each over (i) to (iv), with an entry from makeEntry on the saved ledger's last entry. For (iv), the parent spawns a reader child that opens the FIFO O_RDONLY|O_NONBLOCK, writes "ready", polls readSync (EAGAIN or 0 means keep going) until `<prep>/stop` exists or a 400-step cap at 20 ms runs out, then prints `{bytes}`. The reader has its own 15 s SIGKILL timer. The parent waits for "ready" before it spawns the act child, and creates the stop file after the act child closes. Then:
  - threw is true and ms < 5000;
  - for (iv), the reader reports bytes 0;
  - `<outside>/ledger.jsonl` is byte-identical and still 1 line;
  - the saved ledger is byte-identical;
  - the object is in place.
  - Red at 2269d62: (i) is killed; (iv) gets 246 bytes.
- C3 (applyChanges, swap at the ledger read), it.each over (i) to (iii). Given makeBook() (autocommit true) plus one applyChanges that writes b.txt, so N = 2 lines and committed. Take the ledger bytes and commitCount. When the child runs applyChanges writing a.txt with the "read" seam, then:
  - seamFired is true, threw is true and ms < 5000;
  - a.txt is absent;
  - the saved ledger is byte-identical (2 lines), and the outside file is byte-identical;
  - commitCount is unchanged;
  - `.capdesk/lock` is absent;
  - the object is in place.
  - Red: (i) is killed, and its lock stays behind.
- C4 (applyChanges, swap at the append), on the same book with the "append" seam. Then:
  - seamFired is true, threw is true and ms < 5000;
  - the saved ledger is byte-identical (2 lines), and the outside file is byte-identical. "0 bytes reached the object": for the link, the outside file is unchanged; a FIFO with no reader and a socket cannot take bytes through open, and the object is in place;
  - commitCount is unchanged and `.capdesk/lock` is absent;
  - a.txt is not asserted (ticket Out of scope).
  - Red: (i) is killed.
- C5, in-process, regular files only:
  - readLedger on a book whose ledger was removed returns [];
  - appendEntry on a missing ledger creates a regular file holding exactly entryLine(entry), and readLedger returns [entry];
  - two appends on a regular ledger read back in order.
  - These pass before and after; they are guards, not red-first. The rest of criterion 5 is the existing suite, unedited.
- Platforms: Linux and macOS only (the CI matrix). Do not use skip, skipIf, runIf, todo or a platform branch. On macOS a socket open may give EOPNOTSUPP instead of ENXIO (UNKNOWN - verify). The test asserts only threw, never the errno. Do not link to /dev/zero or any device.

## Declared edits to existing tests
None. Measured: the prototype passed every existing test unedited (2739/2741; the 2 failures are the environment's, as described above).

## Gate (Linux, Node 26, repository root)
- `npm ci` when node_modules is stale.
- `npm run lint`. In a checkout with `.claude/worktrees/`, use `npx eslint . --ignore-pattern '.claude/'`.
- `npm run typecheck`, `npm test`, `npm run build` and `node scripts/check-licences.mjs`.
- `npx vitest run --reporter=json --outputFile=<file>`, with N = numPendingTests + numTodoTests. N must equal the count at 2269d62 (0).
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`.
- Red evidence in the dev note: C1(i), C2(i), C2(iv), C3(i) and C4(i) fail on the 2269d62 ledger.ts. The killed children leave no process behind: check `ps` after the red run.

## Rubric (F1-F6)
- F1 = 0. 2 files: src/core/book/ledger.ts and test/core/book/ledger-nonregular.test.ts. No fixture or config.
- F2 = 0. Exact files, code and Given/When/Then are named. The fix and the seam were prototyped, with red and green both measured.
- F3 = 2. Tags: security (NFR-14, R-064-2, a ledger line sent to a swapped object), data writes (the ledger append), and test integrity (child-process timing tests that must never skip or hang).
- F4 = 1. Precedents: config.ts open plus fstat (CAP-070), read.ts readPath, the config-race.test.ts child seam with syncBuiltinESMExports, the lock-nofollow.test.ts async spawn and kill timer, and the cap064-qe.test.ts socket. The FIFO reader child for (iv) is a new mix of these.
- F5 = 1. New tests in one layer (test/core/book). No committed fixtures.
- F6 = 0. No signature change. readLedger and appendEntry have 1 caller each, writeChangeSet (writer.ts:218 and :261).
- Sum 4, which maps to mid. Rule 7 fired.

## Rulings on the Orchestrator's watch items
1. Error code. The BA/PM reading is right: a thrown Error, which the CLI maps to INTERNAL_ERROR, exit 1. The ADRs support it:
   - ADR-0007 defines INTERNAL_ERROR as "an unexpected throw; the exit-1 class".
   - ADR-0004 (gf-arch24) lets parseLedger keep throwing for the writer. Item 4 there sends a failing fs call to INTERNAL_ERROR, "as other fs errors already do (CAP-007 class)". The writer's step 4 catch leaves the rest to doctor.
   - ADR-0026 gives a non-regular ledger a typed code in only two places. One is the book check (NOT_A_BOOK, step 2, by lstat, before the lock). The other is doctor (CHAIN_BROKEN, gf-arch24 and gf-arch26). Reusing NOT_A_BOOK after the lock would break ADR-0026's refusal order ("a command stops at the first check that fails"). It would also break the promise that a refusal writes nothing, and the swap-before-append case has already written its step 4 files. A new or reused writer code is an ADR-0026 amendment (gf-arch22: "each code choice changes by an amendment here"). That is the Architect's call, not this ticket's.
   - One refinement: the deliberate fstat throw uses a fixed message without a path. ENXIO, ELOOP and EOPNOTSUPP stay Node's text, which names the book's ledger path (CAP-064 QE G1, pointed to the next ADR-0007 amendment, out of scope).
2. Swap before append. Accept it as today. The step 4 files stay; no ledger line, no commit; the lock is released. That is the same state as an EIO or ENOSPC at the append today (ADR-0004: the rest is doctor's). While the object stays in place, every later write is NOT_A_BOOK, which fails safe. Once the owner restores the ledger, doctor reports the extra file as FILE_UNTRACKED. That holds once CAP-008 merges; doctor is not on main yet. Opening and checking the append fd before step 4 is dropped here:
   - it changes writer.ts and the ADR-0004 step order, both out of scope;
   - it would change criterion 4's seam;
   - it narrows the window but does not close it (K4).
   Pointer: CAP-060 (recovery) may take it up if its design wants it.
3. Caller-watch. Writer-entry watch: 13 hits on the prototype, the same functions in the same files. Only ledger.ts's two definition lines move, measured at 139 (readLedger) and 162 (appendEntry), from 130 and 152. The engineer records the exact numbers. The appendEntry( watch stays at 2 and the readListedFile( watch at 2. Triggers (a) to (d) and the path trigger: none. CAP-076 is not a trigger (c) match itself: it adds no run.
4. Child-process tests: the kill timers, the awaited `close` and the no-orphan check are in T2 and the gate above.

## Overlap and merge order
- In flight: CAP-008 (eab746e), CAP-010 (dddab88) and CAP-075 (54d18ea). All three branch from a5ee32c. None touches src/core/book/ledger.ts or a test file of this name, and none adds a caller of readLedger or appendEntry (13 hits on each tip). CAP-008's doctor reads the ledger with readBookFile; CAP-010's setPolicy reaches the ledger only through onLockedBook and writeChangeSet. I chose the inline open over readBookFile, so CAP-008's read.ts refactor (readPath into openRegular) has no semantic coupling to CAP-076.
- `git merge-tree --write-tree main <tip>`: CAP-075 merges clean. CAP-008 conflicts in src/core/codes.ts and test/core/codes.test.ts; CAP-010 in those two and docs/commands.md. Those conflicts already exist between those branches and main, and CAP-076 touches none of the three files.
- Order: CAP-076 neither waits for nor blocks any of them. Recommended: CAP-008 first (in review), then CAP-076 when it passes, then CAP-075 and CAP-010 in either order. Run the full gate again on each integration result. After CAP-010 lands, setPolicy is covered structurally (the same writeChangeSet path), so no new row is needed.

## Scope, dropped options, floor
- Dropped:
  - routing readLedger through readBookFile, the ADR-0004 gf-arch24 follow-up. It would need a bound decision (R-064-2b, the Architect's) or a MAX_SAFE_INTEGER bound, and it couples to CAP-008's read.ts. Natural home: the R-064-2b answer;
  - a typed refusal code;
  - pre-opening the append fd before step 4;
  - a dev/ino compare (hard link or regular-file swap);
  - an fd-count test (platform-branched);
  - extra rows for applyChangesOrUnchanged and setPolicy (same code path);
  - a /dev/zero test;
  - closing K4.
- Floor:
  - no ledger open blocks;
  - no byte is read from or written to a non-regular ledger;
  - the fd is closed on every path after the open;
  - the error text holds no ledger content;
  - ENOENT reads as [] and a missing ledger is created on append;
  - no existing test edited and no test skipped.

## Security/NFR review list (triggered: NFR-14, NFR-03, NFR-10, R-064-2)
1. The flags in readLedger and appendEntry. fstat isFile runs before readFileSync and before writeSync. The fd is closed in finally on every path after the open. O_NONBLOCK has no effect on a regular file (read, append, fsync).
2. The error ruling above: a fixed fstat message with no path and no bytes. The errno text carries the ledger path (QE G1, out of scope).
3. Availability: all 13 child cases finish within 5 s. Red at 2269d62 on (i) (P6, P7) and (iv), the 246-byte write. No orphans.
4. NFR-03 and NFR-10: no line reaches a non-regular object, and the lock and git are unchanged. The swap-before-append residual leaves the step 4 files to doctor.
5. Residuals unchanged: K4/R-064-1, the regular-file or hard-link swap (passes fstat), R-064-2b (unbounded read), the ELOOP and ENXIO path text.
6. Caller-watch counts 13, 2 and 2 unchanged, with the ledger.ts line numbers moved.
7. macOS (UNKNOWN - verify until a macos-latest leg runs): EOPNOTSUPP for a socket open; ENXIO for a write-only O_NONBLOCK FIFO open with no reader (POSIX); the socket path length.
8. Once this is merged, R-064-2 can be marked fixed, and the CAP-064 trigger (c) pointer to CAP-076 can be released. That is the Orchestrator's and BA/PM's call.

## Tech Lead plan
- Level: mid. Adapter: grugops-software-engineer-mid. Sum 4 (F1 0, F2 0, F3 2, F4 1, F5 1, F6 0). Rule 7 fired. Size XS. Plan note: this note (context cap-076).
- Base: local main 2269d62, branch grugops/ticket-to-pr-CAP-076.
- Scope:
  - T1, in src/core/book/ledger.ts: O_NONBLOCK in READ_FLAGS and APPEND_FLAGS, and an fstat isFile check that throws a fixed message, inside each existing try before the read or write.
  - T2, the new test/core/book/ledger-nonregular.test.ts. Criteria 1 to 4 run in child processes with a 10 s SIGKILL; the openSync seam uses syncBuiltinESMExports, and (iv) uses a FIFO reader child. Criterion 5 has in-process guards.
  - No edits to existing tests.
- Error code: a thrown Error, INTERNAL_ERROR, exit 1 (BA/PM reading confirmed; ADR-0007, ADR-0004 gf-arch24, ADR-0026 refusal order and gf-arch22).
- Swap before append: the step 4 files are left to doctor, as for an EIO. A pre-open is dropped, with a pointer to CAP-060.
- Dropped: readBookFile for readLedger (goes with R-064-2b), a typed code, the pre-open, a dev/ino compare, /dev/zero, K4.
- Floor: no blocking open; no byte to or from a non-regular ledger; the fd closed on every path; no ledger content in the error; ENOENT reads as [] and append creates; no skipped or edited test.
- Dependencies: CAP-064 (met). There is no overlap with CAP-008, CAP-010 or CAP-075. Merge order: CAP-008, then CAP-076, then CAP-075 and CAP-010; re-gate each integration.
