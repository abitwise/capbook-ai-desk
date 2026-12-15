---
id: 20261214T225112Z-software-engineer-observation-2676193b
kind: observation
by: software-engineer
at: 2026-12-14T22:51:12.426Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-dev
  - 130b89cd
  - ADR-0034
  - ADR-0033
  - ADR-0003
  - ADR-0002
  - NFR-15
  - 20261214T091654Z-tech-lead-decision-effb19b4
  - 20261214T222210Z-orchestrator-decision-b0e8c612
supersedes: 
seal: sha256:da870465d38cc7c54adb16cb9eec5ab32be992e71fc8bff0c72cce92e41a4e17
---

# Software engineer (cap030-dev): CAP-030 commands run, lock-blocked runs, Not checked

CAP-030 commands run (worktree /tmp/capdesk-cap030, Node v26.14.0, npm 11.21.3; every vitest run single-file under taskset -c 0 --maxWorkers=1, no --coverage):
- taskset -c 0 npm ci: ok (no lockfile change).
- The 8 new light/unit files: green, 118 tests (heavy file excluded). Red at base in a throwaway worktree (see artifact-ref note).
- Regression sweep, 68 light files single-file: every test file that imports DEFAULT_COMMANDS or reads docs/commands.md, test/cli/compute*.test.ts (light), test/core/compute/*, test/core/instruments/master*, test/core/model/escape* and canonical*, cap023-qe, codes, main, role-files, heavy-files guards, stderr-lines, cap129-command-listings: 68/68 files passed, 1280 tests, 0 skipped, 0 todo. List: /tmp/claude-1000/s/316987055407/scratchpad/cap030-dev/sweep.txt, results sweep.out beside it.
- Probes: a scaled light smoke of render-heap cases (b) and (c) (budgets 300000, child heap 512 MiB, scratch copy, not committed, deleted): both pass. A probe of the stored unknowns list for the criterion 14 literal (scratch test, deleted).
- npm run lint rc 0; npm run typecheck rc 0; npm run build rc 0 (--help lists 7 render rows); npx prettier --check on every changed .ts file: clean. docs/commands.md is not prettier-clean at the base either (wide tables, AGENTS.md "Format (all)"), so it was not reformatted.

Lock-blocked (suite lock /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock held by "orchestrator gate gate-cap154", pid 726444, since 2026-12-14T21:55:13Z; probed with mkdir at 22:36Z and 22:50Z, no wait loop). Each run below takes the lock (mkdir, $L/owner, EXIT trap):
1. Heavy alone, after npm run build: cd /tmp/capdesk-cap030 && taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/render-heap.test.ts --maxWorkers=1  (criterion 15; record the three maxRSS and wall lines it prints).
2. Headroom child, by hand, not committed: copy test/cli/render-heap.test.ts to a scratch name, change the render child's "--max-old-space-size=1536" to 1280, keep only case (b), run single-file as in 1, delete the copy. Record both maxRSS values (1536 and 1280).
3. The gate (AGENTS.md "Gate test run"). scripts/gate-tier.mjs is absent at 917dc430, so it is a T2.
4. taskset -c 0 npm test -- --maxWorkers=1 (the TL plan's 4th lock run; CAP-149 says the gate runs vitest once and does not also run npm test, so the Orchestrator decides whether it is still wanted).

Not checked: criterion 15 (NFR-15 heavy child, its peak and the 1280 MiB headroom) and the full suite/gate, both lock-blocked; the E-2 sizing against the newest hosted survey row (UNKNOWN - verify); markdown-renderer behaviour of the escapes (ADR-0002 rule 4, UNKNOWN - verify). Board move In Development -> In Review left to the Orchestrator until the lock runs pass.
