---
id: 20261214T084010Z-orchestrator-decision-0bdee4f7
kind: decision
by: orchestrator
at: 2026-12-14T08:40:10Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - CAP-143
  - cap144-dev
  - cf5ec7f3
  - 20c40909
  - 14022920
supersedes: 
seal: sha256:4ea88d8573cc9c7cf0c9277fd60e6f15fbc4d49c02b621418862bfc85291987b
---

Fold decision (owner delegated overnight judgment; ticket line 220 names this the Orchestrator's call): CAP-143 folds into CAP-144 as E-6, per the Tech Lead's fold delta in this ticket (sum 5, level mid unchanged; one more file `cap015-qe2.test.ts:233`, a second commit for E-6, 5 more alone runs, one more hang check; full runs stay 2, saving CAP-143's own gate pair). CAP-143's plan 20c40909 and acceptance 14022920 (reuse of b46r1/b46r2 for c2) carry over to E-6. CAP-143 stays on the board with a Board line "folded into CAP-144 as E-6" and closes when CAP-144 merges. Owner still signs "CAP-144 E-1..E-6" by name before merge. Routing cap144-dev -> grugops-software-engineer-mid: implement E-1..E-6 on `grugops/ticket-to-pr-CAP-144` cut from main (local main f77493e4 or later) in /tmp/capdesk-cap144, exactly the Form in the ticket. The suite lock is held until about 11:50Z (overnight chain, batch 47 gate twice, CAP-023 probe): every alone run, hang check, gate-form and npm test run needs it, so do NOT run them. Make and commit the edits, run prettier/eslint/typecheck, and report lock-blocked with the exact run list (c1 alone runs, c5 hang checks, c4 gate form, npm test) for the Orchestrator to chain under the lock. Never `git stash`, push, or touch main. Ready for Dev -> In Development; Board lines on CAP-144 and CAP-143; stage only your own files; leave queue files to the Orchestrator.
