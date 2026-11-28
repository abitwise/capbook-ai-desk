---
id: 20261128T085119Z-architect-design-decision-95d8119d
kind: decision
by: architect-design
at: 2026-11-28T08:51:19.509Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0002
  - ADR-0026
  - CAP-017
  - CAP-007
  - CAP-006
  - NFR-14
  - NFR-10
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - src/cli/main.ts
supersedes: 
seal: sha256:0a9b68738071c63982b91047f16ce8a4aaee348aaa8db0bdcb5c69017f2f3e4c
---

Architect/Design, gf-arch15, ruling 2 of 6: Security/NFR L4, text-mode clean() keeping LF and tab (context cap-016, note 20261128T083802Z-security-nfr-decision-f8b15e75), together with the text half of N2 (context cap-006, note 20261128T001206Z-security-nfr-observation-6fc7d2c5). ADR-0007 Output is amended in place and marked (gf-arch15).

Ruling: text output is escaped at two levels, with the same set as ruling 1, both from src/core/model/escape.ts.
1. The value escape applies to every value interpolated into a text line that the code did not write as a literal:
   - an error's or warning's message, hint, file and field;
   - any text a renderer copies from argv, an input file, the book or a directory listing.

   U+0000 to U+001F and U+007F to U+009F become \xNN (lowercase), tab, LF and CR included. Every other member of the set becomes \u{...} (lowercase hex, at least 4 digits).
2. The document pass replaces clean(). It applies to the whole stdout and the whole stderr, with the same escapes except LF and tab, which are structural there. A stack trace goes through this pass only.

A problem renders as exactly one "capdesk: CODE: ..." line plus at most one hint line. The renderer writes the line breaks, never a value, so cell text cannot forge a capdesk: line.

Also ruled (Security L3, made general for every command): message and hint are fixed text. Untrusted text from a file, the book, a directory listing or an artifact goes in field or data.
- Consequence for CAP-007: the INIT_TARGET_NOT_EMPTY entry names go in data.entries[] (sorted by byCodeUnit), not in message. The message gives the count, and text mode prints one value-escaped name per line. BA/PM aligns the wording of CAP-007 criterion 2 at its next refinement. This is a reading of the existing scope, not new scope.

Accepted:
- text output is not reversible (a backslash is not escaped);
- an exact command holding a member of the set is shown escaped in text mode. JSON stays exact.

Landing: the same NEW output-escape-set ticket as ruling 1, before CAP-017.
- Cases: a field "x\ncapdesk: ok" gives exactly one capdesk: line plus its hint line, with \x0a shown. --as-of=<U+202E>1 shows \u{202e}1.
- The CAP-006 confirmed plan does NOT change: clean() ships as planned, and the new ticket replaces it.

No owner approval needed.
