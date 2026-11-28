---
id: 20261128T001321Z-software-engineer-observation-10911c66
kind: observation
by: software-engineer
at: 2026-11-28T00:13:21.645Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:dc68f5a7953a663c75a1bb3771c2f447e0cb9a45aa4432933555e7c7bb4bccb9
---

CAP-016 gate results (Workflow 05), run from clean (rm -rf node_modules dist coverage) in the worktree on grugops/ticket-to-pr-CAP-016, head 0d5541a, 0 uncommitted changes. No gate stamp on this host: no verdict stands behind this result (scripted install, no scripts/context-io.js).

| Step | Command | Result |
|---|---|---|
| install | npm ci | exit 0, 0 vulnerabilities |
| lint | npm run lint | exit 0, no findings, no eslint-disable in src |
| typecheck | npm run typecheck | exit 0 |
| unit | npm test | exit 0: 19 files, 469 tests passed, 0 skipped; lines 98.48% (threshold 80); csv.ts 98.97%, rows.ts 100% lines |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0, "check-licences: ok" |
| prettier | npx prettier --check on the five files | all match |
| diff scope | file names changed against 0224a22 | exactly the five planned files; package.json and package-lock.json diff empty |
| test integrity | node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0 | exit 0, "No findings." N=0 measured from the vitest summary (no skipped or todo line) |

Self-fix attempts used in the gate: 0 of 2. Lint, typecheck and a test-input typo were fixed during development, before the gate; the gate then ran green once from clean.
Criteria 1-11 each have automated tests (1 and 5-6: csv.test; 2, 3, 7-11: rows.test; 4: round trip, numRuns 1000). Terminal result: READY_FOR_HUMAN_REVIEW, with the line "no gate stamp on this host: no verdict stands behind this result".
Not run: host-protection, trace-render and state-check (outside the five-file scope; trace render would add files), UAT and e2e (not applicable).
Not checked: the rebase onto the final CAP-005 head (mechanical; the gate reruns then).
