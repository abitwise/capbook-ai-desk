---
id: 20261128T222057Z-software-engineer-observation-cedb492f
kind: observation
by: software-engineer
at: 2026-11-28T22:20:57.531Z
verified_by: 
confidence: high
refs:
  - CAP-054
  - package.json
  - test/build/package-private.test.ts
supersedes: 
seal: sha256:8ddfc50c3537a80a1c03edee0c1e66ddc20da289cca5baa9f3a69a91bd1eff06
---

CAP-054 implementation, subtask cap-054-dev (mid). Branch grugops/ticket-to-pr-CAP-054, cut from main 7b2a5d2, final head 3afe0f3. Not pushed, not merged.

Commits (oldest first):
- 751fe0d test(build): add test/build/package-private.test.ts (T2, written first). Red run: 1 failed (the real-file case, `typeof manifest.private` was "undefined"), 3 passed (missing, false, "true" negative cases).
- 4498663 chore(package): insert `  "private": true,` after `"version"` in package.json (T1). Same test file then 4 of 4 green.
- 3afe0f3 test(build): drop a needless type assertion that lint flagged (self-fix attempt 1 of 2).

Files: package.json (+1 line), test/build/package-private.test.ts (new, 61 lines after prettier). `git diff --stat main`: 2 files, 62 insertions, 0 deletions. No src, lockfile, dependency, workflow or docs change.

Gate on final head 3afe0f3, run in the worktree, real exit codes:
- npm ci --ignore-scripts: 0
- npm run lint: 0 (first run on 4498663 exited 1: @typescript-eslint/no-unnecessary-type-assertion at test/build/package-private.test.ts:12; fixed in 3afe0f3, the one self-fix used)
- npm run typecheck: 0
- npm test: 0. 36 files, 866 tests passed; coverage statements 98.56%, branches 96.34%, functions 100%, lines 98.75%.
- npm run build: 0
- node scripts/check-licences.mjs: 0
- npm pack --dry-run --json (output discarded): 0
- git diff --numstat main -- package.json: `1	0	package.json`
- git diff --exit-code main -- package-lock.json: 0 (lockfile unchanged; npm ci needed no edit, so the T3 stop rule did not fire)
- npx prettier --check package.json test/build/package-private.test.ts: 0
- Skip count: 0 (vitest JSON: numPendingTests 0 + numTodoTests 0; 866 passed). node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: exit 0, "No findings."

Plan deviation (small, recorded): in the test, `privateProblems` computes `seen` as `JSON.stringify(manifest.private)` after the `"private" in manifest` narrowing, and returns [] only when `seen === "true"`. JSON.stringify of the boolean gives "true" and of the string "true" gives "\"true\"", so the strict-boolean rule holds without a truthiness check. Behaviour matches the plan's four cases.

Open items:
- The trace render (trace-render.js), state-check, host-protection check and emit-verdict from the full Workflow 05 gate were not run by me; they belong to the gate/QE step. No gate stamp from me.
- Security/NFR review is triggered (closes the interim half of A6); the `files` half stays with CAP-053.
- Whether package-lock.json's root records `private`: now answered, it does not need to; `npm ci` ran clean and the lockfile diff against main is empty.
- Board and ticket not edited by me; the move to In Review is for the Orchestrator or whoever owns it after this report.

Not checked: `npm publish` was never run (by design); the EPRIVATE refusal rests on BA/PM's evidence. Only npm 11 behaviour of `npm pack --dry-run` on a private package was checked here, via exit code, not the packed file list (CAP-053).
