---
id: 20261128T230616Z-architect-design-decision-6a5213f6
kind: decision
by: architect-design
at: 2026-11-28T23:06:16.317Z
verified_by: 
confidence: high
refs:
  - CAP-059
  - CAP-052
  - ADR-0002
supersedes: 
seal: sha256:f3b7df7fba461b8ce3e45c514ed8a2389083a0151a84f85975e0d5ce612d7a08
---

Architect/Design, subtask gf-arch23, 2026-11-28. ADR-0002 rule 2 amended. The rule is in the bullet "(gf-arch23) Lint scope: `.claude/`, and what "a subpath" means", with a Status paragraph, Alternatives, a Consequences line and a Rollback line, all marked (gf-arch23). No other ADR was touched. No ticket, board or code was edited.

## Ruling 1 (CAP-059): amend. Ignore `.claude/`, written exactly as `".claude/"`
- The global `ignores` entry in eslint.config.js gains `".claude/"` and nothing else. package.json keeps `"lint": "eslint ."`. The Tech Lead no longer picks between `".claude/"` and `".claude/**"`: the form is `".claude/"`, the same form as the other four entries.
- Why: `.claude/` is the agent harness folder, not capdesk code (the same case as tools/grugops/). Its tracked files are 28 .md files and one .json file. Its worktrees are full copies of the repository.
- The pattern is anchored to the repository root. These stay linted: claude/x.ts, src/.claude/x.ts, test/.claude/x.ts, x/.claude/y.js, .claude-x/y.js and .claudex.js. Do not write `"**/.claude/"`.
- Measured with ESLint 10.16.0 on Node v26.12.1, at 63927c3, with nothing written to the repo. The method was `new ESLint({cwd: root, overrideConfig: {ignores: [p]}}).isPathIgnored`. Both `".claude/"` and `".claude/**"` give the same result on 15 paths: true for .claude/worktrees/agent-x/src/core/model/a.ts, .claude/x.js, .claude/skills/s/run.mjs and tools/grugops/note.js; false for the six paths above, and for src/core/model/x.ts, src/cli/x.ts, test/lint/scope.test.ts, tools/capdesk-probe/x.js and eslint.config.js. With no override, every .claude path gives false.
- `lintFiles(["."])` with the `".claude/"` override, with 51 entries under .claude/worktrees/: 56 files, 0 errors, 0 results under /.claude/, 2.3 s.
- Found while checking: the worktrees are excluded by .git/info/exclude, not by .gitignore (`git check-ignore -v`). So `includeIgnoreFile(.gitignore)` would not fix the fault. It is rejected for that reason and for scope.
- Other alternatives rejected: ignoring only .claude/worktrees/ (the rest of .claude/ is harness config too), `"**/.claude/"`, listing the lint paths in the script, and keeping the AGENTS.md workaround.
- CAP-059's missing input is now recorded, and its criteria 1 and 2 match the measured cases. The Orchestrator can move it Backlog -> Ready. Once it lands, the AGENTS.md scribe drops the workaround.

## Ruling 2 (CAP-052 B2): BA/PM's reading is confirmed
- "A subpath of those two" means `yaml/` or `zod/` followed by one or more `/`-separated segments, each non-empty and not `.` or `..`.
- Refused: yaml/../x, zod/../../src/cli/main.js, zod/./v4, zod/, yaml/ and zod//v4. Accepted: yaml, zod, zod/v4 and zod/v4/core.
- The rule is a property of the specifier text and does not depend on the exports maps (yaml 2.9.1, zod 4.6.7). The checker does not check that a subpath is exported; typecheck and the run fail on one that is not.
- Backslashes, in bare specifiers too, are B1.
- Not covered: percent-encoded segments (%2e%2e) and node: dot segments. No route through them was shown. Whether tsc resolves a percent-encoded form is UNKNOWN - verify, and it does not block B2.
- B2 and criteria 16-18 stand as written. B2 does not return to the Architect.

## Checks
- grep -P over ADR-0002 with the Orchestrator's invisible-character set: 0 matches (exit 1).
- The added lines hold no literal backslash-u-plus-4-hex text.
