---
id: 20261214T094216Z-qe-e2e-observation-f69c3dd4
kind: observation
by: qe-e2e
at: 2026-12-14T09:42:16.875Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - cap145-qe
  - branch:grugops/qe-CAP-145
  - b32e5a69
  - 3edf5351
  - test/core/run/cap145-qe.test.ts
  - test/cli/cap145-qe.test.ts
  - ADR-0030
  - S24-1
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:d73f7a8faf900c840d19dd72742a14077dea4d5ed663e107da3cdbdec1f055f1
---

# CAP-145 QE tests (cap145-qe): 44 new tests on grugops/qe-CAP-145 at b32e5a69

Stamped 2026-12-14T09:41:37Z (date -u). Branch `grugops/qe-CAP-145`, worktree `/tmp/capdesk-cap145-qe`, cut from candidate 3edf5351. One commit, b32e5a69, with 2 new files. No product code and no existing test changed. A scripted host refuses `artifact-ref`, so this is the pointer.

- `test/core/run/cap145-qe.test.ts` (38 tests, library level, a pass-through `node:fs` seam that records only while armed):
  - c2: 10 more malformed ids (`""`, a trailing `\n`, a trailing `/`, `./`, a leading `/`, NUL, a lone surrogate, upper case, a trailing space, letters for digits). Each gives 1 RUN_NOT_FOUND for both fields, with 0 fs calls. Also: `0001-setup` while only `0001-status` exists; a `runs/0002-status/` directory with no manifest (RUN_NOT_FOUND with the caller's field); no id text in the message or hint.
  - c3: `status: failed` gives RUN_NOT_OPEN. A status outside the schema gives the reader's single FILE_MODIFIED (`does not fit the manifest schema`), with no `data` and no RUN_NOT_OPEN. A finished manifest that is also outside the schema gives FILE_MODIFIED, which wins. The manifest is opened exactly once, whether the run is open or not (one reader, never twice).
  - c4 and scope (every writer): addToRun on all 4 lists with 14 bad entries:
    - roles: U+DC00, a reversed pair, a lone surrogate in `omitted[]`, `pack_bytes` -1 and 1.5, an empty `role`;
    - artifacts: a missing `supersedes`, a lone surrogate `path`;
    - proposals: a `mapping` without `source`, an extra key;
    - verdicts: a bad `gate`, a bad `verdict`, a lone surrogate in `reasons[]`, an extra key in `items[]`.
    - Each gives exactly 1 decision 15 INTERNAL_ERROR, `data` `{}`, the book byte-identical (snapshot, ledger, `runs/` listing) and no `.capdesk/lock`.
  - c4 also: the lock is released, so the next good addition writes 1 ledger entry. The self-check runs before the write check: under 16-byte test limits, a refused oversize entry is INTERNAL_ERROR, not VERSION_TOO_LARGE, and a valid entry is VERSION_TOO_LARGE (the control). Library `startRun` refuses with INTERNAL_ERROR on a surrogate harness, an empty core version and an invalid as-of, with no `runs/` entry. `finishRun` refuses a surrogate `finished_at` and the run stays open. Control: well-formed astral text is written and reads back unchanged.
- `test/cli/cap145-qe.test.ts` (6 tests, through `run()`):
  - c5: `--harness` with U+DC00 gives exit 2 and 1 FLAG_VALUE_INVALID. In text mode it is exit 2 with one error line and no argv text, lone surrogate or U+FFFD on stderr. Step 1 runs before the profile check (`--profile readonly` gives the same single error). Well-formed astral `--harness` is recorded exactly as given.
  - c2 and c3 through `run()` with an injected command that calls `readOpenRun`: a finished run gives exit 2 and 1 RUN_NOT_OPEN for each field, `data.run` the id, and the id absent from text-mode stderr. A malformed id gives exit 2 and RUN_NOT_FOUND, with the id absent from stderr. An open run gives exit 0.
