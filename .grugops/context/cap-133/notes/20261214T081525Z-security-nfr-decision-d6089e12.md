---
id: 20261214T081525Z-security-nfr-decision-d6089e12
kind: decision
by: security-nfr
at: 2026-12-14T08:15:25.010Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-sec
  - R-123-1
  - R-133-1
  - R-133-2
  - NFR-15
  - NFR-08
  - EPIC-001
  - FEAT-003
  - 1c0c6359
  - 0b2dbaf5
  - branch:grugops/qe-CAP-133
  - 20261214T080900Z-orchestrator-decision-0b816c7c
  - 20261214T080809Z-qe-e2e-decision-8bf3c74f
  - 20261214T080753Z-qe-e2e-observation-8c75f44c
  - 20261208T123412Z-security-nfr-decision-441193c1
  - 20261129T100240Z-orchestrator-decision-ecadf64c
supersedes: 
seal: sha256:78c21a9ecf32d87df99db835d6b03a9bc7f297cc595bea9383382708beb0fa49
---

# Security/NFR (cap133-sec): CAP-133 PASS_WITH_RISKS at 1c0c6359 with QE 0b2dbaf5; R-123-1 forward condition retired on merge of both, narrowed to R-133-2; In Security/NFR -> Ready for UAT

Routing 0b816c7c. Inputs:
- ticket CAP-133;
- Tech Lead 42c2ede1;
- engineer f6793db1, 4a0425b0, 253b3d96;
- gate d92a9685;
- QE 8bf3c74f, 8c75f44c;
- my earlier note 441193c1 (cap-123).
The evidence and the mutation table are in the observation note with the same refs.

## Result: PASS_WITH_RISKS
- No required fix. No finding. Nothing is high (block_on: high). No compliance hand-off.
- The mutations of criterion 2 are confirmed. QE reproduced (a), (b) as an array and as a closure, (c) and (f). I added (h) and (i), a master held on the stack across `planScoped`, and both files catch them.

## Rulings
- **G-1: confirmed, and a merge condition.**
  - The engineer's file alone does not cover the scope of the forward condition. A shallow copy (d) or an id-to-entry index (QE e) is a plausible shape in `checkRows`, and that file misses both.
  - `grugops/qe-CAP-133` at 0b2dbaf5 must merge together with `grugops/ticket-to-pr-CAP-133` at 1c0c6359.
  - **If the ticket branch merges without the QE file, the forward condition stays in force.**
- **G-2: accepted as R-133-2, LOW, widened.**
  - Derived master data escapes both files: deep copy (g), a string index (j), or raw bytes through a new `readMaster` field (k).
  - A narrow review condition stays. It covers a diff to the ok variant of `MasterResult` or `RowCheck`, a `readMaster` call moved out of `checkRows` or added on the import or store path, or new module-level state or a cache in `import.ts` or `master.ts`.
  - No size detector, as 441193c1 section 4 rules.
- **G-4 / R-133-1: LOW, stands.**
  - An API removal or change fails closed.
  - The residual case is a silent undercount, because there is no positive control at run time. I recommend a one-line positive control at the next touch, or as a P3 follow-up. It does not block.
  - macOS and CI: `UNKNOWN - verify`. The first hosted run is the check.
- **G-5: LOW, no action.**
  - Timeout 60 s per case against at most about 11 s per case under a shared core.
  - It fails closed (red gate). The Orchestrator watches it at the gate.
- **Condition 441193c1 section 4 (forward condition for R-123-1): RETIRED once both branches are on local main and the gate is green with both. Until then it holds.**
  - The green gate means G-3: 342 files, 9088 tests, N = 0, `UNKNOWN - verify` until that run.
  - The forward condition is replaced by the narrow R-133-2 condition above.
  - R-123-1 closes at the same point: identity retention is pinned by test, and derived retention moves to R-133-2.
  - CAP-128 needs no master-lifetime delta check. Its `readMaster` change adds a local `Set` of ids, the return shape is unchanged, and both files pass against CAP-128's `master.ts` (024a44da).

## Accepted risks (risk owner Olger Oeselg; LOW, within the Orchestrator's delegation ecadf64c)
- R-133-2 LOW: derived master data. Watch: Security/NFR.
- R-133-1 LOW: experimental API. Watch: Tech Lead.
- G-5 LOW: timeout margin. Watch: Orchestrator.
- No MEDIUM or higher risk.

## Board
In Security/NFR -> Ready for UAT. CAP-133 and the QE branch go to UAT and merge as one unit.
