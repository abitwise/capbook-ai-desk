---
id: 20261214T225039Z-software-engineer-observation-02f989a9
kind: observation
by: software-engineer
at: 2026-12-14T22:50:39.309Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - cap159-dev
  - 32aab537
  - CAP-112
  - FU-158-1
supersedes: 
seal: sha256:d776f1d478b874351b485ae19ec954393c0b88a5a439f4a51032022ed1c37a17
---

# Software engineer (cap159-dev): branch, files and tests (artifact pointer recorded as an observation: a scripted host refuses artifact-ref, workflow 16) for CAP-159

Branch grugops/ticket-to-pr-CAP-159, worktree /tmp/capdesk-cap159, HEAD f0498cab (3 commits over 36f75b94: feat, test, style). Not pushed, not merged.

## Files (git diff main --stat: only the 3 allowed paths)
- scripts/survey-timeouts.mjs (+41 -1, the one replaced line is `if (timed) unplaced.push(where);`).
- test/scripts/survey-parse.test.ts (+97 -0; `git diff -w main` shows 0 removed lines; the 3 new import lines are added lines).
- test/fixtures/survey/hosted-multiline.log (new, 15 lines, synthetic, hosted form: stamp on every line, ANSI on file, suite, head and tail lines, none on middle lines).
- Byte-equal to main: hosted.log, hosted-mismatch.log, survey-join.test.ts, survey-timeouts-qe.test.ts. `git diff main -- src test/cli vitest.config.ts package.json package-lock.json .github` is empty. E-lines: 0.

## Tests added (new describe "CAP-159: ..." after the last describe, 6 cases)
1. emits 4 rows in log order, exact titles with `\n`, ms from the last line (N1).
2. count check line `count check: 4 case rows + 1 file lines = 5 raw lines ending in a duration\n`, code 0, unplaced `[]` (N2).
3. head at a depth the stack cannot place: no row, `line 5: to that date 400ms` unplaced, MISMATCH `0 case rows + 1 file lines != 2 raw lines` (N3).
4. head then suite line: no row, tail unplaced, exit 1 (N4a).
5. head then timed file line: counts as a file, check adds up (N4b).
6. head then single-line case: one row `next`, as before (N5).

## Red at the base (survey-parse.test.ts on the base script, new tests in place)
2 failed, 16 passed (18 = 12 existing + 6 new). Failed: case 1 (`expected [ …(2) ] to have a length of 4 but got 2`) and case 2 (stderr `count check: 2 case rows + 1 file lines != 5 raw lines ending in a duration: MISMATCH` with `unplaced line 12: to that date, doctor is clean 1200ms` and `unplaced line 14: to that date, doctor is clean 900ms`). Cases 3-6 pass at the base: they guard fail-closed and single-line behaviour that the change must keep.
Base script on the fixture (criterion 1 second Given), exit 1:
```
count check: 2 case rows + 1 file lines != 5 raw lines ending in a duration: MISMATCH
  unplaced line 12: to that date, doctor is clean 1200ms
  unplaced line 14: to that date, doctor is clean 900ms
```
## Green
Each alone, `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`: survey-parse 18 passed, survey-join 13 passed, survey-timeouts-qe 15 passed; 0 skipped, 0 failed (outputs in scratch cap159-dev/green-*.txt).
