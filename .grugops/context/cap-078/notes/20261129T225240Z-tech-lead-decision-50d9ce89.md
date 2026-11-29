---
id: 20261129T225240Z-tech-lead-decision-50d9ce89
kind: decision
by: tech-lead
at: 2026-11-29T22:52:40.293Z
verified_by: 
confidence: high
refs:
  - CAP-078
supersedes: 
seal: sha256:a31e8ec2eae3feda28fa18bdac5274fd754b12936c9af395ced7286e0ebb66fb
---

Tech Lead plan for CAP-078 (subtask cap-078-tl, Workflow 04 step 2). Level: mid. Adapter: grugops-software-engineer-mid. Sum 5.

## Basis (read, not run, except where marked)
- Code read with `git show main:<path>` at local main 876970c (batch 11, CAP-076 included). Branch from 876970c.
- No Architect note exists for CAP-078 (context cap-078 was empty). The approach is fixed by the ticket scope, Security note 1013fb7b (cap-076) and ADR-0007 gf-arch15, so no design is open (F2 = 0).
- `parseLedger` (src/core/book/ledger.ts:86-118) calls `JSON.parse(line, reviver)` with no try. The CAP-072 reviver sets `wellFormed = false` and never throws. The shape check throws `ledger: line ${String(i + 1)} is not an entry` (line 114).
- Measured on Node 26.12.1 (one bounded probe: `timeout 300 node --max-old-space-size=4096 -e ...`, outside the repo). V8 gives these messages for the three criterion 1 lines:
  - (a) `SyntaxError | Unexpected token 'Q', "QQSECRET-A-more" is not valid JSON`. This quotes the line.
  - (b) `Unexpected non-whitespace character after JSON at position 94 (line 1 column 95)`.
  - (c) `Unterminated string in JSON at position 21 (line 1 column 22)`.
  Only (a) holds the marker. All three fail the exact-message assertion before the fix, so every criterion 1 case is red first.

## Callers (grep on main and on every open ticket branch)
- `readLedger` (ledger.ts:160) returns `parseLedger(text)`.
- writer.ts:196 `readsBack(line)` is CAP-072 M4's read-back of the new line. It wraps `parseLedger` in `try { ... } catch { return false; }`, so any throw already gives false. The behaviour does not change: a throw is a throw, whatever its text. The path cannot be reached for a JSON parse failure, because `entryLine` is canonical JSON.
- writer.ts:218 `writeChangeSet` calls `readLedger(root)` before any write. A non-JSON line still throws there, before step 4 (NFR-10). Only the message changes.
- No real CLI command in DEFAULT_COMMANDS reads an existing ledger on 876970c. The only commands are init, version and help, and init refuses an existing `.capdesk` before it reads anything. The ledger is reached through applyChanges / applyChangesOrUnchanged -> writeChangeSet -> readLedger. storeScopedVersion is not wired to a command yet.
- Tests: ledger.test.ts:80-90 asserts only that the call throws, using `toThrow()` with no argument. That includes the torn-line case `{"seq":1`, which hits the "not terminated" branch first. ledger-surrogate*.test.ts asserts the existing `not an entry` text, which does not change. No test in src or test asserts a SyntaxError, `is not valid JSON` or `Unexpected token` against the ledger. The two "not valid JSON" tests are check-licences tests, which this change does not touch.
- No open branch (CAP-008, 010, 062, 073, 075) changes ledger.ts or writer.ts. Checked with `git diff --name-only main...<branch>`.

## CAP-008 (in review, 05b6161): no interaction
- It never calls parseLedger or readLedger in src. `src/core/book/chain.ts` has its own `parseWellFormed` with its own reviver, and its caller wraps `lineEntry` in `try { } catch { entry = undefined; }`, so it gives a line number only. `src/core/book/doctor.ts installList` catches its own JSON.parse. Its imports from ledger.js are only `bareSha256`, `GENESIS_PREV` and the `LedgerEntry` type.
- None of its tests expects a parseLedger message, a V8 JSON text or a SyntaxError. Its only `not an entry` assertions are main's own ledger-surrogate tests, which are unchanged. No expected message of CAP-008 changes.
- There is no file overlap in either direction.
- Merge order: either order is safe. Recommended: CAP-008 first, because it is further along. Its merge base is 2269d62, so it must integrate with batch 11 regardless of this ticket. CAP-078 merges after it. Whichever merges second re-runs the full gate on the merged tree.

## Scope, dropped options, floor
- Scope: wrap only the `JSON.parse` call in parseLedger. A throw from it gives the existing fixed text, with the same 1-based `<n>`. Also the tests for criteria 1 to 3.
- Recommended code (guidance only; the engineer may deviate and must record why). Keep `let wellFormed = true;` and the reviver byte-for-byte. Declare `let entry: Partial<LedgerEntry> | null;`, then:
  `try { entry = JSON.parse(line, <same reviver>) as Partial<LedgerEntry> | null; } catch { entry = null; }`
  The existing `entry === null` check then throws the existing text. This keeps one throw site and one copy of the text, and the existing writer.ts readsBack already uses an optional catch binding.
- The equivalent `catch { throw new Error(\`ledger: line ${String(i + 1)} is not an entry\`); }` is acceptable, but it duplicates the text.
- Dropped (nobody asked for these):
  - an `Error` `cause` (forbidden by the scope);
  - a new error class or code;
  - a `line` or `file` field on the CLI problem;
  - any change to chain.ts or doctor (CAP-008);
  - a read bound (R-064-2b);
  - O_CREAT at genesis only (R-076-3);
  - R-076-1 errno paths (CAP-079);
  - rewording any other ledger message;
  - touching the doc comment beyond one clause, if any.
- Floor (never cut):
  - the thrown value holds no ledger byte: no message text, no `cause`, nothing copied from the SyntaxError;
  - the CAP-072 reviver and its refusal text are unchanged;
  - an unparseable ledger still refuses the write before any file, ledger or git change, and the lock is released (NFR-10);
  - writer readsBack keeps returning false on any throw;
  - `""` gives `[]`, and an unterminated last line still gives `ledger: the last line is not terminated`.

## Dev tasks (red first: write T2 and T3 and see them fail on 876970c before T1)
T1. `src/core/book/ledger.ts`, parseLedger only: wrap JSON.parse as above. About 4 changed lines.

T2. NEW `test/core/book/ledger-not-json.test.ts` (criteria 1, 2 and the parse part of 4). Build every fixture at runtime. Valid lines come from `entryLine(makeEntry(...))`, as in ledger.test.ts.
- C1. Given each of these lines, at n = 1 and at n = 2 of a 3-line ledger whose other lines are valid chained entries:
  - (a) `QQSECRET-A...` (not JSON at byte 1);
  - (b) a valid entry line without its LF, followed by `ZZTAIL`;
  - (c) `{"seq":1,"x":"ZZTRUNC`.
  When `parseLedger(text)` is called, then it throws a value `err` such that:
  - `err.message === \`ledger: line ${n} is not an entry\``;
  - `err` is not an instance of SyntaxError;
  - `err.cause` is undefined;
  - for every own property name of `err` (Object.getOwnPropertyNames), `String(err[name])` does not contain the marker (QQSECRET-A, ZZTAIL or ZZTRUNC).
  This gives 6 cases, `it.each` allowed. Red before T1: all 6 fail on the message, and (a) also holds the marker.
- C2. Given a book from `makeBook()` (test/helpers/book.ts), with its ledger rewritten by `writeFileSync` so that line 2 is the case (a) line (line 1 is the genesis line, and the file ends with LF), when `readLedger(root)` is called, then it throws with the message exactly `ledger: line 2 is not an entry`, and neither `err.message` nor `err.stack` contains `QQSECRET-A`. Red before T1.
- C4a. Given a valid 3-line ledger, then `parseLedger` returns the 3 entries, `toEqual` the made entries. Given `""`, it returns `[]`. Given a valid line without its final LF, it throws exactly `ledger: the last line is not terminated`. These are green before and after T1; they are guards, not red tests.

T3. NEW `test/cli/ledger-not-json.test.ts` (criterion 3). The CLI command is a test-only write command injected through run()'s registry argument. It has the same shape as `plainWrite` / `raceWrite` in test/cli/book-qe3.test.ts: `opensBook: true`, `mutates: true`, and its run calls `applyChanges(args.book, ctx, changes({ "notes/a.txt": "1" }))`. Use `[...DEFAULT_COMMANDS, spec]` as the registry. This is the pick for "a CLI command that reads the ledger on local main", because no shipped command reads an existing ledger yet. Do not edit test/helpers.
- Given the C2 book, when `run(["<name>", "--book", root], io)` runs in text mode, then:
  - exit code is 1;
  - stderr names `INTERNAL_ERROR` and `ledger: line 2 is not an entry`;
  - `QQSECRET-A` occurs 0 times in stdout + stderr.
- Given the C2 book, when the same command runs with `--json`, then:
  - exit code is 1;
  - `errors` is `[{ code: "INTERNAL_ERROR", message: "ledger: line 2 is not an entry" }]` (codes and message);
  - the marker occurs 0 times in stdout + stderr.
- In both modes (NFR-10):
  - `notes/a.txt` does not exist;
  - `.capdesk/lock` does not exist;
  - the ledger bytes equal the bytes written before the run.
- Red before T1: the message differs, and the marker is in both stdout and stderr (stack lines included).

## Declared edits to existing tests
None. Every existing test passes unedited (criterion 4), including ledger.test.ts, ledger-surrogate.test.ts, ledger-surrogate-qe.test.ts, writer-append-line*.test.ts, ledger-nonregular.test.ts and cap076-qe.test.ts. If one fails, stop and report it: do not edit it.

## Scores (complexity rubric, after the dev plan)
- F1 files = 1. 3 files: src/core/book/ledger.ts, test/core/book/ledger-not-json.test.ts and test/cli/ledger-not-json.test.ts.
- F2 spec = 0. Exact file, change, line numbers, messages and G/W/T are named, and the approach is fixed by Security's fix direction.
- F3 risk = 2. Tag: security (NFR-14, ADR-0007 gf-arch15 message rule, closes R-076-2). The refused write is a data-write guard (NFR-10), but it is unchanged.
- F4 novelty = 0. Precedent: writer.ts readsBack (`try { ... } catch { return false; }`) and the existing not-an-entry throw in parseLedger.
- F5 tests = 2. New tests in two layers, core (parseLedger / readLedger) and CLI (run() with an injected command). No new fixture files.
- F6 blast radius = 0. One module, no signature change. Callers: readLedger and writer.ts (readsBack, writeChangeSet), and only the message changes.
- Sum = 5. Rules that fired: rule 5 (sum 4-7 -> mid) and rule 7 (F3 = 2 -> at least mid). Level: mid. Adapter: grugops-software-engineer-mid. Not SPLIT_REQUIRED (XS, one PR).

## Gate (Workflow 05; from the repository root; Node 26)
1. Red: run `npx vitest run test/core/book/ledger-not-json.test.ts test/cli/ledger-not-json.test.ts` on 876970c plus the new tests only, and see C1 (all 6), C2 and both C3 modes fail. Record the failing output in the engineer's note.
2. Green: run the same command after T1.
3. Run each of these and require exit 0:
   - `npm run lint`, or `npx eslint . --ignore-pattern '.claude/'` when agent worktrees exist;
   - `npm run typecheck`;
   - `npm run build`;
   - `npm test` (the baseline on 876970c is 2778/2778; expect 2778 plus the new tests, 0 failed);
   - `node scripts/check-licences.mjs`.
4. Skip check: run `npx vitest run --reporter=json --outputFile=<file>` and take N = numPendingTests + numTodoTests. Then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>` must exit 0, with N unchanged from 876970c.
- No dependency change.

## Security/NFR review list (triggered: security tag)
1. Find the SyntaxError's text anywhere in the thrown value: message, stack, `cause` or any own property. The expected result is none. Also confirm the CLI's stderr `stack:` lines carry no ledger byte.
2. Confirm the try wraps only JSON.parse, not the shape checks or the reviver logic, and that the CAP-072 `wellFormed` refusal still gives the same text at the same `<n>`.
3. The bare catch also maps a RangeError from a deeply nested line (the recursive reviver) to `not an entry`. Confirm that is acceptable: it is still a refusal, and the message is fixed. Name any other throw that could now be hidden.
4. NFR-10: a non-JSON line still refuses the write before step 4. Book files, ledger bytes, git HEAD and the lock are as before (T3).
5. writer readsBack: still false on any throw, so the M4 guarantee is unchanged.
6. NFR-14: 0 ledger bytes in any error message, in text mode and --json (criteria 1 to 3). Close R-076-2 as fixed.
7. Out of scope, still open: R-076-1 (CAP-079), R-064-2b and R-076-3.

## Tech Lead plan
- Level: mid. Adapter: grugops-software-engineer-mid. Sum 5 (F1 1, F2 0, F3 2 security, F4 0, F5 2, F6 0). Note: this decision note (context cap-078).
- Branch from local main 876970c. Merge order: independent of CAP-008. There is no file overlap, CAP-008 never calls parseLedger or readLedger, and none of its expected messages change. Recommended: CAP-008 first, then CAP-078. The second to merge re-runs the full gate.
- Tasks:
  - T1: `src/core/book/ledger.ts`, wrap JSON.parse in parseLedger (`catch { entry = null; }` falls into the existing throw).
  - T2: new `test/core/book/ledger-not-json.test.ts` (C1 6 cases, C2, C4 guards).
  - T3: new `test/cli/ledger-not-json.test.ts`. C3 uses a test-only applyChanges write command injected through run()'s registry, in text mode and --json, and asserts no file, no lock and the ledger unchanged.
  - Red first: T2 and T3 fail on 876970c.
- Existing test edits: none.
- Scope: the parse throw only. Dropped:
  - `cause`;
  - a new code or class;
  - a problem `line` field;
  - chain.ts / doctor;
  - a read bound;
  - O_CREAT;
  - CAP-079;
  - other messages.
- Floor:
  - no ledger byte in the thrown value;
  - the CAP-072 reviver and its text are unchanged;
  - the write is refused before any change, and the lock is released;
  - readsBack is still false on a throw;
  - `""` gives `[]`, and an unterminated line gives the same text.
- Gate: red run; lint, typecheck, build, npm test, licence check; skip check with N unchanged.
- Security/NFR review: items 1 to 7 of this note.
