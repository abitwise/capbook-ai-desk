---
id: 20261213T225449Z-software-engineer-observation-df7df616
kind: observation
by: software-engineer
at: 2026-12-13T22:54:49.263Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-dev
  - grugops/ticket-to-pr-CAP-060
  - d6952244
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:f24b7b19121d848134252dea80affb95d94103abc4ee3d9977205b6027c0a166
---

# CAP-060 candidate d6952244: work, commands, results (cap060-dev)

Branch `grugops/ticket-to-pr-CAP-060` at d6952244 (base f71365a0), worktree /tmp/capdesk-cap060, Node v26.14.0, own `npm ci`. Not pushed.

Files: src/core/book/git.ts, doctor.ts, writer.ts, versions.ts; new tests test/core/book/cap060-gap2.test.ts (criteria 1, 2, 10 a-d), cap060-gap2-seam.test.ts (10 e), cap060-write-order.test.ts (6, 7 i-iii), cap060-width.test.ts (8, 9 incl. policy rows), test/cli/cap060-init-head.test.ts (3, 4). init.ts unchanged.

Runs (all vitest under `taskset -c 0`, single-file, light only):
- Red at base f71365a0 (src unchanged): init-head 2/2 failed, gap2 6/6 failed, seam 4/4 failed, write-order 4/4 failed, width 7/7 failed (criterion 8 throws ENAMETOOLONG as Security probe P1).
- Green at d6952244: the 5 new files, 23/23 passed.
- T8 regression: 26 files, 499/499 passed (writer-qe, writer-qe-gaps, writer-qe2, writer, cap104-qe, git-read, git, versions, cap015-qe, cap015-qe2, test/core/policy/* (4), doctor, doctor-seam, doctor-seam-timeout, init-escape, init-escape-qe5, init, commit-check, git-head, git-committed-count, writer-head-check, cap082-unlisted, versions-bounds).
- Mutations on headDeleteState: "any tree passes" -> 7 of 10 gap2/seam tests fail; "failed -r read passes" -> 4 of 10 fail.
- `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run build` exit 0 (dist removed after).

Suite lock: **lock-blocked.** `mkdir` of the lock failed; owner file reads `cap128-dev3 pid 544711 gate at 3f113aeb since 2026-12-13T22:29:50Z`. The 2 candidate full runs (gate form, then `npm test -- --maxWorkers=1`) were NOT run; the Orchestrator re-dispatches them at d6952244. Heavy files (cap074-qe, parse-work-write) not run alone.

Not checked: the full suite and coverage threshold at the candidate (lock-blocked, UNKNOWN - verify); macOS git behaviour for the corrupt-HEAD and D/F pathspec commit (Linux git only).
