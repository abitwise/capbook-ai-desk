---
id: 20261213T124936Z-architect-design-observation-ba49a0be
kind: observation
by: architect-design
at: 2026-12-13T12:49:36.660Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - ADR-0030
  - ADR-0006
  - ADR-0026
  - NFR-10
  - NFR-14
  - NFR-15
  - 20261213T124700Z-orchestrator-decision-ec49dd78
supersedes: 
seal: sha256:06cbd97a22372fc1d06bf0c403b29b1066acd665c8b604e853ee4b3b66d7548e
---

# Architect/Design: facts behind ADR-0030 decision 7 as accepted (read at grugops/planning f891394a, 2026-12-13, nothing run)

- Owner approval: note 20261213T124600Z-orchestrator-decision-7b655264 (context `owner-decisions`), verbatim "M1 option A". Routing: note 20261213T124700Z-orchestrator-decision-ec49dd78.
- Constants: `VERSION_FILE_MAX_BYTES = 16777216` (`src/core/book/read.ts:59`), `PARSE_WORK_MAX = 144179200` (`src/core/model/yaml.ts:82`). Reserve arithmetic: 16777216 − 1048576 = 15728640; 144179200 / 16 = 9011200; 144179200 − 9011200 = 135168000 (15/16 of the budget).
- Precedent for the order and shape: `src/core/positions/store.ts` lines 97-120 run the byte check (`bytes.length > VERSION_FILE_MAX_BYTES`), then `parseWork(decoded) > PARSE_WORK_MAX`, each a single `VERSION_TOO_LARGE` with no file, line, field or data, before any write. At-limit is accepted (strict `>`).
- Test seam precedent: `src/core/prices/set.ts` `Limits { maxBytes, parseWorkBudget }`, "smaller in tests".
- `parseWork(text, budget)` returns early once the sum passes `budget`, so a reserve budget can be passed directly.
- CAP-024 scope (ticket at f891394a) does include the library additions: scope bullet "Library functions for later tickets to add packs, artifacts, proposals and verdicts", criterion 6, and plan T3 `addToRun` for roles, artifacts, proposals and verdicts. So the routing note's "library additions are later tickets" holds only for their CLI callers. The functions are CAP-024's, and they get the check now.
- CAP-024 has no dry run on the run commands (no "dry" in the ticket). The plan drops "a re-read after the write", so the check is the last step before the write.
- CAP-025 (ticket): `run finish` writes `outcome_reasons[]` copied from verdict reasons, and `run abandon [--reason]` writes argv text. Neither has a stated length rule. Escaping can grow a raw byte up to 6 bytes (ADR-0006 gf-arch42, U+007F). Per-platform argv length limits: `UNKNOWN - verify`.
- Stale pointer lines outside ADR-0030: ADR-0006 Status (cap-024-arch pointer, line 55) and ADR-0026 Status (cap-024-arch pointer, line 101) still say the manifest write check is "owner item M1, not approved". They were not edited, because the ask limits the commit to ADR-0030.
