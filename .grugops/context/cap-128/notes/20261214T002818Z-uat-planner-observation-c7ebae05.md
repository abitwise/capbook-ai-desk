---
id: 20261214T002818Z-uat-planner-observation-c7ebae05
kind: observation
by: uat-planner
at: 2026-12-14T00:28:18.274Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - UAT-CAP-128
  - cap128-uat
  - 20261214T001910Z-orchestrator-decision-4ce0b8b8
  - 024a44da
  - 3f113aeb
  - branch:grugops/qe-CAP-128
  - memory-bank/plans/uat/UAT-CAP-128.md
  - EPIC-001
  - FEAT-002
  - FR-02
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - 633230d0
supersedes: 
seal: sha256:94cb4dfa62e0a0b61ee17512d5db3c16ea2c6ba58e5c52d078dfeffbc7ce0540
---

# UAT Planner (cap128-uat): UAT-CAP-128 rehearsal as it ran, and the UAT result (pending the owner)

## Rehearsal (2026-12-14, Linux, Node v26.14.0, npm 11.21.3)
- **End to end from the pack's own blocks:** the U1 to U8 `sh` blocks were extracted from `memory-bank/plans/uat/UAT-CAP-128.md` (only `U` and the checkout path replaced) and run under `sh` (dash) on a fresh scratch book, including `git archive 024a44da`, `npm ci` and `npm run build`. Exit 0; every expected line in the pack was seen: U2 the example figures and `commits: 11`; U3 four `exit 2`, the one refusal, `text: same`, `json: same`, `0`; U4 six `exit 2 same`; U5 eight refusals, both compares `same`, `0`, the policy JSON with `data: {"errors_total": 1}`; U6 four scan refusals; U7 `text: same as U2`, `json: same as U2`, doctor `no findings (11 ledger entries, 13 ledgered paths)`; U8 `4`, `1`, `1`. Book `commits: 11` after every refusal.
- **Base outcomes (worktree `/tmp/capdesk-cap128-uat-base` at 633230d0, node_modules shared from the candidate worktree, same lockfile):** compute over the `bonds` twin last gave bonds 58.54% / equity-global 22.34% with 5 breaches, exit 0; twin first gave bonds 24.54% / equity-global 56.34% with 1 breach, exit 0. `policy validate` (head and `<file>`) "the policy is valid" exit 0; `policy set --dry-run` exit 0; `instruments set --dry-run` exit 0 with a plan (example list: `instrument changed: EQ-WORLD-A; fields: name, sleeve, …`); `positions import --dry-run` `ROW_UNMAPPED` `AMBIGUOUS_ID`, exit 2. The four writes at the base were byte-equal to the candidate's (criterion 5). U4's shapes were not run at the base.
- **Single-file tests (worktree `/tmp/capdesk-cap128-uat`, detached at 024a44da, `npm ci` + build), each `taskset -c 0 timeout 600 npx vitest run <file>`:** master.test.ts 21, master-cap128-qe 6, cap128-repeated-id 26, cap128-qe 50, cap128-docs-qe 6, positions/import.test.ts 30, positions-import-rules 30: 169/169. None is a heavy file; the suite lock (held by cap023-dev2) was not taken. No full run.
- **Checks for the before-merge list:** `git merge-tree --write-tree` of 024a44da with `grugops/ticket-to-pr-CAP-023` baa7e488, `grugops/qe-CAP-086` e79ff211 and local main e724287b: all clean. `git diff 633230d0 e724287b` under src, test, docs, examples, kit, package files, vitest.config.ts: empty. Docs phrase counts: candidate 4/1/1, base 0.
- Not rehearsed: zsh, macOS (`UNKNOWN - verify`, L13).

## UAT result
**Pending.** No owner answer and no sign-off. The acceptance question is in the pack's last section; the owner also signs "CAP-128 E-1..E-3" on a separate line. Nothing was pushed or merged; no stash; main untouched.
