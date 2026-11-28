---
id: 20261127T222626Z-software-engineer-observation-8d02aead
kind: observation
by: software-engineer
at: 2026-11-27T22:26:26.854Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - ADR-0016
  - NFR-01
  - NFR-08
  - NFR-09
  - NFR-12
  - NFR-13
supersedes: 
seal: sha256:0e2f049c29522171d20ab158322705ebefe7da3cbba4f0692ddc80027fb262c9
---

CAP-001 gate results and the exact commands that worked, for the AGENTS.md Scribe. Run 2026-11-27 on Node v26.12.1 and npm 11.20.0 (Linux). Working dir: the repo root of branch grugops/ticket-to-pr-CAP-001.

Gate (Workflow 05), run in order after `rm -rf dist coverage node_modules`:
- `npm ci` exits 0. The lockfile is byte-identical after the run (same sha256, and `git diff --exit-code package-lock.json` shows no diff). npm 11.20 warns that esbuild@0.28.2's postinstall is not covered by allowScripts. The tools run without it.
- `npm run lint` exits 0.
- `npm run typecheck` exits 0.
- `npm test` exits 0: 23 passed, 0 skipped, 0 todo, 3 files. Coverage: lines 90.24% (37/41), statements 91.3%, functions 100%, branches 76.66%. The threshold is lines 80.
- `npm run build` exits 0. It writes dist/cli/index.js (with the shebang), dist/cli/main.js, dist/index.js and .d.ts files. There are no test files in dist.
- `node dist/cli/index.js --version` prints `0.0.0` and exits 0. `--help` prints `Usage: capdesk [options]`. `--bogus` exits 2 and stderr reads "Unknown option '--bogus'".
- `node scripts/check-licences.mjs` exits 0 with "check-licences: ok (package-lock.json)".
- `node scripts/check-licences.mjs test/fixtures/licences/gpl/package-lock.json` exits 1 and names `node_modules/fixture-copyleft-lib 3.1.4 GPL-3.0-only`.
Self-fix attempts used: 0 of 2. All failures before the gate were fixed in the inner loop.

Manual proofs:
- Criterion 2: copy test/fixtures/lint/date-now.ts and node-http.ts into src/core/. `npm run lint` then exits 1 with:
  - src/core/date-now-fixture.ts 2:36 no-restricted-properties 'Date.now'
  - src/core/node-http-fixture.ts 2:1 no-restricted-imports 'node:http'
  Remove the copies, and `npm run lint` exits 0.
- Criterion 5: add a temporary src/uncovered-probe.ts with 11 uncovered branches. `npm test` then exits 1 with "ERROR: Coverage for lines (71.15%) does not meet global threshold (80%)". Remove it, and the run is green.

Other commands, each verified to work:
- `npx vitest run test/cli/main.test.ts` exits 0 (single test file).
- `npx eslint src/cli/main.ts --fix` exits 0.
- `npx prettier --write <file>` and `npx prettier --check <file>` exit 0.
- Skip count: `npx vitest run --reporter=json --outputFile=<path>`, then read `numPendingTests + numTodoTests` from that file. Measured 0 + 0 out of numTotalTests 23. Without --outputFile the JSON goes to stdout.
- `rm -rf dist coverage` exits 0.
- Single-file typecheck: UNKNOWN - verify. Not tried. `tsc <file>` ignores tsconfig.json, so use `npm run typecheck`.

Board: the In Development -> In Review move for CAP-001 is NOT done. The harness's worktree isolation refused edits to /home/olger/projects/public/capbook-ai-desk/memory-bank/plans/board.md from this agent. The Orchestrator (or a non-isolated agent) must make the move.

Not checked: Node 24.11.0 / 24.x and macOS (CAP-004). Dynamic import() and createRequire bypasses of the network bans stay open, as the plan said (residual for Security/NFR). The vite 7 pin is unratified until the Architect amends ADR-0001.
