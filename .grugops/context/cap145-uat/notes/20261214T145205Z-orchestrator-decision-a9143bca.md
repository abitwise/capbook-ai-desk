---
id: 20261214T145205Z-orchestrator-decision-a9143bca
kind: decision
by: orchestrator
at: 2026-12-14T14:52:05Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - S24-1
  - R-024-1
  - R-024-3
  - SN145-1
  - SN145-2
  - SN145-3
  - ecadf64c
supersedes: 
seal: sha256:e61bba0487f8cbd314bc142f73be693fdec9452bbca227a52aa3a5cb24e6027a
---

CAP-145 Security/NFR returned PASS_WITH_RISKS (cap145-sec, note df462ad2) with no required fixes.

Dispositions:
- **SN145-1 (LOW):** accepted by the Orchestrator under the low-item delegation ecadf64c. Risk owner: Olger Oeselg. Condition: re-run the yaml round-trip probe on any change to the yaml version.
- **SN145-2 (LOW):** carries R-024-3 unchanged (Tech Lead, NFR-15). No action on CAP-145.
- **SN145-3 (LOW, advisory):** readOpenRun must be called inside the locked applyChanges builder of each writing caller. The plans for CAP-025, CAP-033 and CAP-050 must name this.

S24-1 is met and R-024-1 retires on merge.

Board: CAP-145 moves In Security/NFR → Ready for UAT. Routed cap145-uat (UAT Planner) for an acceptance pack at candidate b32e5a69 (QE branch grugops/qe-CAP-145, product head 3edf5351).

Before merge:
- the owner signs "CAP-145 E-1" (codes.test.ts);
- a batch gate run at the QE head (+2 files, +44 tests);
- CAP-145 merges before CAP-025 and CAP-026;
- hosted CI.
