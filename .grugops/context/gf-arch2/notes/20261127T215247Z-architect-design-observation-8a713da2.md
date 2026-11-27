---
id: 20261127T215247Z-architect-design-observation-8a713da2
kind: observation
by: architect-design
at: 2026-11-27T21:52:47.670Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions
  - memory-bank/30-architecture.md
  - ADR-0009
  - ADR-0010
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0015
  - ADR-0003
  - ADR-0004
  - ADR-0006
  - ADR-0007
supersedes: 
seal: sha256:aea7684275f814caae005bc404a19e42b7fd5c0588b790edc1829644716d0ff0
---

gf-arch2 artifacts written. This is recorded as an observation because a scripted host refuses artifact-ref.

New:
- memory-bank/50-decisions/ADR-0009-instrument-master-writer.md
- memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md
- memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
- memory-bank/50-decisions/ADR-0012-owner-approval-records.md
- memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md
- memory-bank/50-decisions/ADR-0014-import-source-as-of-and-head-check.md
- memory-bank/50-decisions/ADR-0015-manual-price-correction.md

Edited (one "Amended by" paragraph added to each Status section; no other text changed):
- memory-bank/50-decisions/ADR-0003-computed-block-markers.md
- memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md
- memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
- memory-bank/30-architecture.md: the "Decisions (ADRs)" pointer now lists ADR-0009 to ADR-0015.

Not touched: tickets, board, epics, FEAT files (including acceptance and the Behavior sections), NFR files and the NFR catalog (no new NFR), .grugops/factory.config.json, AGENTS.md. `node tools/grugops/state-check.js .` reports no findings. Nothing committed.
