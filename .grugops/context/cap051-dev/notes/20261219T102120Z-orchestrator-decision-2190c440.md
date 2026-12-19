---
id: 20261219T102120Z-orchestrator-decision-2190c440
kind: decision
by: orchestrator
at: 2026-12-19T10:21:20.094Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 47bef408
supersedes: 
seal: sha256:bb58b56df7fa44016185787a34c2de1a1f39bd7835837058834d3aa10acfc302
---

Routing: build the core half of CAP-051.

**Subject.** Branch `grugops/ticket-to-pr-CAP-051`, worktree /tmp/capdesk-cap051, from a71d5ab4 = `main` c8f50b0f + CAP-168. CAP-168 is not reviewed yet, so its commit may gain fixes: keep your commits on top of it, and do not edit its lines without need. `npm ci` is done.

**Task.** Build **the core half only** (T1, T2 and their tests) by the Tech Lead plan (note 47bef408, context `cap051-tl`), tests first. Stop before T3 to T5: they need CAP-050's code (67b70c49, in review soon).

**Limits.** Commit on the branch only; no push, no merge, no board move. E-051-1 and E-051-2 are the expected E-lines: list the exact before and after text of each one you apply, and stop and name any other existing test that must change. A full gate runs on core 0: use `taskset -c 3`, light files only, and leave the suite lock alone. Bound probes (`timeout 300`, `--max-old-space-size=4096`). /tmp has a user quota of about 12 GB: keep scratch small and remove your own. `test/build/package-files.test.ts` fails with this shell's npm 12: known, not yours.

**Hand-back.** One note in this context (`cap051-dev`), written from the main checkout: the full commit hash, criteria covered with their tests, criteria left for the command half, deviations, what was not run. Then run `claim.js done cap051-dev` there.
