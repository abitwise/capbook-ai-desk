---
id: 20261128T195714Z-software-engineer-observation-b842f64c
kind: observation
by: software-engineer
at: 2026-11-28T19:57:14.317Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - .github/workflows/ci.yml
supersedes: 
seal: sha256:bfc882a070e63019e4a8bd49c44780df4aa1e6b2201a125816b16b626337a258
---

CAP-004 mechanical rebase onto current CAP-001 head, per owner decision 20261128T195628Z-orchestrator-decision-111de751 item 3.

Command: git rebase --onto 8b99e6a 73c3bc8 on grugops/ticket-to-pr-CAP-004. No conflict. No commit content changed. Not pushed, not merged, main untouched.

Old head: f9a6599 (two commits 388313c, f9a6599 on old CAP-001 commit 73c3bc8).
New head: a05db6b91ef7ff4464fd83d5d34988de1ac749fa (on CAP-001 head 8b99e6a).

git range-diff 73c3bc8..f9a6599 8b99e6a..HEAD:
1:  388313c = 1:  1e76df1 ci(ci): CAP-004 add five-job GitHub Actions gate workflow and structure test
2:  f9a6599 = 2:  a05db6b test(ci): CAP-004 lock workflow against silent weakening edits

Gate on new head a05db6b (node_modules absent, so npm ci ran first: ok, 0 vulnerabilities; an npm warn that esbuild@0.28.2 postinstall is not covered by allowScripts):
- npm run -s lint: exit 0, no output
- npm run -s typecheck: exit 0, no output
- npx vitest run: exit 0, 14 test files passed (14), 247 tests passed (247), 0 failed, 0 skipped reported
- npm run -s build: exit 0, no output
Working tree clean after the gate.

Not checked: the real GitHub Actions run of .github/workflows/ci.yml (only the local commands and the workflow structure test ran). The rebased branch is local only and is not pushed, so any remote PR for CAP-004 still points at the old head f9a6599 until a human pushes.
