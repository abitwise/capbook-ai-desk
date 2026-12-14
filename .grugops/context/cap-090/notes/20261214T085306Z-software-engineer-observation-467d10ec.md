---
id: 20261214T085306Z-software-engineer-observation-467d10ec
kind: observation
by: software-engineer
at: 2026-12-14T08:53:06.412Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - cap090-dev
  - CAP-091
  - CAP-060
supersedes: 
seal: sha256:5befb604440f0e1960124726dc9fb50c5b8a1b3fefa6f0d446090081dff711e1
---

Checks at a0e81a0a (all under taskset -c 0, single files, --coverage.enabled=false; the suite lock was not taken; no heavy or full run):
- cap090-release 7/7 (3 red at base). Regression, unedited: lock.test 13/13, lock-nofollow 7/7, cap064-qe 34/34, cap064-lock-race-qe 9/9, writer.test 45/45, writer-qe 9/9, init.test 15/15, test/cli/cap087-qe 24/24, read-walk 19/19. No existing test edited.
- npm run lint exit 0; prettier --check on the 3 files clean; npm run typecheck exit 0; npm run build exit 0 (dist/ is ignored).
- git merge-tree --write-tree of a0e81a0a against 99474599 (CAP-091), d6952244 (CAP-060) and grugops/integration-batch-47 (b2eff887): all three clean, no conflict lines.
- E-lines: none.

LOCK-BLOCKED (not run; the suite lock was not taken). Full-run list for the lock holder, at the candidate a0e81a0a:
1. The gate form (AGENTS.md Test integrity), no filter, with skip-guard reporter and the registry check.
2. taskset -c 0 npm test -- --maxWorkers=1.
Heavy file test/core/positions/cap074-qe.test.ts calls releaseLock and is covered only by those full runs. Criterion 4's "npm test exits 0" and "same skip count" are therefore unproven until then. At most one more gate pair after a red run (plan).

Not checked: coverage threshold (lines 80) under the full run; the new readUnlistedFile ENOENT/ENOTDIR/other-errno branches are not hit by a dedicated test (the release only reaches them through races); the residual of a parent swapped between lstat and open is accepted by ADR-0004 and untested. node_modules in the worktree is a symlink to /tmp/capdesk-cap144 and is untracked (not committed).
