---
id: 20261214T083239Z-uat-planner-observation-ad37e6a7
kind: observation
by: uat-planner
at: 2026-12-14T08:32:39.773Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-uat
  - UAT-CAP-083
  - bee62b88
  - 782c60f9
  - 28ecb372
  - c74fb176
supersedes: 
seal: sha256:9ab642d4bdcf5878891bd018b2bc23734da657e865a8b6d25a7759191c69e6de
---

# UAT-CAP-083 rehearsal: commands run and results (cap083-uat)

## Worktree build
Detached worktree at `bee62b88` under the task scratchpad (`git worktree add --detach`), `npm ci` exit 0, `npm run build` exit 0, Node v26.14.0, npm 11.21.3. Removed afterwards with `git worktree remove` and pruned. No `git stash`, no push, main untouched.

## Single-file test runs (taskset -c 0, --coverage.enabled=false; no suite lock taken, no full or heavy run)
- `test/cli/cap083-qe.test.ts`: 20/20 (11.7 s).
- `test/cli/cap083-diff-count.test.ts`: 3/3 (7.2 s).

## Pack rehearsal
The 7 scenario blocks were extracted from the pack file as written and run under dash, twice, each on a fresh scratch book (only `U` and the checkout path replaced, npm output hidden), including U1's `git archive bee62b88`, `npm ci` and build. Both runs: every expected line seen, dash exit 0. Between runs only U7's tail changed (echo capdesk's exit, not `wc`'s); the second run matched the edited pack. Scratch books removed. Measured: U3 402 errors (warnings 402), U4 count lines at stderr 401 and 803 with 400 mismatch lines, U5 402 with count(205) then 402 with count(250) x2, U6 202 / 202 / 401, U7 1 error (EACCES listing problem), diff exit 0 with 5 lines, doctor `no findings (4 ledger entries, 10 ledgered paths)`, commits 4 throughout.

## Other checks
- `git merge-tree --write-tree main bee62b88` (main f77493e4): rc 0, clean (tree 5e6e1790).
- `git diff --stat f71365a0 main -- src test docs package.json`: empty (base product tree equals local main).

## Not checked (UNKNOWN - verify)
- Base outcomes (401) were not re-run by the UAT Planner; cited from engineer c74fb176 and QE 782c60f9/28ecb372.
- The listing-fault orders from the command line (need a seam); zsh, macOS and running as root.
- `npm test` / skip registry at bee62b88 (QE G-1, S83-3).
