---
id: 20261213T102111Z-architect-design-observation-212468c5
kind: observation
by: architect-design
at: 2026-12-13T10:21:11.157Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - CAP-022
  - CAP-082
  - ADR-0028
supersedes: 
seal: sha256:082280888f623666df7f1f187682fc16ef35317d6d7b1fd9cfde0bc498da440a
---

# Architect/Design: facts the CAP-024 design rests on, read at local main f6997073 (2026-12-13)

- `compute` (src/core/compute/command.ts) refuses a null head with `POLICY_HEAD_NONE` / `POSITIONS_HEAD_NONE`, both listed. Its read order is readHeads, `loadPolicy`, `loadPositions`, `readInstruments`, `listPriceDates`, `readLatestPrices`, then `computeFigures`. `loadPolicy` and `loadPositions` are module-private there.
- `buildSelection` (src/core/prices/selection.ts) takes `base`, `held`, `cashCurrencies`, `latestCloses` and `latestRates`. It does not take the instrument master.
- `listPriceDates` treats a missing or not-dir `prices/` as empty, and an unreadable one as `FILE_MODIFIED`, `file: prices`. `readLatestPrices` reads each date through `readListedFile` under `VERSION_FILE_MAX_BYTES`, and the first fault is the only error.
- `nextNumber` and `candidates` (src/core/book/versions.ts) are typed `VersionKind = "positions" | "policy"`. An unreadable folder gives `Unlisted` (`FILE_MODIFIED`, `the directory cannot be listed (<ERRNO>)`).
- src/core/codes.ts has no `RUN_OPEN`, `RUN_NOT_OPEN` or `RUN_NOT_FOUND`. Only `RUN_FLAG_REQUIRED` is there. No ADR named a code for an unknown run id before ADR-0030. CAP-025, CAP-026, CAP-033 and CAP-050 pin `RUN_NOT_OPEN` only for finished or abandoned runs.
- No ADR fixed the `--workflow` value grammar. ADR-0028 names the M0 workflows `setup`, `update` and `status`. The writer's path rules (src/core/book/paths.ts) refuse links and reserved paths, but accept a nested `runs/0001-a/b/`.
- No ADR fixed how the open run is found, or how the pinned profile is read (ADR-0026 gf-arch10 says only that the profile check reads it). That stays with CAP-025 and CAP-026. ADR-0030 fixes only the reader and the listing rule they use.
- Precedent: every write check that narrows what a writer accepts (P1 gf-arch39, U1 gf-arch76, W1 gf-arch81) was an owner item. Read bounds on non-version files (prices gf-arch53 A2) were Architect rulings.
