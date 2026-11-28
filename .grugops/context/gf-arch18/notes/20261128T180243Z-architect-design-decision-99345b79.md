---
id: 20261128T180243Z-architect-design-decision-99345b79
kind: decision
by: architect-design
at: 2026-11-28T18:02:43.904Z
verified_by: 
confidence: medium
refs:
  - ADR-0007
  - ADR-0016
  - ADR-0026
  - CAP-017
  - NFR-01
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
supersedes: 
seal: sha256:0cbcd922a40d653f9eb2639d4003f402ba61388d539b30e231255216602f87cf
---

Architect/Design, gf-arch18, ruling 3 of 3: POSIX shell quoting of add_command, map_command and retry_command. Security/NFR L5 (context cap-016) and ADR-0007 Output (gf-arch15) assign it to CAP-017; BA/PM note 20261128T174534Z-ba-pm-observation-ffd12b69 item E found no criterion and the form UNKNOWN - verify. The form is ruled so CAP-017's bytes are fixed (NFR-01): ADR-0007 Output, "Display only" bullet, new sub-bullet marked (gf-arch18), with Alternatives and Rollback lines.

Ruling:
- Each exact command is its arguments joined by one space; the first is capdesk.
- An argument is bare when it is not empty and every character is one of A-Z, a-z, 0-9, underscore, dot, slash, colon, at sign, percent, plus, comma and hyphen. Any other argument is wrapped in single quotes, each single quote inside written as quote, backslash, quote, quote. The empty argument is two single quotes.
- = and ~ are not bare (some shells expand a word starting with them), so a --map value is always quoted.
- The quoted string is the value in the library result and in --json. Text mode applies the ADR-0007 value escape on top, for display only (already ruled in gf-arch15).
- Vectors are in ADR-0007.

Measured 2026-11-28, scratch script outside the repository: 300 generated argument lists (shell metacharacters, quotes, backslash, LF, tab, e-acute, U+202E, U+E0041, an emoji) quoted by this rule and run through /bin/sh (dash), dash and bash on Linux, with capdesk defined as a shell function printing its arguments NUL-separated: 900 runs, 0 failures.

UNKNOWN - verify: zsh (the macOS default shell) was not installed; the ADR-0016 macOS CI job can settle it. Shells that are not POSIX are not covered. Not changed here: which arguments each command holds (for example the file path as given or made absolute).

Rejected: quoting every argument (harder to read); backslash escaping (cannot carry LF); dollar-single-quote quoting (not POSIX before 2024, support in dash UNKNOWN - verify).

No owner approval needed.
