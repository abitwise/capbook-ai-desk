---
id: 20261206T100756Z-orchestrator-decision-2d8e0e50
kind: decision
by: orchestrator
at: 2026-12-06T10:07:56.766Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T081024Z-ba-pm-decision-968f27e4
  - 20261206T081055Z-orchestrator-decision-03744ccf
supersedes: 
seal: sha256:af32f5fbbceb9c72c8c9810b2934e53f9c51df351f9590d5dcab76c573c5117c
---

Owner Olger replied "Accept all four defaults, then run the Tech Lead plans" after the Orchestrator listed the four owner items and their defaults. He accepted the two items marked Needs-human in BA/PM note 968f27e4.

(SA-Q69) A position, for the weights and the cap at market, is one instrument with its valued rows summed across accounts. Cash rows are never tested against the cap. This follows ADR-0027 S9. The scope and criterion 31 stand as written.

(check.test.ts :401) The owner signs by name the declared existing-test edit in test/core/policy/check.test.ts near line 401. The pinned EXCESS_LABELS_UNAVAILABLE message changes to the Architect's text, "cash excess labels arrive in M1; until then any excess cash is reported as a breach", for all three commands. Criterion 26's fallback is not needed. This sign-off covers that edit only. The codes.test.ts lines in criterion 21 and any SA-Q80 timeout edits still need their own sign-offs.

The below-floor cash-bucket rule (ADR-0017, SA-Q70) stands as the Architect's default. The Tech Lead plan of CAP-022 can now go ahead.
