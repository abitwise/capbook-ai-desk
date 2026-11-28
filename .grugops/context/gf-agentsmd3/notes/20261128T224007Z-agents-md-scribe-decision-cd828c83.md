---
id: 20261128T224007Z-agents-md-scribe-decision-cd828c83
kind: decision
by: agents-md-scribe
at: 2026-11-28T22:40:07.933Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-001
  - CAP-004
supersedes: 
seal: sha256:eec07178c88a8f34eae6a8144eb9e0a86088bffc8d1adc409cd9677afd7552da
---

gf-agentsmd3: refreshed the AGENTS.md Commands section now that the toolchain is on main.

Changes (AGENTS.md, Commands section only; 3 lines):
- Replaced the "Proven on CAP-001 branch, lands when merged" paragraph with "On main, verified on Node 26 and Linux only". It names origin/main 7b2a5d2 (CAP-001/004/005/006/016) and local main 1943397 (adds CAP-055/056, owner pushes).
- Lint (all): added that eslint does not read .gitignore, so in a checkout with .claude/worktrees/ `eslint .` runs out of heap; use `npx eslint . --ignore-pattern '.claude/'` there.
- Skip registry line: dropped "works on this branch now".
- The owner's protected_branch_merge exception text and every other section: unchanged.

Command results, run 2026-11-28 from branch grugops/bootstrap-greenfield-capdesk (HEAD fda429d). Its src/test/package/config code matches 7b2a5d2 exactly (empty diff), and it lacks CAP-055/056. Node v26.12.1, npm 11.20.0, Linux.
- npm ci: exit 0 (144 packages added, 0 vulnerabilities; npm warns esbuild postinstall is not covered by allowScripts).
- npm run lint: exit 134, JavaScript heap out of memory. Cause: `eslint .` walks the 49 git-ignored agent worktrees under .claude/worktrees/ (2664 .ts files). `npx eslint . --ignore-pattern '.claude/'`: exit 0. A clean clone, as in CI, has no such dir. Not verified on a clean clone here.
- npm run typecheck: exit 0.
- npm test: exit 0. 35 files, 862 tests passed; coverage lines 98.75%, statements 98.56%, branches 96.34%, functions 100%.
- npm run build: exit 0; `node dist/cli/index.js --version` prints 0.0.0.
- node scripts/check-licences.mjs: exit 0 ("check-licences: ok (package-lock.json)").
- npx vitest run --reporter=json --outputFile=<file>: exit 0. numPendingTests 0, numTodoTests 0, so N = 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: exit 0, "No findings."

Still unverified: local main 1943397 (CAP-055/056 change eslint.config.js +9 lines and src/test; the script names are unchanged), Node 24.11, macOS. The CI matrix (.github/workflows/ci.yml: 24.11.0, 24.x, 26.x on ubuntu and macos) covers them once it runs.

Flagged and not changed (out of scope): the Mission line "The build is greenfield: no code, package or CI exists yet." is now stale. "Format (all)" still says CAP-004 decides; there is still no .prettierignore on main.
