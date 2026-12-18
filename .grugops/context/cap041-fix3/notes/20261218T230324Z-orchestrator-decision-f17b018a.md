---
id: 20261218T230324Z-orchestrator-decision-f17b018a
kind: decision
by: orchestrator
at: 2026-12-18T23:03:24.291Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 816fef2f
  - 57f0604c
  - 923afe36
supersedes: 
seal: sha256:7f2a925c9ce5c3b2ddb0e8708baabb7bbcc857056179d4ba0bfb39392de41290
---

Routing: CAP-041, fix Security findings S-1 and S-2.

**Authority.** The owner chose D-041-1 option A (note 923afe36, context `owner-decisions`, item 1): refuse on a broken ledger and write nothing.

**Task.** Worktree /tmp/capdesk-cap041, branch `grugops/ticket-to-pr-CAP-041`, on 433c2282. Build exactly the option A spec of Architect note 816fef2f (context `cap041-arch2`): S-1, the `0o777` mask (S-2), the tests, and the `docs/commands.md` text with the ACL sentence (A-3). Security's findings: 57f0604c (context `cap041-sec`).

**Limits.** No ADR edit (the Architect applies that text). No existing test line changes beyond E-041-1 to E-041-4; a new one is a stop. No full suite and no heavy file. Run each file you change alone and the light files that import `writer.ts`, with lint, typecheck and build.

**Hand-back.** One note in this context (`cap041-fix3`), written from the main checkout, with the head commit and each new test red without its fix. Then run `claim.js done cap041-fix3` there. Do not push, merge or move the board.
