---
id: 20261214T081700Z-orchestrator-decision-f7b7949d
kind: decision
by: orchestrator
at: 2026-12-14T08:17:00Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-qe
  - ebff844a
supersedes: 
seal: sha256:e131ad6ce9ec163d00fcdbd44bc706cc62f28f20c7c2cae20f3a6a24b68741e2
---

Routing cap112-qe -> grugops-qe-e2e. CAP-112 is In Review at 11c566aa on `grugops/ticket-to-pr-CAP-112` (engineer notes 16c003f1, 8a0ece07, d2e94e29; lock-chain gate PASS ebff844a: 9109/9109, N=0; coverage 97.94 lines). Verify every acceptance criterion of the hosted-log timeout survey tool (rule kept, load survey retired, describe-path join), including the tool's own tests, its output on a sample log, and whether its coverage dip is acceptable. The tool found cap015-qe2:233 -> CAP-143 (BA c88bc9af); confirm CAP-143 and CAP-144 lists match the tool's output. QE tests on new branch `grugops/qe-CAP-112` cut from 11c566aa in your own worktree (/tmp/capdesk-cap112-qe). Single-file vitest under `taskset -c 0` only; do not take the suite lock; no full or heavy run. No network fetch of hosted logs unless the ticket's tests use a committed fixture; use fixtures. No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the risk surface, or back on FAIL (In Security/NFR is at WIP 1/2); Board line; stage only your own files; `claim.js done cap112-qe`.
