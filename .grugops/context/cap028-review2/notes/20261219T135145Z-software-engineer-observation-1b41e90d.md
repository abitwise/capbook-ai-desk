---
id: 20261219T135145Z-software-engineer-observation-1b41e90d
kind: observation
by: software-engineer
at: 2026-12-19T13:51:45.635Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-051
  - aff5bf1e750672b8420cda48f6790f996d93bfed
  - 2272b6ed
  - 7881bebb
  - 1fe0c0a3
  - b17350c0
  - 7dd2d27e
  - 665e6130
  - c510817e
supersedes: 
seal: sha256:984986a0191ef5592606de9f7826aad72d0921aa5d9698e437fd1194dc61cf0e
---

Review: pass

Commit: aff5bf1e750672b8420cda48f6790f996d93bfed

Branch `grugops/qe-CAP-028`. I did not write these commits. No blocking finding.

**The earlier passes of both tickets carry over to aff5bf1e:** CAP-028 code review 1fe0c0a3 and Security b17350c0; CAP-051 code reviews 7dd2d27e and 665e6130 and Security c510817e. Their risks and conditions stay open, `render-heap` on this code above all. Why they carry over:
- No `src/` file changed after the two reviewed heads, except by a merge with no conflict in code.
- CAP-051's reviews already used a trial merge with `main` 836023dc, which 5dba5379 contains. So the only new combination is CAP-028's pack code with CAP-051's gate.
- That combination is sound by reading: the run checks need `ctx.approval`, and `context --run` passes none, so a pack write is not gated. The pack and gate tests pass together.

## The three commits
1. **5dba5379..0b6f7909: tests only.** One new file, `test/cli/cap028-qe.test.ts`, 149 lines, 16 tests; no skip.
   - **Titles match assertions.** I read all of them against the code. Eight mutations in a scratch clone: seven failed the test whose title describes the fault. One let `show` build the current digest for the argument `none`; it lived, because the hash in the record still gives `REF_NOT_FOUND`. A stronger mutation of the same line (always the fixed line for `none`) was one of the seven.
   - **No raw invisible character:** plain ASCII.
   - **No machine-dependent value:** fixed clock and host; the process id and temp folders are never compared with a literal.
2. **b68843a5: nothing beyond the two parents and the named row.** `--remerge-diff` shows only the `FLAG_NOT_APPLICABLE` row of `docs/commands.md`.
3. **aff5bf1e: true of the code.**
   - `FILE_MODIFIED` row: `checkRunState` in `gate.ts` gives it for `runs` and for the manifest, on all three gated commands.
   - Broken-ledger sentence: `strategy()` in `texts.ts` reads the ledger only when `strategy.md` is missing; `report()` always reads it first.
   - `KIT_INVALID` row: same words, now in column.

## Docs nits, not blocking; fix with the next edit of that page
- **N1.** The `FLAG_NOT_APPLICABLE` row is 25 characters out of column (as at bbe714ab).
- **N2.** I confirm the gap in 2272b6ed: two approvals on any gated apply also give `FLAG_NOT_APPLICABLE` (`main.ts`), and the row does not say so. Older than this merge.

## Runs (scratch clone of aff5bf1e, core 2, no suite lock)
- 8 light files (both QE files, `run-gate`, `packs-strategist`, `texts`, `test/docs`): 80 of 80 passed.
- 50 light files (`packs-*`, `context*`, CAP-026, the writer gate and race tests, `invisible-chars`, `heavy-files`, `no-skip`, `test/lint`): 4589 of 4589 passed.
- Typecheck clean; ESLint and Prettier clean on the new file.

Not checked: heavy files (the batch gate must run `render-heap`), the full light suite, full lint, coverage, the CI-mode check, macOS.
