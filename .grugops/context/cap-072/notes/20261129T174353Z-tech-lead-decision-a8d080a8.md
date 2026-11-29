---
id: 20261129T174353Z-tech-lead-decision-a8d080a8
kind: decision
by: tech-lead
at: 2026-11-29T17:43:53.249Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-012
supersedes: 
seal: sha256:d83983c00248c61c161b62b0096ba349f0b0b65859e86f0295c8b0c81b3f480f
---

Tech Lead, subtask cap-072-tl2. Re-plan of CAP-072 after Security BLOCKED it at b12c8e9 on required fix F-1 (LOW) under pair condition M4. I own M4. Read: Security 20261129T173833Z-security-nfr-decision-4f838a18 (F-1); Security 20261129T173202Z-security-nfr-decision-dfcc870d in context cap-012 (gap 4 ruling, M4); Orchestrator 20261129T173244Z-orchestrator-decision-085d86df in context cap-012; my plan 20261129T170745Z-tech-lead-decision-d9a59990; engineer 1ccdf9e2. Code read with git show only, at 105f7f0 (CAP-012 head) and b12c8e9 (CAP-072 head), both on local main 58227f0.

Result: can be dispatched, no split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 9 (F1 2, F2 0, F3 2, F4 1, F5 2, F6 2). Same level as plan d9a59990, so this is not an escalation. No `Move:` line: this is a re-plan after a Security hand-back (step 13), not a step 15 exit from a `## Blocked` raised by the engineer. Both step 15 budgets for CAP-072 are unspent: escalation 0 of 1, other move 0 of 1. The Orchestrator decides if it wants to count this differently. 5 tasks (T1-T5).

## Facts measured
- Branch heads: grugops/ticket-to-pr-CAP-012 = 105f7f0 and grugops/ticket-to-pr-CAP-072 = b12c8e9. Their merge base is 58227f0. `git merge-tree --write-tree b12c8e9 105f7f0` exits 0, tree c42817437a27902fd122b7d231521181497d4787. The two branches share no file: CAP-012 changes ledger.ts (imports, LedgerEntry, makeEntry) and CAP-072 changes only parseLedger.
- writer.ts at 105f7f0, writeChangeSet (lines 195-243):
  - step 3 is checkChanges (line 202), then readLedger (line 204);
  - the step 4 loop (lines 208-223) writes or deletes each file and pushes its LedgerFile, with sha256 = bareSha256(bytes) of the change-set bytes;
  - makeEntry is called after the loop (line 229), then appendEntry (line 237), then commitBook.
  - So every entry field can be built from the inputs alone before the loop: the files' ops, paths and sha256 values; ctx.now, command, profile and run; and approval. Nothing depends on the write.
  - writeBuilt (lines 294-321) builds the Approval with buildApproval from the checked instruction and ctx.approval.items(changes), then calls writeChangeSet.
- writeChangeSet callers (src): init.ts:189 directly, and writer.ts writeBuilt for applyChanges and applyChangesOrUnchanged. storeScopedVersion (store.ts:52) goes through applyChangesOrUnchanged. One check in writeChangeSet therefore covers every core write.
- Precedent: storeScopedVersion (store.ts at 58227f0, lines 70-77) reads back its own built bytes with parseVersion inside the build and throws a fixed TypeError before anything is written.
- readInstruction (approval.ts:72-108 at 105f7f0): the `text` branch only runs the blank test. blank() walks code points and BLANK holds no surrogate, so text that holds a lone surrogate is never blank. The order of the two checks cannot change any result. The file branch decodes with `fatal: true`, so a CESU-style surrogate (ED A0 80) is already refused as "the approval file is not valid UTF-8". test/cli/approval.test.ts criterion 13 ("ZQXJ ED A0 80") pins that refusal and the unchanged book, but it does not check that the ledger is still readable or that the next write works.
- Test grep (`fromCharCode(0xd`, `\ud8`-`\udf`, `surrogate`, `isWellFormed`):
  - Neither the 13 CAP-012 test files (58227f0..105f7f0) nor any other test sends a lone surrogate through readInstruction or the writer.
  - CAP-072's QE test of a code-built lone account throws inside storeScopedVersion's build, before writeChangeSet.
  - No test mocks or spies on ledger.ts or writer.ts.
  - Tests read docs/commands.md only for the Codes table and the Input files hints, not the approval section.
- Suite sizes (from notes): 58227f0 2060, b12c8e9 2136, 105f7f0 2205. Expected on the merge commit: 2136 + 145 = 2281. Measure it; do not assume it.

## Writer rule: round-trip, option (i)
Choice: build the entry before step 4 and require parseLedger(entryLine(entry)) to accept it. Otherwise throw a fixed TypeError.
Why not per-input (ii):
- A path check in pathProblems plus the readInstruction check covers only two fields.
- The round-trip covers every present and future entry field with one check: path, command, profile, at, the approval instruction and the approval item ids.
- It is "the read accepts it" by construction, so it cannot drift from parseLedger.
- It follows the repo precedent (storeScopedVersion), and Security prefers it.
Why throw and not a Problem:
- Only a caller inside the process can build such a string, so it is a programming fault. That makes it INTERNAL_ERROR (exit 1), like storeScopedVersion's TypeError and readLedger's torn-ledger throw.
- The only user-facing input, `--approval` text, gets its own usage refusal in readInstruction (T3). It never reaches the writer.
Placement (load-bearing): in writeChangeSet, after checkChanges and readLedger, and before the step 4 loop. Not in makeEntry or appendEntry.
- PATH_REFUSED and FILE_IMMUTABLE still come first, as usage errors.
- A torn ledger still throws its own message first.
- Then the entry is built once, read back, and only then is the first byte written.
- The same entry object is appended after the loop. It is not rebuilt.

## Dev tasks
Work on `grugops/ticket-to-pr-CAP-072`. Build every surrogate in code with `String.fromCharCode(0xd800)`, `0xdc00` or `0xd83d`. Never put a raw lone surrogate, a raw U+2028/U+2029 or an escape that prettier could turn into a raw character in a tracked file (test/build/invisible-chars; QE gap 8).

T1. The merge commit (no other change in it).
- Confirm `git rev-parse grugops/ticket-to-pr-CAP-012` is 105f7f097a9bf6e380ff458e425fcb5a974d8059 and HEAD is b12c8e9.
- Run `git merge --no-ff grugops/ticket-to-pr-CAP-012 -m "chore(merge): grug merge grugops/ticket-to-pr-CAP-012 (105f7f0) into CAP-072 for M4 (Orchestrator 085d86df)"`.
- Check: `git rev-parse HEAD^{tree}` must be c42817437a27902fd122b7d231521181497d4787 (the merge-tree result).
- On any conflict or a tree mismatch: `git merge --abort`, report BLOCKED, resolve nothing.
- Baseline on the merge commit before T2: `npm ci`, then `npm test`. Record the pass count (expected 2281) and the skip count N0 (see T5). If the merge commit is not green, stop and report BLOCKED. Fix nothing in the merge.

T2. src/core/book/writer.ts, writeChangeSet only (plus one local helper and the import).
- Import `entryLine` and `parseLedger` from "./ledger.js" (they join the existing ledger import).
- Add a helper directly above writeChangeSet:
  `function readsBack(entry: LedgerEntry): boolean { try { return parseLedger(entryLine(entry)).length === 1; } catch { return false; } }`
- In writeChangeSet, after `const entries = readLedger(root);`:
  1. `const order = [...changes.keys()].sort(byCodeUnit);`
  2. Build `files: LedgerFile[]` from `order`: a null value gives `{ op: "delete", path: p, sha256: null }`; bytes give `{ op: "write", path: p, sha256: bareSha256(bytes) }`.
  3. `const entry = makeEntry(entries.at(-1), { at, command, profile, run, files, ...approval })`, exactly the fields used today.
  4. `if (!readsBack(entry)) throw new TypeError("writeChangeSet: the ledger entry would not read back; nothing was written");`
  5. The step 4 loop then iterates `order` and only writes or removes. Delete the `files.push` calls. The temp-file catch stays unchanged.
  6. After the loop, `appendEntry(root, entry)`. The commitBook call is unchanged.
- The message is fixed text and never holds a path, a command or an instruction.
- Update writeChangeSet's doc comment: the entry is built and read back before step 4, so the core never writes a line its own read refuses (ADR-0001 "YAML strings", M4). Add the line Security offered for QE gap 3: init is its only direct caller, and every other writer goes through applyChanges or applyChangesOrUnchanged.
- No signature change, and no change to makeEntry, appendEntry, parseLedger or checkChanges.

T3. src/core/book/approval.ts, readInstruction `text` branch.
- Before the blank test, add `if (!input.text.isWellFormed()) return required("the approval holds an unpaired surrogate", { field: "approval" });`. It takes the default PASS_HINT, with no `file` and no `line`.
- Update the doc comment's order line: no input; the file read; the fatal UTF-8 decode, or for text the well-formed test; then the blank test.
- Nothing else in the file changes. The file branch needs no change: the fatal decoder cannot produce a lone surrogate.

T4. docs/commands.md, two lines.
- Approval check item 3 becomes: "3. `--approval` that holds an unpaired surrogate (only a caller inside the process can pass one; a Linux or macOS argv cannot) or only whitespace: `APPROVAL_REQUIRED` with `field: approval`, no `file` or `line`." The sentence "Messages never hold the instruction." already covers the fixed message.
- In the guarded-writer paragraph (the one with "Nothing is written before every check passes."), add after that sentence: "The ledger entry is built and read back before the first file is written. If the ledger read would refuse it (a string holding an unpaired surrogate, which only a caller inside the process can build), the write stops with `INTERNAL_ERROR` (exit 1) and the book is unchanged."
- Then run `npx prettier --check docs/commands.md`.

T5. Tests (3 new files) and the gate.

test/core/book/writer-roundtrip.test.ts (new; core writer; set up like writer-approval.test.ts: makeBook, snapshot, ledger, NOW, HOST; `lone = String.fromCharCode(0xd800)`):
- W1 (F-1, path; M4 (2)).
  - Given makeBook(), its snapshot, `git status --porcelain`, the ledger file bytes and readLedger(root).
  - When applyChanges writes `notes/a${lone}.md`.
  - Then it throws a TypeError with exactly the fixed message. snapshot, `git status --porcelain` and the ledger bytes are unchanged, and `.capdesk/lock` is absent.
  - And readLedger(root) does not throw and equals the entries from before.
  - And then applyChanges writes `notes/a.md` with ok true, `entry.seq` is the last seq + 1, and readLedger has one more entry.
- W2 (before the first byte).
  - Given a change set with `notes/ok.md` and `notes/z${lone}.md` (ok sorts first, so a check inside the loop would already have written it).
  - When applyChanges runs.
  - Then it throws the same TypeError, `notes/ok.md` does not exist, and the snapshot is unchanged.
- W3 (another field).
  - Given `ctx.command = "test " + lone` and a valid path.
  - Then the same throw, the book is unchanged and the ledger is readable.
- W4 (approval instruction, the backstop behind T3).
  - Given writeChangeSet(root, ctx, one valid file, true, `{ instruction: "ok " + lone + " end", items: [], mode: "chat" }`), called directly because readInstruction would refuse it first.
  - Then the same throw and the book is unchanged.
- W5 (approval item id).
  - Given a gated ctx with input `{ text: "yes" }` and items returning `[{ kind: "policy", id: "sha256:" + lone }]`.
  - When applyChanges runs.
  - Then the same throw, the book is unchanged and the lock is released.
- W6 (trap: no over-refusal).
  - Given the path `notes/a\u{1f600}.md`, a well-formed pair.
  - Then ok true, and readLedger's last entry has that path.
- W1-W5 fail on the merge commit before T2: they write, or the next read throws. W6 passes before and after.

test/core/book/approval-surrogate.test.ts (new; readInstruction unit):
- A1. Given `{ text: "ZQXJ" + lone }`, `{ text: String.fromCharCode(0xdc00) }`, `{ text: String.fromCharCode(0xdc00) + String.fromCharCode(0xd83d) }` (a reversed pair) and `{ text: " \t" + lone }`, one case each. When readInstruction runs, then the result is `toEqual({ ok: false, error: { code: "APPROVAL_REQUIRED", message: "the approval holds an unpaired surrogate", field: "approval", hint: "pass the owner's instruction with --approval <text> or --approval-file <path>" } })`, and the message and the hint do not contain "ZQXJ". (4)
- A2 (trap). Given `{ text: "yes \u{1f600}" }`, then `{ ok: true, instruction: "yes \u{1f600}" }`, exactly. (1)
- A1 fails before T3; A2 passes before and after.

test/cli/approval-surrogate.test.ts (new; through run() with REGISTRY = [...DEFAULT_COMMANDS, gatedCommand, ungatedCommand] from test/helpers/approval-commands.ts, set up like test/cli/approval.test.ts):
- C1 (M4 (2) and (3), --json).
  - Given makeBook() and its snapshot.
  - When run is called with `["test","gated","--approval","ZQXJ " + lone + " end","--book",root,"--json"]`.
  - Then code 2, and errors map to exactly `[{ code: "APPROVAL_REQUIRED", field: "approval" }]`, with no file or line.
  - The message is "the approval holds an unpaired surrogate" and does not contain ZQXJ.
  - stdout does not match `/\\ud[89a-f][0-9a-f]{2}/i`.
  - The snapshot is unchanged, and readLedger(root) does not throw and equals the entries from before.
  - And the next run with `--approval yes` gives code 0, `data.seq` is the last seq + 1, and the last ledger entry's approval.instruction is "yes".
  - Red before T3: the first run exits 0, and the second exits 1 with INTERNAL_ERROR once T2 is absent.
- C2 (text mode). The same argv without --json gives code 2, exactly one `capdesk:` line on stderr holding the fixed message and `field: approval`, no U+FFFD and no ZQXJ in stdout or stderr.
- C3 (the approval file).
  - Given a work dir with approval.txt holding the bytes [0x5a,0x51,0x58,0x4a,0xed,0xa0,0x80].
  - When run is called with `--approval-file approval.txt`.
  - Then code 2, and the one error is APPROVAL_REQUIRED with file "approval.txt", message "the approval file is not valid UTF-8" and hint "save the approval file as UTF-8".
  - The snapshot is unchanged and readLedger(root) is unchanged.
  - And then approval.txt rewritten as "yes\n" gives code 0 and `seq` + 1.
  - C3 passes before and after: it pins the file route. C1 and C2 fail before T3.

Red first: with the 3 test files added and T2/T3 not yet applied, on the merge commit, W1-W5, A1, C1 and C2 fail. Record the failing names in the implementation note.

## Test integrity
- Declared changes this round: none. The only declared change to an existing test on CAP-072 stays T6 (98d30fd, test/core/positions/version.test.ts), already acknowledged.
- CAP-012's tests need no declared change. None passes a lone surrogate, and the T3 refusal is new behaviour on input none of them uses. The writer change keeps the entry identical: the same fields, the same sha256 from the same bytes, makeEntry sorts.
- CAP-015's tests need no declared change. The lone-account case throws in storeScopedVersion's build, before writeChangeSet.
- Proof:
  - `git diff --name-status <merge-commit>..HEAD -- test` lists exactly `A` for the 3 new files.
  - Existing tests stay byte-unchanged as a result, including the 9 writer* and 3 ledger* files under test/core/book, approval.test.ts, the cli approval files, test/core/positions and test/helpers. Also check `git diff --quiet <merge-commit> HEAD -- test/core/positions test/helpers` exits 0.
  - No skip is added.
- If any existing test goes red because of T2 or T3, stop and report it. Do not edit the test.

## Gate (AGENTS.md Commands, on the final head)
1. `npm ci`
2. `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'` where agent worktrees exist)
3. `npm run typecheck`
4. `npm run build`
5. `npm test` (coverage threshold in vitest.config.ts; expected 2281 + about 15 new tests)
6. `node scripts/check-licences.mjs`
7. `npx prettier --check` on the 6 changed files
8. `npx vitest run --reporter=json --outputFile=<file>`, then N = numPendingTests + numTodoTests, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`. N must equal N0 from the merge commit (0 on both parents).

Each must exit 0. Commits after T1: one `fix(core): ... (CAP-072 M4)` commit for T2-T5, then QE's own commit. Not pushed, not merged.

## Factors
- F1 = 2. Six authored files: writer.ts, approval.ts, docs/commands.md and 3 new tests. The T1 merge brings CAP-012's 23 files but authors none, so they are not counted.
- F2 = 0. Exact files, code, messages, placement and every G/W/T are named. The merge tree is measured.
- F3 = 2. Tags:
  - security: closes F-1 and M4, and adds a refusal at the owner-input trust boundary;
  - data writes: reorders the one book-write path (ADR-0004 step 4);
  - test integrity: `checkpoints.test_integrity: block`, and the merge must keep every existing test byte-unchanged;
  - public interface: a new APPROVAL_REQUIRED refusal on `--approval`.
- F4 = 1. A new mix of known patterns: the pre-write read-back with a fixed TypeError (store.ts:70-77) and readInstruction's own `required()` refusal. No precedent exists in writer.ts itself.
- F5 = 2. Cross-layer: a core writer unit, a core approval unit, and the CLI through run().
- F6 = 2. No signature change, but writeChangeSet is the shared write contract across modules: init.ts:189, applyChanges and applyChangesOrUnchanged, and store.ts:52 through them.
- Sum 9. Rules fired: 6 (8-12 gives senior) and 7 (F3 = 2 gives at least mid). Rules 1 and 2 do not fire. Junior is impossible (security and test integrity tags).

## Scope, floor, dropped
- Floor (never cut):
  - the check runs before the first byte, never in makeEntry or appendEntry;
  - refusal messages are fixed text;
  - book byte-identical and ledger readable after a refusal;
  - next write works;
  - existing tests byte-unchanged;
  - the user-facing refusal is a usage error (exit 2), not INTERNAL_ERROR.
- Dropped:
  - option (ii) as the rule: a pathProblems well-formed check (PATH_REFUSED);
  - a new error code;
  - deep-equal comparison of the read-back entry;
  - any change to makeEntry, appendEntry, parseLedger, canonical.ts, hash.ts or init.ts;
  - Windows argv handling (UNKNOWN - verify, not a supported platform);
  - Security's N-2 reviver prefilter;
  - the doctor's ledger diagnosis (CAP-008/CAP-009).

## Merge order (consequences for the Orchestrator)
- After T1, CAP-072's branch contains CAP-012 (105f7f0). CAP-072 can merge to main only after CAP-012 has merged at 105f7f0. Then CAP-072's merge carries only its own commits.
- If CAP-012 gets any new commit before it merges (for example a UAT fix), CAP-072 must merge the new CAP-012 head again and re-run the gate before its own merge.
- CAP-063, CAP-070 and CAP-071: no overlap with writer.ts, approval.ts or the approval section of commands.md (unchanged from plan d9a59990).

## After the engineer
QE delta on the new head. Then a Security delta re-check of F-1 and M4: the round-trip placement, the readInstruction refusal, and the docs line. Security also confirms R-066-1 stays closed with CAP-012 present.

I edited no board, ticket, queue or code, and committed nothing. The Orchestrator writes the ticket's `## Tech Lead plan` update from this note: level senior, adapter grugops-software-engineer-senior, sum 9, this note's id.
