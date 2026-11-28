---
id: 20261127T215212Z-architect-design-decision-7519ba87
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.263Z
verified_by: 
confidence: high
refs:
  - ADR-0009
  - memory-bank/50-decisions/ADR-0009-instrument-master-writer.md
  - ADR-0006
  - ADR-0007
  - EPIC-001
  - FEAT-002
  - FEAT-003
  - NFR-04
  - NFR-10
supersedes: 
seal: sha256:6b3f816c3d9547e887f05f60485acfacb9996fd8ff1dc70eb83c2f2994c23c7e
---

ADR-0009 instrument master writer: accepted. Answers System Analyst SA-Q27. File: memory-bank/50-decisions/ADR-0009-instrument-master-writer.md. Amends ADR-0006 and ADR-0007.

- New command `capdesk instruments set <file> [--dry-run]`. It is a partial upsert by id: a new id is added, an existing id is replaced whole, other entries carry forward, and there is no delete in M0. The core writes the full sorted master. An identical result gives the warning NO_CHANGE and writes nothing. The command is gated (ADR-0012) and allowed in `interactive` only.
- Validation runs on the merged master: the ADR-0006 schema, unique id and isin, and exposures summing to 1. When a policy head exists, every sleeve must name a policy sleeve (SLEEVE_UNKNOWN). With no policy yet (setup), sleeves are syntax-checked only and the warning SLEEVES_UNCHECKED is returned.
- `policy set` and `policy validate` now also refuse dropping a sleeve that an instrument still uses (SLEEVE_IN_USE). `policy validate <file> --instruments <draft>` checks the policy and instrument drafts as a pair before owner gate 1.
- Setup order: drafts, then the pair validate, then the owner gate, then `instruments set`, then `policy set`.
- Route after a refused import: draft, `instruments set --dry-run`, owner confirmation, `instruments set`, then a fresh import dry run.
- For an instrument with no sleeve, the same change set adds an unknown (`instrument:<id>`/`sleeve`), and removes it when the sleeve arrives. This is a successful write, so it is independent of SA-Q1. Whether missing exposures are also queued is BA/PM's call (UNKNOWN - verify).
- instruments.yaml stays mutable, not a version series. Blocks reference it through the derived `instruments=` ref (ADR-0010).
- Rejected: a versioned series, full-file replace, separate add/update verbs, hand edit plus adopt, and a joint `policy set --instruments`.
