---
id: 20261128T174112Z-tech-lead-decision-b89abd55
kind: decision
by: tech-lead
at: 2026-11-28T17:41:12.174Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - ADR-0007
  - src/cli/main.ts
  - docs/commands.md
  - test/cli/contract.test.ts
supersedes: 
seal: sha256:c64b7f2fe880d37e74bf2492e3245f383c5f08ac79ecb05fd83c84d58604dae1
---

Step 2 re-plan of CAP-006 after a step 17 `Resolved:` answer. Workflow 04 steps 2 and 17, Tech Lead, subtask cap-006-tl8, 2026-11-28. This note carries no `Move:` line, because a step 2 plan carries none. Level unchanged: senior.

Read: hand-off 20261128T092827Z-tech-lead-decision-017829cd, its confirmation 20261128T172914Z-tech-lead-decision-4f4af79a, the Resolved: answer 20261128T173900Z-software-engineer-decision-d12adf65, the work report 20261128T173650Z-software-engineer-observation-9e5f4cd9, the Orchestrator correction 20261128T173804Z-orchestrator-observation-67d137c6 and the ticket.

## Step 17 fundamental-change check: passes, nothing to revert
I checked `git diff 18c2a75 grugops/ticket-to-pr-CAP-006` myself, read-only. Head is 51fc1f8. There are exactly two commits, 827e426 (H1) and 51fc1f8 (H2).
- Files: docs/commands.md, src/cli/main.ts, test/cli/contract-qe-r2.test.ts, test/cli/contract.test.ts, test/cli/main.test.ts (236+, 11-). These are the 5 files the hand-off names. No new file. Nothing under docs/adr, memory-bank, .grugops or any config file. No `checkpoints` value is touched.
- src/cli/main.ts:
  - It adds `optionLike(v) = v.length > 1 && v.startsWith("-")` and uses it in exactly the two places the hand-off names, the stage 2 echo and parseFailure.
  - It adds `readThrown(err)`, used in internal() and in the run() serialisation-fallback message.
  - Error codes, exit codes and the envelope shape are unchanged, and no code is added. The seed stays at 33.
- docs/commands.md: one sentence in the `as_of` bullet, word for word as the hand-off asked. It now spells out the rule the docs already stated ("echoed as given ... so a refusal depends on argv alone"), ADR-0007 ("echoed in every result") and NFR-01. It does not change what CAP-006 delivers.
- Tests: the only `-` lines in `git diff 18c2a75 -- test` are the 3-line AS_OF_VALUES exclusion comment and the old one-line array, which is re-added with "-". 0 assertion lines are deleted. contract.test.ts and main.test.ts have additions only.
- Verdict: no requirement, business rule, hard limit, ADR or `checkpoints` value is altered. The change is not fundamental, so it needs no `Approved:` line. The revert hand-off does not apply.

## Fix tasks H1 and H2: met
- H1 (G2): a lone "-" in `--as-of -` is now echoed. The contract test runs it at two fake clocks and checks the outputs are byte-identical, then runs assertDeterministic with expectStatus 2. main.test.ts has 4 it.each cases at both clocks. "-" is in QE's AS_OF_VALUES property. The no-regression R1 cases are unedited.
- H2 (N6): the 5 cases for a throw whose message, stack or toString throws are present, including the serialisation-fallback path. canonicalJson reaches the data getter, so that case was kept, as the hand-off allowed.
- Gate: I did not re-run it. The evidence is the engineer's single run on 51fc1f8 after `rm -rf node_modules dist coverage`, in 9e5f4cd9:
  - npm ci, lint, typecheck, build and check-licences: exit 0;
  - tests: 630/630, lines 98.33;
  - prettier: clean;
  - skip-integrity: N = 0, measured.
  The Orchestrator's own check on 51fc1f8, in 67d137c6, gives lint 0, typecheck 0 and vitest 630/630.

## Further dev task: none
- The stale spawn-count comment in test/cli/contract.test.ts ("About 60 spawns: 4 matrix runs of 12 and 13 single runs.") gets NO dev task.
  - It is a comment, and no behaviour, assertion or gate depends on it. The `{ timeout: 60_000 }` on that describe applies to each test, not to the sum of spawns.
  - Re-queuing the senior engineer and running the gate again for one comment line costs more than the comment is worth.
  - Disposition: by the engineer's count of the added runs it should read "About 75 spawns: 5 matrix runs of 12 and 15 single runs." QE may make that one-line edit in its re-review commit, if it makes one, because that file holds QE-owned contract tests. Otherwise it goes into the final implementation packet as a known nit for the human PR reviewer. It does not hold QE's verdict either way.
- Nothing else is open for development. N7 stays dropped. N1, N2 and N5 keep the routing in re-plan 20261128T001624Z-tech-lead-decision-007f0bcf.

## Scores and level: unchanged
- No new dev task is written, so there is nothing new to score. The confirmed re-plan's scores stand: F1 1, F2 0, F3 2, F4 1, F5 2, F6 2, sum 8, senior (re-plan 007f0bcf). The H1 and H2 round added no file and no new risk tag.
- Level senior, adapter grugops-software-engineer-senior. Record no level change. This is no `Move: escalate`.

## Step 15 move limits (unchanged by this note)
- Other move: spent (re-plan 007f0bcf).
- Escalation: unspent, but nothing is above senior.
- Hand-offs: 1 of 3 used (017829cd, the 1st for Cause-id 20261128T000136Z-orchestrator-failed-attempt-659a9bf0).
- Disputed rounds: 0 of 3.
- If CAP-006 blocks again on the `as_of` echo rule, that is the same cause, so it counts a disputed round and uses up a hand-off. Any later move goes through step 15 under these counts.

## Next for CAP-006
1. Orchestrator: no engineer subtask is queued, because no dev work remains. The code is committed at 51fc1f8 on grugops/ticket-to-pr-CAP-006. The work report is 9e5f4cd9. Move CAP-006 Ready for Dev -> In Development -> In Review on that completed round. The board moves are the Orchestrator's (I did not edit the board).
2. QE/E2E re-review (step 12) of 51fc1f8 against 18c2a75. It should confirm that G2 is closed, including the "-" property, and that the N6 cases hold, then rule. QE may make the one-line comment edit described above.
3. After a clean QE verdict, the full Security/NFR review (step 13), which is triggered (re-plan 007f0bcf: F3 = 2, SECURITY tag). It rates N6 (readThrown) and covers S1 (the handler-result guard) and S2 (the most restrictive repeated --profile), as the hand-off named.
4. Then the final implementation packet, per checkpoints.open_pr: a branch and PR, never merged. A human holds merge and deploy.
