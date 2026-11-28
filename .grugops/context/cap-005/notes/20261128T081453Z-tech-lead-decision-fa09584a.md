---
id: 20261128T081453Z-tech-lead-decision-fa09584a
kind: decision
by: tech-lead
at: 2026-11-28T08:14:53.671Z
verified_by: 
confidence: high
refs:
  - CAP-005
supersedes: 
seal: sha256:fc29332a892f381d2851b676c1aa7f3332e99c6d09fac6d7d297cb49139118eb
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is not set in .grugops/factory.config.json). Tech Lead, subtask cap-005-tl4, 2026-11-28.

- Move note: 20261127T233540Z-tech-lead-decision-44d484e2 (Move: escalate for CAP-005, mid -> senior, adapter grugops-software-engineer-senior; cause failed-attempt 20261127T233205Z-orchestrator-failed-attempt-9f329f3c, Cause: gate).
- Answer note: 20261128T081349Z-orchestrator-decision-ff3935d8. The Orchestrator recorded it, and it names the move note above.
- Human: Olger Oeselg (owner), 2026-11-28, answered yes. His words, verbatim, as the answer note records them: "confirm all four plans; private yes; cash A".
- Level: senior, as the move note names it. The human named no other level.

How this was recorded: Workflow 04 step 15 asks for a `finding` stamped `human:Olger Oeselg`, with both note ids among its refs. This host gives that form no effect:
- note.js refuses findings here because there is no gate stamp.
- At `context.human_admission: off`, the human stamp is prose-tier only.
So this is recorded as a `decision` note with no stamp. The two note ids are named in this body, not in refs, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the escalation in the move note is confirmed, and the move now counts. The escalation and the other move (re-plan 20261127T230047Z-tech-lead-decision-73d5457d) are both spent; senior is the top level. Another block on CAP-005 goes to a hand-off (step 15), with the human stop before a fourth hand-off.

Next, in the order the move note sets ("Order with CAP-001 (rebase once)"):
1. Orchestrator: move CAP-005 from Blocked to Ready for Dev (step 15). This human yes is order condition 2, now met.
2. Wait for order condition 1: CAP-001's Security/NFR R1 fix lands. Both must exist: its commit on `grugops/ticket-to-pr-CAP-001`, and a published CAP-001 re-review of that commit with no new block (Security/NFR, plus QE if CAP-001's plan routes it there). The commit alone is not enough; waiting for the re-review keeps this to one rebase.
3. Only then, Orchestrator (step 16): queue the engineer subtask under a new id for grugops-software-engineer-senior, `ref:` .grugops/context/cap-005/.
4. Senior engineer: R0' (rebase onto the landed CAP-001 head) first, then R5 and R6 on the rebased branch, then the full Workflow 05 gate once on the final head. R5/R6 are not applied before the rebase.
5. QE re-reviews CAP-005 at that head.
If CAP-001 gets another commit after condition 1, rebase again the same way and re-run the full gate.
