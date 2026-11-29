---
id: 20261129T115356Z-architect-design-decision-e7943df6
kind: decision
by: architect-design
at: 2026-11-29T11:53:56.073Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - CAP-065
  - CAP-007
supersedes: 
seal: sha256:f6cddaf3020cf41417a456ffaa6ce51a9bfb3eb3ba679d6c6445de61ae337638
---

gf-arch33, Architect/Design: the S1 stack-format text for ADR-0007, written to go with gf-arch31 option (b). 2026-11-29. This is a PROPOSAL. It changes an ADR-0007 rule ("A stack trace on stderr goes through this pass only", Output, gf-arch15), so it NEEDS THE OWNER'S APPROVAL. I did not edit ADR-0007, CAP-065, CAP-007, the board, the queue or any code, and I made no commit.

Inputs: Security/NFR S1 (context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a); my gf-arch31 proposal (context `gf-arch31`, note 20261129T112036Z-architect-design-decision-d9a73f5d); Compliance C2 and C3 (context `cap-015`, note 20261129T113703Z-compliance-officer-decision-0c8593ba); CAP-065 (Backlog, NOT READY); ADR-0007 Output (gf-arch15, gf-arch21, gf-arch22, gf-arch32). Code read with `git show`/`git grep` only: src/cli/main.ts (readThrown, internal, problemLine, run) at a2211f7; tests under test/cli at a2211f7 (CAP-007), 28371f6 (CAP-015) and afbe11c (main); docs/commands.md at a2211f7. I ran nothing.

## What the code does today (a2211f7)
- `run()` sets `stderr = outcome.stack + "\n"` first, then appends the problem lines, then the refusal text, and puts the whole through `escapeDocument`, which keeps LF. So a thrown message that holds LF starts a stderr line with copied text, and that line comes BEFORE the real `capdesk: INTERNAL_ERROR:` line (S1).
- The `--json` path writes the same stack to stderr. It also has a second site of the same class: the serialisation fallback appends `result could not be serialised: <readThrown(err).message>` + LF to stderr through the document pass only. Its start is fixed text, but an LF in the thrown message would start the next line with copied text. Security found no M0 value that reaches it (CanonicalJsonError quotes keys with JSON.stringify), but under the gf-arch31 rule it must be safe by construction, so this text covers it.
- The INTERNAL_ERROR problem line itself is value-escaped (problemLine), and `--json` carries the message exact.

## Decision: a fixed `  stack: ` label on every stack line, stack after the problem lines, in both modes

1. **Shape.** On INTERNAL_ERROR, `run()` takes the stack text as `readThrown` gives it today (the Error's `stack`; for a thrown non-Error or an unreadable stack, the message). It splits that text at each LF and writes each part as one line: two spaces, `stack: `, then the part through the value escape. One line per part, in order, empty parts included. A V8 frame `    at f (file:1:2)` prints as `  stack:     at f (file:1:2)`. The frames keep their full text, so the stack keeps its diagnostic value.
2. **Order.** Stack lines come last on stderr, after every problem line, hint line and refusal-data line. In text mode the first stderr line is then the real `capdesk: INTERNAL_ERROR:` line.
3. **The message.** The INTERNAL_ERROR `message` keeps copying the thrown message. It is the one problem whose message is not fixed text: an exception to the gf-arch15 data-slot rule, for a bug path, and it is the main diagnostic. Text mode writes it through the value escape, as every problem message is today. `--json` carries it exact (ADR-0002 rule 4). It is not cut. Code under `src` that throws on purpose uses a fixed message (Compliance C3, made general). A Node fs error names the path the code passed, which in M0 is only the caller's `--book` path or working directory (Security's check of every throw site under init).
4. **`--json` mode, same rule.** stdout is unchanged and byte-identical. stderr holds only stack lines and, when serialisation fails, one line `  error: result could not be serialised: <value-escaped thrown message>`. So stderr has no `capdesk:` line in `--json` mode, and every stderr line starts with fixed text.
5. **The rule, in one sentence.** In both modes every stderr line is a problem line (`capdesk: <CODE>: `), a hint line (`  hint: `), a refusal-data line (`  <label>: `, gf-arch31) or a stack-class line (`  stack: `, `  error: `). Each starts with fixed text written in code, each copied value in it goes through the value escape, and the renderer writes every line break. The document pass stays as the backstop.

Why this shape:
- It is gf-arch31 (b) applied to the last stderr writer: the same `  <label>: ` form as the hint and entry lines. The guarantee comes from the line writer, not from what the stack holds, so a custom error name, a `cause` chain, `Error.prepareStackTrace` or an overwritten `stack` cannot break it.
- It meets CAP-065 criteria 5, 6 and 7 as BA/PM wrote them, and keeps criterion 7's "frames still appear, in order".
- Test cost is one line. At a2211f7 and at CAP-015 28371f6 the only stack-format pin is `expect(result.stderr).toMatch(/\n {4}at /)` in test/cli/escape.test.ts line 130, which becomes `/\n  stack: {5}at /`. The other stack tests (test/cli/main.test.ts "Error: boom", "readable message"; test/cli/contract.test.ts "boom"; escape.test.ts line 125) use `toContain` and still hold. Other branches: `UNKNOWN - verify` (the Tech Lead greps). docs/commands.md lines 33 and 45 change (see below).
- No `src/core` change, no new flag, no env read, no JSON byte change.

## Rejected
- **Value-escape only the message part of the stack, frames bare** (Security's first direction). Finding the message inside the stack means matching `<name>: <message>` at its start. A custom name, a cause chain, a `prepareStackTrace` hook or an overwritten `stack` breaks the match, and a miss leaks the raw LF. Not by construction.
- **Print only the escaped message plus the frames** (Security's second direction). Same problem: telling the frames from the message's own lines needs the same parse.
- **The whole stack as one value-escaped line.** Safe by construction, but frames joined by `\x0a` on one line are hard to read. Per-line labels give the same guarantee.
- **Drop the stack unless a debug flag or env var is set.** It closes S1 too, but adds a contract surface (a global flag or an env read) for a bug path, and the owner loses the only diagnostic on a first failure that may not repeat. It does not close C2, because the INTERNAL_ERROR message still holds the absolute book path. If the owner prefers it, the seam is one condition in `run()`.
- **Drop the stack from stderr in `--json` mode only.** A script user loses the diagnostic, it does nothing for text mode, and it does not close C2 either.
- **A fixed INTERNAL_ERROR message, with the thrown text moved to `data`.** It changes CAP-007 criterion 4 bodies, many contract tests and CAP-065 criterion 6, and the M0 value is the caller's own path.

## Compliance C2 (absolute home paths): accepted residual under this text, no redaction
- Two sources: stack frames name the install location of capdesk, and an fs error message names the absolute book path (src/cli resolves `--book` against the working directory). Both can name the home directory and the user name. No holding value reaches either in M0.
- They reach only the caller's own stderr and, for the message, the caller's own `--json` document. Nothing writes them to the book, the ledger or a commit.
- Redacting `$HOME` to `~` is rejected: it is a denylist rewrite (the reason gf-arch31 rejected (c)), it needs an env read in the output layer, it misses other user-naming paths, and it would make the `--json` message differ from the library result (library parity).
- C2 rides with S1's risk owner and deadline as Compliance recorded. Pointer for Security/NFR at CAP-065 trigger 4: the expected control is that a command passing a path built from book, import or agent text to an fs call maps that call's errors to a coded problem with the path in `file` (gf-arch24), so such a path never reaches an INTERNAL_ERROR message. That is Security's re-rate, not a rule here.
- Residual in the stack itself: the text after `  stack: ` is untrusted data. A message holding LF can still make a stack line that looks like a frame. It cannot make a problem, hint or refusal-data line, and no decision reads the stack.

## Exact ADR-0007 change (the Architect applies it after the owner's yes; not applied)

A. Status, one new paragraph after the gf-arch32 paragraph:
`Amended 2026-11-29 (Architect/Design, subtask gf-arch33), with the owner's yes on gf-arch31 option (b) and on this text. Every stderr line starts with fixed text written in code, with and without `--json`. A thrown error's stack is written as `  stack: ` lines after the problem lines, each part value-escaped, and the `--json` serialisation fallback line becomes `  error: …` (CAP-007 Security/NFR S1, context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a). Compliance C2 (absolute paths in raw Node errors) is accepted as a residual. The edits are marked "(gf-arch33)".`
(The gf-arch31 Status line from note d9a73f5d is added with it.)

B. Output, gf-arch15 item 2 (the document pass): replace
`It is a backstop. A stack trace on stderr goes through this pass only.`
with
`It is a backstop. (gf-arch33) A stack trace does not rely on it: it is written as stack lines (the gf-arch33 bullet below).`

C. Output, a new bullet directly after the gf-arch21 "Refusal data in text mode" bullet:
```
- (gf-arch33) **Every stderr line starts with fixed text written in code** (CAP-007 Security/NFR S1; the gf-arch31 rule, made general). This holds with and without `--json`.
  - A stderr line is a problem line `capdesk: <CODE>: …`, a hint line `  hint: …`, a refusal-data line `  <label>: …` (gf-arch21, gf-arch31), a stack line `  stack: …`, or, with `--json` only, the serialisation fallback line `  error: …`.
  - The renderer writes every line break. After its fixed start, a line holds only values that went through the value escape. No line break is taken from a value, a thrown message or a stack.
  - **Stack lines.** On `INTERNAL_ERROR` from a throw, `run()` takes the stack text (a thrown non-Error, or a stack that cannot be read, gives the message), splits it at each LF, and writes each part as `  stack: <part>`, value-escaped, one line per part, in order, empty parts included. A frame `    at f (file:1:2)` prints as `  stack:     at f (file:1:2)`.
  - **Order.** Stack lines come last on stderr, after every problem, hint and refusal-data line. In text mode the first stderr line is the `capdesk: INTERNAL_ERROR:` line.
  - **With `--json`.** stdout does not change. stderr holds only the stack lines and, when serialisation fails, one line `  error: result could not be serialised: <thrown message>`, value-escaped. No `capdesk:` line goes to stderr.
  - **The `INTERNAL_ERROR` message copies the thrown message.** It is the one problem whose `message` is not fixed text (an exception to the gf-arch15 data-slot rule, for a bug path). Text mode writes it through the value escape; `--json` carries it exact (ADR-0002 rule 4). It is not cut. Code that throws on purpose uses a fixed message. In M0 a Node fs error can name only the caller's `--book` path or working directory.
  - **Accepted residuals.** The text after `  stack: ` is untrusted data: a message holding LF can make a line that looks like a frame, never a problem, hint or refusal-data line. Stack frames and fs error messages can hold absolute paths that name the home directory (CAP-015 Compliance C2). They reach only the caller's own stderr and `--json`, never the book. No redaction.
```

D. Alternatives, new lines after the gf-arch22 lines:
```
- (gf-arch33) Value-escape the message part of the stack, or print the escaped message plus bare frames. Rejected. Both need to find the message inside the stack, which a custom name, a cause chain, `Error.prepareStackTrace` or an overwritten `stack` breaks. Not by construction.
- (gf-arch33) Drop the stack unless a debug flag is set. Rejected for M0. It adds a contract surface for a bug path, removes the only diagnostic of a first failure, and leaves the absolute book path in the message, so it does not close C2. The seam is one condition in `run()`.
- (gf-arch33) Redact the home directory as `~`. Rejected. It is a denylist rewrite, and it would make the `--json` message differ from the library result.
```

E. Rollback, new paragraph after the gf-arch22 paragraph:
`(gf-arch33) The stderr labels and order roll back by changing one function in `src/cli/main.ts` and the tests that pin `  stack: `. No book data and no JSON byte holds stderr text.`

F. docs/commands.md follows in CAP-065 (not an ADR edit): line 33 "The stack goes to stderr." becomes "The stack goes to stderr after the problem line, one `  stack: ` line per stack line."; line 45 "A stack trace goes through this pass only." is replaced by "Every stderr line starts with fixed text (`capdesk:` or two spaces and a label)."

## Exact CAP-065 change (BA/PM applies it after the owner's yes; not applied)

1. "Waits for the owner", third bullet: replace the whole bullet with
`- **The S1 fix follows ADR-0007 gf-arch33** (context `gf-arch33`, proposal; the owner answers it together with gf-arch31 (b)). Each stack line is `  stack: <value-escaped part>`, written after the problem lines, in both modes. Criteria 5 to 7 and 9 are written to that format.`
2. Scope, S1 bullet: replace with
`- **S1 (ADR-0007 gf-arch33).** `run()` splits the stack text at LF and writes each part as `  stack: <part>`, value-escaped, after every problem, hint and refusal-data line. The `--json` serialisation fallback line becomes `  error: result could not be serialised: <value-escaped message>`. docs/commands.md lines 33 and 45 (at a2211f7) follow.`
3. Criterion 5: replace the sentence "These bullets hold for each of Security's three fix directions, so they do not depend on the Architect's choice of format." with the bullet
`   - stderr line 1 is the `capdesk: INTERNAL_ERROR: ` line, and every later stderr line starts with `  stack: ` (gf-arch33).`
4. Criterion 6: add the bullet
`   - every stderr line starts with `  stack: ` (gf-arch33).`
5. Criterion 7: replace the last bullet ("for the Error case, each frame line ... diagnostic value.") with
```
   - stderr line 1 is the `capdesk: INTERNAL_ERROR: ` line, and every later stderr line starts with `  stack: `;
   - for the Error case, each LF-separated line of the thrown error's `stack` appears on stderr, in order, as `  stack: ` followed by that line value-escaped, so every `    at ` frame line is kept;
   - for the bare-string case, the stack lines are exactly `  stack: boom` and `  stack: capdesk: OK: forged\x0dcapdesk: OK: cr\u{202e}`.
```
6. New criterion 9, after criterion 8:
```
9. (S1, every stderr line, both modes) **Given** the runs of criteria 1, 2, 5, 6 and 7, and a probe registry whose handler returns a result with a `data` getter that throws `new Error(m)` (m as in criterion 7), run with `--json`, **then**:
   - every stderr line matches `^(capdesk: [A-Z_]+: |  [a-z]+: )`;
   - for the getter probe: exit 1, stdout is one canonical JSON document whose `errors[0].message` is `result could not be serialised: ` followed by m exactly, and stderr is exactly one line that starts with `  error: result could not be serialised: ` and holds no CR, no U+202E and no LF except its terminator.

   On CAP-007's code at a2211f7 the getter probe's stderr has a line that starts with `capdesk: OK: forged`. `UNKNOWN - verify` that canonicalJson passes the getter's Error through unwrapped; if it wraps it, the QE adapts the probe so that a thrown message with LF reaches the fallback.
```
7. Criterion 8, second bullet: replace the example sentence with
`Under ADR-0007 gf-arch33 the one stack-format pin at a2211f7 changes: `/\n {4}at /` in test/cli/escape.test.ts (line 130) becomes `/\n  stack: {5}at /`.`
8. Dependencies, second bullet: replace with
`- **The owner's yes on ADR-0007 gf-arch33** (context `gf-arch33`), the S1 stack format. It is asked in the same question as gf-arch31 (b).`
9. Readiness: "Missing inputs" becomes one item: `the owner's one yes on gf-arch31 (b) together with gf-arch33.` BA/PM then re-checks criteria 1 to 9 and moves the ticket to Ready.

## Question for the owner (one yes or no, covers gf-arch31 and gf-arch33)
Approve both stderr rules: (gf-arch31 b) refusal-data lines start with a fixed label, init prints `  entry: <name>`; and (gf-arch33) a thrown error's stack is printed after the problem line as `  stack: <escaped line>` lines in both modes, the `--json` serialisation fallback line becomes `  error: …`, the INTERNAL_ERROR message stays the escaped thrown message, and absolute paths in raw Node errors (C2) are accepted without redaction. With the ADR-0007, CAP-007 criterion 2 and CAP-065 text in notes d9a73f5d and this one. Yes / no.

If no to gf-arch33 only: S1 stays LOW until its CAP-065 deadline, and I write another format, for example the debug-flag option, for the owner to pick.

## NFR and trace
- Output line structure (ADR-0007 gf-arch15 Line structure, gf-arch22 Text form rule): 0 stderr lines that start with copied text, in both modes. Before the fix: 1 forged line in the criterion 5 and 6 probes.
- NFR-01: no change. The labels and the order are fixed, so two runs that gave the same stderr before give the same stderr after (for example the stderr compare in test/cli/contract-qe-r2.test.ts line 667 at a2211f7).
- No ADR or NFR file was created or edited. Refs: ADR-0007, CAP-065, CAP-007.

Open: none for the Architect. The Orchestrator puts the single question above to the owner.
