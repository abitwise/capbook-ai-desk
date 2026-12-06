---
id: 20261129T141721Z-architect-design-decision-1037332d
kind: decision
by: architect-design
at: 2026-11-29T14:17:21.275Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - CAP-065
  - CAP-007
supersedes: 
seal: sha256:8b81ebf2c2fd4c8297c19ad050d67f2a6b55e4464fef3b5da1e69b0c8a67629a
---

gf-arch36, Architect/Design, 2026-11-29: gf-arch31 option (b) and gf-arch33 recorded in ADR-0007, as proposed. The owner approved both together as an owner-made rule change (context `owner-decisions`, note 20261129T141506Z-orchestrator-decision-06e86e8b, item 3, "Yes"). Sources: context `gf-arch31`, note 20261129T112036Z-architect-design-decision-d9a73f5d; context `gf-arch33`, note 20261129T115356Z-architect-design-decision-e7943df6. I edited only memory-bank/50-decisions/ADR-0007-cli-contract-m0.md. No ticket, board, queue or code edit, and no commit.

## ADR-0007 lines changed (line numbers after the edit)
Markers are "(gf-arch31, owner-approved 2026-11-29)" and "(gf-arch33, owner-approved 2026-11-29)", as the Orchestrator asked. The proposals had the shorter tags "(gf-arch31)" and "(gf-arch33)". The gf-arch33 Status sentence "The edits are marked ..." names the longer marker. No other wording differs from the proposals.
- Status, line 69 (new): the gf-arch31 Status line from note d9a73f5d, plus one pointer sentence to the owner note and the marker sentence.
- Status, line 71 (new): the gf-arch33 Status paragraph (proposal item A).
- Output, gf-arch15 item 2, line 99: "A stack trace on stderr goes through this pass only." is struck (~~ ~~), still visible, and followed by "(gf-arch33, owner-approved 2026-11-29) A stack trace does not rely on it: it is written as stack lines (the gf-arch33 bullet below)." (item B).
- Output, gf-arch21, line 124: the bullet "It never writes a `capdesk: <CODE>:` problem line." gains the gf-arch31 fixed-label sentences. The old sentence is kept, not struck, because the proposal keeps it word for word.
- Output, gf-arch21, line 127: " (gf-arch31, owner-approved 2026-11-29) Each line is `  entry: <name>`." is placed after "one per line.". The proposal said "at the end" of the bullet but quoted the bullet as ending there. The bullet also ends with "CAP-017 may use it for the refused-import list.", so the sentence goes before that so it stays about init. Same text, same meaning.
- Output, lines 128 to 135 (new): the gf-arch33 bullet "Every stderr line starts with fixed text written in code" and its seven sub-bullets, directly after the gf-arch21 bullet (item C).
- Alternatives, lines 318 to 320 (new): the three gf-arch33 rejected alternatives, after the gf-arch22 lines (item D).
- Rollback, line 364 (new): the gf-arch33 Rollback paragraph, after the gf-arch22 paragraph (item E).
- Consequences: no change. Neither note asked for a Consequences line, so none was added. The gf-arch15 Consequences bullet for CAP-007 ("The text renderer prints one value-escaped name per line") is still true under gf-arch31 and is not edited.

## CAP-007 criterion 2: the exact change BA/PM now makes (from note d9a73f5d)
Replace
`**And when** `capdesk init` runs without `--json`, **then** stderr prints, after the problem line, the entry names one per line, `a.csv` then `notes.txt` (gf-plan13; ADR-0007 gf-arch21).`
with
`**And when** `capdesk init` runs without `--json`, **then** stderr prints, after the problem line and its hint line, one line per entry, `  entry: a.csv` then `  entry: notes.txt` (two leading spaces; gf-plan13; ADR-0007 gf-arch21, gf-arch31), and no stderr line other than the problem line starts with `capdesk:`.`
Byte effect: the stderr tail `a.csv\nnotes.txt\n` becomes `  entry: a.csv\n  entry: notes.txt\n`. The `--json` half of criterion 2 does not change.

## CAP-065: the changes BA/PM now makes (from note e7943df6, "Exact CAP-065 change")
1. "Waits for the owner", the S1 bullet ("The S1 fix is also an ADR-0007 change ..."): replace the whole bullet with
`- **The S1 fix follows ADR-0007 gf-arch33** (context `gf-arch33`, proposal; the owner answers it together with gf-arch31 (b)). Each stack line is `  stack: <value-escaped part>`, written after the problem lines, in both modes. Criteria 5 to 7 and 9 are written to that format.`
   Now that the owner said yes, BA/PM may drop "proposal; the owner answers it together with gf-arch31 (b)" for "owner-approved 2026-11-29". That is wording only.
2. Scope, S1 bullet: replace with
`- **S1 (ADR-0007 gf-arch33).** `run()` splits the stack text at LF and writes each part as `  stack: <part>`, value-escaped, after every problem, hint and refusal-data line. The `--json` serialisation fallback line becomes `  error: result could not be serialised: <value-escaped message>`. docs/commands.md lines 33 and 45 (at a2211f7) follow.`
   docs/commands.md text (gf-arch33 item F): line 33 "The stack goes to stderr." becomes "The stack goes to stderr after the problem line, one `  stack: ` line per stack line."; line 45 "A stack trace goes through this pass only." becomes "Every stderr line starts with fixed text (`capdesk:` or two spaces and a label)."
3. Criterion 5: replace the sentence "These bullets hold for each of Security's three fix directions, so they do not depend on the Architect's choice of format." with the bullet
`   - stderr line 1 is the `capdesk: INTERNAL_ERROR: ` line, and every later stderr line starts with `  stack: ` (gf-arch33).`
4. Criterion 6: add the bullet
`   - every stderr line starts with `  stack: ` (gf-arch33).`
5. Criterion 7: replace the last bullet ("for the Error case, each frame line ... diagnostic value.") with
   - `stderr line 1 is the `capdesk: INTERNAL_ERROR: ` line, and every later stderr line starts with `  stack: `;`
   - `for the Error case, each LF-separated line of the thrown error's `stack` appears on stderr, in order, as `  stack: ` followed by that line value-escaped, so every `    at ` frame line is kept;`
   - `for the bare-string case, the stack lines are exactly `  stack: boom` and `  stack: capdesk: OK: forged\x0dcapdesk: OK: cr\u{202e}`.`
6. New criterion 9, after criterion 8:
   `9. (S1, every stderr line, both modes) **Given** the runs of criteria 1, 2, 5, 6 and 7, and a probe registry whose handler returns a result with a `data` getter that throws `new Error(m)` (m as in criterion 7), run with `--json`, **then**:`
   - `every stderr line matches `^(capdesk: [A-Z_]+: |  [a-z]+: )`;`
   - `for the getter probe: exit 1, stdout is one canonical JSON document whose `errors[0].message` is `result could not be serialised: ` followed by m exactly, and stderr is exactly one line that starts with `  error: result could not be serialised: ` and holds no CR, no U+202E and no LF except its terminator.`
   `On CAP-007's code at a2211f7 the getter probe's stderr has a line that starts with `capdesk: OK: forged`. `UNKNOWN - verify` that canonicalJson passes the getter's Error through unwrapped; if it wraps it, the QE adapts the probe so that a thrown message with LF reaches the fallback.`
7. Criterion 8, second bullet: replace the example sentence with
`Under ADR-0007 gf-arch33 the one stack-format pin at a2211f7 changes: `/\n {4}at /` in test/cli/escape.test.ts (line 130) becomes `/\n  stack: {5}at /`.`
8. Dependencies, second bullet: replace with
`- **The owner's yes on ADR-0007 gf-arch33** (context `gf-arch33`), the S1 stack format. It is asked in the same question as gf-arch31 (b).`
   That yes is now given (owner note 06e86e8b item 3), so the dependency is met.
9. Readiness: both "Missing inputs" are now met (the owner's yes on gf-arch31 (b) and on gf-arch33, item 3). BA/PM re-checks criteria 1 to 9 and runs the DoR on CAP-065.

Criteria 1 to 4 (G3) were already written for gf-arch31 option (b) and need no change from this note.

## Trace
ADR-0007 amended (gf-arch31, gf-arch33). No NFR file created or edited. Refs: ADR-0007, CAP-065, CAP-007.
Open: none for the Architect. Next: BA/PM edits CAP-007 criterion 2 and CAP-065 as above, then runs the DoR on CAP-065.
