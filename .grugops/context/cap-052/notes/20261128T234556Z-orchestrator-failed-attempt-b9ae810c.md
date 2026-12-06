---
id: 20261128T234556Z-orchestrator-failed-attempt-b9ae810c
kind: failed-attempt
by: orchestrator
at: 2026-11-28T23:45:56.522Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - eslint.config.js
  - test/build/src-layout.test.ts
supersedes: 
seal: sha256:ec1bdaecb4089e10aa87b4147192acac7e4eac98f34184491856eb511d3435fe
---

Cause: gate
QE gate on CAP-052 ended FAIL (BLOCKED_NEEDS_FIX), note 20261128T234455Z-qe-e2e-observation-5b7d6970 (subtask cap-052-qe), branch grugops/ticket-to-pr-CAP-052 head 0baa688. All 18 acceptance criteria pass; two of the ticket's own NFR targets do not:
- Gap 1 (blocking, NFR-01/NFR-08): named imports from `node:process` (`hrtime`, `uptime`, `getBuiltinModule`, `binding`, `dlopen`) bypass the new process property bans; processNamedImports lists only env, argv, cwd.
- Gap 2 (blocking, NFR-01): `import { performance } from "node:perf_hooks"` (also aliased) passes in every tier; node:perf_hooks is not banned.
- Gap 3 (medium, same fix as 1): `getRandomValues` from node:crypto and `webcrypto.getRandomValues` pass.
- Gap 6 (outside scope, answers the ADR-0002 percent-encoding UNKNOWN): a relative specifier `../%2e%2e/cli/x.js` with @ts-expect-error passes typecheck, lint, the checker and the build, and at run time Node resolves it, so src/core can reach src/cli. Suggested close: the checker refuses `%` in relative specifiers (needs an Architect ruling).
- Gaps 4, 5, 7, 8 non-blocking (WebSocket, node:sqlite and other unbanned modules, TypeScript wrappers hiding process, globalThis.Function in src/cli).
QE believes gaps 1-3 need an Architect line first: gf-arch14 does not list these twins or node:perf_hooks (ADR-0002 rule 2 already bans named-import twins for randomUUID/randomBytes/randomInt and env/argv/cwd).
Orchestrator check: QE commit 0baa688 adds tests only (core-routes-qe.test.ts new, 45 cases; 11 cases appended to src-layout.test.ts; 0 removed lines); vitest 1219/1219.
Moved In Review -> Blocked; owner of the exit: Tech Lead (subtask cap-052-tl2). checkpoints.exhaust_self_fix_budget is absent, so the default block applies: the owner confirms the Tech Lead's move before any re-dispatch.
Side note: the QE agent reported briefly writing into another agent's scratch copy and a stray node_modules symlink in a finished worktree (agent-a298c6b3bd8207dad); it restored both. That worktree is clean at 0c68d1b (checked).
