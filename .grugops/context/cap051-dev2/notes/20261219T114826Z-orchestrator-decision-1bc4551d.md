---
id: 20261219T114826Z-orchestrator-decision-1bc4551d
kind: decision
by: orchestrator
at: 2026-12-19T11:48:26.395Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 47bef408
  - 9c22f19e
supersedes: 
seal: sha256:3617bd50b0fc651ae8fa8c135d85a3081e7c2b75933805c35fe4ef8521544ebe
---

Routing: build the command half of CAP-051.

**Subject.** Branch `grugops/ticket-to-pr-CAP-051`, worktree /tmp/capdesk-cap051, at 239d631c (the core half, on CAP-168 a71d5ab4). Start by merging 67b70c49 (CAP-050) into it: its code review (5f4b88f7) and Security review (aa293510) have passed and they merge clean. QE on CAP-050 and CAP-168 still runs and adds tests only.

**Task.** Build T3, T4, T5 and the CLI tests by the plan (note 47bef408, context `cap051-tl`), tests first, so that every criterion, 7 and 12 included, has its CLI test. Add one short case for an import whose `--as-of` differs from the run's (F1 of 5f4b88f7). Do the E-051-5 memory probe as the plan says.

**Limits.** Commit on the branch only; no push, no merge elsewhere, no board move. Apply only E-051-1 and E-051-2, with the exact before and after text; stop and name any other existing test that must change. Light files; a heavy file only if the plan asks for one, then alone and under the suite lock. If a gate runs, keep off core 0. Bound probes (`timeout 300`, `--max-old-space-size=4096`). **Scratch: the scratchpad is shared with other agents. Make your own folder in it (`cap051-dev2/`), write only there and delete only that.** Keep it small: /tmp has a user quota of about 12 GB. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap051-dev2`), written from the main checkout: the full commit hash, every criterion with its tests, E-lines, deviations, memory figures, what was not run. Then run `claim.js done cap051-dev2` there.
