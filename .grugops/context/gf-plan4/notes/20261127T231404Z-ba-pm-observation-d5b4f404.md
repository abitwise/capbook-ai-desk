---
id: 20261127T231404Z-ba-pm-observation-d5b4f404
kind: observation
by: ba-pm
at: 2026-11-27T23:14:04.000Z
verified_by: 
confidence: high
refs:
  - CAP-002
  - CAP-003
  - CAP-013
  - CAP-014
  - CAP-037
  - CAP-043
  - CAP-049
  - CAP-018
  - CAP-020
  - CAP-022
  - CAP-026
  - CAP-048
  - CAP-039
  - CAP-030
  - CAP-031
  - CAP-006
  - ADR-0021
  - ADR-0026
  - ADR-0027
  - ADR-0002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - EPIC-001
  - memory-bank/plans/board.md
supersedes: 
seal: sha256:a92c91eec778afd8fd05bd7a695e02c6908b18f0e261729237acaf9227a8df73
---

gf-plan4 recommendations for the Orchestrator, plus follow-ups for other roles (BA/PM). These are recommendations only: no board move was made and no ADR, FEAT or front matter was edited.

1. HELD SPIKES CAP-002 AND CAP-003 (owner decision 6C holds them).
- Recommend moving both from Ready for Dev back to Backlog. Record the hold in each ticket's `## Board notes`: "held by owner decision 6C (second set); return when the owner releases it".
- Why Backlog and not Blocked:
  - The hold is a decision already made, not a pending dependency.
  - Blocked is time-tracked and escalates after blocked_escalation_days (2), so it would raise a deliberate hold to the owner every two days.
  - Both still meet the Definition of Ready, and their analysis and design notes stay valid. On release the Orchestrator can return them straight to Ready for Dev.
- Effect: Ready for Dev goes from 5/6 to 3/6 (CAP-006, CAP-007, CAP-012), which frees slots for the Ready tickets that are already ready (CAP-009, CAP-010, CAP-015, CAP-016, CAP-021, CAP-011, CAP-008, CAP-004).
- Risk to name to the owner: CAP-039 to CAP-043 (adapters, dispatch, the M0 acceptance run) need what CAP-002 learns about the two harnesses. CAP-030 and CAP-031 fix the block marker format that CAP-003 tests. Before M7 the cost of building first is a format change plus regenerated golden files. The hold must lift before harness work starts, and so before the M0 exit can pass.

2. NEXT READY CANDIDATES once Ready slots free, all meeting the Definition of Ready:
- the run and verify spine: CAP-024, CAP-026, CAP-033, CAP-031, CAP-050, CAP-051, CAP-025;
- then CAP-017, CAP-022 (now ready; pull after CAP-014), CAP-046, CAP-048, CAP-042, CAP-038.
- CAP-020 is ready but off the M0 exit path.
- CAP-018 is P2. Re-check its priority when CAP-014 is written: if the example rows resolve by ISIN or symbol, the `mapping` item joins setup gate 2.

3. POST-APPROVAL RE-CHECK (next BA/PM pass): the owner approved ADR-0027 during this pass.
- CAP-013, CAP-014, CAP-037, CAP-043 and CAP-049 need their Definition of Ready re-checked. CAP-013 and CAP-049 still say they wait on the preset.
- CAP-014 also needs the BA/PM call the Architect left open: whether the example book carries a deliberate drift breach.
- Not done here, per the brief.

4. FOR THE ARCHITECT
- Amend ADR-0021 rule 7 to the per-scope REVISION_LIMIT decided in this folder (note 20261127T231311Z-ba-pm-decision-b679caac). CAP-048 carries the rule and lists the amendment as a dependency.
- Confirm the fixed-line rendering when a non-required pack section needs both missing heads. BA/PM wrote both lines, position line first (CAP-026 test notes, UNKNOWN - verify).
- Small inconsistency: the gf-arch6 note on ADR-0002 says the `**` exception for src/core/model/decimal.ts "lands with CAP-005 (it creates decimal.ts)". CAP-005 names decimal.ts out of scope, and CAP-020 creates it. The lint exception belongs with CAP-020.
- gf-arch10 (running) adds FLAG_MISSING to the usage codes and places the config check in the refusal order. CAP-006's seed list and CAP-007, CAP-009 and CAP-024 will need its codes and cases once it lands. That is not folded here.

5. FOR THE SYSTEM ANALYST / FEAT OWNER
- FEAT-003 scope still lists `positions close`. BA/PM decided it is not in M0 (note 20261127T231311Z-ba-pm-decision-68e443b0); the line needs removing or deferring.
- FEAT-004 and FEAT-005 behaviour rows can now cite:
  - the kept defaults (POLICY_HEAD_NONE refuses compute; same-day trade batches allowed);
  - the kept cash-sleeve rule;
  - the per-scope REVISION_LIMIT.

6. NOTHING NEEDS THE OWNER from this pass, beyond the risk in item 1. The owner should know the spike hold must lift before harness work.
