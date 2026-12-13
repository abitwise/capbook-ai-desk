---
id: 20261213T125415Z-ba-pm-observation-80e73de8
kind: observation
by: ba-pm
at: 2026-12-13T12:54:15.640Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - NFR-15
  - 20261213T124936Z-architect-design-observation-ba49a0be
supersedes: 
seal: sha256:0aefacf07311e3be5cd3d2c09e42d34e242602f508ed61203095a37fd2b5861a
---

# BA/PM: shipped code decision 7 reuses, and the run finish growth that sizes criterion 20 (read at grugops/planning 79406259, not run)

- `VERSION_FILE_MAX_BYTES = 16777216` at `src/core/book/read.ts:59`; `PARSE_WORK_MAX = 144179200` at `src/core/model/yaml.ts:82`; `parseWork` exported at `src/core/model/yaml.ts:131`.
- `VERSION_TOO_LARGE` is registered at `src/core/codes.ts:77`, so decision 7 adds no code.
- `src/core/positions/store.ts` emits `VERSION_TOO_LARGE` from a byte check (line 102) and then a `parseWork(...) > PARSE_WORK_MAX` check (line 111): the order decision 7 copies.
- `src/core/prices/set.ts` has `export interface Limits` (line 59) and a "For tests only (Limits)" option (line 256): the test-limit seam decision 7 names.
- In CAP-024, `run finish` changes only `status` (`open` to `finished`, 4 more bytes) and `finished_at` (`null` to a timestamp). So criterion 20's stored manifest must sit within those few dozen bytes of 15728640 for `run finish` to build more than 15728640 bytes. The exact growth depends on `stringifyBook` quoting: `UNKNOWN - verify` (Tech Lead builds the fixture).
