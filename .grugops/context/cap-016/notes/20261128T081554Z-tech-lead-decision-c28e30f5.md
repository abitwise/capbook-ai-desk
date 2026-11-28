---
id: 20261128T081554Z-tech-lead-decision-c28e30f5
kind: decision
by: tech-lead
at: 2026-11-28T08:15:54.296Z
verified_by: 
confidence: high
refs:
  - CAP-016
supersedes: 
seal: sha256:d2484f741abba7146444d413c2d5460db0efbc9c59c850d914f0b21e7b48b71d
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is not set in .grugops/factory.config.json). Tech Lead, subtask cap-016-tl4, 2026-11-28.

- Move note: 20261128T003139Z-tech-lead-decision-88e76ec6 (Move: re-plan for CAP-016, level mid held, adapter grugops-software-engineer-mid, re-score sum 6; dev tasks R1-R4; cause failed-attempt 20261128T002755Z-orchestrator-failed-attempt-e380a8f5, Cause: gate).
- Answer note: 20261128T081349Z-orchestrator-decision-38c16d05. The Orchestrator recorded it, and it names the move note above.
- Human: Olger Oeselg (owner), 2026-11-28, answered yes. His words, verbatim, as the answer note records them: "confirm all four plans; private yes; cash A".
- Level: mid, as the move note names it. The human named no other level.

How this was recorded: Workflow 04 step 15 asks for a `finding` stamped `human:Olger Oeselg`, with both note ids among its refs. This host gives that form no effect:
- note.js refuses findings here because there is no gate stamp.
- At `context.human_admission: off`, the human stamp is prose-tier only.
So this is recorded as a `decision` note with no stamp. The two note ids are named in this body, not in refs, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the re-plan in the move note is confirmed, and the move now counts. The one other move for CAP-016 is spent. The one escalation is still unspent. Plan 20261128T000708Z-tech-lead-decision-bf4a435c still holds except where the move note changes it.

Next, in the order the move note sets ("Board (after confirmation only)" and "Branch"):
1. Orchestrator: move CAP-016 from Blocked to Ready for Dev (step 15).
2. Orchestrator (step 16): queue the engineer subtask under a new id for grugops-software-engineer-mid, `ref:` .grugops/context/cap-016/. No other condition gates this dispatch. The engineer does not wait for any other branch: not for CAP-005, not for CAP-001, not for CAP-006.
3. Mid engineer: add commits on grugops/ticket-to-pr-CAP-016 on top of head 2fbba88 (checked 2026-11-28: the branch head is 2fbba88, and it is stacked on CAP-005 0224a22, which is still the CAP-005 branch head). Do not rewrite or drop QE's commits 4a2a4c5, 53ec025 and 2fbba88. Do R1-R4 as the move note writes them, then the full Workflow 05 gate once on the new head, with a fresh self-fix budget (2 attempts). Record the gate results as observation notes.
4. QE re-reviews CAP-016 at that head (In Review), then Security/NFR runs the triggered review (In Security/NFR).

Rebase: deferred, as the move note sets it. Rebasing onto the final CAP-005 head (`git rebase --onto <new CAP-005 head> 0224a22`, then the full gate again) happens later, after CAP-005's senior fix lands. CAP-005's own confirmed escalation (20261128T081453Z-tech-lead-decision-fa09584a) will rebase CAP-005 onto CAP-001 and so give it a new head, but that does not hold up this dispatch. The rebase stays mechanical only while CAP-016 edits none of eslint.config.js, src/core/model/*, test/lint/*, package.json, package-lock.json, tsconfig*.json or vitest.config.ts. If one of them must change, the engineer stops and records a failed-attempt. A human decides the PR base. The recommendation from plan bf4a435c stands: open the PR after CAP-005 lands, rebased on its final head.
