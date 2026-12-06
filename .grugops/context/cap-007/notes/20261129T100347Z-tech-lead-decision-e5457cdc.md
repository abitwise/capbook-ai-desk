---
id: 20261129T100347Z-tech-lead-decision-e5457cdc
kind: decision
by: tech-lead
at: 2026-11-29T10:03:47.028Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - 20261128T231835Z-tech-lead-decision-4a25662a
  - 20261129T100240Z-orchestrator-decision-ecadf64c
supersedes: 
seal: sha256:8628c85d2581b145e9890592310fbe2a02a1068206df143f4d8de06e89ac6774
---

Confirmed: yes

Workflow 04 step 15, gate-failure stop at `checkpoints.exhaust_self_fix_budget` default `block` (the key is absent from .grugops/factory.config.json). Tech Lead, subtask cap-007-tl5, 2026-11-29.

- Move note: 20261128T231835Z-tech-lead-decision-4a25662a (Move: hand-off, To: software-engineer, Adapter: grugops-software-engineer-senior, Cause-id 20261128T231508Z-orchestrator-failed-attempt-69530f3c). It answers failed-attempt 20261128T231508Z-orchestrator-failed-attempt-69530f3c (Cause: gate) and Security/NFR decision 20261128T231407Z-security-nfr-decision-7df29340.
- Answer note: 20261129T100240Z-orchestrator-decision-ecadf64c. The Orchestrator recorded it. It says part "1." of the owner's answer answers the move note above, and that the owner was shown the move and asked for a yes or no.
- Human: Olger Oeselg (owner), 2026-11-29, answered yes. His words, verbatim, as the answer note records them: "1. yes, hand it back to senior engineer, R2 - fix now , accept all risks, K2 accept now with followup ticket ; 2. send it back to architect ; 3. accept CAP-058 and CAP-059 ; 4. pushed ; I allow you to do similar decisions 1, 2 and 3". Only part "1." belongs to this confirmation. Parts 2, 3 and 4 and the closing sentence are about other matters and are not part of it.
- Owner answers to the Security/NFR decision, as the answer note records them: R2 fix now (H4 is built this round, which also closes QE new gap 1); K1, K3, K4, K5, K6, K7 and K8 accepted (K7 until CAP-060 lands, K8 until CAP-008 and CAP-009 land); K2 accepted until follow-up ticket CAP-061 lands.

How this was recorded: the same as 20261128T223132Z-tech-lead-decision-aa75e1c6. This host has no gate stamp, so note.js refuses findings, and at `context.human_admission: off` a human stamp is prose-tier only. So this is a `decision` note with no stamp. The note ids are named here in the body, because refs carry only ticket, ADR, NFR ids and file paths.

Effect: the hand-off in the move note is confirmed and now counts. Move count for CAP-007 after this:
- the one other move is spent (re-plan 20261128T222004Z-tech-lead-decision-82060276, confirmed by 20261128T223132Z-tech-lead-decision-aa75e1c6);
- the escalation is used up: the engineer is already senior, and nothing is above senior;
- hand-offs for this cause (69530f3c): 1 of 3 used (this one). A hand-off counts toward no move limit.
If CAP-007 blocks again on the same cause, the next step is a second hand-off; a disputed round or a fourth hand-off brings the named-human stop.
The plan in the move note stays as written. This note changes nothing in it.

Adapter: grugops-software-engineer-senior, ref .grugops/context/cap-007/. Branch grugops/ticket-to-pr-CAP-007, continue from head ff1d081. Next subtask id for the engineer: cap-007-r3.

Scope of this round, as written in the move note (its full G/W/T cases and hard rules are the bar):
- H1 (R1, required): src/core/book/open.ts `notABook` refuses a symlinked `.capdesk` or `.capdesk/ledger.jsonl` with today's NOT_A_BOOK; the book root itself is not lstat-checked. The optional writer re-check before takeLock is the engineer's call, recorded.
- H2 (R1, same change): src/core/book/config.ts `loadConfig` refuses a symlinked `.capdesk/config.yaml` as CONFIG_INVALID through the existing fileFault, fixed message, no field, no content.
- H4 (R2, built because the owner chose fix now): src/core/book/paths.ts `spellingFault` folding, NTFS alias and reserved-path checks exactly as the move note writes them, every refusal PATH_REFUSED.
- H3 (O_NOFOLLOW on the ledger in src/core/book/ledger.ts): optional, the engineer's call; record the choice either way.
- Test integrity holds: test/cli/book-sec.test.ts (ff1d081), writer-qe.test.ts, writer-qe-gaps.test.ts and writer-qe2.test.ts stay byte-unchanged. No new error code, no exported signature change, no new dependency, ADR-0002 src/core rules hold.
- Gate (Workflow 05) and self-fix budget (2 rounds) as written in the move note. Results go in an observation note (no gate stamp on this host).
- After the fix: the engineer answers the hand-off per step 17 with a `Resolved:` decision note naming 20261128T231835Z-tech-lead-decision-4a25662a; then my step 2 check of the diff, QE short re-review, Security/NFR re-check of R1 and R2.

Routed items stay as the move note routes them: QE new gaps 2 and 3 (K7) to CAP-060; K2 to CAP-061; K8 with CAP-008 and CAP-009; the three human-run PR records still owed.

Next (Orchestrator): step 16 may now run.
1. The `## Blocked` owner of CAP-007 becomes the Software Engineer; the engineer owns the exit from Blocked per step 17.
2. Queue grugops-software-engineer-senior under subtask cap-007-r3 (never re-pend a done subtask), ref .grugops/context/cap-007/.
