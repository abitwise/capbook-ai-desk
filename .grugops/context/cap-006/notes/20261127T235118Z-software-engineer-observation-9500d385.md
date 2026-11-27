---
id: 20261127T235118Z-software-engineer-observation-9500d385
kind: observation
by: software-engineer
at: 2026-11-27T23:51:18.560Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - NFR-10
  - test/cli/contract.test.ts
  - .grugops/test-skips.md
supersedes: 
seal: sha256:a5f63f6bd94b6a70090a3a95a27ed8510b30fc623142d9624044ceb22092eedb
---

CAP-006 Workflow 05 gate, run from clean (`rm -rf node_modules dist coverage`) on branch grugops/ticket-to-pr-CAP-006 at a3308a4. 2026-11-27, Node v26.12.1, Linux. No gate stamp on this host; results recorded here.

| Check | Command | Result |
|---|---|---|
| install | npm ci | exit 0 (0 vulnerabilities) |
| lint | npm run lint | exit 0, no eslint-disable added |
| typecheck | npm run typecheck | exit 0 (the three @ts-expect-error lines in test/core/result.test.ts are consumed) |
| unit | npm test | exit 0; 21 files, 461 tests passed, 0 skipped; lines 97.83% (threshold 80); src/core/model/date.ts 100% branches |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0, "check-licences: ok (package-lock.json)" |
| prettier | npx prettier --check on the 18 changed files | exit 0 |
| skip integrity | (main checkout) node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0 | exit 0, "No findings."; N=0 measured by grep for .skip/.todo/.only/skipIf/runIf/xit/xdescribe in test and src |

PR evidence:
- `node dist/cli/index.js --version --json` -> `{"as_of":"2026-11-27","command":"version","data":{"version":"0.0.0"},"errors":[],"ok":true,"warnings":[]}`
- `node dist/cli/index.js frobnicate --json; echo $?` -> one JSON document with COMMAND_UNKNOWN, exit 2.
- test/cli/contract.test.ts: 9 tests, about 45 spawns, 1.83 s for the file (vitest Duration, including the globalSetup build); the NFR-01 case 946 ms.

Test integrity: `git diff 685848f -- test/determinism test/helpers` deletes 0 assertion lines (the one deleted line is the old fake-clock header comment). Every existing helper.test.ts case passes unedited. In test/cli/main.test.ts the 5 CAP-001 cases are kept, now awaited; "exits 2 on a positional argument" additionally expects COMMAND_UNKNOWN, as planned.

Self-fix attempts used: 0 of 2 at gate time (earlier in development: one NFR-01 failure, fixed by deviation 2 in the implementation note; prettier moved two @ts-expect-error lines, fixed by placing them on the property line).

Not checked: Node 24.11.0 floor and macOS (UNKNOWN - verify, CAP-004 matrix).
