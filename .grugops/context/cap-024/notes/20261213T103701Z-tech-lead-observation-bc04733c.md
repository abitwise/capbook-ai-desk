---
id: 20261213T103701Z-tech-lead-observation-bc04733c
kind: observation
by: tech-lead
at: 2026-12-13T10:37:01.046Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - ADR-0006
  - ADR-0004
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:3d8e42483fe5acf7e70038ac1aa674c3f43a39ec99ad6b8cbfda25a15ee1082b
---

# Tech Lead: CAP-024 base facts at local main 856c0b9e (read, not run)

- `src/core/compute/command.ts`:
  - `loadPolicy` and `loadPositions` are module-private.
  - The order is `readHeads`, policy, positions, `readInstruments`, `listPriceDates`, `readLatestPrices`, `computeFigures`.
  - `compute()` has one caller, `computeCommand` in `src/cli/commands.ts`.
- `computeFigures` (`src/core/compute/figures.ts:158`) calls `buildSelection` with the base, the held instruments and the cash currencies. `buildSelection` de-duplicates and sorts its inputs itself, so unsorted inputs from a separate read give the same id.
- `src/core/book/writer.ts:55`: `WriteContext.run` is typed `null` ("always null until runs exist (CAP-024)"). No ADR or ticket names the `run` value of `run start`'s own ledger entry (Q2).
- `kit_version`: the name appears only in ADR-0006 (manifest), ADR-0008 (pack) and ADR-0028. No source is named. `package.json` `files` holds `dist/` and `kit/` (Q1).
- `src/core/book/paths.ts` `diskFault`:
  - a link at `runs` gives "symbolic link on the path";
  - a regular file at `runs` gives "a parent on the path is not a directory".
  - Both are `PATH_REFUSED` at writer step 3. This confirms the ADR-0030 d4 `not-dir` case by reading.
- Existing tests that enumerate the registry:
  - `test/cli/book.test.ts:116-119` (`FLAG_VALUE`), `:168-190` (the `DEFAULT_COMMANDS` list) and `:231-239` (the mutates list);
  - `test/cli/out-of-band-write.test.ts:552-555` (`FLAG_VALUE`);
  - `test/core/codes.test.ts:135`, `:169`, `:179` (`78`) and `:195`.
  - Last change to these three files: 22e6f8be.
- The seam precedent for observation 330c65fe: `test/core/book/cap082-qe.test.ts` wraps `readdirSync` with a per-path `pass` count, so step 2a's listings pass and only the command's own listing faults.
- The fixture precedents are `test/core/book/config-read.test.ts` (`fstatSync`/EIO read seam), `test/helpers/doctor.ts` `testWrite` (a file with its ledger entry) and `test/core/book/unknowns.test.ts` (an over-`PARSE_WORK_MAX` document under 16 MiB).
- `vitest.config.ts` `HEAVY_TEST_FILES` holds `test/cli/compute-heap.test.ts`. `test/build/heavy-files.test.ts` derives the list from the heap caps in the sources.
- On the board, CAP-140 (Ready for Dev) edits `test/cli/compute.test.ts` (a timeout), and CAP-086 (Ready) lists `src/core/codes.ts` and `docs/commands.md`.
