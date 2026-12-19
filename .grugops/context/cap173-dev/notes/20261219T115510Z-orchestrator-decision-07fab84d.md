---
id: 20261219T115510Z-orchestrator-decision-07fab84d
kind: decision
by: orchestrator
at: 2026-12-19T11:55:10.548Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - 498cf99f
supersedes: 
seal: sha256:9e14dce0c7967fcd5b6de2886d1a02413dcf4da1d2b5f977365b37036d54c6e8
---

Routing: build the first part of CAP-173.

**Subject.** Branch `grugops/ticket-to-pr-CAP-173`, worktree /tmp/capdesk-cap173, from `main` 6acd2ce2, which holds CAP-046. `npm ci` is done.

**Task.** Build **T1, T2 and T3 with their tests only**, by the Tech Lead plan (note 498cf99f, context `cap173-tl`), tests first. Stop before T4 to T7: they need CAP-028 (bbe714ab, reviews not started). Put T1, the kit edit, in its own commit: the owner signs E-173-1 from that diff.

**Limits.** Commit on the branch only; no push, no merge, no board move. Apply only the E-lines the plan names for T1 to T3, with the exact before and after text; stop and name any other existing test that must change. A full gate runs on core 0: use `taskset -c 3`, light files only, and leave the suite lock alone. Bound probes (`timeout 300`, `--max-old-space-size=4096`). Synthetic data only. **The scratchpad is shared: make your own folder in it (`cap173-dev/`), write only there and delete only that.** Keep it small: /tmp has a user quota of about 12 GB. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap173-dev`), written from the main checkout: the full commit hashes, criteria covered with their tests, what is left for T4 to T7, deviations, what was not run. Include **the exact before and after text of every kit line**, with one plain sentence on why each changes, so that the owner can sign it. Then run `claim.js done cap173-dev` there.
