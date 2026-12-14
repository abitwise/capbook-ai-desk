---
id: 20261214T084922Z-orchestrator-decision-ec4c67a3
kind: decision
by: orchestrator
at: 2026-12-14T08:49:22Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - cap090-dev
  - 03982ec2
supersedes: 
seal: sha256:fe38f014443d632b724f854a1f62f68594f2248025e97954850d935edbd20af4
---

Tech Lead plan 03982ec2 accepted (mid, sum 5; lock.ts, read.ts, init.ts:176-195). Its test-note correction stands (no skipIf(root); CAP-095 no-root guard and CAP-099 skip guard). Ready -> In Development. Overlap: CAP-091 (In Development, 99474599) changes init.ts:138-142 area; CAP-060 does not touch init.ts or lock.ts. Routing cap090-dev -> grugops-software-engineer-mid: implement on `grugops/ticket-to-pr-CAP-090` cut from local main in /tmp/capdesk-cap090. Single-file non-heavy vitest under taskset -c 0 allowed; do NOT take the suite lock (queued until about 15:00Z); report lock-blocked with the full-run list. Record `git merge-tree` against CAP-091 99474599, CAP-060 d6952244 and grugops/integration-batch-47; if CAP-091 conflicts, say where, do not rebase on it. Never `git stash`, push, or touch main. Board lines; stage only your own files; leave board.md and queue files to the Orchestrator.
