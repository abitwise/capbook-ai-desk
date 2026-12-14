---
id: 20261214T090810Z-orchestrator-decision-8d856f68
kind: decision
by: orchestrator
at: 2026-12-14T09:08:10Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-dev
  - a92510d2
supersedes: 
seal: sha256:91a0422459ba40e3cb72daafd0d1fd7f202583754cd3aeaf9700d1c91751c0df
---

Tech Lead plan a92510d2 accepted (mid, sum 3; T1 3-line change in hasHistory's catch: return false only when `git rev-parse --git-dir` fails, else fall through to the HEAD check; T2 tests c1a/c1b/c2/c3a/c3b/c4 in new test/cli/cap146-init-ref.test.ts, each seen red at base first in a throwaway worktree; T3 CAP-060's two init test files on a throwaway merge with grugops/qe-CAP-060; criteria 1-2 pinned to INIT_TARGET_NOT_EMPTY exit 2; no E-lines; no split; either merge order with CAP-060). Board: CAP-144/091/090 (code done, lock-blocked) moved In Development -> Ready for Dev by the CAP-060/136/145 precedent, freeing slots. Routing cap146-dev -> grugops-software-engineer-mid: implement on `grugops/ticket-to-pr-CAP-146` cut from local main in /tmp/capdesk-cap146 exactly per the plan; single-file vitest under taskset -c 0 (not heavy) allowed; do NOT take the suite lock (queued until about 16:00Z); report lock-blocked with the 2 full runs. Never `git stash`, push, or touch main. Board line; stage only own paths; leave board.md and queue files to the Orchestrator.
