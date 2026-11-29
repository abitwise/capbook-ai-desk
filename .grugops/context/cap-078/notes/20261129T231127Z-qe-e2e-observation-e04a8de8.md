---
id: 20261129T231127Z-qe-e2e-observation-e04a8de8
kind: observation
by: qe-e2e
at: 2026-11-29T23:11:27.538Z
verified_by: 
confidence: high
refs:
  - CAP-078
supersedes: 
seal: sha256:04d13f0a1ee112c965688f7459544629b0390d98daa7cc528974ae894263045c
---

QE/E2E result for CAP-078 (subtask cap-078-qe), 2026-11-29. Branch grugops/ticket-to-pr-CAP-078. Reviewed head 1a3bd62 on 876970c. New head 34f0428 adds one QE test-only commit. Inputs: Tech Lead 50d9ce89 (Security review list), engineer 028628d9, Orchestrator e9e0f9c7, Security cap-076 1013fb7b (R-076-2). Linux, Node v26.12.1.

## Result: PASS. No BLOCKED_NEEDS_FIX. Gaps are INFO only.

## Criteria against tests
- C1: test/core/book/ledger-not-json.test.ts has 6 cases (a, b, c at lines 1 and 2). Each asserts the exact text, not a SyntaxError, cause undefined, and no marker in any own property. Met.
- C2: same file, readLedger on a makeBook book with line 2 = case (a). Asserts the exact text and no marker in message or stack. Met.
- C3: test/cli/ledger-not-json.test.ts uses the test-only `ledger write` command. Text and --json each give exit 1, INTERNAL_ERROR, the exact text and 0 markers. The book snapshot (files, HEAD, commit count) and the ledger bytes are unchanged, and there is no lock. Met.
- C4: the guards ("" gives [], a valid 3-line ledger, the unterminated text) and every existing test pass unedited. Met.
- Red first, re-checked by me: the 2 new test files on a git archive of 876970c's tree give 9 failed and 3 passed. The 3 passes are the C4 guards.

## QE tests added (commit 34f0428, 2 new files, no src or existing test edited)
- test/core/book/cap078-qe.test.ts, 72 cases. 16 shapes at lines 1, 2 and 3 of a 3-line chain:
  - truncated JSON; a bare word; a bare JSON string; an invalid \x escape and an invalid \u escape;
  - a lone surrogate escape followed by a syntax error;
  - a raw NUL inside a string and one outside any string;
  - a 2 MB line with the marker first, and a 2 MB valid string with the marker as a tail;
  - an array and an object nested 100000 deep (RangeError from the reviver), and an unclosed nest;
  - a non-JSON line ending in CR; a JSON array; a marker-key object.
  - Also 7 plain non-entries (42, null, true, [], {}, an empty line, a whitespace-only line) at lines 1 and 3.
  - Also: a BOM before line 1; CAP-072's lone surrogate escape in a value (line 2) and in a key (line 3), where the same line without the surrogate parses; the first bad line wins whichever kind each is; one bad line with no LF still gives `the last line is not terminated`.
  - readLedger on raw bytes: 4 invalid UTF-8 leads (FF FE, C3 28, C0 80, ED A0 80) before the marker on line 2; a UTF-8 BOM before genesis (line 1); `QQSECRET-CRLF\r` on line 2.
  - Every case asserts all of these: the exact `ledger: line <n> is not an entry`; the prototype is Error.prototype; the own properties are exactly [message, stack] with no symbols and no `cause`; stack line 1 is `Error: <text>`; every other stack line is a `    at ` frame; the marker is absent.
- test/cli/cap078-qe.test.ts, 16 cases. 8 shapes (bare word, truncated, invalid escape, NUL, invalid UTF-8, 2 MB line, 100000-deep array, CR) each run through a test-only applyChanges command and a test-only applyChangesOrUnchanged command, in text mode and --json. Each run asserts all of these:
  - exit 1 and 0 markers in stdout plus stderr;
  - text mode: stdout is empty, and the only non-stack stderr line is `capdesk: INTERNAL_ERROR: ledger: line 2 is not an entry`;
  - --json: errors equal [{INTERNAL_ERROR, the text}];
  - in both modes the stderr stack lines are `  stack: Error: <text>` followed only by `  stack:     at ` frames;
  - no notes/a.txt, no lock, the same ledger bytes, and an equal snapshot (files, HEAD, commit count).
  - Afterwards the ledger is put back to genesis and the same command exits 0, which proves the lock was released.
- Red on 876970c: 51 of 72 core cases and 16 of 16 CLI cases fail. The 21 core passes are the paths that already gave the fixed text before the fix (plain JSON non-entries, the bare JSON string, array, object, the reviver surrogate path, the no-LF guard). They are green on both trees, so they guard against regression.

## Security review list (Tech Lead 50d9ce89), as run
1. No SyntaxError or RangeError text is in the thrown value: message, stack, cause, any own property or symbol. The CLI stack lines carry no ledger byte.
2. The try wraps only JSON.parse (diff read). The CAP-072 reviver path keeps its text and line (value and key cases).
3. A RangeError at reviver depth is confirmed by probe at depths 1e4, 1e5 and 1e6, and for a 1e5-deep object. Without the reviver, V8 parses those depths. It now becomes `not an entry`: still a refusal with fixed text. Before the fix the text was `Maximum call stack size exceeded`, with no ledger bytes. No other throw is hidden: the reviver only sets a flag.
4. NFR-10 holds for every CLI shape on both write paths: nothing is written, no lock remains and nothing is committed.
5. writer readsBack (M4) is unchanged. writer-roundtrip*.test.ts and approval-surrogate-qe pass unedited.
6. NFR-14: 0 ledger bytes, in text mode and --json. R-076-2 can be closed as fixed.

## Gaps (INFO, pre-existing, unchanged by CAP-078, the same on 876970c and HEAD by probe)
- G1 INFO: a CRLF ledger whose lines are valid entries parses as valid entries, because JSON treats CR as whitespace. A line with leading spaces parses too. So the ledger is not byte-canonical on read. Doctor (CAP-008) owns the canonical-line check, if it is wanted.
- G2 INFO: invalid UTF-8 inside a string of an otherwise valid entry is read as U+FFFD by readFileSync utf8 and is accepted as an entry. Not a leak. Doctor's concern.
- G3 INFO: the bare catch also maps a stack-overflow RangeError when the caller's own stack is near full, so such a valid line would read as `not an entry`. Not reachable on today's call paths. It fails closed.
- G4 INFO (test env): a full-suite run under load hit the known 5 s timeout in test/cli/approval-qe.test.ts "exactly 1048576 bytes". That test is unrelated to this change. It passed alone in 4.5 s and is the same flake as recorded in the cap-064 and cap-008 QE notes.

## Gate (worktree, head 34f0428)
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0. 138 files; 2878/2878 passed (2790 + 88 QE), 0 failed, 0 skipped. Coverage: statements 98.45%, branches 95.33%, functions 100%, lines 98.81%. Threshold met.
- typecheck exit 0; `npx eslint . --ignore-pattern '.claude/'` exit 0; build exit 0; check-licences exit 0; prettier was run on the 2 new files.
- Skip check: JSON reporter N = 0 (numPendingTests + numTodoTests). skip-integrity `--skip-count 0`: "No findings", exit 0. That JSON run had 1 failure, the G4 timeout.
- Nothing was left running. Scratch files are under the session scratchpad with the qe78- prefix. The board, tickets and queue were not edited, and nothing was pushed.
