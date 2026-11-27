---
id: 20261127T215212Z-architect-design-decision-96aaea68
kind: decision
by: architect-design
at: 2026-11-27T21:52:12.509Z
verified_by: 
confidence: high
refs:
  - ADR-0014
  - memory-bank/50-decisions/ADR-0014-import-source-as-of-and-head-check.md
  - ADR-0006
  - ADR-0007
  - EPIC-001
  - FEAT-003
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:431fd4bf544d345c41fdb4e807da0fcbbbe718361b0868ba4c571ef353e51e9a
---

ADR-0014 import source, as-of and head check: accepted. Answers System Analyst SA-Q14, and the "head moved between dry run and apply" mechanism that the FEAT-003 behavior table left to the Architect. File: memory-bank/50-decisions/ADR-0014-import-source-as-of-and-head-check.md. Amends ADR-0006 and ADR-0007.

- Source: `positions import ... [--source <name>]`, with default `generic`. The mapping file is imports/mappings/<source>.yaml with `{schema:1, entries[{kind: isin|symbol, value, instrument}]}`. The version origin becomes `{kind: import, account, file, format: csv, source}`.
- New flag `--map <isin|symbol>:<value>=<instrument-id>` binds a broker identifier to an existing instrument. It is refused with MAPPING_CONFLICT if it contradicts a saved entry, and with INSTRUMENT_UNKNOWN if the instrument does not exist. Mapping order: instrument column, then saved mapping plus --map, then unique ISIN, then unique symbol. On apply, every identifier resolved through --map, ISIN or symbol is saved, so the second import asks nothing (FR-02).
- As-of: a version's `as_of` is the command's --as-of, the date the owner says the holdings are true (default today, echoed). It is not the export date and not the run date. A new field `accounts[{account, as_of}]` records the scoped account's new date, and other accounts carry theirs forward. An earlier as-of is refused with AS_OF_BEFORE_HEAD.
- No change: identical rows with the same as-of give NO_CHANGE (exit 0, nothing written). Identical rows with a later as-of make a new version.
- Head check: a dry run returns data.head. Apply requires `--expect-head <id|none>`; a mismatch gives HEAD_MOVED (exit 2). The check runs under the book lock and applies to positions add too.
- Still UNKNOWN - verify (behavior, not decided here): duplicate rows for one instrument and account, and a row currency that differs from the master.
