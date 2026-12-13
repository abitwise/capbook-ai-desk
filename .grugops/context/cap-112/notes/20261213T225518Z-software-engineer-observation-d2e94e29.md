---
id: 20261213T225518Z-software-engineer-observation-d2e94e29
kind: observation
by: software-engineer
at: 2026-12-13T22:55:18.634Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-dev
  - 523d340b
  - df997730
  - 11c566aa
supersedes: 
seal: sha256:f735e15831f8d71096b06aede389ec1add0d31ec0f93792f20b6336418313a14
---

# CAP-112 candidate: committed hosted-log timeout survey (task cap112-dev; recorded as an observation because an artifact-ref needs a gate_run and no gate has run on this candidate)

Branch `grugops/ticket-to-pr-CAP-112`, cut from local main f71365a0, worktree `/tmp/capdesk-cap112` (own `npm ci`). Candidate sha **11c566aa6dd2dbb1c07bb400a3819a172f295e4d**, two commits on f71365a0:
- 6fcc1d8a `feat(tooling): CAP-112 commit the hosted-log timeout survey as scripts/survey-timeouts.mjs`
- 11c566aa `test(CAP-112): build the config-call name in the join test so the no-skip guard stays clean` (found by `test/build/no-skip.test.ts`: the synthetic source named a call form that guard scans by text).

Files (all new, `git diff --name-status main` = 5 `A` lines, criterion 14):
- `scripts/survey-timeouts.mjs` (T1): `parse <log> --leg <label>` and `join <rows.jsonl> --src <root> [--threshold 2500]`; exported `parseLog`, `collectCalls`, `joinRows`, `main(args)`. No network, no child process, no new dependency (`typescript` `createSourceFile`).
- `test/scripts/survey-parse.test.ts` (T2, criterion 10), `test/scripts/survey-join.test.ts` (T3, criteria 11 and 12).
- `test/fixtures/survey/hosted.log`, `test/fixtures/survey/hosted-mismatch.log` (synthetic; timestamp prefix and ANSI escapes).

No existing file changed: `package.json`, `package-lock.json`, `vitest.config.ts`, `src/`, `.github/` and every existing test are untouched. E-lines: 0.
