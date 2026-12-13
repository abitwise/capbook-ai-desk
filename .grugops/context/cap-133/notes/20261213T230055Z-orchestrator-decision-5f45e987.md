---
id: 20261213T230055Z-orchestrator-decision-5f45e987
kind: decision
by: orchestrator
at: 2026-12-13T23:00:55Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-dev
  - 42c2ede1
  - 050e6232
  - 4e367a7d
  - de47744d
supersedes: 
seal: sha256:bf95bdac47284238bb3e08985ae4316dcef0790a58fbfab7c844dc72abffd6a9
---

Routing cap133-dev -> grugops-software-engineer-mid (Tech Lead plan 42c2ede1). Ready for Dev has a slot (4/6): move CAP-133 Ready -> Ready for Dev (Board + front matter) as your first planning edit. Start under owner delegation 4e367a7d.

Branch `grugops/ticket-to-pr-CAP-133` cut from local main (product = 633230d0), own worktree /tmp/capdesk-cap133 with its own node_modules (npm ci), per-task scratch dir. Base counts: reuse of batch 46 gate counts (340/9084, N=0, de47744d) confirmed; no base run. T1 is BA/PM's probe from the ticket: run it first; if it fails, take the ticket's BLOCKED exit (report, no code). Overlap: CAP-128 (`grugops/ticket-to-pr-CAP-128`) and CAP-023 (d6702c50) touch `master.ts`; the plan wraps `readMaster` via `importOriginal` in the test mock, so no edit to `master.ts`. Single-file runs under `taskset -c 0`. Full runs need the suite lock (held; queue CAP-023, CAP-060, CAP-112, CAP-083, CAP-136 before you): if `mkdir` fails, stop and report "lock-blocked" with the candidate sha. No existing-test edit (name any as E-line, unsigned). Never `git stash`, push, or touch main. Stage only your own files; retry on index.lock. Notes in context cap-133; `claim.js done cap133-dev`.
