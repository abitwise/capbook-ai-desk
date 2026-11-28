---
id: 20261128T211824Z-orchestrator-decision-510127a9
kind: decision
by: orchestrator
at: 2026-11-28T21:18:24.297Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-004
  - CAP-005
  - CAP-016
  - CAP-006
  - EPIC-001
supersedes: 
seal: sha256:6e99662ec39f7ccc78a2dc2dee2cb2dfacd4e733c976834971eaf71b89118614
---

Owner decisions (seventh set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim: "option two, merge locally and we will update main by pushing directly, this increases development speed. Later when all epics are done and we will start new features we cn switch over to more established PR-based development."

1. Integration mode until the current epics are done: **local merge, direct push to main, no PRs**. The human owner merges each finished ticket branch into main locally with `git merge --no-ff` in the order the Orchestrator gives, and pushes main. PR-based development returns when new features start after the epics.
2. Unchanged: agents never merge to main and never push (Workflow 04 hard limit; checkpoints.protected_branch_merge and open_pr stay `block`). The Orchestrator prepares the order and a trial merge with the gate; the human runs the merge and the push. The lean Definition of Done reads "the PR merged by a human" as "the branch merged into main by a human" in this mode.
3. Effect on branch protection advice: "require a pull request" must stay off in this mode; blocking force pushes and deletion of main remains compatible.
4. Merge order for the first batch (trial-merged by the Orchestrator on a throwaway copy of main a23979c: no conflicts; lint, typecheck, build exit 0; vitest 35 files 862/862; skips 0; skip-integrity no findings): grugops/bootstrap-greenfield-capdesk, then CAP-001 8b99e6a, CAP-004 a05db6b, CAP-005 16a2b42, CAP-016 0a36907, CAP-006 970eb0f.
