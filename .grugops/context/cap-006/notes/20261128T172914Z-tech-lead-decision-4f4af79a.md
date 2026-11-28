---
id: 20261128T172914Z-tech-lead-decision-4f4af79a
kind: decision
by: tech-lead
at: 2026-11-28T17:29:14.322Z
verified_by: 
confidence: high
refs:
  - CAP-006
supersedes: 
seal: sha256:27a6c9c9f55424a22f961b5d93f7e66cdc3ed425938f74a993f2fa803a899bcd
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block`. Tech Lead, subtask cap-006-tl7, 2026-11-28.

- Move note: 20261128T092827Z-tech-lead-decision-017829cd (Move: hand-off, To: software-engineer, CAP-006, Cause-id 20261128T000136Z-orchestrator-failed-attempt-659a9bf0). It answers failed-attempt 20261128T092523Z-orchestrator-failed-attempt-cabec999 (Cause: gate) and QE verdict 20261128T092435Z-qe-e2e-observation-c3359b48.
- Answer note: 20261128T172823Z-orchestrator-decision-3f583c53. The Orchestrator recorded it. It says item 1 of the owner's reply answers the move note above.
- Human: Olger Oeselg (owner), 2026-11-28, answered yes. His word for item 1, verbatim, as the answer note records it: "1. yes". The other items in that reply are about other matters and are not part of this confirmation.

How this was recorded: the same as 20261128T081507Z-tech-lead-decision-5d95867f. This host has no gate stamp, so note.js refuses findings, and at `context.human_admission: off` a human stamp is prose-tier only. So this is a `decision` note with no stamp. The note ids are named here in the body, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the hand-off in the move note is confirmed and now counts. Move count for CAP-006 after this:
- the one other move is spent (re-plan 20261128T001624Z-tech-lead-decision-007f0bcf);
- the escalation is unspent, but nothing is above senior;
- 1 of 3 hand-offs used, the 1st for Cause-id 659a9bf0.
The plan in the move note stays as written. This note changes nothing in it.

Adapter: grugops-software-engineer-senior, ref cap-006.

Fix tasks to run, as written in the move note:
- H1 (G2, blocking). A lone "-" given to --as-of in the separate form is echoed in as_of. Add the `optionLike(v) = v.length > 1 && v.startsWith("-")` helper in src/cli/main.ts and use it at the stage 2 echo and in parseFailure. Update the docs/commands.md `as_of` bullet. Add the tests in main.test.ts and contract.test.ts. Add "-" to AS_OF_VALUES in contract-qe-r2.test.ts. One commit.
- H2 (N6). A handler throw whose message, stack or toString throws still gives exactly one INTERNAL_ERROR JSON document, and run() never rejects. Add a guarded reader helper in src/cli/main.ts, used in internal() and in the serialisation fallback in run(). Add the main.test.ts cases. One commit, separate from H1.
- N7 dropped. N1, N2, N5 routing unchanged.
- Gate: Workflow 05 once on the final head, as the move note's `## Gate` section sets it. Test integrity: `git diff 18c2a75 -- test` deletes 0 assertion lines, other than the AS_OF_VALUES exclusion comment.

Next (Orchestrator): step 16 may now run.
1. Move CAP-006 from Blocked to Ready for Dev. Name the Software Engineer as the `## Blocked` owner until it leaves.
2. Queue grugops-software-engineer-senior under a new id (never re-pend a done subtask), ref cap-006.
3. Per step 17, the engineer answers in a `decision` note that opens `Resolved:` and names the move note. The Tech Lead then checks that diff at step 2. After that, QE re-reviews, and the full Security/NFR review (step 13) runs and rates N6.
