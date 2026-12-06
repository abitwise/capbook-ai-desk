---
id: 20261128T231508Z-orchestrator-failed-attempt-69530f3c
kind: failed-attempt
by: orchestrator
at: 2026-11-28T23:15:08.021Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - test/cli/book-sec.test.ts
  - src/core/book/open.ts
  - src/core/book/paths.ts
supersedes: 
seal: sha256:a601f3514adc57ee9a2a5f22fa98412cb6322093d09b87ae30f6be1fda859313
---

Cause: gate
Security/NFR gate on CAP-007 ended BLOCKED (FAIL), note 20261128T231407Z-security-nfr-decision-7df29340 (subtask cap-007-sec2), branch grugops/ticket-to-pr-CAP-007 head ff1d081.
Required fix R1 (high): the ledger and lock are written outside the book when `.capdesk` is a symlink to an outside directory (exit 1 GIT_FAILED after the append) or `.capdesk/ledger.jsonl` is a symlink to an outside file (exit 0, silent). Breaks NFR-14 and the ticket scope line "symlinks leading out of the book refused". Red tests: test/cli/book-sec.test.ts (commit ff1d081, 2 tests, red today). Security's suggested fix: lstat `.capdesk` and the ledger in notABook (src/core/book/open.ts) giving NOT_A_BOOK; recommended extras O_NOFOLLOW on the ledger, refuse symlinked config.yaml/state.yaml.
Recommended same round R2 (medium): Security's rule e ruling — fold each segment (strip HFS-ignored code points U+200C-U+200F, U+202A-U+202E, U+206A-U+206F, U+FEFF; toUpperCase().toLowerCase()), refuse when the folded segment cut at ':' and stripped of trailing dots/spaces is `.git` or `git~1`; refuse paths equal to or under `.capdesk/ledger.jsonl`, `.capdesk/lock`, `.capdesk/lock.break`, `.capdesk/scratch` (also closes QE re-review new gap 1). Owner decides fix-now vs accept with deadline.
Owner risk decisions pending: K1-K8 (note above).
Orchestrator check: ff1d081 adds one test file only (test/cli/book-sec.test.ts, 116 lines); Security's gate lint 0, typecheck 0, build 0, vitest 1050/1052 with exactly the 2 R1 tests red.
Moved In Security/NFR -> Blocked; owner of the exit: Tech Lead (subtask cap-007-tl4). checkpoints.exhaust_self_fix_budget is absent, so the default block applies: a named human confirms the Tech Lead's move before any re-dispatch.
