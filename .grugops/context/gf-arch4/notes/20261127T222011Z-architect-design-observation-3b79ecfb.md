---
id: 20261127T222011Z-architect-design-observation-3b79ecfb
kind: observation
by: architect-design
at: 2026-11-27T22:20:11.576Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions
  - memory-bank/30-architecture.md
  - memory-bank/plans/nfr-catalog.md
  - memory-bank/plans/nfr/NFR-02.md
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - ADR-0003
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - NFR-02
supersedes: 
seal: sha256:adcb1fa752a21e549778c9f3ea187713dc39e6c9f99d36503fa1f3d205567ac5
---

gf-arch4 artifacts written. Recorded as an observation because a scripted host refuses artifact-ref.

New:
- memory-bank/50-decisions/ADR-0020-book-config-and-forced-role-load.md
- memory-bank/50-decisions/ADR-0021-compliance-before-owner-gates.md
- memory-bank/50-decisions/ADR-0022-record-references-in-artifacts.md

Edited. Each has a Status paragraph naming gf-arch4, and edited sentences are marked "(gf-arch4)" or struck through:
- memory-bank/50-decisions/ADR-0005-adapter-output-location.md (rule 4 corrected; rule 7, the install order, added)
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md (Status; layout; manifest; compliance-verdict front matter)
- memory-bank/50-decisions/ADR-0007-cli-contract-m0.md (Status; command list)
- memory-bank/50-decisions/ADR-0003-computed-block-markers.md, ADR-0011-out-of-band-edits-and-adopt.md, ADR-0012-owner-approval-records.md, ADR-0013-run-lifecycle-and-revisions.md (Status paragraphs only)
- memory-bank/plans/nfr/NFR-02.md (Verified-by line)
- memory-bank/plans/nfr-catalog.md (_Updated_ line only)
- memory-bank/30-architecture.md (the Decisions pointer lists ADR-0020 to ADR-0022)

Not touched: tickets, board, epics, FEAT files, AGENTS.md, .grugops/factory.config.json. Nothing committed.
