---
id: 20261127T225130Z-orchestrator-observation-7990b4d2
kind: observation
by: orchestrator
at: 2026-11-27T22:51:30.536Z
verified_by: 
confidence: medium
refs:
  - CAP-022
  - ADR-0002
  - CAP-005
supersedes: 
seal: sha256:c1c4a9465a74b00a4bd4e25daeb373699ed421b1874c6cbf7103caa04b8c2452
---

# Owner answer on rounding (3rd set, partial): pending confirmation of reading

Question put to the owner: should a policy breach (CAP-022) be judged on the rounded, displayed figure?

Owner's words, verbatim: "rounding rules? Up to 4 decimal places after comma."

Status: the owner's answer is recorded here, but which of these readings it means is not yet confirmed (UNKNOWN - verify, Orchestrator asked the owner):
- A: breaches are compared on the weight fraction rounded to 4 dp. That is the same figure the display shows (0.1234 = 12.34%). This needs no change to ADR-0002 rule 5 or to CAP-005.
- B: weights are shown and compared in percent with up to 4 dp (12.3456%). This changes formatWeight, the ADR-0002 table and CAP-005.
- C: every displayed number is capped at 4 dp with trailing zeros removed. This changes the precision of amounts (now 2 dp) and quantities (now 6 dp).

No ADR or ticket edits until the owner confirms. Data files and JSON keep "." as the decimal separator (ADR-0002 rule 5); "after comma" is read as "after the decimal separator".
