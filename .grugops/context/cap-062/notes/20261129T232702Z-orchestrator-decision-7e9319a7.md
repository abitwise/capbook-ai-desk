---
id: 20261129T232702Z-orchestrator-decision-7e9319a7
kind: decision
by: orchestrator
at: 2026-11-29T23:27:02.788Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - CAP-081
  - CAP-076
supersedes: 
seal: sha256:2f773764bf6baa7e8ab38cf536e748edae3b416bccfcef59af246dbb9cabfb70
---

Correction and routing after gf-plan55 (BA/PM note 42957c25), 2026-11-29.
- Correction to orchestrator-observation 8e7c7dff: the cap076-qe fd count does not run in the shared vitest worker. It runs in the ACT child Node process, which reads /dev/fd before and after its loop. So the extra fd under load is in that child, from the Node runtime or the code under test, and the cause is UNKNOWN - verify. CAP-081 criterion 3 makes the engineer record the extra fd's target under load before choosing a fix. A real leak in ledger.ts under load is not ruled out until then; CAP-076 is merged on local main 876970c.
- The retry option in 8e7c7dff is withdrawn (retry-until-green is forbidden).
- CAP-081 (XS, P2, test hardening, DoR PASS) is placed in Ready.
