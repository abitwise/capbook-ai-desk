---
id: 20261127T232514Z-software-engineer-observation-c2ff277a
kind: observation
by: software-engineer
at: 2026-11-27T23:25:14.703Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:e3f0ac982689d10fd06904c7102d67b7544b911e0f8d775bde5c8ab202eecae5
---

CAP-005 Workflow 05 gate, subtask cap-005-r3, at head 685848f on grugops/ticket-to-pr-CAP-005 (base CAP-001 73c3bc8). Recorded results, not a gate stamp (this host has none). Environment: Linux, isolated worktree. Gate run once on the final head, after `rm -rf node_modules dist coverage`.

- `npm ci`: exit 0, 144 packages, 0 vulnerabilities. Informational warning: esbuild 0.28.2 install script not covered by allowScripts (dev-only; see the Architect's residuals in gf-arch11).
- `npm run lint`: exit 0. `grep -rn eslint-disable src` finds nothing.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 15 files, 356 passed, 0 failed, 0 skipped. Coverage: statements 96.5%, branches 94.91%, functions 100%, lines 96.96% (threshold lines 80). Uncovered lines only in scripts/check-licences.mjs and src/cli/main.ts.
- `npx vitest run test/lint`: exit 0. 4 files, 157 passed (determinism.test.ts with both sides' cases, determinism-breadth.test.ts, global-and-extensions-qe.test.ts, scope.test.ts).
- `npm run build`: exit 0. `node dist/cli/index.js --version` prints 0.0.0, exit 0.
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx prettier --check` on the changed non-fixture files (eslint.config.js, src/core/model/*, test/core/model/*, test/determinism/helper.test.ts, test/helpers/*, test/lint/determinism.test.ts): exit 0, all formatted.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` from the main checkout: exit 0, "No findings." N = 0 measured: a grep of test/ for .skip, .todo, .only, xit, xdescribe and skipIf finds none, and vitest reports 0 skipped.
- `git diff grugops/ticket-to-pr-CAP-001 -- package.json package-lock.json`: empty.
- Test integrity: 0 deleted lines in test/ against the CAP-001 head; against pre-rebase head 0a5715c only a stale comment was removed (see the implementation note).
- Self-fix attempts used: 0 of 2. Two test-authoring slips were fixed before the commits and the gate (property test generated unsafe integers; yaml function case throws yaml's own Error), not gate failures.

Commands that worked: `npx vitest run test/core/model test/lint`. Pitfall: run `npm ci` before any `npx` in a fresh worktree.

Not checked: Node 24.11.0 floor and macOS (UNKNOWN - verify; CAP-004's CI matrix proves it). QE should re-review at the rebased head, as the Tech Lead's order says.
