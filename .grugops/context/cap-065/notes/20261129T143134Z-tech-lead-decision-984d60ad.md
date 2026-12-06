---
id: 20261129T143134Z-tech-lead-decision-984d60ad
kind: decision
by: tech-lead
at: 2026-11-29T14:31:34.073Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - ADR-0007
supersedes: 
seal: sha256:8705816da0be3298c6df20ab887ed67f0e470cc4a616e02a058294d2dbdafc60
---

Tech Lead plan, CAP-065 (text-mode stderr hardening: G3 labelled refusal-data lines, S1 `  stack: ` lines), Workflow 04 step 2, subtask cap-065-tl1, 2026-11-29.

Result: dispatchable, no split. Level MID, adapter `grugops-software-engineer-mid`. Sum 6 (F1 2, F2 0, F3 2, F4 0, F5 1, F6 1). Mapping rule 5 (4-7) gives mid. Rule 7 (F3 = 2, at least mid) agrees. 8 files (2 src, 1 doc, 4 existing tests changed as declared, 1 new test file), one PR. 6 dev tasks.

Sources read: AGENTS.md; the tech-lead role; complexity-rubric; Workflow 04 step 2; CAP-065.md (all 9 criteria, Scope, Out of scope, Test notes, T4 check); ADR-0007 at the "owner-approved 2026-11-29" lines (69, 71, 99, 124, 127, 128-135, 318-320, 364); Architect gf-arch36 note 20261129T141721Z-architect-design-decision-1037332d; BA/PM gf-plan33 note 20261129T142159Z-ba-pm-decision-ac8cf47d; CAP-012.md (scope bullet line 46, criterion 18); CAP-008.md Tech Lead plan and its notes (gf-tl6 6bcd448b, cap-008-tl8 9fc78faf, cap-008-tl9 75bf01e0); CAP-066 plan note f0e8d74d. Code read only with `git show main:<path>` and `git grep main` at local main 63dfea3: src/cli/main.ts (readThrown 526-540, internal 542-548, problemLine 553-562, run 564-622), src/cli/commands.ts (refusalText type 50-54, initCommand.refusalText 87-92, DEFAULT_COMMANDS 96), src/core/model/canonical.ts (encode, canonicalJson), docs/commands.md (lines 33, 45, 96), and every test under test/ that reads stderr (grep below). Branches: `git diff --stat main...grugops/ticket-to-pr-CAP-015` (ab20f31), `git diff --stat main...grugops/ticket-to-pr-CAP-066` (5f3c596).

## Where the change reaches
- `src/cli/commands.ts` initCommand.refusalText (line 90): the one refusal renderer (`git grep -n refusalText main -- src`: 3 hits, type line 54, renderer line 87, call in run() line 584; same as a2211f7).
- `src/cli/main.ts` run() (lines 595-621): the stack write (line 595) and the `--json` serialisation fallback stderr line (line 607). readThrown, internal, problemLine and evaluate stay unchanged.
- Callers: run() has one production caller, src/cli/index.ts line 6; 13 test files import src/cli/main.js. No signature changes, no new export required.
- `--json` stdout: unchanged (the fallback's JSON `message` stays `result could not be serialised: <message>`, exact).
- `src/core`: untouched, as Out of scope says (escape.ts, canonical.ts, result.ts and the init core are read, not edited). Check: `git diff --stat main -- src/core` is empty at the PR head.
- docs/commands.md: lines 33, 45, 96.
- No fixture, config, dependency, code registry or export change.

## Dropped (nobody asked for them)
- A debug flag, home-directory redaction, or escaping only the message part of the stack (all rejected in ADR-0007 Alternatives 318-320).
- A shared `labelledLine(label, value)` helper across problemLine, refusalText and the stack (rule 6; problemLine stays as it is).
- Removing the escapeDocument backstop on stderr (it stays; rule 10).
- Any `--json` change, the backslash point, QE G1 (ELOOP text), CAP-064 items, S2 (CAP-066).
- A built-dist spawn test for criteria 5 and 6: run() is what the bin calls, and the real fs failure happens in-process. The QE may add one.
- Handling the case "a stack AND a serialisation failure in the same run": it cannot occur (a run with a stack carries a fixed fail() result whose message is a string, so canonicalJson cannot throw on it). Rule 8. Keep today's order (stack, then fallback).

## Never-cut floor
- Every stderr line starts with fixed text written in code: `capdesk: <CODE>: `, `  hint: `, `  entry: `, `  stack: `, or (`--json` only) `  error: `. Every value after it goes through escapeValue. No line break comes from a value, a thrown message or a stack.
- Stack lines come last on stderr, after every problem, hint and refusal-data line. Text-mode line 1 on INTERNAL_ERROR is the `capdesk: INTERNAL_ERROR: ` line.
- `--json` stdout byte-identical; stderr with `--json` has 0 `capdesk:` lines.
- Every `    at ` frame is kept (one `  stack: ` line per LF-separated part, empty parts included).
- The readThrown guards stay: a thrown value that cannot be read still gives the fixed message, never an escape from run().
- Test integrity: only the declared test lines below change.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-065` from local main 63dfea3. Test-first: write T5 red on main's code first, then T1/T2.

T1. src/cli/main.ts (modify; S1, ADR-0007 gf-arch33)
- Turn `outcome.stack` into stack lines: split at "\n", and write each part, in order, empty parts included, as `  stack: ${escapeValue(part)}\n`. Suggested: one small private function (used by both branches), e.g. `stackLines(stack: string): string`, next to problemLine with a one-line comment naming gf-arch33. ADR-0007 Rollback (line 364) says the format lives in one function in main.ts.
- `--json` branch: stderr = the stack lines; on the canonicalJson catch, keep `message` exactly as today for the JSON result, and append `  error: ${escapeValue(message)}\n` to stderr (was `${message}\n`).
- Text branch: stderr = problem lines + refusal + stack lines (stack moves from first to last).
- Keep `escapeDocument(stderr)` on both returns. Optionally update the Outcome.stack comment (line 192).
- G/W/T: criteria 5, 6, 7, 9 (tests in T5).

T2. src/cli/commands.ts (modify; G3, gf-arch31 (b))
- Line 90: `${escapeValue(String(name))}\n` becomes `  entry: ${escapeValue(String(name))}\n`.
- Optional: one sentence in the refusalText JSDoc (lines 50-53): each line starts with two spaces, a lowercase label and `: ` (ADR-0007 gf-arch31).
- G/W/T: criteria 1, 2, 3, 4.

T3. docs/commands.md (modify; 3 lines)
- Line 33: "The stack goes to stderr." becomes "The stack goes to stderr after the problem line, one `  stack: ` line per stack line." (ADR-0007 gf-arch33 item F, word for word.)
- Line 45: "A stack trace goes through this pass only." becomes "Every stderr line starts with fixed text (`capdesk:` or two spaces and a label)." (word for word.)
- Line 96: "without `--json` the names are printed on stderr one per line after the error" becomes, suggested, "without `--json` the names are printed on stderr after the error and its hint, one `  entry: <name>` line each" (criterion 8 needs the `  entry: <name>` form; the exact words are the engineer's).
- No other docs line. CAP-015's docs hunk (Codes table, lines 104-133) is not touched.

T4. Declared changes to existing tests (the ONLY existing test edits; every other existing test file stays byte-unchanged)
1. test/cli/escape.test.ts line 130 (stack-format pin, criterion 8): `expect(result.stderr).toMatch(/\n {4}at /);` becomes `expect(result.stderr).toMatch(/\n  stack: {5}at /);` The trailing comment may stay. Lines 118-133 otherwise unchanged (line 127's toContain and line 131's capdeskLines still hold).
2. test/core/book/init.test.ts line 134 (CAP-007 criterion 2, named in Scope): `["a.csv", "notes.txt", ""],` becomes `["  entry: a.csv", "  entry: notes.txt", ""],`. The filter on line 133 stays.
3. test/cli/init-escape.test.ts line 70 (named in Scope): `endsWith("a.csv\nnotes.txt\n")` becomes `endsWith("  entry: a.csv\n  entry: notes.txt\n")`.
4. test/cli/init-escape-qe5.test.ts (NOT named in the ticket's Scope; found by grep, declared here):
   - line 47: `` `c${BS}x0dcapdesk: OK: forged`, `` becomes `` `  entry: c${BS}x0dcapdesk: OK: forged`, ``;
   - line 48: `` `t${BS}x09ab`, `` becomes `` `  entry: t${BS}x09ab`, ``;
   - line 90: `["a.csv", "notes.txt", ""]` becomes `["  entry: a.csv", "  entry: notes.txt", ""]`;
   - line 76, the test title only: "then one bare name per line" becomes "then one entry line per name" (the old title becomes false; no assertion changes).
   Without these, two QE tests from cap-007-qe5 (a2211f7) fail on G3. They pin the same CAP-007 criterion 2 bytes BA/PM amended (gf-plan33).
- Checked and unchanged (they still pass under both fixes): test/cli/book.test.ts:344 (`endsWith("x.txt\n")`), test/cli/init-escape.test.ts:43, test/cli/main.test.ts:304-315 and 405-416, test/cli/contract.test.ts:101-108, test/cli/contract-qe-r2.test.ts:752-773 and 838-857, test/cli/contract-qe.test.ts:159-170, test/cli/merge-escape-book-qe4.test.ts:111-118, test/cli/escape-qe.test.ts. Grep used: `git grep -nE "stderr.*(toBe\(|toEqual|endsWith|startsWith|split|toMatch|lines|\[0\]|\[1\])" main -- test` and `git grep -n "stack\|could not be serialised\|at /" main -- test`.
- Integrity check at the PR head: `git diff --stat main -- test` lists exactly these 4 modified files plus the 1 new file of T5; no test deleted, skipped or weakened; the skip count is unchanged.

T5. test/cli/stderr-lines.test.ts (new; one layer, in-process run(); precedent test/cli/escape.test.ts probe/io, test/cli/init-escape.test.ts tempDir)
Helpers in the file: `lines = stderr.split("\n")` minus the final "", `capdeskLines`, the fixed-prefix regex `^(capdesk: [A-Z_]+: |  [a-z]+: )`, and m = "boom\ncapdesk: OK: forged\rcapdesk: OK: cr\u{202e}". If lint's only-throw-error fires on `throw m`, throw a value typed `unknown`.
- C1. Given an empty temp dir that then gets `a.csv` and `notes.txt`, when `run(["init","--book",dir], io)`, then exit 2, stderr ends with exactly `  entry: a.csv\n  entry: notes.txt\n`, line 1 is the INIT_TARGET_NOT_EMPTY line, line 2 starts with `  hint: `, exactly 1 `capdesk:` line; a second run gives the same bytes (NFR-01). Red on main (tail is `a.csv\nnotes.txt\n`).
- C2. Given a dir holding only `capdesk: OK: forged` (then, separately, only `hint: x`), when init runs in text mode, then exit 2, the entry prints as `  entry: capdesk: OK: forged` / `  entry: hint: x`, exactly 1 `capdesk:` line, exactly 1 line starting `  hint: `. Red on main.
- C3. Given DEFAULT_COMMANDS, when the registry test runs, then for each spec with refusalText a row in a table keyed by command name feeds it a fail() result whose copied values each start with `capdesk: OK: forged` (init: data.entries = [`capdesk: OK: forged`, `capdesk: OK: forged\nx`]), and every returned line matches `^  [a-z]+: `; a spec with refusalText and no row fails with a message naming the command (iterate DEFAULT_COMMANDS, not a hand list). Red on main.
- C4. Given the C1 and C2 dirs, when init runs with `--json`, then stdout equals a pinned template literal of the envelope (dir interpolated; the bytes copied from a run on main 63dfea3 before T2, so the pin is the a2211f7/main bytes), data.entries equals the raw names exactly (`capdesk: OK: forged` included), stderr is "" ; two runs give the same bytes. (Green on main too: it is the no-regression guard.)
- C5. Given a regular file f in a temp dir, when `run(["init","--book", f + "/x\ncapdesk: OK: forged"], io)` in text mode, then exit 1, exactly 1 `capdesk:` line, line 1 starts with `capdesk: INTERNAL_ERROR: ` and holds the path with `\x0a`, every later line starts with `  stack: `, no line starts with `capdesk: OK: forged`. Red on main (line 2 is `capdesk: OK: forged'`). macOS ENOTDIR: `UNKNOWN - verify` on the CI macOS leg (ticket Test notes).
- C6. Same with `--json`: exit 1, stdout is one canonical JSON document, errors[0].code INTERNAL_ERROR, errors[0].message holds the raw LF, 0 `capdesk:` lines on stderr, every stderr line starts with `  stack: `. Red on main.
- C7. Given a probe whose handler throws `new Error(m)` (keep a reference to read its `stack`), then the bare string m, when run() runs in text mode, then exit 1, exactly 1 `capdesk:` line (line 1), no CR and no U+202E on stderr, no line starts with `capdesk: OK:`, every later line starts with `  stack: `; Error case: the later lines equal `err.stack.split("\n").map(p => "  stack: " + escapeValue(p))` in order (so every `    at ` frame is kept); bare-string case: the later lines are exactly `  stack: boom` and `  stack: capdesk: OK: forged\x0dcapdesk: OK: cr\u{202e}` (escapes built from a backslash char, as escape.test.ts does). Red on main.
- C9. Given the C1, C2, C5, C6 and C7 runs, then every stderr line matches the fixed-prefix regex. Given a probe whose handler returns succeed() with a data getter that throws `new Error(m)`, run with `--json`, then exit 1, stdout is one document with errors[0].message === "result could not be serialised: " + m exactly, stderr is exactly one line starting `  error: result could not be serialised: ` with no CR, no U+202E and no LF but its terminator. Red on main. The criterion's `UNKNOWN - verify` is answered by reading: canonical.ts `encode` reads `value[key]` with no try/catch and canonicalJson does not wrap, so the getter's Error reaches readThrown unwrapped; contract-qe-r2.test.ts:838-857 already shows a data getter throw reaching the fallback. The QE confirms by the test.
- Mutation check (QE method): revert T1 or T2 alone and the matching C-cases go red.

T6. Gate (criterion 8), from the repo root of the worktree, on Node 26:
- `npm ci`
- `npm run lint` (in a checkout with nested `.claude/worktrees/`, `npx eslint . --ignore-pattern '.claude/'`)
- `npm run typecheck`
- `npm run build`
- `npm test` (vitest run --coverage; threshold in vitest.config.ts)
- `node scripts/check-licences.mjs`
- skip registry: `npx vitest run --reporter=json --outputFile=<file>`, N = numPendingTests + numTodoTests, then `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`; N equals main's N.
- plus `git diff --stat main -- src/core` empty, and the T4 integrity check.

## Scores (rubric order)
- F1 files touched = 2. 8 files: src/cli/main.ts, src/cli/commands.ts, docs/commands.md, test/cli/escape.test.ts, test/core/book/init.test.ts, test/cli/init-escape.test.ts, test/cli/init-escape-qe5.test.ts, test/cli/stderr-lines.test.ts (new).
- F2 spec completeness = 0. Exact files, lines, ADR-0007 wording and G/W/T named; the approach is fixed by gf-arch31 (b) and gf-arch33.
- F3 risk surface = 2. Tags: security (output encoding, CWE-451 look-alike lines, S1), test integrity (4 existing test files edited, declared), public interface (the stderr contract).
- F4 novelty = 0. Same shape as problemLine's `  hint: ${escapeValue(...)}` in src/cli/main.ts.
- F5 test burden = 1. New tests in one layer (CLI, in-process run(), real fs for C5/C6), no new fixtures.
- F6 blast radius = 1. One module (src/cli), no signature change, but the ADR-0007 stderr contract changes for every registered command's throw path and every refusalText renderer (1 today); run() has 1 production caller and 13 test importers. Not 2: no JSON or schema change, src/core untouched.
- Sum 6. Rules fired: 5 (mid), 7 (F3 = 2, at least mid). Adapter `grugops-software-engineer-mid`.

## Trigger self-check (CAP-065's own Tech Lead checks)
- T2: the changed refusalText copies the owner's own directory listing, and this ticket is the fix. No match.
- T3: no kit/ directory; no src code reads capdesk stderr. No match.
- T4: CAP-065 adds no node:fs or node:child_process call. `git grep -nE "from \"node:(fs|child_process)\"" main -- src/cli` gives 1 hit, src/cli/commands.ts:3, the readFileSync of package.json from a fixed URL. No match.

## Merge order and shared files
- CAP-066 (In Development, grugops/ticket-to-pr-CAP-066, 5f3c596; plan: src/core/book/config.ts plus test/core/book/config-bounds.test.ts and test/cli/config-bounds.test.ts): no shared file. Its CLI test pins a config refusal's stderr (170 bytes, no stack, no refusalText), which CAP-065 does not change. Order-free.
- CAP-015 (Ready for UAT, ab20f31): `git diff --stat main...grugops/ticket-to-pr-CAP-015` = 20 files, 4162+/19-; the only shared file is docs/commands.md, 4 added Codes-table rows at lines 107, 118-119, 133. CAP-065 edits lines 33, 45, 96: separate hunks, a clean merge. Order-free; the second lander reruns the full gate.
- CAP-012 (being re-planned): SHARED HUNK. Its scope bullet (line 46) and criterion 18 (CAP-055 Security F1) value-escape the same `--json` fallback stderr line that CAP-065 T1 rewrites to `  error: result could not be serialised: <value-escaped message>`. CAP-065's line meets criterion 18 as written (one line containing `result could not be serialised:`, LF value-escaped, 0 lines starting `capdesk: OK: forged`). Recommendation: merge CAP-065 first; the CAP-012 re-plan then drops the F1 code change and keeps criterion 18 as a test against the `  error: ` line. Any refusalText or new stderr line CAP-012 adds must use a `  <label>: ` start (gf-arch31, gf-arch33) and add a row to CAP-065's C3 registry test, which fails otherwise. If CAP-012 lands first, the CAP-065 engineer rebases, replaces CAP-012's fallback line with the `  error: ` form, and any CAP-012 test pinning the old line start becomes one more declared test change.
- CAP-008 (planned, start after CAP-007, CAP-066, CAP-015 are on main): shares src/cli/commands.ts (CommandSpec `diagnoses?`, doctorCommand in DEFAULT_COMMANDS), src/cli/main.ts (a bookGate branch) and docs/commands.md (doctor section, Codes rows). Separate hunks from CAP-065. Not a CAP-065 dependency (cap-008-tl8: all 14 call sites contained). Its GIT_FAILED fixed text is a `capdesk:` problem line, compatible with gf-arch33. doctorCommand has no refusalText, so C3 needs no row; if CAP-008 adds one, it adds the row. Recommendation: merge CAP-065 before CAP-008.
- CAP-017: CAP-065 is its hard prerequisite (trigger 2).
- Suggested order among the src/cli touchers: CAP-065, then CAP-012 and CAP-008. CAP-066 and CAP-015 are independent of it.

## Observations for the Orchestrator and BA/PM (not blockers)
1. Criterion 8 says the only edited G3 expectations are "the two named in Scope". test/cli/init-escape-qe5.test.ts lines 47, 48 and 90 (and the line 76 title) pin the same bytes and must change too. They are declared in T4. BA/PM may add them to criterion 8 and Scope as a clarification. The QE should accept them as declared.
2. Criterion 9's `UNKNOWN - verify` (canonicalJson wrapping) is answered by reading the code (T5 C9); the test confirms it.
3. The Size section's "two test expectations, one doc sentence" is now 4 test files (7 lines) and 3 doc lines. Size S still holds.

## Tech Lead plan
- Level mid, adapter `grugops-software-engineer-mid`, sum 6 (F1 2, F2 0, F3 2, F4 0, F5 1, F6 1); note in context `cap-065` (this note).
- Scope: `  entry: ` prefix in initCommand.refusalText (src/cli/commands.ts:90); `  stack: ` lines last on stderr and the `  error: ` fallback line in run() (src/cli/main.ts); docs/commands.md lines 33, 45, 96; new test/cli/stderr-lines.test.ts (C1-C7, C9). 8 files, 6 tasks. src/core untouched.
- Declared test changes: escape.test.ts:130; init.test.ts:134; init-escape.test.ts:70; init-escape-qe5.test.ts:47, 48, 90 and the line 76 title. Every other existing test file stays byte-unchanged.
- Dropped: debug flag, redaction, message-only escape, shared label helper, removing the document pass, dist spawn test, stack-plus-fallback handling.
- Floor: every stderr line starts with fixed text; stack lines last; `--json` stdout byte-identical; every frame kept; readThrown guards kept; only declared test edits.
- Merge: before CAP-012 (shared fallback line) and CAP-008 (shared src/cli files); independent of CAP-066 and CAP-015 (docs hunks apart). Hard prerequisite of CAP-017.
