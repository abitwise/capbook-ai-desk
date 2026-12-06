---
id: 20261129T111135Z-tech-lead-decision-e5fa33a3
kind: decision
by: tech-lead
at: 2026-11-29T11:11:35.402Z
verified_by: 
confidence: high
refs:
  - CAP-007
supersedes: 
seal: sha256:526f391fbddc5f2953f51909005fafd5a3c29b7178587aa1106d146235ad2b7c
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is absent from .grugops/factory.config.json). Tech Lead, subtask cap-007-tl7, 2026-11-29.

- Move note: 20261129T110935Z-tech-lead-decision-5cc3955f (Move: hand-off, To: software-engineer, Adapter: grugops-software-engineer-senior, Cause-id 20261129T110655Z-orchestrator-failed-attempt-450b6469). It answers failed-attempt 20261129T110655Z-orchestrator-failed-attempt-450b6469 (Cause: gate) and QE delta note 20261129T110604Z-qe-e2e-observation-846b8780 (BLOCKED_NEEDS_FIX: G1 medium, G2 low, G3 low).
- Answer note: 20261129T111016Z-orchestrator-decision-53d0c516. The Orchestrator recorded it and named the owner. It answers the move note above with yes, under the owner's standing delegation.
- Human: Olger Oeselg (owner). He did not answer this move himself. His delegation is in note 20261129T100240Z-orchestrator-decision-ecadf64c, 2026-11-29. His words, verbatim, as that note records them: "1. yes, hand it back to senior engineer, R2 - fix now , accept all risks, K2 accept now with followup ticket ; 2. send it back to architect ; 3. accept CAP-058 and CAP-059 ; 4. pushed ; I allow you to do similar decisions 1, 2 and 3". This confirmation relies only on part "1." and the closing sentence. The owner can revoke the delegation, and the answer note says so.

## Does the delegation cover this move? Yes
I checked this move against decision 1, the one the owner answered himself (move note 20261128T231835Z-tech-lead-decision-4a25662a, confirmed by 20261129T100347Z-tech-lead-decision-e5457cdc):
- Same trigger: a `Cause: gate` failed-attempt on CAP-007, gate-failure stop at `block`.
- Same move: `Move: hand-off` to the Software Engineer.
- Same adapter and level: grugops-software-engineer-senior. The level does not change, and this move is not a re-score.
- Same branch: grugops/ticket-to-pr-CAP-007. It continues from d3a2bba, which is the current head.
- The fix stays inside existing rules. It implements CAP-007 criterion 2 and ADR-0007 gf-arch15 and gf-arch21 as they are written now, in src/cli/commands.ts only. No requirement, ADR, rule or `checkpoints` value changes, and the move note has no `Fundamental:` part.
- No other human stop applies. There has been no disputed round. This is hand-off 1 of 3 for cause 450b6469, and 2 in total on CAP-007, so the stop before a fourth hand-off has not been reached. No raise past the spent escalation is asked for.
- The delegation is addressed to the Orchestrator ("I allow you"). The Orchestrator applied it and recorded the answer in a decision note that names the owner. That is the route the ask-once rule sets. I do not ask the human again.
The delegation would not cover a `Fundamental:` approval, a `Stop: human` level or move, or a fourth hand-off. Each of those is a different kind of decision from decision 1. The answer note also keeps rule changes outside the delegation, and none applies here.

## G3
G3 is not part of this move, as the move note says, so this confirmation does not cover it. The answer note records that CAP-007 does not wait for G3, which is what the move note proposed. Security/NFR rates G3 in cap-007-sec4. If Security rates it high (security.block_on: high), it returns to me at step 15 as a new cause. Otherwise it stays a residual with the deadline from the move note: before the M0 release, or sooner if a kit workflow reads text-mode stderr line by line. Architect subtask gf-arch31 sets out the options. Any change to gf-arch21 or to the criterion 2 format still needs the owner's own approval.
For the Orchestrator: if Security rates G3 below high, record the residual acceptance with Olger Oeselg as risk owner, as decision 1 did for K1 to K8.

How this was recorded: the same as 20261129T100347Z-tech-lead-decision-e5457cdc. This host has no gate stamp, so note.js refuses findings. At `context.human_admission: off` a human stamp is prose-tier only. Here the owner also did not answer in person, so a `human:` stamp would claim more than happened. This is therefore a `decision` note with no stamp. The note ids appear in the body because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the hand-off in the move note is confirmed and now counts. Move count for CAP-007 after this:
- The one other move is spent: re-plan 20261128T222004Z-tech-lead-decision-82060276, confirmed by 20261128T223132Z-tech-lead-decision-aa75e1c6.
- The escalation is used up because the engineer is already senior.
- Hand-offs for cause 450b6469: 1 of 3. Hand-offs on CAP-007 in total: 2 (4a25662a, then 5cc3955f). A hand-off counts toward no move limit.
The plan in the move note stays as written, and this note changes nothing in it. It sets these terms: E1 (G1) and E2 (G2) in src/cli/commands.ts only, no src/core change, no edit to any existing test, criterion 2 bytes unchanged, no new error code, exported signature or dependency, a mutation check, the Workflow 05 gate, and a self-fix budget of 2. Its G/W/T cases are the bar.

After the fix: the engineer answers the hand-off per step 17 with a `Resolved:` decision note naming 20261129T110935Z-tech-lead-decision-5cc3955f. Next come my step 2 check of the diff d3a2bba..head, then a short QE delta check, then the Security/NFR delta check cap-007-sec4 on the fixed head.

Next (Orchestrator): step 16 may now run.
1. The `## Blocked` owner of CAP-007 becomes the Software Engineer. The engineer owns the exit from Blocked per step 17.
2. Queue grugops-software-engineer-senior under subtask cap-007-r5 (the id is unused in the queue; never re-pend a done subtask), with ref .grugops/context/cap-007/, on grugops/ticket-to-pr-CAP-007 from d3a2bba.
I made no edits to the board, tickets, queue or code.
