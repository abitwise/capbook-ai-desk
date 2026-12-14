---
id: 20261214T174425Z-software-engineer-observation-41f0e56e
kind: observation
by: software-engineer
at: 2026-12-14T17:44:25.640Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 8dbf9339
  - grugops/ticket-to-pr-CAP-149
supersedes: 
seal: sha256:f7924ead1463a0231d6a9cb1b743abd25705f188c02699940f85f561caadf3ff
---

CAP-149 implemented as planned (T1, T2, T3) in worktree /tmp/capdesk-cap149, branch grugops/ticket-to-pr-CAP-149, head 9b64e42a, from local main aadbce40 (not f77493e4, since batch 47 has landed). Diff against main: package.json (+3 lines) and the new test/build/test-subset-scripts.test.ts (+35). Nothing else; AGENTS.md untouched.

Scripts: test:light = `vitest run --project light`; test:heavy = `vitest run --project heavy`; test:changed = `vitest run --changed --project light`. `test` is unchanged.

Test test/build/test-subset-scripts.test.ts, 2 cases: the three script strings (toEqual), and the config project names equal ["light","heavy"].
- Red at base (package.json at main): 1 failed | 1 passed; the three scripts were undefined.
- Green at head, 3 runs alone on one core: 2/2 passed each, 3.22 s, 3.23 s, 3.28 s total (cases 0 to 5 ms, so no timeout needed).
- Unedited pin files, each alone: test-totals-qe 17/17, workflow 10/10, package-files 5/5, heavy-files 4/4, skip-guard 9/9, no-skip 61/61.
- lint, typecheck and build: each exit 0.
- No deviation from the plan.
