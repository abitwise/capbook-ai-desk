---
id: 20261127T223821Z-software-engineer-observation-dbc0bb79
kind: observation
by: software-engineer
at: 2026-11-27T22:38:21.712Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - ADR-0016
  - NFR-01
supersedes: 
seal: sha256:f8e7e348f9220e44479c6e6048daf5b5d867d8bfc8a156acbc994478e4a2dba6
---

CAP-005 gate results (Workflow 05), run 2026-11-27 on Node v26.12.1, npm 11.20.0, Linux. Run from the worktree root on branch grugops/ticket-to-pr-CAP-005 at commit 71df22f; after the 88a5da1 comment-only change, prettier --check and test/determinism were rerun and pass (13/13). These are recorded results, not a gate stamp (this install has none).

Gate, after `rm -rf dist coverage node_modules`:
- `npm ci`: exit 0. `git status --short` afterwards lists only the new untracked files, so package-lock.json is unchanged.
- `npm run lint`: exit 0. There is no `eslint-disable` in src/. The CAP-001 lint tiers are unchanged, and the new modules sit in src/core/model, the strictest tier.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 9 files, 125 passed. JSON reporter: numPendingTests 0, numTodoTests 0, numFailedTests 0.
  - Coverage (all files): lines 95.18% (79/83), statements 95.55%, functions 100%, branches 88.13%. The threshold is lines 80.
  - src/core/model: every file is at 100% lines and 100% branches, checked with --coverage.reporter=json-summary.
- `npm run build`: exit 0. It emits dist/core/model/*.js and .d.ts. `node dist/cli/index.js --version` prints 0.0.0 (exit 0).
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx prettier --check src test/core test/helpers test/determinism`: exit 0.
- Measured duration of test/determinism/helper.test.ts: about 5.2 s for 132 spawn attempts (11 matrix runs of 12; 12 are ENOENT). The file timeout is 60 s.
- Self-fix attempts used: 0 of 2. Every new test passed on its first run.

Commands that worked:
- `npx vitest run test/core test/determinism`
- `npx vitest run --reporter=json --outputFile=<path>`

Board: CAP-005 is ready for In Review. The worktree sandbox blocks board edits, so the Orchestrator must move In Development -> In Review.

Not checked:
- macOS and Node 24.x. These matter most for the de_DE locale axis and the TZ data in Node's bundled ICU.
- Whether a de_DE locale changes output on a Node built with system ICU: UNKNOWN - verify.
- The fake clock does not cover performance.now or process.hrtime (dropped in the plan).
- The three Architect open items stay on the plan's provisional reading: the ADR-0002 vector table, the negative-zero display ("-0.00" / "-0" pinned) and formatWeight doing no scaling.
