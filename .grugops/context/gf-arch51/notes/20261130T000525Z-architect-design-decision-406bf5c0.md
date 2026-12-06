---
id: 20261130T000525Z-architect-design-decision-406bf5c0
kind: decision
by: architect-design
at: 2026-11-30T00:05:25.139Z
verified_by: 
confidence: high
refs:
  - CAP-079
  - CAP-084
  - ADR-0007
supersedes: 
seal: sha256:31f5ed556ed994c40e710eb1a86d4a5215b30fc27fc04fc56f31c90856f17138
---

Architect/Design, subtask gf-arch51, 2026-11-30. Rulings on the two ADR-0007 design points that block CAP-079 (R-076-1) and CAP-084 (R62-3). Code read at local main d9339e0, plus the unmerged renderers on grugops/ticket-to-pr-CAP-062 (8660e95, `positionsDiffCommand.text`) and grugops/ticket-to-pr-CAP-010 (dddab88, `policyRefusalText`). Inputs: tickets CAP-079 and CAP-084; Security/NFR 1013fb7b (cap-076) and 5e1168e7 (cap-062); QE 9b6af4e8 G3; Orchestrator fb8a737c and f9cf5371; owner-decisions 06e86e8b item 3 and f7cb9da2 item 2. ADR edited: memory-bank/50-decisions/ADR-0007-cli-contract-m0.md, CAP-084 only. No ticket, board, queue or code edited. Nothing committed.

# 1. CAP-084 (R62-3): RULED, within the rules. ADR-0007 lines added, marked (gf-arch51)

## Ruling
Without `--json`, a renderer line that holds more than one `label: value` field writes each free-text value in a new quoted form. Patterned values stay bare. One-value lines, problem lines and `--json` do not change.
- Free text: a value whose schema allows any of `,` `:` `"` `\` or a space. In M0 that is account ids (ADR-0006 gf-arch25), sleeve ids, and the instrument ids of the policy file and of the `SLEEVE_IN_USE` pairs (no ADR-0006 pattern, per the CAP-010 schema comment). Bare: the position-row instrument (`^[A-Z0-9][A-Z0-9._-]*$`), currency, decimal strings, dates, version ids, codes and numbers. Security 5e1168e7 confirms these patterns for the diff.
- Quoted form of `v`: `"` + escapeValue(v with each `\` written `\\` and each `"` written `\"`) + `"`. `\` and `"` are written first. The value escape's own `\xNN` and `\u{…}` backslashes are not doubled. A value is always quoted, even when it needs no quotes, so there is one form.
- Inside the quotes, the only backslash sequences are `\\`, `\"`, `\xNN` and `\u{…}`, so a quoted value reads back exactly. The gf-arch15 Not reversible rule is unchanged for unquoted values, and the owner-approved backslash residual (gf-arch31) still holds there. The document pass changes no byte of a quoted value.
- Where, in M0:
  - `positions diff`: `account` is quoted on every line, on both sides of `from -> to`. Its other fields stay bare.
  - `SLEEVE_IN_USE` pairs: both values are quoted, `  instrument: "<id>", sleeve: "<name>"` (amends gf-arch42, an Architect line).
  - A later multi-field renderer follows the rule. Its Tech Lead plan names each quoted slot.
- Not changed:
  - `  entry: <name>` (gf-arch31, owner-approved), `  default applied:`, `head:`, `file:` and `initialised a book in`: each line has one value, and the value ends the line.
  - The problem line `capdesk: <CODE>: <message> (file: …, line: …, field: …)`, published in docs/commands.md and pinned by about 40 test lines on main. This is an accepted LOW residual. `field` input text is cut at 64 code points, `file` is the caller's own argument or a book-relative path, the line starts with fixed text, it carries no figure, and JSON is exact.
  - Exact commands (gf-arch18), markdown blocks (ADR-0002 rule 4) and `--json`.
- Where the code goes: a quoting function next to `escapeValue` in src/core/model/escape.ts. The escape set is unchanged, so ADR-0002 is not amended. The library result and `--json` are unchanged.

## Why this is within the rules
Text forms are Architect rules: gf-arch22 Text form and gf-arch42. Neither renderer is on main d9339e0. CAP-062 is batch 15 and CAP-010 is unmerged. So no published output and no owner-approved line changes. "No change" was rejected because the diff prints figures the owner acts on, and the fix is one function and two renderers.

## Measured (gf-arch51)
A scratch script outside the repository used main's escape.ts on Node v26.12.1 under timeout 300 with --max-old-space-size=4096. Every vector in the ADR quoted as written and read back exactly. 20,000 generated values over `" \ , : space { } u x 0 LF U+202E U+0085` gave 0 round-trip failures and 0 bytes changed by escapeDocument.

## Engineer tasks (CAP-084)
T1. Add `quoteValue(s)` to src/core/model/escape.ts, with unit tests for the ADR vectors: `C, instrument: FAKE, quantity: 999`, `A1`, `a"b`, `a\b`, `C\`, the four characters `\x0a`, a value holding LF, U+202E, and the empty string.
T2. In the `positions diff` text renderer (src/cli/commands.ts `fieldsText`), write `account` with quoteValue, including both sides of a change. Other fields keep escapeValue.
T3. In the policy refusal text (`policyRefusalText`, CAP-010), write both pair values with quoteValue.
T4. Update docs/commands.md where it shows these lines. Update the CAP-062 golden file and any test that pins these exact lines, as declared edits listed by the Tech Lead.
Order: run after CAP-062 and CAP-010 merge to local main. If CAP-010 merges after CAP-084, CAP-010 applies T3 before it merges.

## Criteria wording for BA/PM (replaces the draft criteria)
1. **Given** a diff whose account id is `C, instrument: FAKE, quantity: 999`, **when** `capdesk positions diff` runs in text mode, **then**:
   - each line for that account holds `account: "C, instrument: FAKE, quantity: 999"`;
   - with the one quoted value removed, a positions line holds `instrument:` and `quantity:` exactly once each, and a cash line holds neither.
2. **Given** a policy refusal with a `SLEEVE_IN_USE` pair whose sleeve id is `S, instrument: FAKE`, **when** `policy validate` or `policy set` runs in text mode, **then**:
   - the pair line is `  instrument: "<id>", sleeve: "S, instrument: FAKE"`;
   - with the quoted values removed, the line holds `instrument:` exactly once.
3. **Given** the quoting function and the ADR-0007 gf-arch51 vectors, **then** each vector gives its listed output, and each output parsed back (`\\`, `\"`, `\xNN`, `\u{…}`) equals the input.
4. **Given** the change, **then**:
   - `--json` output is byte-identical to before for every case above;
   - one-value lines (`  entry:`, `head:`, `file:`) and problem lines are byte-identical;
   - CAP-062 criterion 11 still holds;
   - golden files change only on the declared lines;
   - the new tests were seen red first;
   - lint, typecheck, build and test exit 0, and the skip check exits 0 with an unchanged count.

Size: S. Priority: P3. NFR-14 target: 0 text lines in which a free-text value reads as a field label, in the named renderers. NFR-01: one quoted form.

# 2. CAP-079 (R-076-1): OWNER PROPOSAL. Not written into the ADR

## Why it goes to the owner
- It replaces three gf-arch33 lines: "the INTERNAL_ERROR message copies the thrown message", the Stack lines rule (every part of the stack text), and the accepted C2 residual ("fs error messages can hold absolute paths … No redaction").
- The owner made gf-arch33 as an owner rule change, not a delegated one (owner-decisions 06e86e8b item 3). The delegation (f7cb9da2 item 2) never covers accepted security risks.
- The change is a narrowing: it gives less output and closes a residual. Its impact is LOW. Even so, the rules give no Architect path to edit owner-approved lines.
- The ADR's gf-arch51 Status paragraph only points here.

## Proposed rule (the exact ADR-0007 text, once the owner says yes)
Under the gf-arch33 "INTERNAL_ERROR message" bullet add: "(gf-arch51, owner-approved <date>) **A Node system error gets fixed text.**"
- **Detection.** In `readThrown()` (src/cli/main.ts), so `internal()` and the `--json` serialisation fallback both use it. A thrown value is a Node system error when it is an `Error` instance and its `code` and `syscall`, each read once under the existing guard, are both strings. Nothing else is affected: a plain Error, a non-Error, a code with no syscall (for example `ERR_*`), and every throw whose getter throws keep today's path.
- **Text.** The message is `<code>: <syscall> failed`:
  - `<code>` is `code` when it matches `^[A-Z][A-Z0-9_]*$` (the read.ts `errnoOf` rule), else `UNKNOWN` (also as errnoOf);
  - `<syscall>` is `syscall` when it matches `^[a-z][A-Za-z0-9_]*$`, else the words `system call`;
  - examples: `ELOOP: open failed`, `EISDIR: open failed`, `ENXIO: open failed`, `ENOENT: system call failed` (an execFileSync failure, where Node writes `syscall` as `spawnSync git`), `UNKNOWN: system call failed`;
  - no path, and nothing from `message`, `path` or `dest`. Text mode and `--json` carry the same text.
- **Stack, by construction (an exact prefix compare, never a search).** Let `header` be `<name>: <message>`, with `name` and `message` read once as today.
  - If the stack text equals `header`, the stack is the fixed text.
  - If it starts with `header` followed by LF, that prefix is replaced by the fixed text and the rest (the frames) is kept.
  - In every other case (a custom name V8 did not print, `Error.prepareStackTrace`, an overwritten `stack`, a non-string name), the whole stack becomes the fixed text, and its frames are dropped.
  - The gf-arch33 stack lines then apply unchanged: split at LF, `  stack: <part>`, value-escaped, last on stderr. So the first stack line is `  stack: <code>: <syscall> failed`.
  - A multi-line message is covered, because the prefix holds its LFs. This answers gf-arch33's objection: no position inside the stack is searched for, and a mismatch fails closed by dropping the frames, never by printing the message.
- **Accepted residuals (amends gf-arch33's).** Stack frames can still hold the install path (`file://`), and a thrown non-system error's message is still copied. An absolute path from a Node system error's message no longer reaches stdout or stderr.
- **gf-arch33 Alternatives.** The `~` redaction alternative stays rejected because it is a denylist rewrite. Its second reason ("the `--json` message would differ from the library result") is noted as not applying to throws (below).

## Answers to the ticket's open points
- What counts and how it is checked: an Error with string `code` and string `syscall`. Both are shape-checked. A field that fails its check gives a fixed word (`UNKNOWN`, `system call`), and no part of the failing value is printed.
- Book-relative path: rejected.
  - Two `internal()` callers in `run()` (a CLI-core throw and a renderer throw) have no book root.
  - `err.path` can lie outside the book: an `--approval-file`, an input file, the working directory, or `dest` of a rename. A relative form such as `../../x` still shows the layout.
  - Seam if it is wanted later: a book-relative `file` slot (the gf-arch24 data slot), by its own amendment.
  - The frames name the failing function, which with code and syscall is enough for a bug report.
- gf-arch33's library-parity reason does not apply here. Library parity covers the result a command function returns. A throw returns no result: the library caller gets the thrown Error itself, with `code`, `syscall` and `path` exact. The INTERNAL_ERROR problem is built only in src/cli (`internal()`), and `--json` serialises exactly that CLI result, the same as text mode. The fixed text is also not a rewrite of the message: it is built from two shape-checked fields, like any fixed message (gf-arch15). The same correction weakens the second half of the `~` rejection, but its first half (a denylist rewrite) still stands.
- Also corrected: gf-arch33's "In M0 a Node fs error can name only the caller's `--book` path or working directory". It can also name the caller's own `--approval-file` or input file path. The proposal covers every one of these.

## Measured (gf-arch51)
A scratch script outside the repository ran on Node v26.12.1, Linux, under timeout 300 with --max-old-space-size=4096. Temp directories were removed and nothing was left running.
- Real errors:
  - ELOOP (open with O_NOFOLLOW on a link), EISDIR (append open of a directory) and ENXIO (open of a socket) are plain `Error`s with own `code` and `syscall: "open"`;
  - each stack starts with `Error: <message>` + LF;
  - the async fs ENOENT stack is the header alone;
  - execFileSync/spawnSync ENOENT has `syscall: "spawnSync <command>"`;
  - a path holding LF gives a multi-line header that the prefix still matches;
  - in no case did the frames hold the temp path.
- The proposed rule, run as a function:
  - ELOOP and EISDIR under a path holding LF gave `ELOOP: open failed` and `EISDIR: open failed`, with 0 temp-path hits in the message and stack;
  - a forged code `e zzforged` with syscall `open ZZFORGED` gave `UNKNOWN: system call failed`, with 0 marker hits;
  - an overwritten stack gave one stack line, with 0 hits;
  - a spawn-like syscall gave `ENOENT: system call failed`;
  - the macOS EOPNOTSUPP case is `UNKNOWN - verify`.
- No test on main d9339e0 pins Node errno text in an INTERNAL_ERROR message, or builds an error with `syscall`, by git grep. `book-qe3.test.ts` checks only that `ELOOP` appears, which still holds.

## Engineer tasks (CAP-079, only after the owner's yes and the ADR lines)
T1. In src/cli/main.ts `readThrown()`, add the detection, the text and the stack-prefix rule, reading `code`, `syscall` and `name` once each inside the existing guards. Do not change `internal()`'s shape. Do not change ledger.ts or other core files.
T2. Tests: CLI tests for criteria 1 and 3 below, seen red first, reusing the CAP-076 swap seams and the book-qe3 race-write spec, with `<root>` under the OS temp directory. Add unit tests of readThrown for the prefix-match, equal-header and mismatch cases.
T3. Update docs/commands.md where INTERNAL_ERROR is described.

## Criteria wording for BA/PM (replaces provisional criteria 1 and 3; criteria 2 and 4 stay as written)
1. **Given** a write that throws a Node system error at the ledger (ELOOP: the CAP-064 race-write case of book-qe3.test.ts; EISDIR and ENXIO: the CAP-076 swap seams), **when** it runs in text mode and with `--json`, **then**:
   - the exit code is 1 and the code is `INTERNAL_ERROR`;
   - the message is exactly `ELOOP: open failed`, `EISDIR: open failed` or `ENXIO: open failed`;
   - in text mode the first `  stack:` line is `  stack: ` followed by that same text;
   - `<root>` appears 0 times in stdout and stderr.
3. **Given** a thrown Error holding the marker `ZZFORGED` in its message, with string `code` `e ZZFORGED` and string `syscall` `open ZZFORGED` (both fail the shape check), **then** the message is `UNKNOWN: system call failed`, and `ZZFORGED` appears 0 times in stdout and stderr.
   **Given** the same error with a valid `code` and `syscall` but a `stack` overwritten to a text holding `ZZFORGED` that does not start with `<name>: <message>`, **then** stderr holds exactly one `  stack:` line, the fixed text, and `ZZFORGED` appears 0 times.
   **Given** `code` `ENOENT` and `syscall` `spawnSync /x/ZZFORGED`, **then** the message is `ENOENT: system call failed`, with 0 marker hits.
Size S, P3, as the ticket says.

# Open items
- Owner: yes or no on the CAP-079 proposal above. On yes, the Architect records it in ADR-0007 verbatim, marked "(gf-arch51, owner-approved <date>)", and BA/PM rewords CAP-079 criteria 1 and 3 as above. On no, CAP-079 closes as the accepted gf-arch33 residual, which stays LOW until the CAP-065 C2 re-rate trigger fires.
- BA/PM: finalise CAP-084 with the criteria above (Size S). It depends on CAP-062 and CAP-010 merging, or on CAP-010 applying T3 itself.
