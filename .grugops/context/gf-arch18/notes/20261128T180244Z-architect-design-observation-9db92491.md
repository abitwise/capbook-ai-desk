---
id: 20261128T180244Z-architect-design-observation-9db92491
kind: observation
by: architect-design
at: 2026-11-28T18:02:44.000Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-055
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - memory-bank/plans/tickets/CAP-055.md
supersedes: 
seal: sha256:fe8ced7a032463f9f756c77db5612df4e41c3859f42cc053aeda8c1559b72219
---

Architect/Design, gf-arch18, observation (not fixed; the brief said change nothing else): the normative escape vectors of ADR-0002 rule 4 (gf-arch15) and CAP-055 criterion 6 hold raw characters where escape text was meant.

What is wrong (read with od and grep -P, 2026-11-28):
- ADR-0002 rule 4, gf-arch15 vector table: rows 3, 4, 5 and 8 hold raw U+202E, U+2028, U+E0041 and U+200B in the output column (and rows 3, 4 and 8 also in the input column). The output column should hold the ASCII escape text: backslash, u and 4 lowercase hex digits (U+E0041 as two surrogate escapes). As written, the table asserts that canonicalJson leaves those characters raw, which contradicts the rule above it.
- ADR-0002 rule 4, "The rule" bullet: "so U+E0041 is written" is followed by the raw character, not the two surrogate escapes.
- CAP-055 criterion 6: "every place the argument appears holds" is followed by a raw U+202E, not the escape text.
- The gf-arch15 decision note in context gf-arch15 shows the same raw character in its U+E0041 example.
- The table has been this way since it was added (commit 21a75b0).
- CAP-055 criterion 1 holds those rows "verbatim in the test", so a test built from them would assert the wrong bytes.

Likely cause, measured in this session: the tool layer decodes a backslash followed by u and 4 hex digits into the raw character inside tool parameters. A shell heredoc with quoted delimiter written through the Bash tool printed raw U+202E and U+200B for those escapes. A backslash-u-4-hex for U+00E9 gave raw e-acute, and for U+0041 gave A. U+009B was left as text. The forms \u{202e}, \U0000202e and a doubled backslash were left as text. The gf-arch18 vector table in ADR-0002 was hit the same way during this subtask and was repaired with a script that builds the backslash with String.fromCharCode(92). Its rows are now ASCII escape text (checked with cat -v).

Who fixes: an Architect amendment of ADR-0002 rule 4 for the gf-arch15 rows and the example (one subtask, written by a script as above), and BA/PM for CAP-055 criterion 6. Suggested guard, not decided: a test or lint that the vector rows in ADR-0002 and the CAP-055 criteria contain no raw member of the set. Whether other ADRs or tickets were hit the same way is UNKNOWN - verify. A grep -P over memory-bank/50-decisions and memory-bank/plans/tickets for raw set members found only these places, and only for the members it covers. It cannot find an escape of a printable character such as e-acute that was decoded.

Also noted, outside this brief: commit 5597940 (a concurrent board commit, not made by this subtask) swept the first version of the gf-arch18 ADR edits into git, together with the corrupted gf-arch18 table rows. The repaired rows are uncommitted in the working tree.
