---
id: 20261128T180235Z-architect-design-decision-c07daeb7
kind: decision
by: architect-design
at: 2026-11-28T18:02:35.371Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0001
  - ADR-0007
  - ADR-0003
  - ADR-0008
  - CAP-055
  - CAP-011
  - CAP-017
  - CAP-018
  - CAP-010
  - CAP-015
  - CAP-020
  - CAP-024
  - CAP-025
  - CAP-033
  - CAP-045
  - CAP-007
  - CAP-026
  - CAP-030
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-046
  - NFR-14
  - NFR-01
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - src/core/model/yaml.ts
  - src/core/model/escape.ts
supersedes: 
seal: sha256:ac008341eb5320d72df806b2aa27834ba5c0100d0b52e6ade5ad45139c8f4dff
---

Architect/Design, gf-arch18, ruling 1 of 3: Security/NFR question 3 (context cap-006, note 20261128T001206Z-security-nfr-observation-6fc7d2c5), the escaping of text from outside the code in the YAML and markdown the core writes. Open since gf-arch15; named as a dependency of CAP-011 and CAP-017 in BA/PM note 20261128T174534Z-ba-pm-observation-ffd12b69 (item B). ADR-0002 rule 4 owns serialisation and the output escape set, so the ruling is written there, marked (gf-arch18): Status, rule 4 (the gf-arch15 "Not covered here" bullet struck, new paragraph "YAML and markdown the core writes" with a normative vector table), Alternatives, Consequences (the gf-arch15 "Still open" bullet struck) and Rollback. No other ADR text is changed for this ruling.

Ruling: yes, the same enumerated set governs core-written YAML and markdown.

YAML:
- stringifyBook() stays the only YAML writer. Its fixed options gain defaultStringType "QUOTE_DOUBLE" and defaultKeyType null: every string scalar, keys included, is double-quoted; numbers, booleans and null stay plain; no block scalar is written (LF becomes the two characters backslash-n).
- One pass over the output then writes each member of the set as a YAML escape: backslash, u and 4 lowercase hex digits up to U+FFFF; backslash, U and 8 lowercase hex digits above (U+E0041 becomes \U000e0041). The set comes from src/core/model/escape.ts.
- Exact because every string is inside double quotes, no set member is YAML syntax, and the library writes a content backslash as two backslashes.
- Double quotes everywhere also closes the YAML 1.1 type trap (NO, yes, on, dates, 1:20 read as other types by 1.1 readers) and the 1.1 line-break reading of U+0085, U+2028 and U+2029. That makes ADR-0001's "readable by any parser" true.

Markdown (render block bodies, packs, later core-written reports):
- mdInline(value), for a value inside a line: a backslash before each of the six characters backslash, backtick, ampersand, less-than, left bracket and pipe; then the ADR-0007 value escape (controls including LF, CR and tab as \xNN, other set members as \u{...}). No value can start or end a line, split a table cell, open HTML, a link, an image, a code span or a character reference. Instrument ids, decimals, dates and hashes are unchanged.
- mdFence(text, info), for a whole text embedded in a pack (artifact, proposal, strategy, digest, profile, YAML file): the ADR-0007 document pass, then a backtick fence one longer than the longest backtick run in the text, at least 3. No embedded line can become a pack heading, an ADR-0008 section marker, "## Omitted" or an ADR-0003 marker.
- Line rule: a value never begins a line; pack front matter is written by stringifyBook.

Not escaped: files stored byte for byte as received (imports/<id16>.<ext>, submitted artifacts, strategy.md, stored proposals of submitted kinds). Their id is the hash of the received bytes; each output that shows them escapes there.

Measured (Node v26.12.1, Linux, 2026-11-28, yaml 2.9.1 = lockfile version, scratch scripts outside the repository):
- today's CAP-005 options write U+202E, U+200B, U+FEFF, U+00AD, U+2028 and U+E0041 raw in plain scalars, write U+009B, DEL and U+0085 raw even inside double quotes, write NO, yes, on, 2026-11-27 and 1:20 plain, and write a string with LF as a |- block;
- yaml parse with version 1.1 reads plain NO as false and plain on as true;
- with the two options and the pass: 5000 generated objects (keys and values from the whole set, C0, lone surrogates, astral, YAML indicators, the words above) parse back deep-equal under the ADR-0001 options and under version 1.1; 0 raw set members, 0 C0 other than structural LF;
- each of the 8 vector rows in ADR-0002 rule 4 (gf-arch18) was produced by that script.
- stringifyBook has no caller yet on the CAP-005, CAP-006 and CAP-016 branches (git grep, 2026-11-28).

UNKNOWN - verify: which markdown renderers follow the CommonMark backslash and GFM pipe-escape rules used here (no markdown parser was run). The line rule and the fence hold by construction.

Landing:
- CAP-055 gains the YAML half (two options, the pass, the vector table, a property test, CAP-005 yaml.test.ts expectations moved to the quoted form). Order unchanged; it now also merges before CAP-011. Size is BA/PM's call.
- CAP-011 gains CAP-055 as a dependency. CAP-017 already has it.
- CAP-007 and other YAML writers that merge before CAP-055 build against the rule; whichever merges second regenerates golden YAML. No real book exists.
- Every writer of outside text into YAML gets one hostile-text criterion (criteria note of this context). The markdown functions land in escape.ts with CAP-030 or CAP-026, whichever starts first.

Rejected: library default quoting; quoting only strings that need it; plain schema keys with quoted data keys (not chosen, can come later by amendment); refusing set members (NFR-14); escaping all non-ASCII; escaping all ASCII punctuation in markdown (breaks copied ids); HTML entities; CLI-only escaping.

NFR impact: NFR-14 (hidden text and forged structure in book files and packs) closed for core-written text; NFR-01 holds (enumerated set, pure functions, one form). No owner decision is changed. FYI for the owner, no decision needed: book YAML files will show every text value and key in double quotes.
