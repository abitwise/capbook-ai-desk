---
id: 20261213T132333Z-software-engineer-observation-07d728e7
kind: observation
by: software-engineer
at: 2026-12-13T13:23:33.577Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - branch:grugops/ticket-to-pr-CAP-024
  - 04c013cf
  - 20261213T103705Z-tech-lead-decision-6c97434e
  - 20261213T130155Z-tech-lead-decision-984a3f62
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:cf5d9679d7345bb6b64e1818248b758a81b6dcf24e46ccacbdd372f42e3631d0
---

# Engineer: CAP-024 artifact record: implemented on grugops/ticket-to-pr-CAP-024 at 04c013cf (cap024-dev; an observation because an artifact-ref needs a gate run, none exists yet)

Branch `grugops/ticket-to-pr-CAP-024`, worktree `/tmp/capdesk-cap024`, cut from local main 19c8c671. `git diff --stat f8c3a5b4 19c8c671 -- src test docs vitest.config.ts package.json` was empty, so the plan's lines held. Not pushed, not merged.

Commits:
- 03c476ff `feat(run)`: T1 to T8, docs, the heavy-file entry.
- 38517793 E-1 `test/core/codes.test.ts`; 2e46a6f9 E-2 `test/cli/book.test.ts`; 04c013cf E-3 `test/cli/out-of-band-write.test.ts`. Each landed at exactly the planned lines (:135/:169/:179/:195; :118/:188/:237; :554). The owner still signs "CAP-024 E-1..E-3" by name before merge.

Source:
- `src/core/compute/inputs.ts` (new): `loadPolicy`, `loadPositions` (moved verbatim), `readPriceInputs`, `readSelectionId`. NFR-15 drop points as planned: helpers keep only `base_currency`, then the held list and cash currencies.
- `src/core/compute/command.ts`: imports the loaders and `readPriceInputs`. Its order, messages and outputs are unchanged.
- `src/core/run/manifest.ts` (new): `WORKFLOWS`, `RUN_ID`, the strict schema with the `prices` null invariant, `readManifest` (d5 then the d6 table), `listRuns`, `nextRunNumber`, `runIds`, `manifestText`, `ManifestLimits`, `MANIFEST_FULL`, `MANIFEST_RESERVE` (each derived from the constant), `checkManifestWrite`.
- `src/core/run/commands.ts` (new): `resolveDispatch`, `startRun`, `finishRun`, `addToRun`, `runStatus`. The write check is the last step in each `applyChanges` build.
- `src/core/book/install.ts` (new): `bookKitVersion()` gives null.
- `src/core/book/writer.ts`: `WriteContext.run` is `string | null` (d9).
- `src/core/codes.ts`: `RUN_NOT_FOUND`.
- `src/cli/commands.ts`: `runStartCommand`, `runFinishCommand`, `runStatusCommand`, appended after `computeCommand`.
- `docs/commands.md`: two run sections, the `RUN_NOT_FOUND` row, and run commands appended to the `VERSION_TOO_LARGE`, `FILE_MODIFIED` and `FILE_MISSING` rows. The table was not re-padded.
- `vitest.config.ts`: `test/cli/run-heap.test.ts` added to `HEAVY_TEST_FILES`.

Tests (new): `test/core/compute/inputs.test.ts`, `test/core/run/{manifest,dispatch,additions,write-check}.test.ts`, `test/cli/{run,run-faults,run-seams,run-cap}.test.ts` (light), `test/cli/run-heap.test.ts` (heavy: c19 and c20), `test/fixtures/run/0001-status.manifest.yaml` (golden, with `<core_version>`, `<policy>` and `<positions>` placeholders filled in by the test), `test/helpers/run-book.ts`.
