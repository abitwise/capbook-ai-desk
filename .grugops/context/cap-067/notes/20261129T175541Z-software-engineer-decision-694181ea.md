---
id: 20261129T175541Z-software-engineer-decision-694181ea
kind: decision
by: software-engineer
at: 2026-11-29T17:55:41.141Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - ADR-0006
supersedes: 
seal: sha256:ce76b7e4f9d7b476781eeff49dc4561ed549fe95646e8b60aa80183dcf3238cd
---

CAP-067 subtask cap-067-dev2: criterion 4 now matches the gf-plan41 wording and the gf-arch39 ruling (ADR-0006).

Commit e5069be on grugops/ticket-to-pr-CAP-067 (parent dce0388). One file: test/core/positions/version-size.test.ts.
- VERSION_SIZE_LIMIT = 6291456 (6 MiB per costliest single-input shape), citing ADR-0006 gf-arch39; it was 4194304.
- `it.fails` removed. No skip; there is no policy case (it waits for CAP-010).
- The asserted cases are the three named shapes, each built with buildScoped(null, null, change) from a generic CSV (header plus rows, LF) of at most 1048576 bytes, one test per shape:
  - (a) a 1-character ASCII account with short rows: 45645 rows, CSV 1048556 bytes, version 4882985 bytes;
  - (b) the same rows with the account U+0001: 45645 rows, CSV 1048556 bytes, version 5019926 bytes;
  - (c) an account of 50 U+0085 characters: 8605 rows, CSV 1048531 bytes, version 3493198 bytes.
  These are 12 bytes under the Architect's 58227f0 numbers (4882997, 5019938, 3493210). The gap is the origin strings from the test helper.
- Six extra shapes stay as recorded measurements held to the same limit, and all pass. The largest is 4898196 bytes (one U+0080 or U+0085).
- Every escape is written as a visible escape. No raw invisible characters, so the CAP-058 guard holds.

Gate on e5069be: npm ci ok. lint, typecheck and build exit 0. vitest --coverage: 92 files, 2088 tests passed, 0 expected-fail, and the coverage report printed (All files 97.57 stmts / 93.84 branch / 100 funcs / 98.28 lines). check-licences ok. prettier --check clean. skip-integrity with --skip-count 0: no findings. No timeouts.
