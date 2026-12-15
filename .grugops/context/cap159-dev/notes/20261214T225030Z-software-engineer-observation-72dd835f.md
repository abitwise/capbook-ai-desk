---
id: 20261214T225030Z-software-engineer-observation-72dd835f
kind: observation
by: software-engineer
at: 2026-12-14T22:50:30.427Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - cap159-dev
  - 32aab537
  - 6dc3e268
  - CAP-112
  - FU-158-1
  - R-159-6
  - R-159-4
supersedes: 
seal: sha256:f3c028463288eb0e6516f38abfb06d591490408ff0b47f5f6700447ca9f2a711
---

# Software engineer (cap159-dev): observation, hosted-log results, checks, gate state, Not checked

## Hosted logs (criterion 4), fetched fresh with `gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<id>/logs`, all 4 fetches succeeded, sha256 heads equal the plan's (no fallback used)
| log | job | sha256 head | base count line | candidate count line | exit base / cand | added rows (ms) |
|---|---|---|---|---|---|---|
| run 49354768609 macOS | 151885476109 | ece5e326 | 2062 + 365 != 2431 MISMATCH | 2066 + 365 = 2431 | 1 / 0 | 4 (1159, 1171, 1073, 1283) |
| run 49354768609 Ubuntu | 151885475450 | 9c13fedb | 797 + 365 != 1166 MISMATCH | 801 + 365 = 1166 | 1 / 0 | 4 (325, 315, 314, 327) |
| run 49391720817 macOS | 152017422648 | b0c47564 | 2292 + 378 != 2674 MISMATCH | 2296 + 378 = 2674 | 1 / 0 | 4 (1713, 1974, 1870, 1780) |
| run 49391720817 Ubuntu | 152017423370 | 8ecfcdf2 | 778 + 378 != 1158 MISMATCH | 780 + 378 = 1158 | 1 / 0 | 2 (312, 302) |

All 8 count lines equal the plan's. Candidate: no unplaced line on any log. Base: 4, 4, 4, 2 unplaced lines, all ending "to that date, doctor is clean <n>ms" (0 others). Base rows byte-identical and in order inside the candidate's stdout on all 4. Added rows = 14 = base unplaced; each has file test/cli/cap086-qe.test.ts, describe ["QE: the reader accepts every file adopt accepts (Test notes, ADR-0011 gf-arch81)"], title ending `to that date, doctor is clean`.
- `join <added rows> --src /tmp/capdesk-cap159 --threshold 0`: `ok 30_000 call line 206, trailing argument` for all 14 rows; totals `ok 4/4/4/2, UNDECLARED 0, UNJOINED 0, AMBIGUOUS 0`.
- `join --threshold 2500` over all candidate rows vs over base rows: output byte-identical on all 4 logs (no added row at 2500 ms or more; max 1974).
- Raw lines of one case (run 49354768609 macOS, table row 2, `cat -A`, escapes shown as ^[ and M- bytes; middle lines carry the stamp and the raw text, no ANSI, leading spaces kept; the tail begins with 1 space):
```
2026-12-14T18:07:07.6563850Z      ^[[33m^[[2mM-bM-^\M-^S^[[22m^[[39m a pair and its reverse: adopt exits 0, readPricesFile reads it, prices set adds "closes":$
2026-12-14T18:07:07.6565350Z   []$
2026-12-14T18:07:07.6566580Z "fx":$
2026-12-14T18:07:07.6567870Z   - "base": "USD"$
2026-12-14T18:07:07.6568520Z     "quote": "EUR"$
...
2026-12-14T18:07:07.6590210Z     "source": "manual"$
2026-12-14T18:07:07.6590880Z  to that date, doctor is clean^[[33m 1171^[[2mms^[[22m^[[39m$
```
Matches the Tech Lead's measured shape (R-159-1 resolved); the fixture follows it.

## Static checks (criterion 5), in /tmp/capdesk-cap159 at f0498cab
- `npx prettier --check` on the script and the test file: pass. `npm run lint`, `npm run typecheck`, `npm run build`: each exit 0 (run with taskset -c 0).
- Diff scope as in the artifact-ref note: only the 3 allowed paths; guarded paths empty; 0 removed test lines.

## Gate (D7): NOT RUN, lock-blocked
The T2 gate needs /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock, held by the Orchestrator's queue. I did not touch the lock or start a suite run. Expected on the candidate: exit 0, 378 files, 9536 tests (9530 + 6), N = 0 no guard line, skip registry exit 0, script line coverage at least 80% (95.37 at CAP-112). The 6 candidate-side single-file runs above are light files and are not the gate. Criterion 5's gate bullet is open until that run.

Not checked: the T2 gate and the script's line coverage figure (lock-blocked); the Windows leg or other legs than the 4; a continuation line ending in `<n>ms` (R-159-2) and a multi-line describe name (R-159-3), both out of scope; no background process left running, no git stash used.
