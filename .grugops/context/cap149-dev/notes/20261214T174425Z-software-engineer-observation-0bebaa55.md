---
id: 20261214T174425Z-software-engineer-observation-0bebaa55
kind: observation
by: software-engineer
at: 2026-12-14T17:44:25.684Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 8dbf9339
  - grugops/ticket-to-pr-CAP-149
supersedes: 
seal: sha256:5c5da93255eed00a92ad7cb56b2818ec1ee88497e50f83bf81b5811258b8d29e
---

Phase A probes for CAP-149, all on one core in /tmp/capdesk-cap149 at head 9b64e42a, nothing committed from them. Logs and JSON are in /tmp/claude-1000/s/316987055407/scratchpad/cap149-dev/.

- **P2 (criterion 2, threshold kept): PASS.** test/core/book/unknowns.test.ts alone, gate-form flags: exit 1. `npm test -- --maxWorkers=1 <file>`: exit 1. Both logs hold `ERROR: Coverage for lines (29.61%) does not meet global threshold (80%)`, the same x = 29.61.
- **P3 (criterion 3, guard kept): PASS.** In a throwaway detached worktree, the first `it(` of that file changed to `it.skip(`. Gate form: exit 1, guard line "a skipped test is a failure (owner ruling R5)" present once. `npm test`: exit 1, guard line once. AGENTS.md capture on p3.json gives N = 1. Both also fail on coverage (29.61%). Worktree removed, no git stash, main worktree clean.
- **P7a (criterion 7, lock held): PASS.** The AGENTS.md wrapper on a scratch lock whose owner reads `context other-session`: exit 1, prints `mkdir: ... File exists` and `context other-session`, no vitest started by this run (the only vitest in `pgrep` was the Orchestrator's gate-cap091 run), owner sha256 and lock mtime identical afterwards. The scratch lock was then removed (it was this session's own).
- **P7b (criterion 7, failure path): PASS.** Wrapper with absent scratch lock running `npm run test:heavy -- --maxWorkers=1 no-such-file`: vitest prints "No test files found, exiting with code 1" with project heavy and the 18-file include list; wrapper exit 1; the scratch lock did not exist afterwards (EXIT trap fired).
- **P9 (criterion 9, documented limit): PASS.** Deleting `process.env.GIT_NO_LAZY_FETCH = "1";` from src/cli/index.ts: `npm run test:changed` printed "No affected test files found, exiting with code 0", exit 0, p9.json testResults 0. `git grep "src/cli/index" -- test/` hits only a comment in test/fixtures/cli/probe-bin.mjs. test/cli/cap008-lazy-fetch.test.ts alone then failed (3 failures, for example "init into a repository with a post-commit hook: expected '\n' to be '1\n'"), because globalSetup rebuilt dist from the edited tree. Restored with `git checkout HEAD -- src/cli/index.ts`; status clean, and the file passes 3/3 again.
- Unknown from the plan: whether CLI --maxWorkers=1 overrides the heavy project's maxWorkers 2 stays `UNKNOWN - verify`; it needs a real heavy run (Phase B).
