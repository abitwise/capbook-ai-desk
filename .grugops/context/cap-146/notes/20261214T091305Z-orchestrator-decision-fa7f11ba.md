---
id: 20261214T091305Z-orchestrator-decision-fa7f11ba
kind: decision
by: orchestrator
at: 2026-12-14T09:13:05Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-qe
  - e0bd4cbd
supersedes: 
seal: sha256:ab14bebdbfb86b4a1efd86e17a8ff871a270bba47e357524d5beeac62317a73f
---

CAP-146 code done at e0bd4cbd (fe69fe37, 453df515). Because it is P1 and the suite lock is booked, QE runs now in parallel with the lock wait; the two full runs (gate-cap146) are queued first after CAP-144's runs and must be green before the ticket leaves In Security/NFR. Lock queue reordered: CAP-146, then CAP-091, then CAP-090 (scripts I started; the old CAP-091/CAP-090 follow-ons were stopped and replaced). Routing cap146-qe -> grugops-qe-e2e: verify criteria 1-4 at e0bd4cbd, including the G1b fixtures from the repro, the out-of-scope unborn-HEAD control unchanged, reftable if git supports it locally (else UNKNOWN), and a mutation check on the catch branch; QE tests (if any) on `grugops/qe-CAP-146` from e0bd4cbd in /tmp/capdesk-cap146-qe; single-file vitest under taskset -c 0 only; no lock. Outcome PASS/FAIL; on PASS move to In Security/NFR (the plan requires a short Security pass). Stage only own paths; leave queue files to the Orchestrator.
