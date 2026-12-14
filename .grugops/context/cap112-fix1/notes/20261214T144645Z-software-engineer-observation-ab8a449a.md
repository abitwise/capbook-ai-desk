---
id: 20261214T144645Z-software-engineer-observation-ab8a449a
kind: observation
by: software-engineer
at: 2026-12-14T14:46:45.596Z
verified_by: 
confidence: high
refs:
  - CAP-112
supersedes: 
seal: sha256:6940c38373f799be073998047d82185bb07e6e13b6f230d5264e6c5a6d1ad459
---

cap112-fix1 done. New commit b9cec21c on grugops/qe-CAP-112 (parent ba614b1c, worktree /tmp/capdesk-cap112-qe): test(CAP-112): escape the BOM in survey-timeouts-qe line 151 (CAP-058 guard). One-line change: raw U+FEFF (EF BB BF) at start of the string literal on line 151 of test/scripts/survey-timeouts-qe.test.ts replaced by the escape \uFEFF; parsed input byte-identical, the multiplication glyph and \u001b escapes untouched. Scan: all 6 files of git diff main...HEAD (scripts/survey-timeouts.mjs, test/fixtures/survey/hosted-mismatch.log, hosted.log, test/scripts/survey-join.test.ts, survey-parse.test.ts, survey-timeouts-qe.test.ts) checked with the guard's exact ranges (7F-9F, AD, 61C, 180E, 200B-200F, 2028-202E, 2060-206F, FEFF, FFF9-FFFB, E0000-E007F): no other raw invisible characters. Commands: taskset -c 0 npx vitest run test/scripts/survey-timeouts-qe.test.ts test/build/invisible-chars.test.ts --maxWorkers=1 rc=0, 2 files passed, 23 tests passed (a harmless 'fatal: not a git repository' line is printed by the guard's own temp-dir test); npx eslint test/scripts/survey-timeouts-qe.test.ts rc=0; npx tsc --noEmit -p . rc=0. Not pushed, not merged, no claim done. Not checked: the full suite and the batch 47 integration gate were not re-run; the orchestrator must re-run the gate on the new head.
