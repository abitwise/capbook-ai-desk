---
id: 20261127T220557Z-architect-design-decision-69964bc2
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.041Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - ADR-0009
  - ADR-0014
  - ADR-0018
  - NFR-10
  - CAP-017
  - EPIC-001
  - FEAT-003
supersedes: 
seal: sha256:3ce4120b37ba6881ce26fa5511ff30f52aa8b3d0c49889fb9f05a733c5d86e6e
---

ADR-0007 amended in place (CLI contract). File: memory-bank/50-decisions/ADR-0007-cli-contract-m0.md. Records owner decision 8 and points at ADR-0016 and ADR-0018.

Refused-import output contract, new. `positions import` with any unmappable or invalid row exits 2 on both dry run and apply, and writes nothing. It lists EVERY failing row:
- errors[]: one per row, with line and field, code ROW_UNMAPPED for an unmapped row, and the existing validation codes for invalid values.
- data.unmapped[]: one entry per row, {line, account, identifiers{instrument?, isin?, symbol?}, currency?, reason NOT_IN_MASTER|AMBIGUOUS_ISIN|AMBIGUOUS_SYMBOL, instrument_draft, add_command, map_command}.
  - instrument_draft: the identifiers and currency from the row are filled in, and id, name, type and sleeve are null, never guessed.
  - add_command: the exact `capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run` (ADR-0009).
  - map_command: the exact import re-run with `--map <isin|symbol>:<value>=<instrument-id>` (ADR-0014), for an instrument that already exists.
- data.retry_command: the exact import dry run to repeat, built from the command's own arguments.
- The text output carries the same content. Nothing is queued; the owner adds the instrument and re-runs.

Also: the command list now shows `positions add <file> [--dry-run] [--expect-head]` (ADR-0018).
