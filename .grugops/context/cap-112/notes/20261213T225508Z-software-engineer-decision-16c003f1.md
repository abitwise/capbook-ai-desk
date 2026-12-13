---
id: 20261213T225508Z-software-engineer-decision-16c003f1
kind: decision
by: software-engineer
at: 2026-12-13T22:55:08.580Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-dev
  - 523d340b
  - df997730
  - 11c566aa
supersedes: 
seal: sha256:ae7ebcc846d8da311a77482b1213f9fff37b9f71880b2c6255cdbdca49df4c95
---

# CAP-112 implementation choices and where the plan was refined

Within the Tech Lead plan 523d340b; no deviation from scope. Choices a reviewer should know:
1. **Line shapes** were fixed on two fetched real logs (run 49029758105 macOS, run 48105952872 attempt 1 macOS, the second holding a failed case and a failed file): file line ` <glyph>  light|heavy  <path> (<n> tests[ | <k> failed]) <ms>ms`; suite line `   <glyph> <name> (<n>)` at 3 spaces plus 2 per depth; case line `<glyph> <title> <ms>ms`, glyphs checkmark, cross, arrow-down for passed, failed, skipped. A suite line is a line with no duration and a trailing `(<n>)`; a case line needs a duration, so a case under 300 ms is never in the log and never a row.
2. **Count check** (criterion 10): case rows plus file lines against raw lines (after the timestamp prefix and ANSI are stripped) that end in `<digits>ms`. It prints to stderr so stdout stays clean JSON lines, names every unplaced line with its line number, and exits 1 on a mismatch. A warning line that ends in `<n>ms` would also fail it (fail closed, and shown by line number). Real logs: all 36 legs equal (table in the observation note).
3. **Join key**: file, describe path (same length, each part a pattern) and title (pattern). Placeholders `%s %d %i %f %j %o %O %p %# %%`, `$name` and `${...}` become `.*` only in `.each` and `.for` titles and in template/concatenated parts. A title or describe part that is not a literal (a call result, an identifier) becomes a wildcard: one wildcard call in a file matches any row, two matching calls are AMBIGUOUS, so it never reads `ok` through a second match. A lone wildcard call is the one place a row can be `ok` on a weak match (see Not checked).
4. **Timeout sources**, in order: the call's own (options object `timeout`, an options identifier resolved to a `const` object of the same file, a trailing number or a `const` number), then the nearest enclosing `describe` that declares one. Source text: `call line <N>, options object|options identifier X|trailing argument [X]` or `describe "<title>" line <N>, ...`, where N is the line the call starts on (the cap097-qe row reads `call line 209`, as the ticket asks).
5. **Configure calls** (`it.each(rows)`, `it.skipIf(c)`, `it.runIf(c)`, `it.for(rows)`) are not registrations; the call they return is.
6. **Totals line** is per leg (a rows file may hold several legs): light rows at N or more, each verdict, and heavy rows at N or more, not joined.
7. `join` exits 0 whatever the verdicts (they are findings, not failures); exit 2 is a usage or unreadable input; `parse` exits 1 on a count mismatch.
