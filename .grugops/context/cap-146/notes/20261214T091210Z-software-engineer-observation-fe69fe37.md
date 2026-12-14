---
id: 20261214T091210Z-software-engineer-observation-fe69fe37
kind: observation
by: software-engineer
at: 2026-12-14T09:12:10.140Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-dev
  - 20261214T090714Z-tech-lead-decision-a92510d2
  - 20261214T090810Z-orchestrator-decision-8d856f68
  - NFR-10
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-146@e0bd4cbd
supersedes: 
seal: sha256:7ca58535fb4dfcd5818d73792da19fdb1644948879c4553f416900c304aab522
---

CAP-146 cap146-dev results, branch grugops/ticket-to-pr-CAP-146 head e0bd4cbd (base f77493e4). All runs single-file under `taskset -c 0`, coverage off; no suite lock taken, no full or heavy run.

Red at base (throwaway detached worktree at f77493e4, new file copied in, worktree removed): test/cli/cap146-init-ref.test.ts 6 of 6 failed. Criteria 1 loose, 1 packed and 2 gave exit 1 (expected 2); criteria 3 loose and 3 packed gave exit 0 (expected 2); the hasHistory pin gave false where true was expected. Green at head: 6 of 6, run 5 times, 0 skipped; slowest case 100 ms, so no per-test timeout declared (CAP-112 rule threshold 2500 ms).

Regression at head, each file alone: git.test.ts 16/16, init.test.ts 15/15, writer.test.ts 45/45, writer-qe2.test.ts 20/20, init-escape.test.ts 3/3, init-escape-qe5.test.ts 3/3, cap087-qe.test.ts 24/24. 0 E-lines, no existing test edited.

CAP-060 cross-check: throwaway detached worktree at e0bd4cbd, `git merge --no-commit --no-ff grugops/qe-CAP-060` auto-merged git.ts with 0 conflicts (also doctor.ts, versions.ts, writer.ts, 7 test files). Alone there: cap060-init-head 2/2, cap060-qe-init 4/4, git.test.ts 16/16, init.test.ts 15/15, cap146-init-ref 6/6. Worktree removed; main untouched.

Checks at head (exit 0 each): npm run lint, npm run typecheck, npm run build, prettier --check on the 2 changed files.

Lock-blocked (not run, per routing 8d856f68, suite queued to about 16:00Z): the 2 suite-lock runs at the candidate, (1) the gate form and (2) `npm test -- --maxWorkers=1`, both under taskset -c 0 with the 5400 s KILL bound. Base: 0 full runs as planned.

Flag for the Tech Lead/Orchestrator: the comment at src/core/book/init.ts:143-144 ("pending the BA/PM scope reading") is stale; left unedited as planned.

Not checked: macOS git, reftable ref storage and partial or promisor clones (UNKNOWN - verify, per plan); the full suite, so a failure in a file outside the 7 regression files and the CAP-060 pair would show only at the lock runs.
