---
id: 20261206T080256Z-architect-design-observation-9fdb117a
kind: observation
by: architect-design
at: 2026-12-06T08:02:56.246Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - ADR-0017
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - NFR-01
  - NFR-10
  - NFR-15
  - 20261206T080253Z-architect-design-decision-fb7e9d14
  - 20261206T080253Z-architect-design-decision-e7b1991a
  - 20261206T075354Z-orchestrator-decision-4cec216f
supersedes: 
seal: sha256:2ae02c31a25ace1da0671e42263fcf58b34b7081973f4e531524a47e4d13e2c0
---

Architect/Design, subtask cap-022-arch, 2026-12-06. Hand-off for CAP-022 (note 3 of 3).

ADRS CHANGED (all edits marked "(cap-022-arch)"; no other role's text was edited):
- ADR-0017: a Status entry, a pointer under d7, new decisions 11 to 14, 11 Alternatives, 4 Consequences and 1 Rollback paragraph.
- ADR-0002: a Status entry and one sub-bullet under rule 5 "Amounts and costs".
- ADR-0006, ADR-0007, ADR-0011: one pointer paragraph each, at the end of Status. The cap-017-arch edits in ADR-0007 are untouched.

DESIGN STATE: the Architect items of CAP-022 (SA-Q70 to SA-Q73) are ruled. No item is BLOCKED. No new NFR. NFR-01, NFR-10 and NFR-15 stay with the Tech Lead as owner of record. The criteria still wait for BA/PM. Recommend: BA/PM next, then Ready for Dev. Board moves are the Orchestrator's.

FOR BA/PM (one pass, with SA-Q69, SA-Q74, SA-Q78, SA-Q79):
- Fold ADR-0017 d11 to d14 into the scope. The line "permanent = floor x V; the rest is excess" now reads as d11.
- Add the cases listed in ADR-0017 Consequences (cap-022-arch): the buckets below the floor and with negative cash; the excess breach at "0.00" and at "0.01"; the warning file, field and message; the warning order under WEIGHTS_UNAVAILABLE; one key set in both outcomes; cash_no_sleeve beside a sleeve with that name; drift_rel_pct null; limits null; the selection id against a hand-written canonical JSON; an unneeded rate; the damaged superseded file (exit 2); a damaged later file (exit 0); stray names in prices/; no prices/; an unlistable prices/.
- SA-Q69 picks between the two weights.positions forms in d12. Its breach entries follow.
- SA-Q79: the JSON field cash_no_sleeve is present whenever the policy has no cash sleeve. Only the text line is BA/PM's call.
- Reword the EXCESS_LABELS_UNAVAILABLE message if wanted: one fixed ASCII text for all three commands.

FOR THE TECH LEAD PLAN: SA-Q75, SA-Q76, SA-Q77 and SA-Q80 as the System Analyst read them. The Architect does not disagree. d12 already gives SA-Q76 as drift_rel_pct null and SA-Q77 as no_sleeve. The plan also names:
- the text-mode lines and the fixed texts for a null limit and a null relative drift;
- the product order;
- the conversion function;
- the one selection builder's module;
- a wall-time measurement for d14.

NEEDS THE OWNER:
- Needs-human: owner sign-off by name, before merge, on the declared existing-test edit of test/core/policy/check.test.ts. The EXCESS_LABELS_UNAVAILABLE message changes there (ADR-0017 d11). This does not block design or the build start. If the owner declines, the d11 fallback applies.
- Not needed, FYI only: the owner's preference on the bucket rule below the floor (d11) is UNKNOWN - verify. It is an Architect default, like d8, and BA/PM may change it.
- Unchanged and already routed: SA-Q80's possible timeout edits (Tech Lead to measure; owner sign-off only if a line changes). Criteria 13 and 21 sign-offs as written.

COSTLY-TO-UNDO NOTE: d13 (the selection form) moves every prices= id if changed later. Stored artifacts would then give BLOCK_STALE warnings on verify. Today no owner status pack is stored, so the cost is low. Do not change d13 after the first stored status pack without accepting those warnings.
