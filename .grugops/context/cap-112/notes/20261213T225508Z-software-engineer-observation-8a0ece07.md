---
id: 20261213T225508Z-software-engineer-observation-8a0ece07
kind: observation
by: software-engineer
at: 2026-12-13T22:55:08.623Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-dev
  - 523d340b
  - df997730
  - 11c566aa
supersedes: 
seal: sha256:46ac277ee635c937b7bc958362cd352ab68e7fe17061a0b76d92c493722a6a06
---

# CAP-112 observation: tests, back-check (criterion 13), lock status, Not checked

## Status: LOCK-BLOCKED for the 2 candidate full runs
Candidate sha `11c566aa6dd2dbb1c07bb400a3819a172f295e4d`. `mkdir` of the suite lock failed at the attempt after the last commit: held by `cap128-dev3 pid 544711 gate at 3f113aeb since 2026-12-13T22:29:50Z` (vitest 544729 running). No wait loop, nothing removed, no full run made. Criterion 15's two lock runs (gate form, then `npm test -- --maxWorkers=1`) and the file/test delta check are NOT done: `UNKNOWN - verify`. Expected delta when they run: files 340 + 2 = 342, tests 9084 + 25 = 9109 (base 340/9084/N=0 from the batch 46 gate, note de47744d, the Orchestrator's reuse), skipped and todo 0.

## What ran (no lock needed: no full-suite run, no HEAVY_TEST_FILES file)
- `taskset -c 0 npx vitest run test/scripts/survey-parse.test.ts test/scripts/survey-join.test.ts --coverage.enabled=false`: 2 files, 25 tests, all pass (12 + 13).
- Same two files with `--coverage.include=scripts/survey-timeouts.mjs --coverage.thresholds.lines=0 --coverage.reporter=text`: `survey-timeouts.mjs` 95.37% lines, 94.82% statements, 84.61% branches, 100% functions (floor 80%). Uncovered: the `import.meta.main` block and a few catch/guard arms.
- `taskset -c 0 npx vitest run test/build test/scripts --coverage.enabled=false`: 28 files, 577 tests, all pass (includes `no-skip`, `orphan-tests`, `invisible-chars`, `package-files`, `heavy-files`, `src-layout`, `test-totals`).
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run build` exit 0, `node scripts/check-licences.mjs` ok. `npx prettier --check` on the 4 added script/test files: clean.
- Not run: the gate form, `npm test`, the skip-count capture and the registry check (all need the lock).

## Criterion 13: the back-check
Logs fetched into `/tmp/capdesk-cap112-runs/logs` (outside the repo, not committed), rows into `.../rows`, joins into `.../join-2500.tsv` and `.../join-2000.tsv`. Sources are the worktree at local main f71365a0. Commands (repo slug from `gh repo view --json nameWithOwner --jq .nameWithOwner`; `gh api` needs `--allow-escape-sequences` for a log):
```
gh run list --branch main --event push --limit 300 --json databaseId,conclusion,headSha,createdAt --jq '.[]|select(.databaseId>=47569299649 and .databaseId<=49029758105)|[.databaseId,.conclusion,.headSha[0:8],.createdAt]|@tsv' | sort -n
gh api repos/<slug>/actions/runs/<run>/jobs --jq '.jobs[]|select(.name|test("macos|ubuntu"))|[.id,.name,.conclusion]|@tsv'
gh api --allow-escape-sequences repos/<slug>/actions/jobs/<job>/logs > logs/<run>-<macos|ubuntu>.log
node scripts/survey-timeouts.mjs parse logs/<run>-<os>.log --leg <run>-<os> > rows/<run>-<os>.jsonl 2> rows/<run>-<os>.check
node scripts/survey-timeouts.mjs join rows/<run>-<os>.jsonl --src . --threshold 2500    # then 2000, for information
```
Runs: the 17 push runs on main from 47569299649 to 49029758105 (16 success, 1 cancelled: 48060265482, whose macOS job concluded cancelled but whose log holds the whole test tree), listed in `runs.tsv`. 48105952872 is the latest attempt (2); its attempt 1 is named `48105952872a1` (both jobs fetched, the macOS one is the failed job). 36 job logs, **0 expired**, every one downloaded.

Per leg (count check, light rows at 2500 ms or more, verdicts; the 2000 columns are for information, R-112-6):

| leg (run-os) | count check (case rows + files = raw) | light >=2500 | ok | UNDECL | UNJ | AMB | heavy >=2500 | light >=2000 | UNDECL at 2000 |
|---|---|---|---|---|---|---|---|---|---|
| 47569299649-macos | 1490 + 304 = 1794 | 53 | 53 | 0 | 0 | 0 | 100 | 69 | 0 |
| 47569299649-ubuntu | 715 + 304 = 1019 | 49 | 49 | 0 | 0 | 0 | 101 | 61 | 0 |
| 47930669100-macos | 1563 + 311 = 1874 | 52 | 52 | 0 | 0 | 0 | 100 | 73 | 2 |
| 47930669100-ubuntu | 763 + 311 = 1074 | 50 | 50 | 0 | 0 | 0 | 101 | 60 | 0 |
| 48012110110-macos | 1624 + 311 = 1935 | 58 | 58 | 0 | 0 | 0 | 101 | 76 | 2 |
| 48012110110-ubuntu | 647 + 311 = 958 | 44 | 44 | 0 | 0 | 0 | 101 | 49 | 0 |
| 48014660116-macos | 1709 + 311 = 2020 | 54 | 54 | 0 | 0 | 0 | 101 | 67 | 2 |
| 48014660116-ubuntu | 743 + 311 = 1054 | 48 | 48 | 0 | 0 | 0 | 101 | 60 | 0 |
| 48060265482-macos | 1850 + 316 = 2166 | 84 | 82 | 2 | 0 | 0 | 100 | 124 | 7 |
| 48060265482-ubuntu | 765 + 317 = 1082 | 56 | 56 | 0 | 0 | 0 | 102 | 66 | 0 |
| 48086171265-macos | 1731 + 317 = 2048 | 70 | 70 | 0 | 0 | 0 | 102 | 92 | 2 |
| 48086171265-ubuntu | 671 + 317 = 988 | 51 | 51 | 0 | 0 | 0 | 102 | 56 | 0 |
| 48105952872a1-macos | 1873 + 322 = 2195 | 112 | 112 | 0 | 0 | 0 | 104 | 143 | 6 |
| 48105952872a1-ubuntu | 447 + 322 = 769 | 47 | 47 | 0 | 0 | 0 | 103 | 57 | 0 |
| 48105952872-macos | 1678 + 322 = 2000 | 74 | 74 | 0 | 0 | 0 | 104 | 106 | 5 |
| 48105952872-ubuntu | 447 + 322 = 769 | 47 | 47 | 0 | 0 | 0 | 103 | 57 | 0 |
| 48290918686-macos | 1748 + 322 = 2070 | 83 | 83 | 0 | 0 | 0 | 103 | 107 | 3 |
| 48290918686-ubuntu | 761 + 322 = 1083 | 58 | 58 | 0 | 0 | 0 | 104 | 61 | 0 |
| 48318658163-macos | 1770 + 322 = 2092 | 83 | 83 | 0 | 0 | 0 | 104 | 115 | 4 |
| 48318658163-ubuntu | 802 + 322 = 1124 | 63 | 63 | 0 | 0 | 0 | 104 | 71 | 0 |
| 48356315459-macos | 1652 + 322 = 1974 | 72 | 72 | 0 | 0 | 0 | 102 | 95 | 1 |
| 48356315459-ubuntu | 691 + 322 = 1013 | 60 | 60 | 0 | 0 | 0 | 104 | 64 | 0 |
| 48383898881-macos | 1740 + 323 = 2063 | 87 | 87 | 0 | 0 | 0 | 105 | 116 | 10 |
| 48383898881-ubuntu | 473 + 323 = 796 | 49 | 49 | 0 | 0 | 0 | 103 | 57 | 0 |
| 48407933820-macos | 1616 + 323 = 1939 | 78 | 78 | 0 | 0 | 0 | 105 | 100 | 6 |
| 48407933820-ubuntu | 710 + 323 = 1033 | 59 | 59 | 0 | 0 | 0 | 103 | 62 | 0 |
| 48658231538-macos | 1385 + 323 = 1708 | 52 | 52 | 0 | 0 | 0 | 99 | 67 | 0 |
| 48658231538-ubuntu | 818 + 323 = 1141 | 62 | 62 | 0 | 0 | 0 | 104 | 71 | 0 |
| 48862680404-macos | 1835 + 323 = 2158 | 99 | 99 | 0 | 0 | 0 | 105 | 128 | 7 |
| 48862680404-ubuntu | 820 + 323 = 1143 | 64 | 64 | 0 | 0 | 0 | 104 | 71 | 0 |
| 48891722946-macos | 1760 + 323 = 2083 | 87 | 87 | 0 | 0 | 0 | 104 | 114 | 6 |
| 48891722946-ubuntu | 462 + 323 = 785 | 46 | 46 | 0 | 0 | 0 | 103 | 56 | 0 |
| 48970410030-macos | 1347 + 323 = 1670 | 48 | 48 | 0 | 0 | 0 | 98 | 62 | 0 |
| 48970410030-ubuntu | 816 + 323 = 1139 | 61 | 61 | 0 | 0 | 0 | 104 | 70 | 0 |
| 49029758105-macos | 1334 + 323 = 1657 | 53 | 53 | 0 | 0 | 0 | 98 | 71 | 4 |
| 49029758105-ubuntu | 437 + 323 = 760 | 46 | 46 | 0 | 0 | 0 | 102 | 55 | 0 |

Results:
- **Count check: equal on all 36 legs.**
- **At 2500 ms: 0 UNJOINED and 0 AMBIGUOUS on all 36 legs; 2 UNDECLARED rows in total, both one call, in the cancelled run 48060265482 macOS leg** (see the finding below). Every other light row at 2500 ms or more is `ok` with its source.
- **cap097-qe, run 48105952872 attempt 1, macOS, 2560 ms** (`FILE_MODIFIED .capdesk/config.yaml`): `ok 10_000 call line 209, trailing argument` (the old title-only join reported it UNDECLARED, matching the `.each` calls at 160 and 209). The sibling `cap097-strategy-loop.test.ts` row (2627 ms) is `ok 10_000 call line 72`.
- **No hidden-row case found (R-112-5): no row the old join printed `ok` is now `UNDECLARED`** at 2500. I have no copy of the old join's per-row output for every run, so this is "none seen with the committed tool at 2500 on main", not a diff of the two joins.
- **CAP-140's 2 calls** are `ok`: CAP-140's commit cda8e3d2 is an ancestor of local main (batch 46), so no row is held by an open ticket.
- **Reproduces the published band counts** (at 2000, macOS legs only hold UNDECLARED rows): run 49029758105 macOS has 4 UNDECLARED, all `compute.test.ts` (lines 857, 873, 917, 953; add0aa0c says 4, all compute.test.ts), and the distinct UNDECLARED calls over the 17 runs at 2000 ms or more are **38** (d819f9ac: 38 over 17 macOS legs). Ubuntu legs: 0 UNDECLARED at 2000 and 2500.
- Heavy rows: counted per leg (about 98 to 107 at 2500 ms or more), not joined.

### New finding for the Orchestrator (needs a ticket under Q3; this ticket does not grow)
`test/core/positions/cap015-qe2.test.ts:233`, the `it.each(cases)("refuses $name before any write; a valid store follows", ...)` call in describe "storeScopedVersion guard, inputs beyond the T8 list (cap-015-qe2)", has no declared timeout. Two rows reached 2500 ms or more on hosted macOS, both in the **cancelled** run 48060265482 (macOS job 147456247321, commit c9da2dc1): `refuses quantity "1e3"` 2715 ms and `refuses quantity "NaN"` 2913 ms. A cancelled run is not in the per-run survey (6716f64b surveys green runs), and CAP-135 sized only line 257 of the same file (E-28), so no open ticket holds line 233. At 2000 ms or more it has 19 rows across the macOS legs (the band rows quoted in CAP-135 to CAP-139, 2174 to 2491 ms); in the other 16 runs none of its rows reaches 2500 ms.

## Not checked
- The two full-suite runs and the file/test delta (lock-blocked); the skip count and registry check; the hosted CI run of the branch (not pushed, never pushed by agents).
- Old runs were joined to today's local main, not to the commit each run built, so a call renamed or removed since would show UNJOINED; there were 0, so none was renamed in a way that matters for rows at 2500.
- A title the parser cannot read (a call result or a non-literal) matches any row, so a file with exactly one such call would give that call as the match for every row of the file. No such call was met in the 36 legs (0 UNJOINED, 0 AMBIGUOUS); the tool does not flag it.
- A log whose reporter prints a single project (no `light`/`heavy` label) is not parsed (its file lines do not match) and fails the count check, by design.
