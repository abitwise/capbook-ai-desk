---
id: 20261127T235130Z-software-engineer-observation-212d0fb4
kind: observation
by: software-engineer
at: 2026-11-27T23:51:30.518Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - ADR-0016
  - NFR-12
  - NFR-13
  - test/ci/workflow.test.ts
supersedes: 
seal: sha256:2b4c840f7b446061539aac6afe75087fd27033b6d7c7bdace3e8b591dec4d21c
---

Gate results for CAP-004 at 388313c on grugops/ticket-to-pr-CAP-004 (Workflow 05, from clean: `rm -rf node_modules dist coverage`). Node v26.12.1, npm 11.20.0, Linux. Self-fix attempts used: 1 of 2 (prettier --check failed on test/ci/workflow.test.ts at first run; fixed with `prettier --write`, which is formatting only; no other check failed at any time).

Terminal result: READY_FOR_HUMAN_REVIEW for the local gate, with no gate stamp on this host: no verdict stands behind this result (scripted install, no scripts/context-io.js). CI proof of criteria 1-6 is not done; it needs a human push (see the implementation note).

| Step | Command | Result |
|---|---|---|
| install, plain | `npm ci` | exit 0, 0 vulnerabilities; prints the allowScripts warning for esbuild@0.28.2 postinstall (npm 11.20.0 runs it) |
| install, as CI | `npm ci --ignore-scripts` | exit 0, 0 vulnerabilities, no warning |
| lint | `npm run lint` | exit 0 |
| typecheck | `npm run typecheck` | exit 0 |
| unit | `npm test` (vitest run --coverage) | exit 0; 9 files, 206 tests passed (196 at 73c3bc8 plus 10 new); lines 93.65% (threshold 80); skipped: 0 |
| build | `npm run build` | exit 0 |
| licences | `node scripts/check-licences.mjs` | exit 0, "check-licences: ok (package-lock.json)" |
| audit | `npm audit --audit-level=high` | exit 0, found 0 vulnerabilities |
| prettier | `npx prettier --check` on the 2 changed files | exit 0 |
| test-integrity | `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` (run in the main checkout) | exit 0, "No findings." N=0 measured from the vitest summary (no skipped tests reported; the new file has no skip or only) |
| scope | diff against grugops/ticket-to-pr-CAP-001 of package.json, package-lock.json and src | empty |

Every step above also passed under `npm ci --ignore-scripts` (the final full clean run used that install; the earlier clean run also passed all seven). Order matches the workflow: install, lint, typecheck, unit, build, licences, audit.

Not run: `node tools/grugops/host-protection.js`, uat-spec-integrity, e2e, trace-render and state-check (not engineer steps in this subtask; the Orchestrator and QE own them). UNKNOWN - verify.

Not checked: Node 24.11.0, Node 24.x and macOS were never executed here (local Node is 26.12.1 on Linux); the matrix cells stay UNKNOWN - verify until CI runs. Security/NFR is triggered per the plan: ask it to confirm A2a, A3 and A4 closed and the action pinning (SHAs above, looked up online and confirmed as real commits, tags v7.0.1 and v7.1.0).
