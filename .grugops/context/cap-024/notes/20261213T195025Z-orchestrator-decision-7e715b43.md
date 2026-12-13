---
id: 20261213T195025Z-orchestrator-decision-7e715b43
kind: decision
by: orchestrator
at: 2026-12-13T19:50:25Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - cap024-dev4
  - test/core/book/unknowns.test.ts
  - grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:ba14e2a9db78f6447848e0680a6eb6bc2d6336c491cdc3b7810b326c537cb6d4
---

Routing cap024-dev4 -> grugops-software-engineer-senior (Tech Lead plan level for CAP-024).

Task: commit owner-signed E-4 on `grugops/ticket-to-pr-CAP-024` (head cd26d704, worktree: find it with `git worktree list`; if none, add one under /tmp with a per-task scratch dir).
- In `test/core/book/unknowns.test.ts`, the `instruments set` context: `run: r as null` -> `run: r`, and rewrite the comment above (`--run` on a gated apply is CAP-051's; the writer's type allows null only.) so it states the current truth (the writer's `run` is `string|null` since CAP-024 / ADR-0030 d9; `--run` on a gated apply stays CAP-051's). Nothing else in the file.
- Check: `npx eslint` on that file, `npm run typecheck`, and `taskset -c 0 npx vitest run test/core/book/unknowns.test.ts`. Single-file only: no full-suite or heavy run, so no suite lock.
- Also run `npx eslint .` (whole repo lint, cheap) on the branch merged with the batch tip? No: just run whole-repo lint on the CAP-024 branch and report any other error.
- Commit message `test(CAP-024): E-4 drop unneeded run cast in unknowns.test.ts (owner-signed)` with the attribution line from AGENTS.md. Never push, never `git stash`, never touch main.
- Publish an engineer note with the commit sha and check results; add one Board-notes line to CAP-024 if your role does that; then `node tools/grugops/claim.js done cap024-dev4`.
Owner signature: owner-decisions note (this session, "CAP-024 E-4 – Olger"). Batch failure: note 88e609fe.
