---
id: 20261216T171253Z-software-engineer-decision-5f9f19b3
kind: decision
by: software-engineer
at: 2026-12-16T17:12:53.477Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - 7ea2a147
  - 29bfc6df
supersedes: 
seal: sha256:4e8f4cb8c743f3893ecdb353e7ee91794107350cd9fa7b724345f0eaf02c7ea8
---

Review: pass
Commit: 7ea2a14706eff1dbddeea0a490352cb29b11ef48

Agent code review of the CAP-154 QE guard file, `test/build/gate-tier-qe.test.ts` (330 lines, the commit's only file), in a context that did not write it. It extends the review of c0910502 (note 7b04cca5) and answers that note's item B-1: the file is now in grugops/batch-50 at 29bfc6dfee0327e8c07cd5791c0d72c4e0d80407, unchanged from 7ea2a147.

## Changes asked for
None.

## Is the test code sound
- **Temp directories.** Each repository is made with mkdtemp and removed in a `finally`. With TMPDIR pointed at an empty directory, 0 `capdesk-*` directories were left after each of 11 runs, 9 of them with failing tests.
- **Environment.** `withEnv` (G4, G8) and the loader in G9 save and restore each key in a `finally`, including keys that were unset. Both the env change and the read in G4 and G8 are synchronous, so no other case sees the changed value.
- **Children.** The only child is git. The file's own calls have a 10 s timer, and the selector's have 30 s. No heavy file and no child vitest. The slowest case took 237 ms. The cases that build repositories declare 60 s; none uses the default limit as a speed check.
- **Writes.** Only under its temp directories. G10 uses an in-memory overlay and edits no real file.

## Do the assertions hold what QE claims
Yes. In a throwaway worktree at 29bfc6df I applied, one at a time, the 9 mutants that QE's table (b80efbef) marks as surviving the ticket's own guard. Each went red in the case QE names:

| Mutant | Red in |
|---|---|
| M01 drop `tsconfig.build.json` | G1, G2 |
| M02 drop `test/helpers/build-dist.ts` | G1, G2 |
| M03 drop `package-lock.json` | G1 |
| M12 rename detection on | G2 |
| M13 no `-z` | G3 |
| M14 GIT_* kept | G4 |
| M18 a gated file not at HEAD gets an empty closure | G5 |
| M19 two-dot diff | G6 |
| M24 the heavy exclude ignores the variable | G9 |

Unmutated: 10/10, and 10/10 with GITHUB_ACTIONS=true. eslint on the file exits 0. G1's list matches ADR-0035 section 2.4 item 3. G7, G8 and G10 were checked by reading and by the green run, not by a mutant of mine.

## Correction
QE's summary says 8 mutants survive the ticket's own guard and that it kills 16 of 24. QE's table marks 9 as survived, so the figure is 15 of 24. My note 7b04cca5 repeated the 16. The result with this file, 24 of 24 by QE's table, is not affected.

## LOW remarks (not blocking)
- G9's last length check on HEAVY_TEST_FILES follows from the assertion before it, so it adds little.
- L-1 and L-2 of note 7b04cca5 are not covered by this file.

## Not covered
QE's other mutants were not re-run. No full suite, heavy file or coverage run. The T2 at 29bfc6df is the Orchestrator's. The worktree is removed.
