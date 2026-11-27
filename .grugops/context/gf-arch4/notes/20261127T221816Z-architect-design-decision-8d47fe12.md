---
id: 20261127T221816Z-architect-design-decision-8d47fe12
kind: decision
by: architect-design
at: 2026-11-27T22:18:16.467Z
verified_by: 
confidence: high
refs:
  - ADR-0022
  - memory-bank/50-decisions/ADR-0022-record-references-in-artifacts.md
  - CAP-032
  - FEAT-006
  - EPIC-001
  - NFR-10
  - ADR-0003
  - ADR-0010
  - ADR-0019
supersedes: 
seal: sha256:46f259e2e3b53c218c5843994bbb1ad0d4e42df3c18b907b7c48b361c3f92ffc
---

ADR-0022 Record references in artifacts: accepted. File: memory-bank/50-decisions/ADR-0022-record-references-in-artifacts.md. It answers the CAP-032 gap and the FEAT-006 row "detection rule for mentions". Amends ADR-0003 (one more verify check, outside computed blocks).

- A mention is a token `capdesk:<kind>/<id>`.
  - kind: lowercase `[a-z][a-z0-9-]*`. In M0 it is signal, decision or dossier.
  - id: the longest run of [A-Za-z0-9._-], with trailing `.`, `_` and `-` trimmed.
  - The token is written bare or as a markdown link target.
  - It counts only where the character before `capdesk:` is not one of [A-Za-z0-9_./:-]. Block and pack markers have no `/` after the word, so they are never tokens.
- Scan scope: front matter and body, code spans included. Computed-block bodies and marker lines are excluded. No markdown parsing.
- verify reports every failing mention in file order, each exit 2 with its line:
  - REF_KIND_UNKNOWN (kind not in the registry);
  - REF_MALFORMED (empty id);
  - REF_NOT_FOUND (no such record).
  - It fails at submit (book unchanged) and on a later verify.
- The seam is a registry in src/core/artifacts/refs.ts, kind to resolver. In M0 all three resolvers find nothing, so any M0 mention fails. The M1+ ADRs that create the journal, dossiers and signals set each id format within the token charset and plug in a resolver.
- Kit rule: cite records only as tokens. From M1, packs print ids in token form. The Compliance checklist includes "every cited record uses the token".
- Limit: a prose mention without the token is not detected, the same as prose numbers (ADR-0003). Compliance carries it, and later an ADR-0019 eval check kind can.
- CAP-032 criteria, ready to write:
  - `capdesk:decision/D-0001` outside blocks gives exit 2 REF_NOT_FOUND, naming decision, D-0001 and the line;
  - `capdesk:decison/x` gives REF_KIND_UNKNOWN;
  - "decision DEC-1" without a token is not a mention, and verify exits 0;
  - a token inside a block body is ignored.
- Rejected: id-shaped heuristics (no formats exist yet; false positives on tickers and ISINs); a front-matter refs list only; links to record file paths; wiki [[ ]] syntax.
