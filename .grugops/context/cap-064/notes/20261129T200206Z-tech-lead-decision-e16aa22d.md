---
id: 20261129T200206Z-tech-lead-decision-e16aa22d
kind: decision
by: tech-lead
at: 2026-11-29T20:02:06.075Z
verified_by: 
confidence: high
refs:
  - CAP-064
supersedes: 
seal: sha256:23e69157f2711b28c5333f18f6f9a31b55e25b85db588b7934c544bd0180f76d
---

Tech Lead plan, CAP-064 (Workflow 04 step 2), subtask cap-064-tl, 2026-11-29. First plan for this ticket: no `Move:` line. Planned against local main 46df4f9 (integration batch 8). The code was read with `git show main:<path>`. The engineer branches `grugops/ticket-to-pr-CAP-064` from 46df4f9.

Level: mid. Adapter: grugops-software-engineer-mid. Sum 5 (6 if the conditional paths.ts change fires; still mid).

## What I measured (prototype in a scratch copy of 46df4f9, not committed, not delivered)
- I copied main with `git archive 46df4f9` and applied T1 and T2 below (notABook in onLockedBook, readLock on readBookFile). `npx vitest run test/core test/cli` gave 92 files and 1708 of 1708 tests passing. No existing test needs an edit. My first baseline run of the unpatched copy had 1 failure (1707/1708) that I did not capture. Two later runs (unpatched, then patched) were 1708/1708. It may be a timing flake: QE, please watch for it.
- Scratch probes for criteria 1, 4, 6 and 8 passed on the patched copy. On the unpatched copy the FIFO probe (criterion 4) hung the vitest worker past `--testTimeout=5000`. A synchronous FIFO read blocks the worker, so a vitest timeout cannot fire. This shapes T2's tests (see T2).
- Criterion 8 on Linux (ext4, Node 26): applyChanges writes `.g<U+0130>t/config`, `git status --porcelain` is empty, `git ls-tree -r -z --name-only HEAD` lists `.gİt/config`, and `.git/config` is unchanged. That is outcome (i).

## Entry list at 46df4f9 (Scope "Writer residual", criterion 3)
`applyChanges`, `applyChangesOrUnchanged`, `storeScopedVersion` (src/core/positions/store.ts:45). All three go through the private `onLockedBook` (src/core/book/writer.ts:284). `writeChangeSet` stays outside the check: its only direct caller is init (init.ts:189), which runs on the book it has just made and keeps its own BOOK_EXISTS path. CAP-015 is merged, so the check goes in onLockedBook, not in applyChanges.

## Dev tasks (red first for each task)
T1 Writer book check. File: src/core/book/writer.ts.
- In `onLockedBook`, the first statement is `const notBook = notABook(root); if (notBook) return { ok: false, errors: notBook, warnings: [] };`. Import `notABook` from "./open.js". It goes before `profileDenied`, so the order is NOT_A_BOOK, PROFILE_DENIED, BOOK_LOCKED (ADR-0026 gf-arch8 "Where NOT_A_BOOK sits", step 3; the same order as bookGate). Update the onLockedBook doc comment to name the book check.
- Leave these untouched: bookGate in src/cli/main.ts, writeChangeSet, the CAP-072 read-back (writer.ts:233-238 and appendEntry with `line`), the CAP-012 group-4 approval in onLockedBook, and init.
- New test file test/core/book/writer-book-gate.test.ts. Reuse makeBook, snapshot, tempDir, commitCount and ledger from test/helpers/book.ts. Add no new helper or fixture file. "Outside" is a second tempDir().
  - C1. Given makeBook(), `.capdesk` copied to `<outside>/capdesk-copy` (1 ledger line, no lock, no lock.break), then removed and replaced by a symlink to the copy. When `applyChanges(root, ctx, build writes a.txt)` runs. Then: ok false, `errors` toEqual `notABook(root)` with code NOT_A_BOOK; snapshot(`<outside>/capdesk-copy`) is equal before and after (1 ledger line, no lock, no lock.break); a.txt is absent; commitCount is unchanged.
  - C2. Given `.capdesk/ledger.jsonl` moved to `<outside>/ledger.jsonl` and replaced by a symlink to it. When applyChanges runs as in C1. Then: the notABook(root) errors; `<outside>/ledger.jsonl` is byte-identical; `.capdesk/lock` and `.capdesk/lock.break` are absent; a.txt is absent.
  - C3, one row per entry on the C1 fixture: applyChanges (as in C1); applyChangesOrUnchanged with a build that returns `{ unchanged: NO_CHANGE }`, which must give NOT_A_BOOK and not ok true with NO_CHANGE; storeScopedVersion with a valid scoped change for account `A` (copy the change shape from test/core/positions/store.test.ts), which must give the NOT_A_BOOK errors, an unchanged outside snapshot and no added file under `positions/`. And the positive row: given an ordinary makeBook() (autocommit true), when applyChanges writes a.txt, then ok true, the ledger grows by exactly 1 line and commitCount grows by exactly 1.
  - Order row (Scope asks the plan to place the check against the profile check): on the C1 fixture with `profile: "readonly"`, the result is NOT_A_BOOK, not PROFILE_DENIED, and the outside snapshot is unchanged.
  - Red: on 46df4f9, C1 to C3 and the order row fail. takeLock and the ledger go through the link; the readonly row gives PROFILE_DENIED.

T2 Lock read that never follows a link (N1). File: src/core/book/lock.ts.
- `readLock(root: string): string | null | undefined` reads through `readBookFile(root, LOCK_FILE, LOCK_MAX_BYTES)` from "./read.js".
  - ok: return `Buffer.from(bytes).toString("utf8")`, the same decode as today's readFileSync "utf8".
  - reason "missing": return undefined. The lock is gone; the takeLock re-check path stays as it is.
  - Every other reason (not-regular, which covers a symlink, FIFO, directory, socket or ELOOP; too-large; unreadable): return null. Null means a lock that is held and not stale. `stale(null)` is false (JSON.parse fails), so the result is LOCKED. In the re-check, `now !== judged` gives LOCKED. In releaseLock, null !== content, so the lock is not removed.
- `const LOCK_MAX_BYTES = 4096;` is module-private. Why 4096: a lock is `canonicalJson({host, pid})` plus "\n". A host name is at most 255 bytes, and JSON escaping grows it at most 6 times, which stays under 4096. readBookFile reads at most bound+1 bytes.
- takeLock and releaseLock pass `root` (or `lock.root`). Drop the `readFileSync` import. Update the header comment: the lock is read by the book read and never through a link.
- Keep the LOCKED, GUARDED and BROKEN text byte for byte. CAP-008's scan.ts copies the GUARDED hint word for word. Criterion 4 fixes the LOCKED text, and criterion 9 keeps the live-lock tests unedited.
- Why readBookFile and not an inline copy of config.ts's open: read.ts is "the one book-file opener" (its header). It already does O_RDONLY|O_NONBLOCK|O_NOFOLLOW, fstat and the bound. Its locate step lstats `.capdesk` from the root listing, so a link on the lock is refused before any open. Precedent: versions.ts:95. CAP-008 moves loadConfig onto readBookFile, which deletes the inline config.ts copy. The engineer may inline the config.ts pattern instead and record why.
- New test file test/core/book/lock-nofollow.test.ts.
  - Harness for C4, C5 and C7. The write runs in a child Node process. The child imports `dist/core/book/writer.js` or `lock.js`; vitest globalSetup test/helpers/build-dist.ts builds dist once, and test/cli/contract.test.ts is the precedent. The parent uses async `spawn`, a 5 s timer that kills the child with SIGKILL and fails the test with "timed out", and reads JSON from the child's stdout. Never run a FIFO read in-process: before the fix it blocks the vitest worker and the timeout cannot fire (measured).
  - C4. Given makeBook() with `.capdesk/lock` a symlink to a FIFO made by `execFileSync("mkfifo", ...)` in `<outside>`, which no process opens. When the child runs applyChanges writing a.txt. Then: it exits within 5 s; errors is exactly 1 item, BOOK_LOCKED, with message "the book is locked by another capdesk process" and hint "wait for it to finish, then run the command again"; the ledger is byte-identical; a.txt is absent; `.capdesk/lock` is still a symlink with the same readlink target.
  - C5. Given `.capdesk/lock` a symlink to `/dev/stdin`. When the child runs the C4 write with `stdio: ["pipe", "pipe", "pipe"]`, and the parent never writes to or ends the child's stdin before exit. Then: the child exits within 5 s and reports BOOK_LOCKED; the ledger is byte-identical; the link is in place.
  - C6, in-process because there is no hang risk. Given `<outside>/fake-lock` holding `{"host":HOST,"pid":<a pid that is not running>}\n` (get the pid from `spawnSync(process.execPath, ["-e", ""]).pid`, as writer.test.ts:184 does) and `.capdesk/lock` a symlink to it. When applyChanges writes a.txt. Then: exactly 1 error, BOOK_LOCKED; warnings has no LOCK_BROKEN; the link is in place; `<outside>/fake-lock` is byte-identical; no message, hint, field or file in errors or warnings holds the fake-lock content or its path; `.capdesk/lock.break` is absent.
  - C7, in the child. Given `const l = takeLock(root, HOST, pid)`, then `.capdesk/lock` replaced by a symlink to a FIFO no process opens. When `releaseLock(l.lock)` runs. Then: the child exits 0 within 5 s without throwing, and the lock is still the same link.
  - Bound row (Scope: "reads at most a small bound"). Given a regular `.capdesk/lock` of 4097 bytes: the stale-looking JSON of C6 padded with spaces before the newline. When applyChanges writes a.txt. Then: BOOK_LOCKED, no LOCK_BROKEN, and the lock file is byte-identical. Red on 46df4f9: the padded JSON parses, is judged stale and is broken.
  - Do not link anything to /dev/zero (Security; ticket Test notes).
  - Red: on 46df4f9, C4, C5 and C7 are killed at 5 s; C6 and the bound row fail on LOCK_BROKEN and the removed link.

T3 U+0130 test (G4). File: new test/core/book/writer-dotgit-i.test.ts. It holds one test.
- Given makeBook() and the bytes of `.git/config`. If `process.platform === "darwin"`, the case probe runs first in the book's temp dir: write `CaseProbe`, then `lstatSync(join(dir, "caseprobe"))` must succeed. Otherwise the test fails with a message saying the volume does not fold case and a pass would prove nothing. When applyChanges writes `".g" + String.fromCodePoint(0x130) + "t/config"` with known bytes. Then `.git/config` is byte-identical, and either:
  - (i) ok true, `git status --porcelain` is empty, and `git ls-tree -r -z --name-only HEAD` holds that exact path as UTF-8; or
  - (ii) ok false, the errors are exactly PATH_REFUSED for that file, and snapshot(root) is unchanged.
- Not skipped on any leg. No `skip`, `skipIf`, `runIf`, `todo` or `describe.skip`; the darwin branch is an `if` that adds an assertion. The test runs and asserts on every leg, so the skip count stays 0 and .grugops/test-skips.md gets no row. The registry allows no agent row, and none is needed.
- On Linux this test passes before and after the change, with outcome (i). It is evidence, not a red-first unit test. Say so in the commit body.
- T3b, conditional: only if a macos-latest leg fails the alias assertion. File src/core/book/paths.ts, in `fold()`: map U+0130 to "i" before the upper/lower step. That is one code point, inside the gf-arch28 paths.ts exception to the "no new code-point table outside escape.ts" floor. Outcome (ii) then holds on every leg. If the macOS case probe fails (case-sensitive runner), report BLOCKED to Security/NFR; do not read it as a pass (ticket Test notes).
- macOS evidence: the engineer and QE run on Linux and cannot produce it. Criterion 8 stays `UNKNOWN - verify` until a green macos-latest leg runs on a CI run that holds this test. The Orchestrator asks the owner to do one of two things: push the branch or the merged commit so CI runs, or run `npx vitest run test/core/book/writer-dotgit-i.test.ts` on a Mac (APFS, case-insensitive default) and give the result. A missing macOS run is not a pass and not a skip.

Architect pointer (gf-arch29, routed in cap-008 note 20261129T110127Z-orchestrator-decision-19c76528): should BOOK_LOCKED's hint point to doctor? Decision: no. Criterion 4 fixes the LOCKED text, criterion 9 keeps the live-lock tests unedited, CAP-008's scan.ts copies the lock hints word for word, and doctor is not on main. Doctor's own finding for a non-regular lock (CAP-008 criterion 28) names the cause.

## Declared edits to existing tests
None. Measured: the prototype of T1 and T2 passed 1708 of 1708 core and CLI tests unedited, which meets criterion 9's "every CAP-007 test passes unedited".

## Gate (Linux, Node 26, repository root)
`npm ci` when node_modules is stale; `npm run lint` (in a checkout with `.claude/worktrees/`, use `npx eslint . --ignore-pattern '.claude/'`); `npm run typecheck`; `npm test`; `npm run build`; `node scripts/check-licences.mjs`; `npx vitest run --reporter=json --outputFile=<file>` with N = numPendingTests + numTodoTests, which must be 0; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`. The red evidence for T1 and T2 goes in the dev note: each new test fails on 46df4f9 code before the fix.

## Trigger and caller-watch re-check at 46df4f9 (Workflow 04 step 2 match list)
- (a): `git grep -nE "\b(applyChanges|applyChangesOrUnchanged|storeScopedVersion|writeChangeSet|readLedger|appendEntry|takeLock)\(" -- src ':!src/core/book/writer.ts' ':!src/core/book/ledger.ts' ':!src/core/book/lock.ts'` gives 4 hits, all known: init.ts:176 and 189, store.ts:45 and 52. CAP-064 adds none.
- (b): 3 `opensBook: false` hits in src/cli/commands.ts (lines 80, 135 and 163); only init mutates. Unchanged.
- (c): none. (d): src/index.ts is `export {}`. Path trigger: none (the U+0130 path is a test constant). R-067-5: not applicable.
- Reader watch: `readListedFile(` gives 2 known hits, read.ts:161 and versions.ts:241. Unchanged. readBookFile gains a caller in lock.ts; it is not a watch row, and the lock is read by name, not from a listing.
- Ledger-append watch: `appendEntry(` gives 2 known hits, ledger.ts:152 and writer.ts:260. Unchanged.

## Overlap with CAP-008, CAP-010 and CAP-015
- CAP-008 (grugops/ticket-to-pr-CAP-008, base a5ee32c, tip 2af47cd; `git diff a5ee32c..`) covers no CAP-064 criterion, so CAP-064 does not shrink. Its readBookFile and per-component walk sit in loadConfig. loadConfig runs after takeLock, so a linked `.capdesk` is still locked through and the code is not NOT_A_BOOK (after CAP-008 it would be CONFIG_INVALID "missing"). CAP-008 does not touch lock.ts or writer.ts. Its bookGate line is the doctor early return (`diagnoses`), and CAP-064 does not touch bookGate.
  - Its shared files: paths.ts, where CAP-008 exports SCRATCH_DIR and spellingFault (lines 14 and 53) and CAP-064 touches only fold() and only under T3b, a separate hunk. read.ts, where CAP-008 refactors readPath into openRegular behind readBookFile's unchanged signature, which T2 calls.
  - Its test helper testWrite (test/helpers/doctor.ts:51) calls applyChanges on real books. Those writes still pass with T1.
  - Its criterion 28 (doctor reports a non-regular lock) complements N1. It stays CAP-008's.
- CAP-010 (dddab88, base a5ee32c) changes bookGate (`mutates` predicate, `flags`), which CAP-064 does not touch. Its setPolicy (src/core/policy/commands.ts:224) calls applyChangesOrUnchanged under `policy set` with opensBook: true. That is a new wrapper, and the onLockedBook check covers it structurally. If CAP-010 is on main before CAP-064 merges, CAP-064 adds a criterion 3 row for setPolicy at catch-up. If CAP-064 merges first, the Orchestrator asks CAP-010's QE to add that one row.
- CAP-072's round-trip and CAP-012's approval in onLockedBook stay in place (T1).

## Merge order
CAP-064 does not need to land after CAP-008 or CAP-010, and neither needs to wait for CAP-064. Neither matches a CAP-064 trigger: doctor writes nothing, and setPolicy is reached only through an opensBook: true spec. The three branches share no hunk. Recommended order: CAP-064 first when it is ready, because it is the hard prerequisite for the trigger-matching queue (CAP-017, CAP-020, CAP-050, CAP-033). Then CAP-008 and CAP-010 in either order. Run the full gate again on each integration result. If CAP-010 lands first, CAP-064 adds the setPolicy row.

## Rubric (F1-F6)
- F1 files touched = 1. 5 files: src/core/book/writer.ts, src/core/book/lock.ts, and 3 new tests (test/core/book/writer-book-gate.test.ts, lock-nofollow.test.ts, writer-dotgit-i.test.ts). A 6th, src/core/book/paths.ts, is touched only if T3b fires, which would make F1 = 2.
- F2 spec completeness = 0. Exact files, code changes and Given/When/Then are named. The approach was prototyped against the existing suite.
- F3 risk surface = 2. Tags: security (NFR-14, writes outside the root), concurrency (the lock and its break path), test integrity (a platform-branched test that must never skip).
- F4 novelty = 1. Every piece has a precedent: notABook in bookGate (main.ts:176), readBookFile in versions.ts:95, mkfifo tests in config-race.test.ts, child processes on dist in contract.test.ts. Driving a core function through dist in a child is a new mix of them.
- F5 test burden = 1. New tests in one layer (test/core/book). No committed fixtures; FIFOs and links are made at runtime. The macOS leg is CI evidence for an existing matrix, not a new layer.
- F6 blast radius = 0. No signature change. onLockedBook and readLock are private; takeLock and releaseLock keep their signatures. The callers are all in src/core/book plus store.ts.
- Sum 5, which maps to mid. Rule 7 (F3 = 2 gives at least mid) also fired. With T3b the sum is 6, still mid. No split: size S, one PR.

## Scope, dropped options, floor
- Dropped: a BOOK_LOCKED hint that points to doctor; editing bookGate; a check in writeChangeSet; exporting LOCK_MAX_BYTES; a /dev/zero test; closing the K4 swap races (out of scope).
- Floor: NOT_A_BOOK before any lock, ledger or config touch; a lock that is not a regular file is never broken or removed; no lock bytes or path echoed; criterion 8 never skipped; LOCKED and GUARDED text unchanged.

## Security/NFR review list (CAP-064 triggers it: NFR-14, ASVS L1 V5.3.2)
1. notABook is first in onLockedBook, before profileDenied and takeLock; the errors are notABook's, unchanged; nothing is touched on refusal (C1 to C3 and the order row). The entry list matches the merged head, plus setPolicy if CAP-010 is on main.
2. readLock: a symlinked lock is never opened (locate gives the symlink kind, so not-regular); the open uses O_NOFOLLOW|O_NONBLOCK with an fstat regular-file check; at most 4097 bytes are read; every non-missing fault is held, never broken, and never removed by releaseLock; no echo (C6).
3. The bound is checked in review, not by a device read. The /dev/zero target stays `UNKNOWN - verify` by design.
4. The G4 result for each leg. If macOS aliases, review the T3b fold change.
5. Residuals unchanged and still accepted: K4 (swap between notABook and takeLock; create()'s `wx` follows a parent component; read.ts parent swap after locate), and QE G1 and G2.
6. Availability: C4, C5 and C7 each return within 5 s (0 hangs).

## Tech Lead plan
- Level: mid. Adapter: grugops-software-engineer-mid. Sum 5 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 0). Rule 7 fired. With the conditional paths.ts change the sum is 6, still mid. Plan note: (this note, context cap-064).
- Base: local main 46df4f9, branch grugops/ticket-to-pr-CAP-064.
- Scope: T1, notABook first in onLockedBook (src/core/book/writer.ts), which covers applyChanges, applyChangesOrUnchanged and storeScopedVersion. T2, readLock on readBookFile with a 4096-byte bound; a missing lock is gone, any other fault is held (src/core/book/lock.ts). T3, one U+0130 writer test on every leg, darwin case probe, never skipped. T3b, the fold change in paths.ts only if a macOS leg fails. New tests: writer-book-gate, lock-nofollow (child process for C4, C5 and C7) and writer-dotgit-i, all under test/core/book. No edits to existing tests.
- Dropped: a doctor pointer in the BOOK_LOCKED hint, bookGate edits, a writeChangeSet check, a /dev/zero test, K4.
- Floor: NOT_A_BOOK before any lock or ledger touch; a non-regular lock is never broken or removed; no echo; criterion 8 never skipped; lock text unchanged.
- Dependencies: none on CAP-008 or CAP-010 (no shared hunks). Merge CAP-064 first when ready. If CAP-010 lands first, add a setPolicy criterion 3 row. The criterion 8 macOS evidence needs the owner: push for CI, or run the test on a Mac.
