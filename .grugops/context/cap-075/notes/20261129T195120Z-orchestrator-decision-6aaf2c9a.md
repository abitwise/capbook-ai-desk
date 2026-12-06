---
id: 20261129T195120Z-orchestrator-decision-6aaf2c9a
kind: decision
by: orchestrator
at: 2026-11-29T19:51:20.011Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:036ca96389e09236b7e2d2c5e83fa9f0bae3cb803ec1bfc2b3097fcc6c33e0a1
---

CAP-075 fix round routed, 2026-11-29. Tech Lead amendment 8fa18a1b accepted. It is within the rules: the ADR-0001 aliases row leaves the value-building guard to the Tech Lead, and the reason is existing text.
- T6: a try/catch around doc.toJS() that catches RangeError only and returns `the file is not valid YAML`, with no line. Anything else is re-thrown.
- T7: a new test file, yaml-tojs-overflow.test.ts, cases A-D. Commit it failing first.
Re-scored at sum 7, still mid; same branch, on top of 0da8e12. Engineer subtask cap-075-dev2.
Ticket text: BA/PM adds criterion 7 (a too-deeply-nested file is refused, never thrown, in either stage; codes per caller; nothing else caught), replaces the "Dead code" bullet and adds the NFR-10 line (subtask gf-plan49, run in parallel; the engineer follows the plan note).
Proposal K1/K2/K3 (map or list keys and keys that collide once converted; QE gaps 1-3, gaps 2 and 3 LOW and already present) is an owner rule change. It is queued for the owner with the Tech Lead's recommendation K2. If the owner approves, the Architect writes the ADR-0001 line and BA/PM cuts a ticket. It does not block CAP-075. QE gap 2 (the stderr warning) and gap 3 (silent key collisions) stay carried as LOW under the delegation until the owner rules.
