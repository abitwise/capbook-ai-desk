---
id: 20261214T231743Z-software-engineer-observation-cab1df5d
kind: observation
by: software-engineer
at: 2026-12-14T23:17:43.319Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - c0910502
  - 97cda017
  - 3d67a7cf
supersedes: 
seal: sha256:34db83643d10a6b351544e91d578893cd8ccffbd38b7fc9f3ded30d510ae8957
---

CAP-154 F1 fix runs at c0910502, worktree /tmp/capdesk-cap154. Every vitest run used one file, `taskset -c 0 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no --coverage. There was no full suite run, and the suite lock was not touched.

- RED at 97cda017, GITHUB_ACTIONS=true, gate-tier.test.ts: exit 1, 16 passed, 3 failed (c3, c5, c6). This matches QE F1.
- GREEN, GITHUB_ACTIONS=true: 19/19, exit 0.
- GREEN, GITHUB_ACTIONS and CAPDESK_T1_EXCLUDE unset: 19/19, exit 0.
- GREEN, CAPDESK_T1_EXCLUDE set to the 5 gated names, GITHUB_ACTIONS unset: 19/19, exit 0. The stderr "leaves out 5" line appeared once per config load.
- Mutation check on c4: with c4's argument put back to `undefined` under GITHUB_ACTIONS=true (`-t c4`), c4 FAILS. The tighter assertion now tells the CI path from the non-CI path. The file was restored before the commit.
- Guards: heavy-files 4/4, heavy-files-qe 3/3, no-skip 61/61, orphan-tests 26/26.
- `npx eslint test/build/gate-tier.test.ts` exit 0, `npx prettier --check` on the file clean, `npm run typecheck` exit 0.

Not checked: the full suite, the T1 or T2 gate, and the QE file gate-tier-qe.test.ts are not on this branch; the Orchestrator re-gates and the batch carries the QE branch. No run used GITHUB_ACTIONS=true together with CAPDESK_T1_EXCLUDE set. By design the config load throws there (c7), so the whole file errors.
