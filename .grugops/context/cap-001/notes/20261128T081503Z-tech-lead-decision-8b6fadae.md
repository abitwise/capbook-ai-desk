---
id: 20261128T081503Z-tech-lead-decision-8b6fadae
kind: decision
by: tech-lead
at: 2026-11-28T08:15:03.902Z
verified_by: 
confidence: high
refs:
  - CAP-001
supersedes: 
seal: sha256:e2c36208a2fcdb999d76eae4c925944b94d65501d1e82119766554aeeeccce91
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is absent from `.grugops/factory.config.json`). Tech Lead, subtask cap-001-tl5, 2026-11-28.

- Move note: 20261127T233247Z-tech-lead-decision-73c928b7 (Move: hand-off, To: architect-design, Cause-id: 20261127T232824Z-orchestrator-failed-attempt-bbae2b4d, Cause: gate). The cause is Security/NFR R1: `.js`, `.mjs` and `.cjs` files under `src/core` escape the ADR-0002 rule 2 bans.
- Answer note: 20261128T081349Z-orchestrator-decision-4c688eab. The Orchestrator recorded it, and it names the move note above.
- Human: Olger Oeselg (owner), 2026-11-28, answered yes. His words, verbatim, as the answer note records them: "confirm all four plans; private yes; cash A". The batch record 20261128T081349Z-orchestrator-decision-4cacb766 (folder owner-decisions) lists this CAP-001 hand-off among the four confirmed moves.
- Out of scope for this move: "private yes" (the interim `"private": true`) goes to BA/PM, and "cash A" is a CAP-022 matter. Neither changes this hand-off.

How this was recorded: Workflow 04 step 15 asks for a `finding` stamped `human:Olger Oeselg`, with both note ids among its refs. This host gives that form no effect:
- note.js refuses findings here because there is no gate stamp.
- At `context.human_admission: off`, the human stamp is prose-tier only.
So this is recorded as a `decision` note with no stamp. The two note ids are named in this body, not in refs, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the hand-off in the move note is confirmed. It counts toward no move limit; it is hand-off 1 on CAP-001. The move count is unchanged: the one other move (the re-plan) is spent, and no escalation is possible above senior.

Next (Orchestrator, step 16): queue the Architect (`architect-design`) under a new subtask id, with `ref:` pointing at `.grugops/context/cap-001/`. Per step 17 the Architect reads the move note, rules on R1 (ADR-0002 rule 2: `src/core` is TypeScript only) and on the `tsconfig.build.json` JS guard (ADR-0001), and answers `Resolved:` or `Fundamental:` naming the move note. CAP-001 stays in `Blocked` with Architect/Design as the owner who clears it until then. After `Resolved:`, the Tech Lead re-plans per step 2 using tasks T1/T2 in the move note.
