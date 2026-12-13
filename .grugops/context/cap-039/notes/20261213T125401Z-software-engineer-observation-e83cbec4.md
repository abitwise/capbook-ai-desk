---
id: 20261213T125401Z-software-engineer-observation-e83cbec4
kind: observation
by: software-engineer
at: 2026-12-13T12:54:01.590Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0005
  - ADR-0028
  - ADR-0031
  - NFR-01
  - NFR-09
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - src/core/adapters/kit.ts
  - src/core/adapters/claude-code.ts
  - test/core/adapters/role-reader.test.ts
  - test/core/adapters/claude-code.test.ts
  - test/golden/adapters/claude-code.golden.txt
  - test/helpers/file-records.ts
  - 20261213T124800Z-orchestrator-decision-9aa070c9
  - 20261213T104901Z-tech-lead-decision-a380311f
supersedes: 
seal: sha256:f62f99ebdc9994f3e3f6a7e86eb787cf152624ca3b51dccf5a3afc3c78e8adf0
---

# Software Engineer: CAP-039 local runs as they ran (worktree /tmp/capdesk-cap039, Node v26.14.0)

All vitest runs single-file under `taskset -c 0 timeout 300`. No full suite, no build, no background process left.
- New files, 5 of 8 runs: role-reader 52/52 pass; claude-code 47/47 pass; one mutation run (front matter accepting a closing `---` with no LF) failed 1/52 as expected, then restored; final rerun after prettier: role-reader 52/52, claude-code 47/47. 0 skipped reported.
- Guards once each, at commit 9beae704: test/kit/role-files.test.ts 55/55, test/kit/role-files-qe.test.ts 17/17, test/build/src-layout.test.ts 151/151, test/build/orphan-tests.test.ts 26/26, test/build/invisible-chars.test.ts 8/8.
- `npm run typecheck` x2: exit 0 on the second (the first was also clean). `npx eslint src/core/adapters test/core/adapters test/helpers/file-records.ts` x2: first 1 error (no-unnecessary-type-assertion in file-records.ts, fixed), second exit 0. Prettier applied to the 5 TS files.
- Gate run (full suite with coverage, skip guard) not run: `UNKNOWN - verify` at the gate step.

Not checked: whether Claude Code reads the subagent and skill front matter with double-quoted keys (`"name": ...`), which `stringifyBook` writes as criterion 7 requires (CAP-002 verified plain keys); the ask-rule's live effect stays with the CAP-043 preflight (H1-H4).
