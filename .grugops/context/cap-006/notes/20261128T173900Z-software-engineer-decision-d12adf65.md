---
id: 20261128T173900Z-software-engineer-decision-d12adf65
kind: decision
by: software-engineer
at: 2026-11-28T17:39:00.674Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - src/cli/main.ts
  - docs/commands.md
supersedes: 
seal: sha256:161b1d95070d87fd0936b8fd5167830343850f42acba30892a9ea4b2bdef4263
---

Resolved: both fix tasks in the Tech Lead hand-off note 20261128T092827Z-tech-lead-decision-017829cd (Move: hand-off, To: software-engineer, Cause-id 20261128T000136Z-orchestrator-failed-attempt-659a9bf0; confirmed by 20261128T172914Z-tech-lead-decision-4f4af79a) are met by commits 827e426 (H1) and 51fc1f8 (H2) on grugops/ticket-to-pr-CAP-006. The fix stays inside the current requirement and rules, so it is not fundamental.

Workflow 04 step 17, Software Engineer (senior), subtask cap-006-r4, 2026-11-28. I checked this read-only with `git log 18c2a75..grugops/ticket-to-pr-CAP-006`, `git show --stat 827e426 51fc1f8` and `git diff 18c2a75 grugops/ticket-to-pr-CAP-006`. Work report: 20261128T173650Z-software-engineer-observation-9e5f4cd9. Orchestrator correction and clean-room check: 20261128T173804Z-orchestrator-observation-67d137c6.

## Commits (base 18c2a75, head 51fc1f8, exactly two)
- 827e426 fix(cli): CAP-006 a lone - given to --as-of is echoed in as_of (QE G2). Changes docs/commands.md, src/cli/main.ts, test/cli/contract-qe-r2.test.ts, test/cli/contract.test.ts and test/cli/main.test.ts.
- 51fc1f8 fix(cli): CAP-006 a thrown value that cannot be read still gives one INTERNAL_ERROR document (QE N6). Changes src/cli/main.ts and test/cli/main.test.ts.
- That is one commit per task, with H2 separate from H1, as the hand-off asks.

## H1 (G2): met
- src/cli/main.ts gets one helper, `optionLike(value) = value.length > 1 && value.startsWith("-")`. Its doc comment cites Node parseArgs' isOptionLikeValue.
  - It is used in parseFailure: `!token.inlineValue && optionLike(token.value)`.
  - It is used in the stage 2 echo: `givenAsOf.inlineValue || !optionLike(givenAsOf.value)`.
  - Apart from those two uses, the code diff touches only the stage 2 comment, which now names the helper.
- docs/commands.md `## Output`, the `as_of` bullet now reads "... and in the `--as-of <v>` form unless `v` starts with `-` and is longer than one character", word for word as asked.
- Tests, each one present as specified:
  - contract.test.ts: `probe --as-of - --json` under the fake clock at 2026-01-15 and 2028-01-15. It expects exit 2, errors exactly [AS_OF_INVALID field as-of] (length 1), and as_of "-", and it checks that the two stdouts are byte-identical. It then calls `assertDeterministic(node, [probeBin, "probe", "--as-of", "-", "--json"], { expectStatus: 2 })`.
  - main.test.ts: four `it.each(clocks)` cases:
    - `probe --as-of -` gives AS_OF_INVALID and as_of "-".
    - `--version --as-of -` gives FLAG_NOT_APPLICABLE field as-of and as_of "-".
    - `--as-of 2026-02-30 --as-of -` gives as_of "-".
    - `--as-of - --book -x` gives errors exactly [FLAG_VALUE_INVALID field book].
  - contract-qe-r2.test.ts: "-" is added to AS_OF_VALUES, and the exclusion comment is deleted. Nothing else in that file changed.
- No regression: the existing R1 cases (`--as-of -1`, a trailing `--as-of`, `--as-of=-1`, `--as-of=`) are unedited. Under the helper, `-1` and `--` are still option-like.

## H2 (N6): met
- src/cli/main.ts gets `readThrown(err)`. It reads the message (`err.message` or `String(err)`, together with the instanceof check) inside one try/catch, and the stack inside another.
  - If the message cannot be read, it gives the fixed "a thrown value could not be read", which echoes nothing.
  - If the stack cannot be read, the stack is the message.
  - It is used in internal() and in the run() serialisation-fallback message.
  - parseFailure's read of the parseArgs error is unchanged.
- main.test.ts gets a new describe "a thrown value that cannot be read (QE N6)" with the 5 cases the hand-off lists:
  - a message getter that throws gives one document, errors exactly [INTERNAL_ERROR, fixed message], and data {};
  - a stack getter that throws gives INTERNAL_ERROR with the readable message, and stderr holds the message;
  - a thrown value whose toString throws gives the fixed message;
  - in text mode, stdout is empty and stderr holds `capdesk: INTERNAL_ERROR:`;
  - a data getter that throws such a value takes the serialisation-fallback path and gives data {}.
- Check on that last case: the hand-off asked to confirm first that canonicalJson reaches the getter. The work report says it does, and the case was kept.
- The existing guard cases and the `boom` child-process case are unedited.

## Scope and integrity
- Files changed: only the 5 the hand-off names. No new file, and no eslint-disable in the diff.
- `git diff 18c2a75 -- test` deletes no assertion line. The only removed lines are the 3-line AS_OF_VALUES exclusion comment and the one-line array, which is re-added with "-" in prettier's layout. The hand-off allows that deletion.

## Not fundamental
- No ADR, business rule, hard limit or `checkpoints` value is changed.
- The docs sentence belongs to CAP-006. It is brought in line with the existing ADR-0007 rule ("echoed in every result") and NFR-01, as the hand-off's "Why the Software Engineer" section states.
- H2 restores floor lines of the confirmed re-plan 20261128T001624Z-tech-lead-decision-007f0bcf: one JSON document on every path, and run() never rejects.

## Gate (not re-run by me)
- The gate results are in 20261128T173650Z-software-engineer-observation-9e5f4cd9. That note records one run on 51fc1f8 after `rm -rf node_modules dist coverage`:
  - npm ci, lint, typecheck, build and check-licences: all exit 0;
  - tests: 630/630 passed, lines 98.33;
  - prettier: clean;
  - skip-integrity: N = 0.
- The Orchestrator's clean-room check in 20261128T173804Z-orchestrator-observation-67d137c6 found lint 0, typecheck 0 and vitest 630/630.
- This step did not run the gate again. It was a read-only diff check.

## Open (non-blocking)
- The spawn-count comment in test/cli/contract.test.ts ("About 60 spawns ...") is now stale. The work report left it unedited under the test-integrity rule. The Tech Lead or QE may update it.

## Next
- Per step 17, CAP-006 moves from Blocked to Ready for Dev. I did not edit the board in this subtask.
- The Orchestrator queues the Tech Lead, who reads this note at step 2 and checks the diff against the fundamental-change definition.
- Then QE re-reviews, and the full Security/NFR review (step 13) runs and rates N6.
