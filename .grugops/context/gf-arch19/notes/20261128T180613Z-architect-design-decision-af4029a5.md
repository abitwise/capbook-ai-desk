---
id: 20261128T180613Z-architect-design-decision-af4029a5
kind: decision
by: architect-design
at: 2026-11-28T18:06:13.843Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-055
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - memory-bank/plans/tickets/CAP-055.md
  - 20261128T180244Z-architect-design-observation-9db92491
supersedes: 
seal: sha256:b2ede3b9dc9bb25cc390b053365bab51f304d9c7f1d5aecba83e43e285bfd4a0
---

Architect/Design, gf-arch19, decision: ADR-0002 rule 4 escape vectors repaired (uncommitted in the working tree). This answers the gf-arch18 observation 20261128T180244Z-architect-design-observation-9db92491.

What changed in memory-bank/50-decisions/ADR-0002-determinism-enforcement.md. The file was written by a script that builds the backslash with chr(92) and matches the raw characters by code point:
- gf-arch15 vector table, now lines 213, 214, 215 and 218. Rows 3, 4 and 8 held a raw U+202E, U+2028 and U+200B in both columns, and row 5 held a raw U+E0041 in the output column. Every cell now holds ASCII text. Input cells use JavaScript escape notation, as the lead sentence says. Output cells hold the escape canonicalJson writes: a backslash, a u and 4 lowercase hex digits, six ASCII characters. U+E0041 is written as two surrogate escapes (hex db40, then dc41), 12 ASCII characters.
- "The rule" bullet (line 184): the U+E0041 example now holds those same two surrogate escapes.
- The lead sentence of the table (line 207) gains a "(gf-arch19)" sentence: every backslash in both columns is a literal ASCII backslash, and both columns are ASCII except the U+00E9 row.
- A Status paragraph (gf-arch19, after gf-arch18) and a Rollback bullet. Nothing else changed: not the rule, not the set, not the other rows, not the gf-arch18 vectors.

Verification, run 2026-11-28:
- (a) The Orchestrator's grep -P over the ADR finds nothing (exit 1). A wider grep over the whole 195-point output escape set also finds nothing (exit 1). So no raw member of the set remains anywhere in ADR-0002. None was intended as raw input: the input column uses escape notation. The only raw non-ASCII character in the table is U+00E9 in row 7 (bytes c3 a9). That one is intended, and it is not in the set.
- (b) Read with od -c. Row 3 holds, in both columns, the bytes quote, x, backslash, u, 2, 0, 2, e, y, quote, all ASCII. Row 4 holds the escape for 2028 in both columns. Row 5 output is the db40 escape followed by the dc41 escape. Row 8 holds the escape for 200b in the key, in both columns. Every escape is a backslash, a u and 4 lowercase hex digits.

For BA/PM: corrections to memory-bank/plans/tickets/CAP-055.md. Write them with a script that builds the backslash with chr(92). Never type the escape: the tool layer turns a typed backslash-u-4-hex into the raw character. Afterwards, check with grep -P over the whole set as above, and read the lines with cat -v.
- Criterion 1 (about line 55) holds no raw member of the set. Its raw U+00E9 is correct. Suggested wording change: cite "the ADR-0002 rule 4 vector table (gf-arch15, repaired by gf-arch19)". Add that in rows 3, 4, 5 and 8 the expected output is ASCII escape text, not the raw character. A test built from the old ticket text or from the gf-arch15 note would assert the wrong bytes.
- Criterion 2 (about line 56): in "(U+E0041 becomes `X`)", X is a raw U+E0041. Replace it with 12 ASCII characters: backslash, u, d, b, 4, 0, backslash, u, d, c, 4, 1. That is the two lowercase surrogate escapes, as in ADR-0002 line 184.
- Criterion 6 (about line 60): in "every place the argument appears holds `X` in its place", X is a raw U+202E. Replace it with 6 ASCII characters: backslash, u, 2, 0, 2, e. Leave the rest of the criterion as it is. The text-mode form in the same criterion (backslash, u, open brace, 202e, close brace) is already correct ASCII.

Also noted:
- The gf-arch15 decision note in context gf-arch15 still shows the raw U+E0041 in its example. Notes are sealed, so it stays as it is. ADR-0002 is the authority.
- Suggested guard, not decided here, BA/PM's call: a CAP-055 criterion or lint that ADR-0002 and the CAP-055 criteria hold no raw member of the set.
- Whether other ADRs or tickets were hit the same way is still UNKNOWN - verify, as gf-arch18 recorded. A grep cannot catch a decoded escape of a printable character such as U+00E9. This subtask hit that too: one escape in its own scratch script was decoded to a raw U+00E9. That was harmless only because U+00E9 was the character meant.
