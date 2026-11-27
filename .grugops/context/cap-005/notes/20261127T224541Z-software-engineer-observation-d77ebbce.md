---
id: 20261127T224541Z-software-engineer-observation-d77ebbce
kind: observation
by: software-engineer
at: 2026-11-27T22:45:41.856Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - ADR-0016
  - NFR-01
supersedes: 
seal: sha256:2ad83e04fc1245fef6c7b0cc292c65d1646601bb1a7e0815af8bbbca711d7cf7
---

CAP-005 rework cap-005-r2 gate results (Workflow 05), run 2026-11-27 on Linux from the worktree root on branch grugops/ticket-to-pr-CAP-005; the code that was run is the code committed as aa5998f. These are recorded results, not a gate stamp (this install has none).

Gate, after `rm -rf dist coverage node_modules`:
- `npm ci`: exit 0. `git status --short` afterwards showed only my 4 modified and 2 new files, so package-lock.json is unchanged.
- `npm run lint`: exit 0. `grep -rn eslint-disable src` finds nothing.
- `npm run typecheck`: exit 0.
- `npm test` (vitest run --coverage): exit 0. 9 files, 137 passed, none skipped (was 125). Coverage: lines 95.34% (82/86), statements 95.69%, branches 88.7%, functions 100%. Threshold is lines 80. src/core/model files are all at 100% (hidden from the report by skipFull; only scripts/check-licences.mjs and src/cli/main.ts show uncovered lines).
- `npm run build`: exit 0. `node dist/cli/index.js --version` prints 0.0.0, exit 0.
- `node scripts/check-licences.mjs`: exit 0, "check-licences: ok (package-lock.json)".
- `npx prettier --check src test/core test/helpers test/determinism test/lint eslint.config.js`: exit 0 (prettier 3.10.1 from the lockfile).
- Self-fix attempts used: 0 of 2.

Commands that worked: `npx vitest run test/core/model/num.test.ts test/lint` (74 passed, about 0.6 s).
Pitfall: `npx` before `npm ci` in a fresh worktree fetches tools from the registry instead of the lockfile; run `npm ci` first.

Not checked: the ADR table on the Node 24.11.0 floor and on macOS (UNKNOWN - verify; the CI matrix proves it). The breach-on-displayed-figure question in ADR-0002 stays open for BA/PM; CAP-005 does not touch it.
