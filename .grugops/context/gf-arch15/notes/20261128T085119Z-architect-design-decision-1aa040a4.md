---
id: 20261128T085119Z-architect-design-decision-1aa040a4
kind: decision
by: architect-design
at: 2026-11-28T08:51:19.470Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0004
  - ADR-0007
  - ADR-0016
  - CAP-007
  - CAP-017
  - CAP-005
  - CAP-006
  - NFR-01
  - NFR-14
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - src/core/model/canonical.ts
supersedes: 
seal: sha256:090f654c742df49acb34bf4998b9594854cc79f530e2e9b06e7b99e8a6c689da
---

Architect/Design, gf-arch15, ruling 1 of 6: N1 and N2, the canonical bytes. This answers Security/NFR Architect questions 1 and 2 (context cap-006, note 20261128T001206Z-security-nfr-observation-6fc7d2c5). ADR-0002 rule 4 is amended in place and marked (gf-arch15).

Ruling:
- Yes, string escaping is part of the ADR-0002 rule 4 canonical form. There is one form for output and for hashing.
- Every string, object keys included, is written as JSON.stringify writes it. Then each code point in the output escape set is written as a lowercase \uxxxx escape. A code point above U+FFFF becomes two surrogate escapes, so U+E0041 is 󠁁.
- The set is the one Security proposed, unchanged, with 195 code points:
  - U+007F to U+009F;
  - U+00AD, U+061C, U+180E;
  - U+200B to U+200F, U+2028 to U+202E, U+2060 to U+2064, U+2066 to U+206F;
  - U+FEFF, U+FFF9 to U+FFFB;
  - U+E0000 to U+E007F.
- It is enumerated as code-point ranges in code. It is never a \p{...} property class, for NFR-01 across the ADR-0016 matrix. Changing it needs an amendment.
- It lives in one module, src/core/model/escape.ts. canonicalJson and src/cli import it.
- JSON.parse returns the same values, so only bytes and hashes change.
- ADR-0002 rule 4 now holds a normative vector table of 8 rows.

Measured (Node v26.12.1, Linux, 2026-11-28, scratch script outside the repository): a post-pass over JSON.stringify output round-trips a string holding ESC, DEL, U+009B, U+00AD, U+061C, U+202E, U+2028, U+200B, U+FEFF, U+E0041, a backslash, a quote, an e-acute, an emoji and a lone surrogate. The output holds no raw member of the set. JSON.stringify already writes lowercase hex.

Landing: a NEW ticket, which BA/PM cuts and numbers ("output escape set").
- Scope: escape.ts, canonicalJson, replacing CAP-006 clean() with the ADR-0007 text escapes (ruling 2), and docs/commands.md. Size S.
- Depends on CAP-005 and CAP-006.
- Must merge before CAP-017 (CAP-017 gains the dependency) and before M0 exit.
- It is not a dependency of CAP-007. CAP-007 builds against the ruling now. Whichever of the two merges second regenerates any golden or hash fixture that holds a member of the set. No real book exists yet.
- The CAP-005 and CAP-006 confirmed plans do NOT change.

Rejected:
- a CLI-only post-escape (two JSON forms);
- property classes;
- escaping all non-ASCII;
- refusing input that holds the set (NFR-14 keeps cells as written).

Still open, owner architect-design: Security question 3 (markdown and YAML the core writes). It must be ruled before the first ticket that writes CSV-sourced text into a book file or a pack. CAP-011 is the likely first.

No owner approval needed: no owner decision is changed.
