---
id: 20261214T003509Z-software-engineer-decision-1792b316
kind: decision
by: software-engineer
at: 2026-12-14T00:35:09.879Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - cap145-dev
  - 88201b95
  - 9504b99a
  - ADR-0013
  - ADR-0030
  - S24-1
  - R-024-1
  - 3edf5351
supersedes: 
seal: sha256:c8db88ad59c4b21337c3086e7c7140b661a461de0893681c0c0e2d4de137283f
---

# CAP-145 dev (cap145-dev): candidate 3edf5351, implemented as planned (88201b95)

Branch `grugops/ticket-to-pr-CAP-145`, worktree `/tmp/capdesk-cap145`, cut from local main 8d00af88 (code = 633230d0). One commit, 9 files, as F1 planned.

- T1: `RUN_NOT_OPEN: usage` in `src/core/codes.ts` after `RUN_NOT_FOUND`; one `## Codes` row in `docs/commands.md` (error, 2, "the shared open-run check (no command calls it yet; CAP-025, CAP-026, CAP-033, CAP-050)", "ADR-0013, ADR-0030 (decision 13)").
- T2: `runNotFound(id, field: "run" | "id" = "id")`, callers unchanged. `readOpenRun(root, id, field): ManifestResult` in `src/core/run/manifest.ts`: RUN_ID first (runNotFound with the caller's field, no fs call), then one `readManifest`; its RUN_NOT_FOUND is re-shaped to the field, any other fault returned unchanged; `status !== "open"` gives `RUN_NOT_OPEN`, `field`, message `the run is not open`, hint `start a new run with capdesk run start`, `data: { run: id }`; else the reader's `{ ok: true, manifest }`.
- T3: `readerAccepts(m)` = `schema.safeParse(m).success` and a recursive well-formed walk over every key and string (arrays, objects). First in `checkedWrite`; false gives exactly `{ code: "INTERNAL_ERROR", message: "the core built a run manifest that its own reader would refuse" }`, returned not thrown. `manifestText`, `toBytes`, `checkManifestWrite` follow unchanged (decision 7 last).
- T4: `runStartCommand.checkFlags` gains `harness`: `given(harness) && !harness.isWellFormed()` pushes `FLAG_VALUE_INVALID`, `--harness must be well-formed Unicode text`, `field: harness`. Docs: the usage-checks clause at the `run start` section and a step 5 sentence for the S24-1 INTERNAL_ERROR (exit 1, decision 15 message, every manifest writer).
- T5 E-1 `test/core/codes.test.ts` exactly as declared (CAP145 const, title, 79 -> 80, `...CAP145`). Owner signs "CAP-145 E-1" by name before merge. No other existing test edited.
- New tests: `test/core/run/cap145-open-run.test.ts` (c2 and c3, 8 tests; the `node:fs` seam records readdir, open and lstat only while armed, so c3 shares the file), `test/core/run/cap145-self-check.test.ts` (c4, 2 tests, includes the injected-registry `run()` exit 1 with no `  stack:` line), `test/cli/cap145-harness.test.ts` (c5, 3 tests incl. a well-formed control). For malformed ids the seam asserts 0 recorded fs calls at all (stronger than "0 holding the id").
- Deviation: none in scope. Not done: the 3 suite-lock runs (lock-blocked, see the observation note).
