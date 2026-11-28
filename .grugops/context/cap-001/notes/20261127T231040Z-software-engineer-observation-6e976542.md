---
id: 20261127T231040Z-software-engineer-observation-6e976542
kind: observation
by: software-engineer
at: 2026-11-27T23:10:40.932Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - NFR-09
  - NFR-12
  - NFR-13
  - package-lock.json
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:6e8ecc46e0d70dfbf8490a5c52c32add3e6010dd23f1804cb200cf3e87e09f4f
---

CAP-001 Workflow 05 gate after the re-plan fix. Software Engineer, cap-001-r2, 2026-11-27. Head: 4b3a2c0 on grugops/ticket-to-pr-CAP-001. Node v26.12.1, npm 11.20.0, Linux. Run in an isolated worktree after `rm -rf node_modules dist coverage`. Recorded as observation; this host has no gate stamp.

| Step | Command | Exit | Result |
|---|---|---|---|
| install | `npm ci` | 0 | package-lock.json sha256 0881e95f… is unchanged, and `git diff --exit-code package-lock.json` exits 0. The esbuild@0.28.2 postinstall allowScripts warning is still there. |
| lint | `npm run lint` | 0 | |
| typecheck | `npm run typecheck` | 0 | |
| unit | `npm test` | 0 | 6 files, 135 passed, 0 failed. Coverage: lines 93.65%, statements 92.95%, branches 85.24%, functions 100%. The threshold is lines 80. |
| build | `npm run build` | 0 | Writes dist/cli/index.js, dist/cli/main.js, dist/index.js and the .d.ts files. `node dist/cli/index.js --version` prints 0.0.0, exit 0. |
| licence | `node scripts/check-licences.mjs` | 0 | "check-licences: ok (package-lock.json)" |
| format | `npx prettier --check` on every changed file plus src, vitest.config.ts and package.json | 0 | |
| skip count | `npx vitest run --reporter=json --outputFile=<file>` | 0 | numPendingTests 0 + numTodoTests 0 of 135 |
| test-integrity | `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`, from the main checkout | 0 | "No findings." |
| host check | `node tools/grugops/host-protection.js` | 1 | Branch main is unprotected, so the git host does not enforce review before merge and a human confirms host protection. The prod environment reads UNKNOWN - verify by design. |
| uat-spec-integrity / e2e | n/a | | 0 *.uat.spec.ts files; build-internal ticket with no UI. |

QE repros re-run through the CLI, at 4b3a2c0:
- no-packages fixture: exit 1, "lockfile has no packages map".
- lockfile-v1 fixture: exit 1, "lockfile not supported: lockfileVersion 1, need 2 or 3" plus the missing packages map.
- optional-dep fixture: exit 1, "dependency not allowed (optionalDependencies): fixture-extra-opt".
- Missing lockfile: exit 1, with one line "check-licences: cannot read <path>: ENOENT ..." and no stack trace.
- `npx eslint --print-config tools/capdesk-probe/x.js` returns a config (exit 0). tools/grugops/note.js is still ignored.

Self-fix attempts used: 0 of 2. Terminal result: every mandatory gate is green. The host-protection exit 1 is human-only and does not change the result.

Not checked: Node 24.11.0 / 24.x and macOS (CAP-004). Repo-wide `prettier --check .` was not run, because kit and memory-bank files fail it and there is no .prettierignore (CAP-004).
