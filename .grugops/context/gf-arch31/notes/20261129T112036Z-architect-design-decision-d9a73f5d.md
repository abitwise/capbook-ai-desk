---
id: 20261129T112036Z-architect-design-decision-d9a73f5d
kind: decision
by: architect-design
at: 2026-11-29T11:20:36.982Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - CAP-007
supersedes: 
seal: sha256:f0c6c044df09bf9431982631d37ade807902b77f2c2ab0239daf817b36ba9001
---

gf-arch31, Architect/Design ruling on CAP-007 QE gap G3 and the Tech Lead's backslash point, 2026-11-29. This is a PROPOSAL. It changes ADR-0007 gf-arch21 and the CAP-007 criterion 2 byte format, so it NEEDS THE OWNER'S APPROVAL before anyone edits the ADR, the ticket or the code. I edited no ADR, ticket, board or code file and made no commit.

Inputs: QE note 20261129T110604Z-qe-e2e-observation-846b8780 (G3); Tech Lead move note 20261129T110935Z-tech-lead-decision-5cc3955f (options a, b, c, and the backslash side note); Tech Lead check 20261129T111731Z-tech-lead-decision-def1367e (items for cap-007-sec4); ADR-0007 Output (gf-arch15 Line structure and Not reversible, gf-arch21 Refusal data in text mode, gf-arch22 Text form) and Consequences ("Agents parse `--json`; humans read text"); CAP-007 criterion 2; CAP-062 criterion 11; CAP-017 scope and criterion 22. Code read with `git show` only: src/cli/main.ts and src/cli/commands.ts on main (afbe11c) and on grugops/ticket-to-pr-CAP-007 (c9ac112), src/core/model/escape.ts, src/core/book/init.ts and test/core/book/init.test.ts at c9ac112. Nothing was run.

## Decision: option (b), with a fixed label, not a bare indent

Each line `refusalText` writes starts with fixed literal text written in code: two spaces, a lowercase label and `: `, the same shape as the hint line. For init the line is `  entry: <name>`, with the name value-escaped as today.

Why (b):
1. It is the rule ADR-0007 already uses. gf-arch22 Text form for `positions diff` says "Each line starts with fixed literal text written in code, so no book value starts a line", and CAP-062 criterion 11 tests "no line starts with `capdesk:`". gf-arch21 is the one renderer that breaks that rule. (b) makes the two consistent, and it keeps gf-arch21's promise ("never writes a `capdesk: <CODE>:` problem line") true by construction, not by luck.
2. It closes the gap for the next user too. ADR-0007 says CAP-017 may use `refusalText` for the refused-import list. Those values come from a hostile CSV file, which is a wider attack surface than the owner's own init directory. Under (a), a CSV identifier such as `capdesk: OK: import applied` would print as a bare stderr line.
3. Why a label and not a bare two-space indent: INIT_TARGET_NOT_EMPTY has a hint line (`  hint: run init in an empty directory ...`, src/core/book/init.ts at c9ac112). With a bare indent, `  a.csv` reads as a continuation of the hint, and a file named `hint: x` prints `  hint: x`, a forged hint line. The label `entry:` rules out both.
4. The cost is small and local. It changes one line in src/cli/commands.ts, the criterion 2 text test (test/core/book/init.test.ts, the `["a.csv", "notes.txt", ""]` expectation), the `endsWith` guard in test/cli/init-escape.test.ts line 70, and the docs/commands.md init sentence ("printed on stderr one per line"). No src/core change, no new code, no change to `--json` (data.entries stays raw and exact), no book data holds text output (gf-arch21 Rollback).

Rejected:
- (a) Narrow the promise to line structure only. It costs nothing today. But it leaves stderr with lines whose first bytes come from an attacker, contradicts the gf-arch22 rule, and lets CAP-017 inherit the gap from untrusted CSV. The fact that "agents parse `--json`" (ADR-0007 Consequences) lowers the risk but does not remove it. A human reads text mode by design, and an agent that runs capdesk without `--json` reads text too. The "Untrusted input is data" invariant is better served when a data line is visibly marked as data.
- (c) Neutralise a leading `capdesk:` in a value. It is a denylist. It misses near forms that fool a human just as well (` capdesk:`, `CAPDESK:`, a Cyrillic `с` homoglyph), it changes value bytes in a way no reader can tell apart, and it touches CAP-055's escape.ts in src/core, which the CAP-015 stack on acfd594 must not collide with.

## Backslash point: accepted residual, no change

escapeValue does not escape `\`, so a name holding the literal text `\x0a` prints the same as a name holding LF. That does NOT break the promise. The promise is about line structure and forged problem lines, and a literal `\x0a` is four printable characters: it cannot split a line or start one. What it costs is fidelity: the reader cannot tell the two names apart in text mode. ADR-0007 already accepts that in "Not reversible" ("A literal backslash is not escaped, so text output cannot be parsed back ... The JSON value is the exact one"). A fix (`\` written as `\x5c`) would change escape.ts, ADR-0002 rule 4 and every pinned text byte that holds a backslash, and gives display-only text a property no reader needs. No change. With (b) the `  entry:` label makes it clear that the rest of the line is one escaped value.

## Other text renderers (src/cli)

- main (afbe11c): `version` prints the package.json version, and `help` prints two-space-indented lines built from the registry. Neither starts a line with copied untrusted text. No G3-class gap.
- CAP-007 (c9ac112): `init` text (`initialised a book in <path>`) starts with literal text. `refusalText` is the only gap, and that is G3.
- A separate observation, not G3 and not part of this ruling: on both branches `run()` writes `outcome.stack` (from a thrown Error) to stderr through the document pass only, which keeps LF. ADR-0007 allows that ("A stack trace on stderr goes through this pass only"). If an unexpected throw carries a value with LF in its message, for example an fs error that names an argv path, a stack line could start with `capdesk:`. Whether any M0 path reaches that is UNKNOWN - verify. It is an INTERNAL_ERROR (exit 1) path, and the real problem line is printed too. I hand it to Security/NFR sec4 to rate. It is not a CAP-007 block.

## Exact ADR-0007 change (owner says yes, then the Architect applies it)

In the Output section, gf-arch21 "Refusal data in text mode", replace the bullet
`  - It never writes a `capdesk: <CODE>:` problem line.`
with
`  - It never writes a `capdesk: <CODE>:` problem line. (gf-arch31) Each line it writes starts with fixed literal text written in code: two spaces, a lowercase label and `: `, as the hint line does. So no copied value starts a stderr line, and no value can make a line that reads as a problem line or a hint line (the gf-arch22 Text form rule, on stderr).`
and in the bullet `  - In M0, `init` uses it to print `INIT_TARGET_NOT_EMPTY`'s `data.entries[]`, one per line.` add at the end: ` (gf-arch31) Each line is `  entry: <name>`.`
Plus one Status line: "Amended 2026-11-29 (Architect/Design, subtask gf-arch31): refusal-data lines start with a fixed label (CAP-007 QE G3). Option (b) of the Tech Lead's note 20261129T110935Z-tech-lead-decision-5cc3955f; (a) and (c) rejected. The backslash residual stays accepted under Not reversible."

## Exact CAP-007 criterion 2 change (BA/PM applies it after the owner's yes)

Replace
`**And when** `capdesk init` runs without `--json`, **then** stderr prints, after the problem line, the entry names one per line, `a.csv` then `notes.txt` (gf-plan13; ADR-0007 gf-arch21).`
with
`**And when** `capdesk init` runs without `--json`, **then** stderr prints, after the problem line and its hint line, one line per entry, `  entry: a.csv` then `  entry: notes.txt` (two leading spaces; gf-plan13; ADR-0007 gf-arch21, gf-arch31), and no stderr line other than the problem line starts with `capdesk:`.`
Byte effect: the stderr tail `a.csv\nnotes.txt\n` becomes `  entry: a.csv\n  entry: notes.txt\n`. The `--json` half of criterion 2 does not change.

## For Security/NFR (cap-007-sec4)

- G3: rate it LOW. There is no control byte and no line split. The real INIT_TARGET_NOT_EMPTY line is printed first, the exit code is 2 either way, and `--json` is exact. The attacker must place a file in the directory the owner is about to init. It is a display look-alike (CWE-451 class), not an injection that changes behaviour. It is not high, so under security.block_on: high it does not block.
- Backslash: rate it INFO. It is the residual ADR-0007 "Not reversible" already accepts, and it does not touch line structure.
- Stack-trace path above: rate it separately, and say whether it needs its own follow-up.

## Can CAP-007 merge before the change: YES

I see no high-severity reason to hold it. G1 and G2 (the real line-splitting gaps) are fixed at c9ac112. G3 is low, and CAP-007 builds what gf-arch21 and criterion 2 say today. After the owner's yes: BA/PM cuts a small follow-up ticket (the ADR edit, criterion 2 text, one line in src/cli/commands.ts, the two tests, the docs/commands.md sentence). It lands after CAP-007 merges, and before the first of: the M0 release, CAP-017 using `refusalText`, or any kit workflow reading capdesk text-mode stderr (the Tech Lead's deadline in 5cc3955f). If CAP-017 is built after the ADR edit, it builds to the label rule directly.

## Question for the owner (one word)

Approve gf-arch31 option (b): refusal-data lines on stderr start with a fixed label, and init prints `  entry: <name>`, with the ADR-0007 and CAP-007 criterion 2 text above. Yes / no.
