---
id: 20261130T094213Z-software-engineer-decision-089fe492
kind: decision
by: software-engineer
at: 2026-11-30T09:42:13.453Z
verified_by: 
confidence: high
refs:
  - CAP-096
supersedes: 
seal: sha256:6810e6dcf3b26510857d5ea654aea19dad6784c5b1eff0b0f7c93bf237b141b7
---

CAP-096 implemented (subtask cap-096-dev, mid) on branch grugops/ticket-to-pr-CAP-096, from local main 3c2a883. Followed the Tech Lead plan (note 4582326f) exactly; no deviation.

## Commits
- 33e9649 test(lint): the new file test/lint/core-alias-routes.test.ts only. 103 cases (66 refused, 25 cli negatives, 4 no-double-report, 8 controls), harness copied from core-ambient-process.test.ts. Texts byte-exact from the ticket.
- e00f5f6 chore(lint): eslint.config.js only, 32 added lines, 0 deleted or edited. Q5 directly after the G7 entry and Q1 at the end of `coreSyntax`; Q2 and both Q3 entries appended to `processSyntax`. Selectors verbatim; tags `ADR-0002 rule 2, gf-arch60` (Q1, Q2, Q3 x2) and `ADR-0002 rule 1, gf-arch60` (Q5).
- Branch head: e00f5f6 (2 commits above 3c2a883).

## Red run (T1, unchanged config, commit 33e9649)
`npx vitest run test/lint/core-alias-routes.test.ts`: 66 failed, 37 passed (103). Every failure is `expected 0 to be greater than 0` (no fatal message, 0 gf-arch60 reports). Matches the expected 66 / 37.

## Green (T2)
- New file 103 of 103. `npx vitest run test/lint test/build`: 33 files, 1590 of 1590.
- `git diff --numstat` of eslint.config.js: 32 added, 0 deleted.

## Gate (T3)
- `npm ci`: ok. `npm run lint` exit 0 (type-aware, whole tree). `npm run typecheck` exit 0. `npm run build` exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 208 files, 4340 of 4340 passed, 0 skipped, 0 todo. No load timeout occurred, so no file needed a lone re-run.
- `node scripts/check-licences.mjs` exit 0. `skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings, exit 0.
- `npx prettier --check eslint.config.js test/lint/core-alias-routes.test.ts`: clean.
- `git diff --stat main...HEAD`: exactly the two files (204 insertions, 0 deletions). `git diff main -- src`: empty. No existing test file changed.
- In-flight: type-aware `npx eslint src eslint.config.js` with the branch config against the `src` of grugops/ticket-to-pr-CAP-093 at aeb5641 (it has moved since the plan's 1a45628/01e0c42), in a detached scratch worktree of e00f5f6 with src replaced via git archive: exit 0, 0 messages, 35 src files. Worktree removed. CAP-010 dddab88 (Blocked) was not re-linted here; the Tech Lead measured it clean.

Not checked: Node 24.11.0 floor and macOS (`UNKNOWN - verify`; lint reads syntax only, CI matrix covers them). Security/NFR review of the ticket is still required. A test run prints a stray "fatal: not a git repository" line from an existing test; it is unrelated and the run passes.
