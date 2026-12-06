---
id: 20261129T100347Z-tech-lead-decision-5fee972b
kind: decision
by: tech-lead
at: 2026-11-29T10:03:47.070Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - ADR-0002
  - 20261128T234840Z-tech-lead-decision-7a9a0879
  - 20261129T100240Z-orchestrator-decision-79f7afc1
supersedes: 
seal: sha256:4653bc4608d9772b50c7139ee755a79ff37dd539bae5831884ec075c9300a112
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is absent from .grugops/factory.config.json). Tech Lead, subtask cap-052-tl3, 2026-11-29.

- Move note: 20261128T234840Z-tech-lead-decision-7a9a0879 (Move: architect, CAP-052). It answers failed-attempt 20261128T234556Z-orchestrator-failed-attempt-b9ae810c (Cause: gate) and QE note 20261128T234455Z-qe-e2e-observation-5b7d6970 (gaps 1-9).
- Answer note: 20261129T100240Z-orchestrator-decision-79f7afc1. The Orchestrator recorded it. It says part "2. send it back to architect" of the owner's answer answers the move note above, and that the owner was asked whether CAP-052 goes back to the Architect for an ADR-0002 rule 2 line on the node:process, node:crypto and node:perf_hooks import routes and on percent-encoded specifiers, before the engineer fixes them. The owner said yes.
- Human: Olger Oeselg (owner), 2026-11-29, answered yes. His words, verbatim, as the answer note records them: "1. yes, hand it back to senior engineer, R2 - fix now , accept all risks, K2 accept now with followup ticket ; 2. send it back to architect ; 3. accept CAP-058 and CAP-059 ; 4. pushed ; I allow you to do similar decisions 1, 2 and 3". Only part "2. send it back to architect" belongs to this confirmation. Parts 1, 3 and 4 and the closing sentence are about other matters and are not part of it.

How this was recorded: the same as 20261128T223132Z-tech-lead-decision-aa75e1c6 (cap-007). This host has no gate stamp, so note.js refuses findings, and at `context.human_admission: off` a human stamp is prose-tier only. So this is a `decision` note with no stamp. The note ids are named here in the body, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the Architect move in the move note is confirmed and now counts. Move count for CAP-052 after this:
- the one other move is spent (architect 20261128T234840Z-tech-lead-decision-7a9a0879);
- the escalation is unspent (mid to senior is still possible);
- 0 of 3 hand-offs used.
If CAP-052 blocks again, only `Move: escalate` remains; after that, the hand-off.
The path and gap routing in the move note stay as written. This note changes nothing in them.

Dispatch: an Architect pass dispatches no engineer (step 16). No engineer subtask is queued from this confirmation.

Path, as written in the move note:
1. CAP-052 now moves Blocked -> In Design (the Tech Lead's exit from Blocked; the board edit is the Orchestrator's).
2. Architect pass, subtask gf-arch26, ref .grugops/context/cap-052/: ADR-0002 rule 2 amendment for gaps 1, 2, 3 and 6 (node:process named-import twins in tier (a); node:perf_hooks `performance`, module or export as ruled, every tier; node:crypto `getRandomValues` and `webcrypto`, and whether `crypto.webcrypto` is a property ban; the percent-encoded specifier shape, refuse `%` or decode-then-resolve), answering the gf-arch23 UNKNOWN with QE's measurement. Rulings on gaps 4 and 5 are optional and land in a follow-up ticket. Per the answer note, that pass also takes the pending CAP-008 readings R1 and R2.
3. BA/PM re-aligns CAP-052 scope and criteria on the amendment (gaps 7 and 8 to Out of scope under A1; follow-up for gaps 4 and 5), then Ready for Dev.
4. Tech Lead step 2 re-plan on the same branch grugops/ticket-to-pr-CAP-052 at 0baa688, keeping the engineer's and QE's commits.

Next (Orchestrator): move CAP-052 Blocked -> In Design and queue the Architect under subtask gf-arch26.
