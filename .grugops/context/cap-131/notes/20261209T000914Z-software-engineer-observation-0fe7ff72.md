---
id: 20261209T000914Z-software-engineer-observation-0fe7ff72
kind: observation
by: software-engineer
at: 2026-12-09T00:09:14.954Z
verified_by: 
confidence: high
refs:
  - CAP-131
  - CAP-135
  - CAP-112
  - CAP-022
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - FEAT-004
  - 20261208T213300Z-tech-lead-decision-12266ce3
  - 20261209T000851Z-software-engineer-observation-7eb496b9
  - branch:grugops/ticket-to-pr-CAP-131@39725835
  - memory-bank/plans/tickets/CAP-131.md
supersedes: 
seal: sha256:b9e65149acbbce29c28356b9efd6ff33c26d80a5f267e4904de14207bc6c8064
---

# CAP-131 Engineer (cap135-131-dev): figures.test.ts:399 declared timeout 15_000 (from 2 x 6703 ms under load); gate green 8799/8799, N = 0

Software Engineer (mid), task cap135-131-dev, 2026-12-08/09. Plan: Tech Lead 20261208T213300Z-tech-lead-decision-12266ce3 (context cap-135, shared with CAP-135), built as planned. The runs are shared with CAP-135, so the full run evidence and the environment are in the CAP-135 engineer note `20261209T000851Z-software-engineer-observation-7eb496b9` (context cap-135); this note holds the CAP-131 numbers. Not pushed, not merged.

## Candidate
- **Branch `grugops/ticket-to-pr-CAP-131`, head 3972583531d461d54b19ca708c3a0ee7af147330**, one commit on f95fa7d2: `test(CAP-131): E-1 figures.test.ts:399 timeout 15_000 (owner sign-off pending)`. Worktree `/tmp/capdesk-cap131`, clean.
- Form: the trailing argument at the call's close line 414: `  });` becomes `  }, 15_000);`. Prettier and ESLint on `test/core/compute/figures.test.ts`: exit 0, no reflow.
- Environment: Node v26.14.0, npm 11.21.3, Linux 7.0.0-42-generic x86_64, 24 cores. The suite lock was held for every run (see the CAP-135 note for phases and the quiet-host deviation: other sessions run vitest on the grugops repository on the same host).

## Base read as the plan says (criterion 3 interpretation)
- The file is byte-identical at 63f6f409 and f95fa7d2: `git diff 63f6f409 f95fa7d2 -- test/core/compute/figures.test.ts` is empty (0 bytes), and lines 399 and 414 are unchanged.
- `git diff f95fa7d2 -- test` at the candidate: exactly one hunk, 1 file changed, 1 insertion, 1 deletion (`-  });` and `+  }, 15_000);` under `-w -U0`; no other line).
- The literal `git diff 63f6f409 -- test` at the candidate shows 12 files changed (1490 insertions, 14 deletions): batch 41's 11 test files that main gained since 63f6f409, plus figures.test.ts. So "exactly one hunk" cannot hold against 63f6f409 and holds against f95fa7d2, as the plan reads it.
- `git diff f95fa7d2 -- src vitest.config.ts package.json .github`: empty.
- `npm run lint`, `npm run typecheck`, `npm run build` on this head: exit 0, 0 and 0.
## C1. Alone runs at the base (f95fa7d2), no coverage, 5 runs per file, ms per case (every selected row of an `.each`)
| E | case (test/…:line) | run1/2/3/4/5 | max alone |
|---|---|---|---|
| CAP131-E1 | core/compute/figures.test.ts:399 | 817 / 957 / 855 / 845 / 799 | 957 |

With `--coverage` (5 runs; the exit code was 1 in all 5 on the 80% lines threshold alone, 9.89% lines on a single file, numFailedTests 0 in all 5):
| CAP131-E1 | figures.test.ts:399 | 1242 / 1170 / 1238 / 1107 / 1215 | 1242 |

Alone-run host: 115 runs (of 115 for both tickets), all rc=0 except the 5 figures coverage runs (rc=1, threshold). 1-minute load average at run start/end: min 0.71, max 3.31. Foreign vitest at a run's start: 2 of 115 runs (test_core_positions_cap015-qe2.test.ts run1 foreign_vitest_at_start=6; test_cli_approval-qe.test.ts run3 foreign_vitest_at_start=1); those runs are in the maxima above and, being slower if anything, can only raise them.

## C2. T worked through the CAP-112 criterion 3 sum
Rule: T = max(4 x alone max, 2 x under-load max), rounded up to the next multiple of 5000, at least 10000, at most 60000. Under-load max = the largest of the 3 local gate-form runs (base) and every hosted time (the ticket table, the attempt-2 macOS times of run 48105952872, and for CAP-131 the 6703 ms of QE 3d98a893).
| E | gate base run1/2/3 | alone max | local gate max | hosted max | under-load max | 4 x alone | 2 x under-load | rounded | T |
|---|---|---|---|---|---|---|---|---|---|
| CAP131-E1 | 3452/3187/3270 | 1242 | 3452 | 6703 | 6703 | 4968 | 13406 | 15000 | 15_000 |

## C3. Final old and new text of each declared line
Form: the trailing argument. For a plain `it`, the call line is unchanged and its close line changes. For an `.each`, a line is inserted before the close `  );`. No Prettier reflow was needed (`prettier --check` and `eslint` exit 0 on all changed files).
- **CAP-131 E-1** `test/core/compute/figures.test.ts` call line 399, close line 414. Old: `  });`. New: `  }, 15_000);` (line 414).

## C4. Gate-form runs: the figures.test.ts:399 case at the base (b1-b3, /tmp/capdesk-cap135 at f95fa7d2) and at the combined candidate (c1-c3, scratch worktree = CAP-135 head + CAP-131 head), ms, status passed in all
| E | base b1 / b2 / b3 | candidate c1 / c2 / c3 | candidate max | T |
|---|---|---|---|---|
| CAP131-E1 | 3452 / 3187 / 3270 | 3116 / 3153 / 3524 | 3524 | 15_000 |

## C5. Gate results (AGENTS.md gate form, no filter; `timeout -s KILL 1500`, `--max-old-space-size=4096`, Node v26.14.0, npm 11.21.3, Linux 7.0.0-42-generic x86_64, 24 cores, 29 GB)
| run | tree | exit | wall s | files | tests passed/total | failed | skipped+todo (N) | guard line | skip registry check | load start / middle / end |
|---|---|---|---|---|---|---|---|---|---|---|
| base1 | base f95fa7d2 | 0 | 990 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 1.97 / 4.36 / 3.19 (max 22.42, 33 samples at 30 s) |
| base2 | base f95fa7d2 | 0 | 920 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.52 / 2.9 / 2.42 (max 24.99, 31 samples at 30 s) |
| base3 | base f95fa7d2 | 0 | 912 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.59 / 2.53 / 2.71 (max 23.34, 31 samples at 30 s) |
| cand1 | candidate | 0 | 932 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 0.59 / 2.54 / 1.89 (max 21.83, 32 samples at 30 s) |
| cand2 | candidate | 0 | 914 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 1.89 / 2.58 / 2.69 (max 21.25, 31 samples at 30 s) |
| cand3 | candidate | 0 | 917 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.58 / 2.61 / 3.58 (max 24.78, 31 samples at 30 s) |
| npm test alone | candidate | 0 | 916 | 322 | 8799/8799 | 0 | 0 (guard reporter in vitest.config.ts; no guard line) | none | - | 2.98 / 2.41 / 2.8  |

In the six gate-form runs, no TestTimeoutError appears in any log (grep of 'TestTimeoutError' and 'timed out': 0 lines in each), and every one of the 32 cases has status passed. Coverage threshold: the gate-form runs exit 0, so the 80% lines threshold held.

## C6. Hosted times that count as times under load (criterion 2)
- macOS: 1780 ms (run 48105952872 attempt 1) and 2701 ms (run 48086171265), both from the ticket; 1779 ms in run 48105952872 attempt 2 (read with `gh run view 48105952872 --attempt 2 --log`, macOS job success, 8799/8799, 2575 s).
- ubuntu: 2360 ms (run 48086171265, ticket) and 2079 ms (the ubuntu leg of run 48105952872, which the rerun did not repeat).
- Local: 6703 ms (QE 3d98a893, concurrent gate load); 3452 ms the largest in my 3 base gate runs; 3524 ms the largest in my 3 candidate gate runs.
- Under-load maximum used: **6703 ms**. Criterion 2's floor (at least 6703) holds. T = max(4 x 1242 = 4968, 2 x 6703 = 13406) = 13406, rounded up to the next 5000 = 15000, at least 10000, at most 60000: **T = 15_000**. The alone maximum is 1242 ms (with coverage), well under 3750, so the 4 x alone term does not govern.

## C7. Candidate (criterion 3, "c2 repeated at the candidate"; criterion 4's local half)
- The case passed in each of the 3 candidate gate-form runs (3116 / 3153 / 3524 ms) and in `npm test` alone, with 0 timeout errors; every gate run and npm test: exit 0, 322 files, 8799/8799, N = 0, no guard line, registry check exit 0 (the table above).
- The candidate runs were on the combined tree (CAP-135 head 1732cf7f + this branch), because the two tickets' files do not overlap. The kill check (set T to 500 in a scratch copy and see a TestTimeoutError) stays with QE, per the plan. For the same purpose I ran the CAP-135 E-18 hang check, which proves vitest reads a trailing timeout in this suite (CAP-135 note, C8).

## C8. Owner list
**CAP-131 E-1** `test/core/compute/figures.test.ts` call line 399, close line 414, T 15_000. Always written with the ticket prefix, because CAP-135 also has an E-1. The owner signs it by name before merge (ADR-0001 gf-arch72). Criterion 4 (the hosted run after the owner pushes) stays open.

## Not checked
- The hosted run after merge, and the QE kill check. The maxima come from a shared host, not a fully idle one (CAP-135 note): they are upper bounds, so T can only be on the safe side.
