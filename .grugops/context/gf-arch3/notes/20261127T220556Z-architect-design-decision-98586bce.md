---
id: 20261127T220556Z-architect-design-decision-98586bce
kind: decision
by: architect-design
at: 2026-11-27T22:05:56.994Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - ADR-0016
  - ADR-0017
  - ADR-0018
  - NFR-10
  - CAP-017
  - EPIC-001
  - FEAT-003
supersedes: 
seal: sha256:a897956c45dbff3162e41b8292501baa5a9326d5363a8517c35a5d1c7138a7e6
---

ADR-0006 amended in place (book layout and M0 formats). File: memory-bank/50-decisions/ADR-0006-book-layout-m0.md. Each edited sentence is marked "(gf-arch3)", and the Status section names the source of each amendment.

- Owner decision 8: the Generic CSV paragraph no longer records unmapped identifiers in unknowns.yaml. A refused import writes nothing: no version, no imports/ file, no saved mapping, no unknowns.yaml entry. NFR-10 holds with no exception. Unmapped identifiers appear only in the dry-run data and the errors, with the exact command to add the instrument (the ADR-0007 refusal contract). NFR-10 is unchanged.
- unknowns.yaml paragraph: it holds gaps about data the book already holds that a successful write recorded, for example an instrument with no sleeve (ADR-0009). A refused command never writes it.
- Prices paragraph (ADR-0017): a missing price or rate is a derived coverage gap. It is never stored in unknowns.yaml, and the holding is excluded from weights.
- policy.yaml paragraph (ADR-0017): cash.excess_must_be_labelled is optional, default false. An optional monitoring {stale_price_days 7, stale_positions_days 45} block is added. Defaults are materialised by policy set.
- Position version paragraph (ADR-0018): imports stay one-account scoped. A manual batch changes exactly the named rows in one or more accounts, with origin {kind: manual, accounts, file, format: trades}.
- Layout (ADR-0016): the book .gitattributes holds `* -text`.
