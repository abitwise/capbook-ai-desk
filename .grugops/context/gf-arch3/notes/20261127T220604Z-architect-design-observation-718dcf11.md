---
id: 20261127T220604Z-architect-design-observation-718dcf11
kind: observation
by: architect-design
at: 2026-11-27T22:06:04.021Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions
  - memory-bank/plans/nfr-catalog.md
  - memory-bank/30-architecture.md
  - ADR-0016
  - ADR-0017
  - ADR-0018
  - ADR-0019
  - ADR-0001
  - ADR-0002
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - NFR-11
  - NFR-13
supersedes: 
seal: sha256:28215247e613bd6cb678906137b0c6f17215eb12d0f9580f334eaa9c20d3862a
---

gf-arch3 artifacts written. Recorded as an observation because a scripted host refuses artifact-ref.

New:
- memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
- memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
- memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
- memory-bank/50-decisions/ADR-0019-m0-agent-evaluation-cases.md

Edited. Each has a Status paragraph naming the amendment, and edited sentences are marked "(gf-arch3)" or struck through:
- memory-bank/50-decisions/ADR-0001-toolchain.md (runtime and CI rows superseded)
- memory-bank/50-decisions/ADR-0002-determinism-enforcement.md (Status; rule 6 CI bullet)
- memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md (Status; example entry)
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md (Status; layout, policy, position version, Generic CSV, prices, unknowns)
- memory-bank/50-decisions/ADR-0007-cli-contract-m0.md (Status; command list; refused-import contract)
- memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md (Status; two table cells)
- memory-bank/plans/nfr/NFR-11.md and memory-bank/plans/nfr/NFR-13.md (rewritten targets)
- memory-bank/plans/nfr-catalog.md (NFR-11 and NFR-13 lines, _Updated_ line)
- memory-bank/30-architecture.md (Decisions pointer now lists ADR-0016 to ADR-0019)

Not touched: tickets, board, epics, FEAT files, AGENTS.md, .grugops/factory.config.json. `node tools/grugops/state-check.js .` reports no findings. Nothing committed.
