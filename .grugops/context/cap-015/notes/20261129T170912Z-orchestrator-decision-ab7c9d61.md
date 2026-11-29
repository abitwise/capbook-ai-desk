---
id: 20261129T170912Z-orchestrator-decision-ab7c9d61
kind: decision
by: orchestrator
at: 2026-11-29T17:09:12.224Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - CAP-071
  - board
supersedes: 
seal: sha256:c5b9e4ee9c60b3a866885f8db4d12534913fadd26cabbb89b10d6cb173bf050c
---

In UAT WIP override, 2026-11-29. Written reason, per the board rule that a pull past a limit needs one.
In UAT now holds 6 against a limit of 4. Two of those six, CAP-007 and CAP-052, carry no UAT work. Both were accepted and merged into local main (batch 5, 63dfea3), and each closes to Done only on the owner's push: origin/main is still afbe11c. The owner said: "decide best recommendations, i can push main, but don't stop please" (note 5f3bcc59).
CAP-071 and CAP-015 were accepted under UAT option A in that same decision. CAP-015 on main is now the critical path for CAP-072 (its start rule), the CAP-012 rebase round (M1), CAP-067, and so CAP-010 and CAP-008. Holding them back until the push would stall every one of those for nothing.
So CAP-071 and CAP-015 move to In UAT and merge into local main as integration batch 6 part 2, the full gate first. The override ends when the owner pushes: CAP-007, CAP-052, CAP-066 and CAP-065 then close to Done, leaving In UAT at 2/4. No other ticket enters In UAT until it is back under 4.
